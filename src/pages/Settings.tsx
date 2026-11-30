import { useState, type FormEvent } from "react";
import { api, download } from "../api";
import { ErrorBox } from "../components";
import { KIND_LABEL, TYPE_LABEL, todayIso } from "../format";
import { errMsg, useLoad } from "../hooks";
import type { CategoryType, Meta, Rule } from "../types";
import DangerZone from "./DangerZone";

export default function Settings({ meta, reloadMeta }: { meta: Meta; reloadMeta: () => Promise<void> }) {
  const rules = useLoad(() => api<Rule[]>("/rules"), []);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [catName, setCatName] = useState("");
  const [catType, setCatType] = useState<CategoryType>("expense");
  const [pattern, setPattern] = useState("");
  const [ruleCategory, setRuleCategory] = useState("");

  const guard = async (fn: () => Promise<void>) => {
    setError(null);
    setInfo(null);
    try {
      await fn();
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const addCategory = (e: FormEvent) => {
    e.preventDefault();
    return guard(async () => {
      await api("/categories", { method: "POST", body: { name: catName.trim(), type: catType } });
      setCatName("");
      await reloadMeta();
    });
  };

  const removeCategory = (id: number, name: string) =>
    guard(async () => {
      if (!window.confirm(`Excluir a categoria "${name}"? Os lançamentos dela ficam sem categoria e as regras dela somem.`)) return;
      await api(`/categories/${id}`, { method: "DELETE" });
      await reloadMeta();
      rules.reload();
    });

  const addRule = (e: FormEvent) => {
    e.preventDefault();
    return guard(async () => {
      await api("/rules", { method: "POST", body: { pattern: pattern.trim(), categoryId: Number(ruleCategory) } });
      setPattern("");
      rules.reload();
    });
  };

  const removeRule = (id: number) =>
    guard(async () => {
      await api(`/rules/${id}`, { method: "DELETE" });
      rules.reload();
    });

  const applyRules = () =>
    guard(async () => {
      const res = await api<{ checked: number; updated: number }>("/rules/apply", { method: "POST", body: {} });
      setInfo(`${res.updated} de ${res.checked} lançamentos sem categoria foram categorizados.`);
    });

  const [exporting, setExporting] = useState(false);
  const exportFile = (path: string, fileName: string) =>
    guard(async () => {
      setExporting(true);
      try {
        await download(path, fileName);
      } finally {
        setExporting(false);
      }
    });

  const patchAccount = (id: number, body: Record<string, unknown>) =>
    guard(async () => {
      await api(`/accounts/${id}`, { method: "PATCH", body });
      await reloadMeta();
    });

  return (
    <>
      <h2>Ajustes</h2>
      <ErrorBox message={error} />
      {info && <div className="alert info">{info}</div>}

      <section className="card">
        <div className="card-head">
          <h3>Regras de categorização</h3>
          <button className="btn secondary" onClick={applyRules}>
            Aplicar aos lançamentos sem categoria
          </button>
        </div>
        <p className="small muted">
          Se a descrição contiver o texto da regra (sem acento, maiúscula ou pontuação), a categoria é aplicada na
          importação, na sincronização e nos lançamentos manuais. A regra mais específica vence ("uber one" antes de "uber").
        </p>
        <form className="row" onSubmit={addRule}>
          <input value={pattern} onChange={(e) => setPattern(e.target.value)} placeholder="texto da descrição" required />
          <select value={ruleCategory} onChange={(e) => setRuleCategory(e.target.value)} required>
            <option value="">Categoria…</option>
            {meta.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button className="btn">Adicionar regra</button>
        </form>
        {rules.data && (
          <div className="table-wrap">
            <table className="cards list-cards">
              <thead>
                <tr>
                  <th>Contém</th>
                  <th>Categoria</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rules.data.map((r) => (
                  <tr key={r.id}>
                    <td>{r.pattern}</td>
                    <td>{r.categoryName}</td>
                    <td className="num">
                      <button className="btn danger small" onClick={() => removeRule(r.id)}>
                        Remover
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h3>Categorias</h3>
        <form className="row" onSubmit={addCategory}>
          <input value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Nova categoria" required />
          <select value={catType} onChange={(e) => setCatType(e.target.value as CategoryType)}>
            {Object.entries(TYPE_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button className="btn">Adicionar</button>
        </form>
        <div className="table-wrap">
          <table className="cards list-cards">
            <tbody>
              {meta.categories.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td className="muted small">{TYPE_LABEL[c.type]}</td>
                  <td className="num">
                    <button className="btn danger small" onClick={() => removeCategory(c.id, c.name)}>
                      Excluir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h3>Contas e cartões</h3>
        <div className="table-wrap">
          <table className="cards">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Tipo</th>
                <th>Dono</th>
                <th>Importação</th>
              </tr>
            </thead>
            <tbody>
              {meta.accounts.map((a) => (
                <tr key={a.id}>
                  <td data-label="Nome">
                    <input
                      defaultValue={a.name}
                      onBlur={(e) => e.target.value.trim() && e.target.value !== a.name && patchAccount(a.id, { name: e.target.value.trim() })}
                    />
                  </td>
                  <td data-label="Tipo">
                    <select value={a.kind} onChange={(e) => patchAccount(a.id, { kind: e.target.value })}>
                      {Object.entries(KIND_LABEL).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td data-label="Dono">
                    <select
                      value={a.ownerUserId ?? ""}
                      onChange={(e) => patchAccount(a.id, { ownerUserId: e.target.value ? Number(e.target.value) : null })}
                    >
                      <option value="">—</option>
                      {meta.users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    {a.fromPluggy && (
                      <label className="inline small">
                        <input
                          type="checkbox"
                          checked={a.syncEnabled}
                          onChange={(e) => patchAccount(a.id, { syncEnabled: e.target.checked })}
                        />
                        Sincronizar (Pluggy)
                      </label>
                    )}
                  </td>
                </tr>
              ))}
              {meta.accounts.length === 0 && (
                <tr>
                  <td colSpan={4} className="muted">
                    Nenhuma conta ainda. Crie na aba Importar ou conecte o Pluggy.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h3>Exportar dados</h3>
        <p className="small muted">
          A planilha traz todos os lançamentos, para abrir no Excel. O backup completo guarda também contas, categorias,
          regras e usuários (sem senhas). Os arquivos têm seus dados financeiros: guarde em lugar seguro.
        </p>
        <div className="row">
          <button
            className="btn"
            disabled={exporting}
            onClick={() => exportFile("/export/transactions.csv", `anoto-${todayIso()}.csv`)}
          >
            Planilha (CSV)
          </button>
          <button
            className="btn secondary"
            disabled={exporting}
            onClick={() => exportFile("/export/backup.json", `anoto-backup-${todayIso()}.json`)}
          >
            Backup completo (JSON)
          </button>
        </div>
      </section>

      <DangerZone
        onChanged={async () => {
          await reloadMeta();
          rules.reload();
        }}
      />
    </>
  );
}
