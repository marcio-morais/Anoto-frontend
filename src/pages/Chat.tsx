import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { api } from "../api";
import { ErrorBox } from "../components";
import Logo from "../Logo";
import { errMsg } from "../hooks";
import type { ChatFile, ChatReply } from "../types";
import AnswerFiles from "./AnswerFiles";
import Thinking from "./Thinking";
import { useSpeech } from "./useSpeech";

// short label on the chip, whole question sent
const EXAMPLES = [
  ["Supermercado em 3 meses", "Quanto gastei com supermercado nos últimos três meses?"],
  ["Por que o mês mudou?", "Por que este mês está diferente do anterior?"],
  ["Parcelas do mês que vem", "Quanto já está comprometido em parcelas no mês que vem?"],
  ["Maiores compras do mês", "Quais foram minhas cinco maiores compras do mês?"],
];
// the API takes the last 10 messages, 4000 characters each
const HISTORY = 10;
const MAX_CHARS = 4000;
const BOX_MAX_HEIGHT = 160; // the question box scrolls past this

interface Turn {
  role: "user" | "assistant";
  content: string;
  queries?: string[];
  files?: ChatFile[];
}

/**
 * The conversation lives only in memory. The hook is used by App, so it survives a change of tab;
 * `clear` empties it (new conversation, sign out).
 */
export function useChat() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // bumped by clear(), so an answer still on its way is thrown away
  const conversation = useRef(0);
  // the question being answered: when it left, and how to undo it
  const pending = useRef({ since: 0, undo: () => {} });

  /** Asks for the answer to `history`; on failure the conversation goes back to what it was. */
  const answer = async (history: Turn[], onFailure: () => void) => {
    const id = conversation.current;
    pending.current = { since: Date.now(), undo: onFailure };
    setTurns(history);
    setBusy(true);
    setError(null);
    try {
      const messages = history.slice(-HISTORY).map((t) => ({ role: t.role, content: t.content.slice(0, MAX_CHARS) }));
      const reply = await api<ChatReply>("/chat", { method: "POST", body: { messages } });
      if (id !== conversation.current) return;
      setTurns([...history, { role: "assistant", content: reply.answer, queries: reply.queries, files: reply.files }]);
    } catch (err) {
      if (id !== conversation.current) return;
      onFailure();
      setError(errMsg(err));
    } finally {
      if (id === conversation.current) setBusy(false);
    }
  };

  const ask = (question: string) => {
    const content = question.trim();
    if (!content || busy) return;
    setDraft("");
    void answer([...turns, { role: "user", content }], () => {
      // give the question back so it can be sent again, unless something else was typed meanwhile
      setTurns(turns);
      setDraft((typed) => typed || content);
    });
  };

  /** Asks the last question again, replacing its answer. */
  const redo = () => {
    if (busy || turns[turns.length - 1]?.role !== "assistant") return;
    void answer(turns.slice(0, -1), () => setTurns(turns));
  };

  /** Gives up on the answer. The server still finishes it; it is just not shown. */
  const stop = () => {
    if (!busy) return;
    conversation.current++;
    setBusy(false);
    pending.current.undo();
  };

  const clear = useCallback(() => {
    conversation.current++;
    setTurns([]);
    setDraft("");
    setBusy(false);
    setError(null);
  }, []);

  return { turns, draft, setDraft, busy, since: pending.current.since, error, ask, redo, stop, clear };
}

function greeting(name: string) {
  const hour = new Date().getHours();
  const hello = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  return `${hello}, ${name.trim().split(" ")[0]}`;
}

const icon = (d: string): ReactNode => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);

