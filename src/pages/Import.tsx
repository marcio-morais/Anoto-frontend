import { useState, type FormEvent } from "react";
import { api } from "../api";
import { ErrorBox, Skeleton } from "../components";
import { KIND_LABEL } from "../format";
import { errMsg, useLoad } from "../hooks";
import type { AccountKind, Meta } from "../types";

interface ImportResult {
  fileName: string;
  type: "csv" | "ofx";
  total: number;
  imported: number;
  duplicates: number;
  categorized: number;
  warnings: string[];
}

interface ImportLog {
  id: number;
  fileName: string;
  sourceType: string;
  importedAt: string;
  rowsTotal: number;
  rowsNew: number;
  accountName: string | null;
}

export default function ImportPage({ meta, reloadMeta }: { meta: Meta; reloadMeta: () => Promise<void> }) {
  const [accountId, setAccountId] = useState("");
  const [invertSign, setInvertSign] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [newName, setNewName] = useState("");
  const [newKind, setNewKind] = useState<AccountKind>("credit");
  const history = useLoad(() => api<ImportLog[]>("/imports"), []);

  const selected = meta.accounts.find((a) => String(a.id) === accountId);

  const pickAccount = (id: string) => {
    setAccountId(id);
    const acc = meta.accounts.find((a) => String(a.id) === id);
    // credit card exports normally list purchases as positive numbers
    if (acc) setInvertSign(acc.kind === "credit");
  };

  const createAccount = async () => {
    if (!newName.trim()) return;
    setError(null);
    try {
      const created = await api<{ id: number }>("/accounts", { method: "POST", body: { name: newName.trim(), kind: newKind } });
      await reloadMeta();
      setNewName("");
      pickAccount(String(created.id));
      setInvertSign(newKind === "credit");
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file || !accountId) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("accountId", accountId);
      form.append("invertSign", String(invertSign));
      setResult(await api<ImportResult>("/import", { method: "POST", form }));
      setFile(null);
      (e.target as HTMLFormElement).reset();
      history.reload();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h2>Importar extrato ou fatura</h2>
      <section className="card">
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            Conta ou cartão
            <select value={accountId} onChange={(e) => pickAccount(e.target.value)} required>
              <option value="">Selecione…</option>
              {meta.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({KIND_LABEL[a.kind]})
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Arquivo (.csv ou .ofx)
            <input type="file" accept=".csv,.ofx,.qfx,.txt" onChange={(e) => setFile(e.target.files?.[0] ?? null)} required />
          </label>
          <label className="inline span-2">
            <input type="checkbox" checked={invertSign} onChange={(e) => setInvertSign(e.target.checked)} />
            Valores positivos são gastos (comum em fatura de cartão)
          </label>
          {selected && (
            <p className="muted small span-2">
              Dica: reimportar o mesmo arquivo não duplica nada. Antes de importar a primeira vez, confira o sinal dos valores
              na tela de Lançamentos.
            </p>
          )}
          <div className="span-2 row end">
            <button className="btn" disabled={busy || !file || !accountId}>
              {busy ? "Importando…" : "Importar"}
            </button>
          </div>
        </form>

        <details>
          <summary className="small muted" style={{ cursor: "pointer" }}>
            Cadastrar nova conta ou cartão
          </summary>
          <div className="row" style={{ marginTop: 10 }}>
            <input placeholder="Nome (ex.: Cartão de crédito)" value={newName} onChange={(e) => setNewName(e.target.value)} />
            <select value={newKind} onChange={(e) => setNewKind(e.target.value as AccountKind)}>
              <option value="credit">Cartão de crédito</option>
              <option value="checking">Conta corrente</option>
              <option value="savings">Conta poupança</option>
              <option value="cash">Dinheiro</option>
              <option value="other">Outra</option>
            </select>
            <button type="button" className="btn secondary" onClick={createAccount}>
              Criar
            </button>
          </div>
        </details>

        <ErrorBox message={error} />
        {result && (
          <div className="alert info">
            <strong>{result.fileName}</strong>: {result.imported} novos de {result.total} lançamentos
            {result.duplicates > 0 && ` (${result.duplicates} já existiam)`}; {result.categorized} categorizados
            automaticamente.
            {result.warnings.map((w) => (
              <div key={w} className="small">
                {w}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <h3>Últimas importações</h3>
        {history.loading && !history.data && <Skeleton blocks={[44, 44, 44]} />}
        {history.data && history.data.length === 0 && <p className="muted">Nenhuma importação ainda.</p>}
        {history.data && history.data.length > 0 && (
          <div className="table-wrap">
            <table className="cards">
              <thead>
                <tr>
                  <th>Quando</th>
                  <th>Arquivo</th>
                  <th>Conta</th>
                  <th className="num">Novos / total</th>
                </tr>
              </thead>
              <tbody>
                {history.data.map((h) => (
                  <tr key={h.id}>
                    <td data-label="Quando">{new Date(h.importedAt).toLocaleString("pt-BR")}</td>
                    <td>
                      {h.fileName} <span className="badge">{h.sourceType.toUpperCase()}</span>
                    </td>
                    <td data-label="Conta">{h.accountName ?? ""}</td>
                    <td className="num" data-label="Novos / total">
                      {h.rowsNew} / {h.rowsTotal}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
