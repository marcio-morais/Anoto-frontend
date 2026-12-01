import { useEffect, useState } from "react";
import { byPurchase, scopeView, spentIn, type AccountScope, type Purchase } from "../accountScope";
import { api } from "../api";
import { AccountFilter, accountsParam, ChipRow, ErrorBox, MonthPicker, Skeleton } from "../components";
import { brl, currentMonth, formatDate } from "../format";
import { errMsg, useLoad } from "../hooks";
import { categoryKey } from "../txView";
import type { Meta, Summary, Tx } from "../types";
import MonthCalendar from "./MonthCalendar";
import MonthSummary from "./MonthSummary";
import TransactionForm from "./TransactionForm";
import TxList from "./TxList";

type View = "list" | "calendar" | "categories";
type Direction = "" | "in" | "out";

const DIRECTIONS: { value: Direction; label: string }[] = [
  { value: "", label: "Tudo" },
  { value: "in", label: "Entradas" },
  { value: "out", label: "Saídas" },
];
const PURCHASES: { value: Purchase; label: string }[] = [
  { value: "", label: "Tudo" },
  { value: "single", label: "À vista" },
  { value: "installments", label: "Parcelado" },
];

interface Props {
  meta: Meta;
  currentUserId: number;
  start?: { month: string; category: string | null } | null;
  accounts: number[];
  scope: AccountScope;
  onScope: (scope: AccountScope) => void;
}

