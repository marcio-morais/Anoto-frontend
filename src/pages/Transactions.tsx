import { useState } from "react";
import { api } from "../api";
import { ErrorBox, MonthPicker, Money } from "../components";
import { SOURCE_LABEL, currentMonth, dayLabel, formatDate } from "../format";
import { CategoryIcon } from "../categoryLooks";
import { errMsg, useLoad } from "../hooks";
import type { Meta, Tx } from "../types";
import TransactionForm from "./TransactionForm";

export default function Transactions({ meta, currentUserId }: { meta: Meta; currentUserId: number }) {
  const [month, setMonth] = useState(currentMonth());
  const [allMonths, setAllMonths] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [accountId, setAccountId] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Tx | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { data, error, loading, reload } = useLoad(() => {
    const params = new URLSearchParams();
    if (!allMonths) params.set("month", month);
    if (categoryId === "none") params.set("uncategorized", "1");
    else if (categoryId) params.set("categoryId", categoryId);
    if (accountId) params.set("accountId", accountId);
    if (status) params.set("status", status);
    if (search.trim()) params.set("q", search.trim());
    return api<Tx[]>(`/transactions?${params}`);
  }, [month, allMonths, categoryId, accountId, status, search]);

  const patch = async (id: number, body: Record<string, unknown>) => {
    setActionError(null);
    try {
      await api(`/transactions/${id}`, { method: "PATCH", body });
      reload();
    } catch (err) {
      setActionError(errMsg(err));
    }
  };

  const remove = async (tx: Tx): Promise<boolean> => {
    if (!window.confirm(`Excluir "${tx.description}"?`)) return false;
    setActionError(null);
    try {
      await api(`/transactions/${tx.id}`, { method: "DELETE" });
      reload();
      return true;
    } catch (err) {
      setActionError(errMsg(err));
      return false;
    }
  };

  const rows = data ?? [];
  // Phone layout: rows grouped by day, in the order the API returned them.
  const groups: { date: string; rows: Tx[] }[] = [];
  for (const tx of rows) {
    const last = groups[groups.length - 1];
    if (last && last.date === tx.date) last.rows.push(tx);
    else groups.push({ date: tx.date, rows: [tx] });
  }

  return (
    <>
      <div className="card-head">
        <h2>Lançamentos</h2>
        <button
          className="btn"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          + Novo lançamento
        </button>
      </div>


      <section className="card">
        <div className="filters">
          <div className="field">
            Mês
            <div className="row">
              <MonthPicker month={month} onChange={(m) => { setMonth(m); setAllMonths(false); }} />
              <label className="inline small">
                <input type="checkbox" checked={allMonths} onChange={(e) => setAllMonths(e.target.checked)} /> todos
              </label>
            </div>
          </div>
          <div className={`filters-extra${filtersOpen ? " open" : ""}`}>
          <label className="field">
            Categoria
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">Todas</option>
              <option value="none">Sem categoria</option>
              {meta.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.hidden ? " (oculta)" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Conta
            <select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
              <option value="">Todas</option>
              {meta.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Situação
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Todas</option>
              <option value="pending">Pendentes (a pagar / a receber)</option>
              <option value="paid">Pagas</option>
            </select>
          </label>
          </div>
          <label className="field">
            Buscar
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="descrição…" />
          </label>
          <button type="button" className="btn secondary show-sm" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen}>
            {filtersOpen ? "Ocultar filtros" : "Mais filtros"}
          </button>
        </div>

        <ErrorBox message={error ?? actionError} />
        {loading && <p className="muted" role="status">Carregando…</p>}
        {data && !loading && rows.length === 0 && <p className="empty">Nenhum lançamento com esses filtros.</p>}
        {rows.length > 0 && (
          <div className={`month-data${loading ? " stale" : ""}`}>
          <div className="table-wrap only-desktop">
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Descrição</th>
                  <th>Categoria</th>
                  <th>Conta</th>
                  <th>Pagou</th>
                  <th title="Gasto compartilhado">Comp.</th>
                  <th className="num">Valor</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((tx) => (
                  <tr key={tx.id} className={tx.matchedTransactionId ? "dim" : undefined}>
                    <td className="num" style={{ textAlign: "left" }}>
                      {formatDate(tx.date)}
                    </td>
                    <td>
                      <div>{tx.description}</div>
                      <div className="row" style={{ gap: 6 }}>
                        <span className="badge">{SOURCE_LABEL[tx.source]}</span>
                        {tx.installment && <span className="badge">{tx.installment}</span>}
                        {tx.status === "pending" && (
                          <span className="badge warn">pendente{tx.dueDate ? ` · ${formatDate(tx.dueDate)}` : ""}</span>
                        )}
                        {tx.matchedTransactionId && <span className="badge ok">conciliado (não conta)</span>}
                        {tx.hasManualMatch && <span className="badge ok">conciliado</span>}
                      </div>
                    </td>
                    <td>
                      <select
                        value={tx.categoryId ?? ""}
                        onChange={(e) => patch(tx.id, { categoryId: e.target.value ? Number(e.target.value) : null })}
                        aria-label="Categoria"
                      >
                        <option value="">—</option>
                        {meta.categories.filter((c) => !c.hidden || c.id === tx.categoryId).map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="small muted">{tx.accountName ?? ""}</td>
                    <td className="small">{tx.paidByName ?? ""}</td>
                    <td>
                      <input
                        type="checkbox"
                        checked={tx.isShared}
                        onChange={(e) => patch(tx.id, { isShared: e.target.checked })}
                        aria-label="Compartilhado"
                      />
                    </td>
                    <td>
                      <Money value={tx.amount} />
                    </td>
                    <td>
                      <div className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
                        <button
                          className="btn secondary small"
                          onClick={() => {
                            setEditing(tx);
                            setFormOpen(true);
                          }}
                        >
                          Editar
                        </button>
                        <button className="btn danger small" onClick={() => remove(tx)}>
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="tx-groups only-mobile">
            {groups.map((g) => (
              <div key={g.date}>
                <div className="eyebrow day-head">{dayLabel(g.date)}</div>
                <div className="tx-list">
                  {g.rows.map((tx) => (
                    <button
                      key={tx.id}
                      className={`tx-item${tx.matchedTransactionId ? " dim" : ""}`}
                      onClick={() => {
                        setEditing(tx);
                        setFormOpen(true);
                      }}
                    >
                      <span className="tx-desc">{tx.description}</span>
                      <Money value={tx.amount} />
                      <span className="tx-meta">
                        <CategoryIcon category={meta.categories.find((c) => c.id === tx.categoryId)} size={22} />
                        <span className="tx-where">
                          {tx.categoryName ?? "Sem categoria"}
                          {tx.accountName ? ` · ${tx.accountName}` : ""}
                          {tx.paidByName ? ` · ${tx.paidByName}` : ""}
                        </span>
                        {tx.isShared && <span className="badge">compartilhado</span>}
                        {tx.installment && <span className="badge">{tx.installment}</span>}
                        {tx.status === "pending" && (
                          <span className="badge warn">pendente{tx.dueDate ? ` · ${formatDate(tx.dueDate)}` : ""}</span>
                        )}
                        {tx.matchedTransactionId && <span className="badge ok">conciliado</span>}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          </div>
        )}
      </section>

      {formOpen && (
        <TransactionForm
          meta={meta}
          currentUserId={currentUserId}
          editing={editing}
          onClose={() => setFormOpen(false)}
          onSaved={() => {
            setFormOpen(false);
            reload();
          }}
          onDelete={
            editing
              ? async () => {
                  if (await remove(editing)) setFormOpen(false);
                }
              : undefined
          }
        />
      )}
    </>
  );
}
