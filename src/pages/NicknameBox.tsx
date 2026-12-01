import { useState, type FormEvent } from "react";
import { api } from "../api";
import { ErrorBox } from "../components";
import { errMsg } from "../hooks";
import { bankName } from "../txView";
import type { Tx } from "../types";

/** Inside the entry's window: give the bank's text a readable name, for every entry like it. */
export default function NicknameBox({ tx, ai, onSaved }: { tx: Tx; ai: boolean; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(tx.nickname ?? "");
  const [pattern, setPattern] = useState(() => bankName(tx));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const term = pattern.trim();

  /** Only fills the field: nothing is saved until the person confirms. */
  const translate = async () => {
    setAsking(true);
    setError(null);
    setHint(null);
    try {
      const { suggestion } = await api<{ suggestion: string | null }>("/nicknames/suggest", { method: "POST", body: { name: term } });
      if (suggestion) setName(suggestion);
      setHint(suggestion ? "Sugestão da IA. Confira antes de salvar." : "A IA não reconheceu esse nome. Tente pesquisar na internet.");
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setAsking(false);
    }
  };

  const run = async (request: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await request();
      onSaved();
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    void run(() => api("/nicknames", { method: "POST", body: { pattern, name } }));
  };

  if (!open) {
    return (
      <div className="nickname-box">
        <span className="small muted grow">{tx.nickname ? `Aparece como “${tx.nickname}”` : "Nome difícil de reconhecer?"}</span>
        <button type="button" className="btn secondary small" onClick={() => setOpen(true)}>
          {tx.nickname ? "Trocar nome" : "Dar um nome"}
        </button>
        {tx.nicknameId && (
          <button type="button" className="btn secondary small" disabled={busy} onClick={() => void run(() => api(`/nicknames/${tx.nicknameId}`, { method: "DELETE" }))}>
            Remover nome
          </button>
        )}
        <ErrorBox message={error} />
      </div>
    );
  }

  return (
    <form className="nickname-box open" onSubmit={save}>
      <label className="field">
        Nome na lista
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required autoFocus />
      </label>
      <div className="nickname-find">
        {ai && (
          <button type="button" className="link" disabled={asking || term.length < 2} onClick={() => void translate()}>
            {asking ? "Traduzindo…" : "Traduzir com IA"}
          </button>
        )}
        {term && (
          <a className="link" href={`https://www.google.com/search?q=${encodeURIComponent(term)}`} target="_blank" rel="noreferrer">
            Pesquisar na internet
          </a>
        )}
      </div>
      <p className="small muted" role="status">
        {hint ?? (ai ? "Só o texto do campo abaixo é enviado: à Cloudflare para traduzir, ao Google para pesquisar." : "A pesquisa envia ao Google só o texto do campo abaixo.")}
      </p>
      <label className="field">
        Vale para descrições que contenham
        <input value={pattern} onChange={(e) => setPattern(e.target.value)} maxLength={200} required />
      </label>
      <ErrorBox message={error} />
      <div className="row end">
        <button type="button" className="btn secondary" onClick={() => setOpen(false)}>
          Voltar
        </button>
        <button className="btn" disabled={busy || !name.trim() || !pattern.trim()}>
          Salvar nome
        </button>
      </div>
    </form>
  );
}
