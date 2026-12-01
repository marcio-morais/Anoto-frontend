import { scopeView, type AccountScope } from "../accountScope";
import { api } from "../api";
import { useState } from "react";
import { CategoryIcon, colorOf } from "../categoryLooks";
import { AccountFilter, accountsParam, ErrorBox, MonthPicker, Money, Skeleton } from "../components";
import { brl, currentMonth, monthLabel, shiftMonth } from "../format";
import { useLoad } from "../hooks";
import { categoryKey } from "../txView";
import type { CategoryLine, Meta, Suggestion, Summary as SummaryData } from "../types";
import AccountSummary from "./AccountSummary";

const MONTHS_AHEAD = 4;
const HISTORY = 4; // months shown for a bank account, the chosen one included
const TOP = 5;
const CHANGES = 3;

const monthName = (month: string) => monthLabel(month).split(" ")[0].toLowerCase();

/** Installments already registered for a month: what is spoken for before it starts. */
const committedOf = (s: SummaryData) =>
  s.expenseByCategory.flatMap((l) => l.items).reduce((sum, i) => (i.installment ? sum - i.amount : sum), 0);

/** Categories whose spending moved the most from one month to the other. */
function biggestChanges(now: CategoryLine[], before: CategoryLine[]) {
  const lines = new Map<string, { id: number | null; name: string; delta: number }>();
  for (const [list, sign] of [[now, 1], [before, -1]] as const) {
    for (const l of list) {
      const key = categoryKey(l.categoryId);
      const line = lines.get(key) ?? { id: l.categoryId, name: l.category, delta: 0 };
      line.delta += sign * l.total;
      lines.set(key, line);
    }
  }
  return [...lines.values()]
    .filter((l) => Math.abs(l.delta) >= 0.005)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, CHANGES);
}

interface Props {
  meta: Meta;
  accounts: number[];
  scope: AccountScope;
  onScope: (scope: AccountScope) => void;
  onOpenTransactions: (month: string, category: string | null) => void;
}

