import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../api";
import { ErrorBox } from "../components";
import { errMsg } from "../hooks";
import type { ChatReply } from "../types";

const EXAMPLES = [
  "Quanto gastei com supermercado nos últimos três meses?",
  "Por que este mês está diferente do anterior?",
  "Quanto já está comprometido em parcelas no mês que vem?",
  "Quais foram minhas cinco maiores compras do mês?",
];
// the API takes the last 10 messages, 4000 characters each
const HISTORY = 10;
const MAX_CHARS = 4000;

interface Turn {
  role: "user" | "assistant";
  content: string;
  queries?: string[];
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

  const ask = async (question: string) => {
    const content = question.trim();
    if (!content || busy) return;
    const id = conversation.current;
    const history = [...turns, { role: "user" as const, content }];
    setTurns(history);
    setDraft("");
    setBusy(true);
    setError(null);
    try {
      const messages = history.slice(-HISTORY).map((t) => ({ role: t.role, content: t.content.slice(0, MAX_CHARS) }));
      const reply = await api<ChatReply>("/chat", { method: "POST", body: { messages } });
      if (id !== conversation.current) return;
      setTurns([...history, { role: "assistant", content: reply.answer, queries: reply.queries }]);
    } catch (err) {
      if (id !== conversation.current) return;
      // give the question back so it can be sent again
      setTurns(turns);
      setDraft(content);
      setError(errMsg(err));
    } finally {
      if (id === conversation.current) setBusy(false);
    }
  };

  const clear = useCallback(() => {
    conversation.current++;
    setTurns([]);
    setDraft("");
    setBusy(false);
    setError(null);
  }, []);

  return { turns, draft, setDraft, busy, error, ask, clear };
}

export default function Chat({ chat }: { chat: ReturnType<typeof useChat> }) {
  const { turns, draft, setDraft, busy, error, ask, clear } = chat;
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // braces on purpose: recent browsers return a promise here, which React would take for a cleanup function
    if (turns.length > 0) end.current?.scrollIntoView({ block: "end" });
  }, [turns.length, busy]);

  const send = (e: FormEvent) => {
    e.preventDefault();
    ask(draft);
  };

  return (
    <div className="chat">
      <div className="row">
        <h2 className="grow">Perguntar</h2>
        {turns.length > 0 && (
          <button className="btn secondary small" onClick={clear}>
            Nova conversa
          </button>
        )}
      </div>

      {turns.length === 0 && (
        <>
          <p className="small muted">
            Pergunte sobre os seus gastos. A pergunta e os lançamentos consultados (descrições, valores, datas e categorias)
            são enviados à Cloudflare. A IA pode errar: confira o que foi consultado.
          </p>
          <div className="chat-examples">
            {EXAMPLES.map((q) => (
              <button key={q} className="chat-example" onClick={() => ask(q)}>
                {q}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="chat-log" aria-live="polite">
        {turns.map((t, i) => (
          <div key={i} className={`bubble ${t.role}`}>
            <div className="answer">{t.content}</div>
            {t.queries && t.queries.length > 0 && <div className="consulted">Consultou: {t.queries.join("; ")}</div>}
          </div>
        ))}
        {busy && <p className="muted small">Consultando…</p>}
      </div>

      <ErrorBox message={error} />
      <form className="chat-form" onSubmit={send}>
        <input
          aria-label="Sua pergunta"
          placeholder="Sua pergunta"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={MAX_CHARS}
        />
        <button className="btn" disabled={busy || !draft.trim()}>
          Enviar
        </button>
      </form>
      <div ref={end} />
    </div>
  );
}
