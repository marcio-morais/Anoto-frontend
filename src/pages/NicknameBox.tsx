import { useState, type FormEvent } from "react";
import { api } from "../api";
import { ErrorBox } from "../components";
import { errMsg } from "../hooks";
import { bankName } from "../txView";
import type { Tx } from "../types";

/** Inside the entry's window: give the bank's text a readable name, for every entry like it. */
export default function NicknameBox({ tx, onSaved }: { tx: Tx; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(tx.nickname ?? "");
  const [pattern, setPattern] = useState(() => bankName(tx));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
