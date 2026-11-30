import { useRef, useState, type FormEvent } from "react";
import { api, download } from "../api";
import { ErrorBox, Modal } from "../components";
import { todayIso } from "../format";
import { errMsg, useLoad } from "../hooks";
import type { DataPreview, Snapshot } from "../types";

type Action = { kind: "reset" } | { kind: "restore"; file?: File; snapshotId?: number };

const WORD = { reset: "APAGAR", restore: "RESTAURAR" } as const;
const REASON = { reset: "de antes de zerar", restore: "de antes de restaurar" } as const;
const when = (iso: string) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
// en-CA formats as yyyy-mm-dd, in the viewer's time zone
const localDate = (iso: string) => new Date(iso).toLocaleDateString("en-CA");

/** File or server copy, plus any extra fields, as the multipart body the API expects. */
function body(action: Action, fields: Record<string, string> = {}): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  if (action.kind === "restore" && action.file) form.append("file", action.file);
  if (action.kind === "restore" && action.snapshotId) form.append("snapshotId", String(action.snapshotId));
  return form;
}

export default function DangerZone({ onChanged }: { onChanged: () => Promise<void> }) {
  const snapshots = useLoad(() => api<Snapshot[]>("/data/snapshots"), []);
  const [action, setAction] = useState<Action | null>(null);
  const [preview, setPreview] = useState<DataPreview | null>(null);
  const [password, setPassword] = useState("");
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const close = () => {
    if (busy) return;
    setAction(null);
    setError(null);
  };

  const open = async (next: Action) => {
    setError(null);
    setInfo(null);
    setPassword("");
    setWord("");
    setPreview(null);
    try {
      setPreview(await api<DataPreview>("/data/preview", { method: "POST", form: body(next) }));
      setAction(next);
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const confirm = async (e: FormEvent) => {
    e.preventDefault();
    if (!action) return;
    setBusy(true);
    setError(null);
    try {
      // the copy comes first: if it cannot be downloaded, nothing is touched
      const stamp = `${todayIso()}-${new Date().toTimeString().slice(0, 5).replace(":", "h")}`;
      await download("/export/backup.json", `anoto-antes-de-${action.kind === "reset" ? "zerar" : "restaurar"}-${stamp}.json`);
      if (action.kind === "reset") {
        await api("/data/reset", { method: "POST", body: { password, confirm: word } });
      } else {
        await api("/data/restore", { method: "POST", form: body(action, { password, confirm: word }) });
      }
      setInfo(action.kind === "reset" ? "Dados zerados." : "Backup restaurado.");
      setAction(null);
      snapshots.reload();
      await onChanged();
    } catch (err) {
      const message = errMsg(err);
      setError(message === "Current password is incorrect" ? "Senha atual incorreta." : message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card">
      <h3>Zona de risco</h3>
      <p className="small muted">
        Restaurar troca os dados atuais pelos de um backup. Zerar apaga lançamentos, importações, contas e conexões Pluggy;
        usuários, categorias e regras ficam. Antes de qualquer um dos dois, um backup é baixado e outro é guardado no servidor.
      </p>
      {!action && <ErrorBox message={error ?? snapshots.error} />}
      {info && <div className="alert info">{info}</div>}
      <div className="row">
        <button className="btn secondary" onClick={() => fileRef.current?.click()}>
          Restaurar de um arquivo
        </button>
        <button className="btn danger" onClick={() => open({ kind: "reset" })}>
          Zerar dados
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) open({ kind: "restore", file });
          }}
        />
      </div>

      {snapshots.data && snapshots.data.length > 0 && (
        <>
          <h4>Cópias no servidor</h4>
          <ul className="snapshot-list">
            {snapshots.data.map((s) => (
              <li key={s.id}>
                <div className="grow">
                  {when(s.createdAt)}
                  <div className="small muted">
                    {s.transactions} lançamentos, {REASON[s.reason]}
                  </div>
                </div>
                <button
                  className="btn secondary small"
                  onClick={() =>
                    download(`/data/snapshots/${s.id}`, `anoto-copia-${localDate(s.createdAt)}.json`).catch((err) =>
                      setError(errMsg(err)),
                    )
                  }
                >
                  Baixar
                </button>
                <button className="btn secondary small" onClick={() => open({ kind: "restore", snapshotId: s.id })}>
                  Restaurar
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {action && preview && (
        <Modal title={action.kind === "reset" ? "Zerar dados" : "Restaurar backup"} onClose={close}>
          {action.kind === "reset" ? (
            <p>
              Serão apagados <strong>{preview.current.transactions} lançamentos</strong> e{" "}
              <strong>{preview.current.accounts} contas</strong>, além das importações e conexões Pluggy.
            </p>
          ) : (
            preview.incoming && (
              <p>
                O app tem <strong>{preview.current.transactions} lançamentos</strong> hoje. Eles serão substituídos pelos{" "}
                <strong>{preview.incoming.transactions} lançamentos</strong> do backup de{" "}
                <strong>{when(preview.exportedAt!)}</strong> ({preview.incoming.accounts} contas,{" "}
                {preview.incoming.rules} regras).
              </p>
            )
          )}
          <form className="stack" onSubmit={confirm}>
            <label className="field">
              Sua senha
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
            </label>
            <label className="field">
              Digite {WORD[action.kind]} para confirmar
              <input value={word} onChange={(e) => setWord(e.target.value)} autoCapitalize="characters" required />
            </label>
            <ErrorBox message={error} />
            <button className="btn danger big" disabled={busy || word !== WORD[action.kind] || !password}>
              {busy ? "Aguarde…" : action.kind === "reset" ? "Zerar dados" : "Substituir pelos dados do backup"}
            </button>
          </form>
        </Modal>
      )}
    </section>
  );
}