export default function Summary({ meta, accounts, scope, onScope, onOpenTransactions }: Props) {
  const [month, setMonth] = useState(currentMonth());
  const only = accountsParam(accounts);
  const load = (m: string) => api<SummaryData>(`/summary?month=${m}${only && `&accounts=${only}`}`);
  const { bankOnly } = scopeView(meta.accounts, scope);
  // the chosen month and either the ones before it (a bank account) or the one before and the installments ahead
  const view = useLoad(async () => {
    const offsets = bankOnly
      ? Array.from({ length: HISTORY }, (_, i) => -i)
      : [0, -1, ...Array.from({ length: MONTHS_AHEAD }, (_, i) => i + 1)];
    const answers = await Promise.all(offsets.map((d) => load(shiftMonth(month, d))));
    const [now, before, ...rest] = answers;
    return { only, bankOnly, now, before, ahead: bankOnly ? [] : rest, history: bankOnly ? [...answers].reverse() : [] };
  }, [month, only, bankOnly]);
  const pairs = useLoad(() => api<Suggestion[]>("/reconcile/suggestions"), [month]);
  const possibleDuplicates = pairs.data?.length ?? 0;

  const look = (id: number | null) => meta.categories.find((c) => c.id === id);
  const data = view.data;
  const now = data?.now;
  // numbers of another selection are not worth showing, not even dimmed
  const filtering = data !== null && (data.only !== only || data.bankOnly !== bankOnly) && !view.error;
  // who owes whom only makes sense over every account
  const settlement = only ? undefined : now?.settlement;
  const creditor = settlement?.balances.filter((b) => b.net > 0.005).sort((a, b) => b.net - a.net)[0];
  const debtor = settlement?.balances.filter((b) => b.net < -0.005).sort((a, b) => a.net - b.net)[0];

  const top = now?.expenseByCategory.filter((l) => l.total > 0).slice(0, TOP) ?? [];
  const topMax = Math.max(1, ...top.map((l) => l.total));
  const committed = data?.ahead.map((s) => ({ month: s.month, total: committedOf(s) })) ?? [];
  const committedMax = Math.max(1, ...committed.map((c) => c.total));
  const changes = data ? biggestChanges(data.now.expenseByCategory, data.before.expenseByCategory) : [];
  const difference = data ? data.now.expense - data.before.expense : 0;

  return (
    <div className="tx-page">
      <div className="tx-head">
        <h2 className="sr-only">Resumo</h2>
        <MonthPicker month={month} onChange={setMonth} />
      </div>
      <AccountFilter accounts={meta.accounts} scope={scope} onChange={onScope} />
      <ErrorBox message={view.error} />
      {((view.loading && !data) || filtering) && <Skeleton blocks={[130, 160, 150, 200]} />}
      {view.loading && data && !filtering && <p className="muted loading-note" role="status">Carregando…</p>}
      {data && now && !filtering && (
        <div className={`month-data${view.loading ? " stale" : ""}`}>
          {!data.bankOnly && (
          <div className="month-card summary-card">
            <span className="small">Gastos de {monthName(now.month)}</span>
            <b className="spent num">{brl(now.expense)}</b>
            <span className="small">
              {data.before.expense > 0
                ? `${difference > 0 ? "▲" : "▼"} ${brl(Math.abs(difference))} (${Math.round((Math.abs(difference) / data.before.expense) * 100)}%) em relação a ${monthName(data.before.month)}`
                : `sem comparação com ${monthName(data.before.month)}`}
              {now.month === currentMonth() && " · mês em andamento"}
            </span>
            <span className="small in-out">
              <span>Entradas {brl(now.income)}</span>
              <span>Saldo {brl(now.net)}</span>
            </span>
          </div>
          )}

          {possibleDuplicates > 0 && (
            <div className="alert warn">
              {possibleDuplicates} lançamento(s) manual(is) parecem repetir lançamentos do banco e estão contando em dobro.
              Resolva na aba Conciliação.
            </div>
          )}

          {data.bankOnly && <AccountSummary meta={meta} months={data.history} onOpenCategory={(key) => onOpenTransactions(month, key)} />}

          {/* two independent columns, so a short card never leaves a hole beside a tall one */}
          {!data.bankOnly && (
          <div className="summary-grid">
            <div className="summary-col">
              {committed.some((c) => c.total > 0) && (
              <section className="card committed">
                <h3>Já comprometido em parcelas</h3>
                <ul className="bar-list">
                  {committed.map((c) => (
                    <li key={c.month}>
                      <span className="bar-month">{monthName(c.month).slice(0, 3)}</span>
                      <span className="track">
                        <span style={{ width: `${(c.total / committedMax) * 100}%` }} />
                      </span>
                      <b className="num">{brl(c.total)}</b>
                    </li>
                  ))}
                </ul>
                <p className="small muted">Só o que já está registrado como parcela. Contas fixas não entram.</p>
              </section>
              )}

              <section className="card changes">
                <h3>O que mais mudou</h3>
                {changes.length === 0 && <p className="empty">Nada mudou em relação a {monthName(data.before.month)}.</p>}
                <ul className="bar-list">
                  {changes.map((c) => (
                    <li key={categoryKey(c.id)}>
                      <CategoryIcon category={look(c.id)} size={28} />
                      <span className="grow">{c.name}</span>
                      <b className={`num ${c.delta > 0 ? "neg" : "pos"}`}>
                        {c.delta > 0 ? "▲" : "▼"} {brl(Math.abs(c.delta))}
                      </b>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <div className="summary-col">
              <section className="card top-categories">
                <div className="card-head">
                  <h3>Maiores categorias</h3>
                  <button type="button" className="link" onClick={() => onOpenTransactions(month, null)}>
                    Ver todas
                  </button>
                </div>
                {top.length === 0 && <p className="empty">Nenhum gasto neste mês.</p>}
                {top.map((l) => (
                  <button key={categoryKey(l.categoryId)} type="button" className="cat-bar" onClick={() => onOpenTransactions(month, categoryKey(l.categoryId))}>
                    <CategoryIcon category={look(l.categoryId)} size={28} />
                    <span className="cat-text">
                      <span>
                        <span>{l.category}</span>
                        <b className="num">{brl(l.total)}</b>
                      </span>
                      <span className="track">
                        <span style={{ width: `${(l.total / topMax) * 100}%`, background: colorOf(look(l.categoryId)?.color) }} />
                      </span>
                    </span>
                  </button>
                ))}
              </section>
            </div>
          </div>
          )}

          {!data.bankOnly && settlement && settlement.sharedTotal > 0 && (
            <section className="card">
              <h3>Gastos compartilhados</h3>
              <p>
                Total compartilhado no mês: <strong>{brl(settlement.sharedTotal)}</strong>
              </p>
              {creditor && debtor ? (
                <div className="alert info">
                  {debtor.name} deve <strong>{brl(Math.min(creditor.net, -debtor.net))}</strong> para {creditor.name}.
                </div>
              ) : (
                <div className="alert info">Tudo certo, ninguém deve nada.</div>
              )}
              <div className="row">
                {settlement.balances.map((b) => (
                  <span key={b.userId} className="badge">
                    {b.name}: <Money value={b.net} />
                  </span>
                ))}
              </div>
            </section>
          )}

          {!data.bankOnly && now.transfers !== 0 && (
            <p className="muted small">
              Pagamentos de fatura e transferências ({brl(Math.abs(now.transfers))}) ficam fora dos totais para não contar duas
              vezes.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