export default function Chat({ chat, name }: { chat: ReturnType<typeof useChat>; name: string }) {
  const { turns, draft, setDraft, busy, since, error, ask, redo, stop, clear } = chat;
  const box = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState<number | null>(null);
  const empty = turns.length === 0;
  const speech = useSpeech(setDraft);

  const submit = () => {
    if (!draft.trim() || busy) return;
    speech.cancel();
    ask(draft);
  };

  useEffect(() => {
    // the newest answer, with the question box right below it
    if (turns.length > 0) window.scrollTo(0, document.body.scrollHeight);
  }, [turns.length, busy]);

  // the box grows with the question
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "";
    // empty means one line: a placeholder that wraps on a narrow screen must not count
    if (!draft) return;
    el.style.height = `${Math.min(el.scrollHeight, BOX_MAX_HEIGHT)}px`;
  }, [draft]);

  useEffect(() => {
    if (copied === null) return;
    const timer = setTimeout(() => setCopied(null), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const send = (e: FormEvent) => {
    e.preventDefault();
    submit();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    submit();
  };

  const copy = (text: string, index: number) => {
    // without clipboard access nothing happens, and "Copiado" does not show
    navigator.clipboard?.writeText(text).then(() => setCopied(index), () => {});
  };

  return (
    <div className={`chat${empty ? " empty" : ""}`}>
      <h2 className="sr-only">Perguntar</h2>
      {!empty && (
        <div className="chat-top">
          <button type="button" className="btn secondary small" onClick={() => { speech.cancel(); clear(); }}>
            Nova conversa
          </button>
        </div>
      )}

      {empty && (
        <p className="chat-greeting">
          <Logo size={34} />
          {greeting(name)}
        </p>
      )}

      {!empty && (
        <div className="chat-log" aria-live="polite">
          {turns.map((t, i) =>
            t.role === "user" ? (
              <div key={i} className="bubble user">
                <div className="answer">{t.content}</div>
              </div>
            ) : (
              <div key={i} className="bubble assistant">
                {t.queries && t.queries.length > 0 && <div className="consulted">Consultou: {t.queries.join("; ")}</div>}
                <div className="answer">{t.content}</div>
                {t.files && t.files.length > 0 && <AnswerFiles files={t.files} />}
                <div className="answer-actions">
                  <button type="button" onClick={() => copy(t.content, i)} aria-label="Copiar resposta" title="Copiar">
                    {icon("M9 9h10v11H9zM5 15V4h10")}
                  </button>
                  {i === turns.length - 1 && (
                    <button type="button" onClick={redo} disabled={busy} aria-label="Refazer resposta" title="Refazer">
                      {icon("M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5")}
                    </button>
                  )}
                  {copied === i && <span role="status">Copiado</span>}
                </div>
              </div>
            ),
          )}
          {busy && <Thinking since={since} question={turns[turns.length - 1]?.content ?? ""} />}
        </div>
      )}

      <div className="chat-composer">
        <ErrorBox message={error ?? speech.error} />
        <form className="chat-box" onSubmit={send}>
          <textarea
            ref={box}
            rows={1}
            aria-label="Sua pergunta"
            placeholder={empty ? "Pergunte sobre seus gastos" : "Responder…"}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            maxLength={MAX_CHARS}
          />
          {speech.supported && (
            <button
              type="button"
              className="chat-mic"
              aria-pressed={speech.listening}
              aria-label={speech.listening ? "Parar de ouvir" : "Falar a pergunta"}
              title={speech.listening ? "Parar de ouvir" : "Falar a pergunta"}
              onClick={() => (speech.listening ? speech.stop() : speech.start(draft))}
            >
              {icon("M12 4a3 3 0 0 1 3 3v4a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v3")}
            </button>
          )}
          {/* keys keep the two apart: a click on "Parar" must never end up submitting */}
          {busy ? (
            <button key="stop" type="button" className="chat-send stopping" onClick={stop} aria-label="Parar" title="Parar">
              <span className="stop-square" aria-hidden="true" />
            </button>
          ) : (
            <button key="send" className="chat-send" disabled={!draft.trim()} aria-label="Enviar" title="Enviar">
              {icon("M19 5v6a4 4 0 0 1-4 4H5M9 11l-4 4 4 4")}
            </button>
          )}
        </form>

        {empty && (
          <div className="chat-examples">
            {EXAMPLES.map(([label, question]) => (
              <button key={label} type="button" className="chat-example" onClick={() => ask(question)} title={question}>
                {label}
              </button>
            ))}
          </div>
        )}

        <p className="chat-note">
          {speech.listening
            ? "Ouvindo… o áudio é transcrito pelo serviço de voz do navegador."
            : empty
              ? `A IA pode errar. A pergunta e os lançamentos consultados (descrições, valores, datas e categorias) são enviados à Cloudflare.${speech.supported ? " Pelo microfone, o áudio é transcrito pelo serviço de voz do navegador (no Chrome, o do Google)." : ""}`
              : "A IA pode errar. Confira o que foi consultado."}
        </p>
      </div>
    </div>
  );
}