export default function Transactions({ meta, currentUserId, start, accounts, scope, onScope }: Props) {
  const only = accountsParam(accounts);
  const { bankOnly, cardOnly } = scopeView(meta.accounts, scope);
  const [month, setMonth] = useState(start?.month ?? currentMonth());
  const [view, setView] = useState<View>("list");
  const [category, setCategory] = useState<string | null>(start?.category ?? null); // tapped on a bar
  const [day, setDay] = useState<number | null>(null); // tapped on the calendar
  const [allMonths, setAllMonths] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("");
  const [direction, setDirection] = useState<Direction>("");
  const [purchase, setPurchase] = useState<Purchase>("");
  // a card view offers purchases, any other offers money in and out: a row that goes away takes its choice along
  useEffect(() => (cardOnly ? setDirection("") : setPurchase("")), [cardOnly]);
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Tx | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // which filters the loaded entries answer to; the month is not one of them
  const listKey = [only, categoryId, status, allMonths].join("|");
  const list = useLoad(async () => {
    const params = new URLSearchParams();
    if (!allMonths) params.set("month", month);
    if (categoryId === "none") params.set("uncategorized", "1");
    else if (categoryId) params.set("categoryId", categoryId);
    if (only) params.set("accounts", only);
    if (status) params.set("status", status);
    if (search.trim()) params.set("q", search.trim());
    return { key: listKey, rows: await api<Tx[]>(`/transactions?${params}`) };
  }, [month, allMonths, categoryId, only, status, search]);
  // totals come from the same endpoint as the Resumo, so both screens always agree
  const summary = useLoad(async () => ({ only, ...(await api<Summary>(`/summary?month=${month}${only && `&accounts=${only}`}`)) }), [month, only]);

  const changeMonth = (next: string) => {
    setMonth(next);
    setAllMonths(false);
    setDay(null);
    setCategory(null);
  };

  const view_: View = allMonths && view === "calendar" ? "list" : view;
  let rows = list.data?.rows ?? [];
  // bill payments and transfers are neither, as in the totals; for a bank account they are money like any other
  if (cardOnly) rows = byPurchase(rows, purchase);
  else if (direction) rows = rows.filter((t) => (bankOnly || t.categoryType !== "transfer") && (direction === "in" ? t.amount > 0 : t.amount < 0));
  if (!allMonths && category !== null) {
    rows = rows.filter((t) => categoryKey(t.categoryId) === category && (category !== "none" || t.amount < 0));
  }
  const monthRows = rows;
  if (view_ === "calendar" && day !== null) rows = rows.filter((t) => Number(t.date.slice(8, 10)) === day);

  const chosen = cardOnly ? PURCHASES.find((p) => p.value === purchase && p.value) : DIRECTIONS.find((d) => d.value === direction && d.value);
  const categoryName = category === null ? null : category === "none" ? "Sem categoria" : meta.categories.find((c) => categoryKey(c.id) === category)?.name;
  const chip = [!allMonths && categoryName, view_ === "calendar" && day !== null && `dia ${day}`].filter(Boolean).join(" · ");

  const selectCategory = (key: string) => {
    setCategory((current) => (current === key ? null : key));
    // on phones the bars live in their own tab: picking one goes back to the entries
    setView((current) => (current === "categories" ? "list" : current));
  };

  const saved = () => {
    setFormOpen(false);
    list.reload();
    summary.reload();
  };

  const remove = async (tx: Tx) => {
    if (!window.confirm(`Excluir "${tx.description}"?`)) return;
    setActionError(null);
    try {
      await api(`/transactions/${tx.id}`, { method: "DELETE" });
      saved();
    } catch (err) {
      setActionError(errMsg(err));
    }
  };

  const open = (tx: Tx | null) => {
    setEditing(tx);
    setFormOpen(true);
  };

  const tab = (id: View, label: string) => (
    <button
      type="button"
      role="tab"
      className={id === "categories" ? "tab-categories" : undefined}
      aria-selected={view_ === id}
      onClick={() => {
        setView(id);
        setDay(null);
      }}
    >
      {label}
    </button>
  );

  const loading = list.loading || summary.loading;
  // nothing to show yet; later changes keep the old rows dimmed instead
  const first = loading && (!list.data || !summary.data);
  // after a change of filter, what is on screen answers to the old one: show placeholders instead
  const oldTotals = !first && summary.data !== null && summary.data.only !== only && !summary.error;
  const oldList = !first && list.data !== null && list.data.key !== listKey && !list.error;

  return (
    <div className={`tx-page view-${view_}`}>
      <div className="tx-head">
        <h2>Lançamentos</h2>
        <MonthPicker month={month} onChange={changeMonth} />
      </div>
      <AccountFilter accounts={meta.accounts} scope={scope} onChange={onScope} note={chosen?.label}>
        {cardOnly ? (
          <ChipRow label="Compra" options={PURCHASES} value={purchase} onChange={setPurchase} />
        ) : (
          <ChipRow label="Mostrar" options={DIRECTIONS} value={direction} onChange={setDirection} />
        )}
      </AccountFilter>
      <ErrorBox message={list.error ?? summary.error ?? actionError} />
      {first && <Skeleton blocks={[110, 44, 56, 56, 56, 56]} />}
      {loading && !first && !oldList && !oldTotals && <p className="muted loading-note" role="status">Carregando…</p>}

      <div className={`month-data${loading && !oldList && !oldTotals ? " stale" : ""}`} hidden={first}>
        {!allMonths && oldTotals && <Skeleton blocks={[110, 44]} />}
        {!allMonths && !oldTotals && summary.data && <MonthSummary summary={summary.data} meta={meta} selected={category} onSelect={selectCategory} bankOnly={bankOnly} />}

        <div className={`tx-toolbar${filtersOpen ? " open" : ""}`}>
          <div className="tabs" role="tablist" aria-label="Visão">
            {tab("list", "Lista")}
            {!allMonths && tab("calendar", "Calendário")}
            {!allMonths && tab("categories", "Categorias")}
          </div>
          {/* on phones the search and the extra buttons hide behind this one */}
          <button type="button" className="btn secondary tools-toggle" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen}>
            Buscar e filtrar
          </button>
          <input className="tx-search tx-extra" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar descrição" aria-label="Buscar" />
          <button type="button" className="btn secondary more-filters" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen}>
            {filtersOpen ? "Ocultar filtros" : "Mais filtros"}
          </button>
          <button type="button" className="btn secondary tx-extra" onClick={() => open(null)}>
            Lançamento completo
          </button>
        </div>

        {filtersOpen && (
          <section className="card">
            <div className="filters">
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
                Situação
                <select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="">Todas</option>
                  <option value="pending">Pendentes (a pagar / a receber)</option>
                  <option value="paid">Pagas</option>
                </select>
              </label>
              <label className="inline">
                <input type="checkbox" checked={allMonths} onChange={(e) => setAllMonths(e.target.checked)} />
                <span>todos os meses</span>
              </label>
            </div>
          </section>
        )}

        {chip && (
          <div className="row">
            <button
              type="button"
              className="filter-chip"
              onClick={() => {
                setCategory(null);
                setDay(null);
              }}
            >
              {chip} ×
            </button>
          </div>
        )}

        {cardOnly && purchase && !oldList && (
          <p className="purchase-total" role="status">
            {chosen?.label}: <b className="num">{brl(spentIn(rows))}</b>
            <span className="muted"> · {rows.length} {rows.length === 1 ? "lançamento" : "lançamentos"}</span>
          </p>
        )}

        {oldList && <Skeleton blocks={[56, 56, 56, 56]} />}
        <div className="tx-body" hidden={oldList}>
          {view_ === "calendar" && <MonthCalendar month={month} rows={monthRows} selected={day} onSelect={setDay} />}
          <div className="tx-results">
            {list.data && rows.length === 0 && <p className="empty">Nenhum lançamento {allMonths ? "com esses filtros" : `em ${formatDate(`${month}-01`).slice(3)}`}.</p>}
            {rows.length > 0 && <TxList rows={rows} meta={meta} onOpen={open} />}
          </div>
        </div>
      </div>

      {formOpen && (
        <TransactionForm
          meta={meta}
          currentUserId={currentUserId}
          editing={editing}
          onClose={() => setFormOpen(false)}
          onSaved={saved}
          onDelete={editing ? () => void remove(editing) : undefined}
        />
      )}
    </div>
  );
}
