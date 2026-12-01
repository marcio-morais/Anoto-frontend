import { useState, type FormEvent } from "react";
import { api, download } from "../api";
import { ErrorBox, Section, Skeleton } from "../components";
import { KIND_LABEL, TYPE_LABEL, todayIso } from "../format";
import { errMsg, useLoad } from "../hooks";
import type { Category, CategoryType, Meta, Rule, Nickname } from "../types";
import DangerZone from "./DangerZone";
import SyncCard from "./SyncCard";
import CategoryEditor from "./CategoryEditor";
import IconColorPicker from "../IconColorPicker";
import { CategoryIcon, type Look } from "../categoryLooks";

export default function Settings({ meta, reloadMeta }: { meta: Meta; reloadMeta: () => Promise<void> }) {
  const rules = useLoad(() => api<Rule[]>("/rules"), []);
  const nicknames = useLoad(() => api<Nickname[]>("/nicknames"), []);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [catName, setCatName] = useState("");
  const [catType, setCatType] = useState<CategoryType>("expense");
  const [catLook, setCatLook] = useState<Look>({ icon: "tag", color: "slate" });
  const [editing, setEditing] = useState<Category | null>(null);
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
      await api("/categories", { method: "POST", body: { name: catName.trim(), type: catType, ...catLook } });
      setCatName("");
      setCatLook({ icon: "tag", color: "slate" });
      await reloadMeta();
    });
  };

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

  const removeNickname = (id: number) =>
    guard(async () => {
      await api(`/nicknames/${id}`, { method: "DELETE" });
      nicknames.reload();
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

      <SyncCard onSynced={reloadMeta} />

      <Section
        title="Regras de categorização"
        action={
          <button className="btn secondary section-action" onClick={applyRules}>
            Aplicar aos lançamentos sem categoria
          </button>
        }
      >
        <p className="small muted">
          Se uma palavra da descrição começar com o texto da regra (sem acento, maiúscula ou pontuação), a categoria é aplicada na
          importação, na sincronização e nos lançamentos manuais. Textos com menos de 4 letras precisam ser a palavra inteira. A
          regra mais específica vence ("uber one" antes de "uber").
        </p>
        <form className="row" onSubmit={addRule}>
          <input value={pattern} onChange={(e) => setPattern(e.target.value)} placeholder="texto da descrição" required />
          <select value={ruleCategory} onChange={(e) => setRuleCategory(e.target.value)} required>
            <option value="">Categoria…</option>
            {meta.categories.filter((c) => !c.hidden).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button className="btn">Adicionar regra</button>
        </form>
        {rules.loading && !rules.data && <Skeleton blocks={[44, 44, 44]} />}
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
      </Section>

      <Section title="Categorias">
        <form className="row" onSubmit={addCategory}>
          <input value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Nova categoria" required />
          <select value={catType} onChange={(e) => setCatType(e.target.value as CategoryType)}>
            {Object.entries(TYPE_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <IconColorPicker value={catLook} onChange={setCatLook} />
          <button className="btn">Adicionar</button>
        </form>
        <div className="table-wrap">
          <table className="cards list-cards">
            <tbody>
              {meta.categories.map((c) => (
                <tr key={c.id}>
                  <td>
                    <span className="category-name">
                      <CategoryIcon category={c} />
                      {c.name}
                      {c.hidden && <span className="badge">oculta</span>}
                    </span>
                  </td>
                  <td className="muted small">{TYPE_LABEL[c.type]}</td>
                  <td className="num">
                    <button className="btn secondary small" onClick={() => setEditing(c)} aria-label={`Editar ${c.name}`}>
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {editing && (
        <CategoryEditor
          category={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            await reloadMeta();
            rules.reload();
          }}
        />
      )}

      <Section title="Apelidos">
        <p className="small muted">
          Nomes que você deu a descrições difíceis de reconhecer. Para criar um, toque no lançamento em Lançamentos.
        </p>
        {nicknames.data?.length === 0 && <p className="empty">Nenhum apelido ainda.</p>}
        <ul className="nickname-list">
          {nicknames.data?.map((n) => (
            <li key={n.id}>
              <span className="grow">
                <b>{n.name}</b>
                <span className="small muted"> · contém “{n.pattern}”</span>
              </span>
              <button type="button" className="btn secondary small" onClick={() => removeNickname(n.id)} aria-label={`Remover ${n.name}`}>
                Remover
              </button>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Contas e cartões">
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
      </Section>

      <Section title="Exportar dados">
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
      </Section>

      <DangerZone
        onChanged={async () => {
          await reloadMeta();
          rules.reload();
        }}
      />
    </>
  );
}
