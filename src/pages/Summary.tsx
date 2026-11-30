import { Fragment, useState } from "react";
import { api } from "../api";
import { ErrorBox, MonthPicker, Money } from "../components";
import { brl, currentMonth, formatDate, monthLabel } from "../format";
import { CategoryIcon, colorOf } from "../categoryLooks";
import { useLoad } from "../hooks";
import type { CategoryLine, Meta, Suggestion, Summary as SummaryData } from "../types";

function CategoryTable({ title, lines, total, categories }: { title: string; lines: CategoryLine[]; total: number; categories: Meta["categories"] }) {
  const [open, setOpen] = useState<string | null>(null);
  if (lines.length === 0) {
    return (
      <section className="card">
        <h2>{title}</h2>
        <p className="empty">Nada neste mês.</p>
      </section>
    );
  }
  return (
    <section className="card">
      <div className="card-head">
        <h2>{title}</h2>
        <strong className="num">{brl(total)}</strong>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Categoria</th>
              <th className="num">Itens</th>
              <th className="num">Total</th>
              <th className="hide-sm" style={{ width: "22%" }}>% do total</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => {
              const key = `${line.categoryId ?? "none"}:${line.category}`;
              const isOpen = open === key;
              const pct = total > 0 ? (line.total / total) * 100 : 0;
              return (
                <Fragment key={key}>
                  <tr>
                    <td>
                      <button className="link" onClick={() => setOpen(isOpen ? null : key)}>
                        <span className="category-name">
                          <CategoryIcon category={categories.find((c) => c.id === line.categoryId)} size={24} />
                          {line.category}
                        </span>
                      </button>
                    </td>
                    <td className="num">{line.count}</td>
                    <td className="num">{brl(line.total)}</td>
                    <td className="hide-sm">
                      <div className="row">
                        <div className="bar" style={{ flex: 1 }}>
                          <span style={{ width: `${pct}%`, background: colorOf(categories.find((c) => c.id === line.categoryId)?.color) }} />
                        </div>
                        <span className="small muted num">{pct.toFixed(0)}%</span>
                      </div>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className="detail">
                      <td colSpan={4}>
                        <table className="cards detail-cards">
                          <thead>
                            <tr>
                              <th>Data</th>
                              <th>Descrição</th>
                              <th>Parcela</th>
                              <th className="num">Valor</th>
                            </tr>
                          </thead>
                          <tbody>
                            {line.items.map((item) => (
                              <tr key={item.id}>
                                <td>{formatDate(item.date)}</td>
                                <td>{item.description}</td>
                                <td data-label={item.installment ? "Parcela" : undefined}>{item.installment ?? ""}</td>
                                <td className="num">{brl(Math.abs(item.amount))}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function Summary({ meta }: { meta: Meta }) {
  const [month, setMonth] = useState(currentMonth());
  const { data, error, loading } = useLoad(() => api<SummaryData>(`/summary?month=${month}`), [month]);
  const pairs = useLoad(() => api<Suggestion[]>("/reconcile/suggestions"), [month]);
  const possibleDuplicates = pairs.data?.length ?? 0;

  const settlement = data?.settlement;
  const creditor = settlement?.balances.filter((b) => b.net > 0.005).sort((a, b) => b.net - a.net)[0];
  const debtor = settlement?.balances.filter((b) => b.net < -0.005).sort((a, b) => a.net - b.net)[0];

  return (
    <>
      <div className="card-head">
        <h2>{monthLabel(month)}</h2>
        <MonthPicker month={month} onChange={setMonth} />
      </div>
      <ErrorBox message={error} />
      {loading && <p className="muted" role="status">Carregando…</p>}
      {data && (
        <div className={`month-data${loading ? " stale" : ""}`}>
          <div className="hero only-mobile">
            <div>
              <div className="lbl">Saldo do mês</div>
              <div className="big num">{brl(data.net)}</div>
            </div>
            <div className="two">
              <div>
                <span className="lbl">Entradas</span>
                <b className="num">{brl(data.income)}</b>
              </div>
              <div>
                <span className="lbl">Saídas</span>
                <b className="num">{brl(data.expense)}</b>
              </div>
            </div>
          </div>
          <div className="grid-3 only-desktop">
            <div className="stat">
              <div className="label">Entradas</div>
              <div className="value pos">{brl(data.income)}</div>
            </div>
            <div className="stat">
              <div className="label">Saídas</div>
              <div className="value neg">{brl(data.expense)}</div>
            </div>
            <div className="stat">
              <div className="label">Saldo do mês</div>
              <div className={`value ${data.net < 0 ? "neg" : "pos"}`}>{brl(data.net)}</div>
            </div>
          </div>
          {possibleDuplicates > 0 && (
            <div className="alert warn">
              {possibleDuplicates} lançamento(s) manual(is) parecem repetir lançamentos do banco e estão contando em dobro.
              Resolva na aba Conciliação.
            </div>
          )}
          {data.transfers !== 0 && (
            <p className="muted small">
              Pagamentos de fatura e transferências ({brl(Math.abs(data.transfers))}) ficam fora dos totais para não contar
              duas vezes.
            </p>
          )}

          {settlement && settlement.sharedTotal > 0 && (
            <section className="card">
              <h2>Gastos compartilhados</h2>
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

          <CategoryTable title="Despesas por categoria" lines={data.expenseByCategory} total={data.expense} categories={meta.categories} />
          <CategoryTable title="Receitas" lines={data.incomeByCategory} total={data.income} categories={meta.categories} />
          {meta.categories.length === 0 && <p className="muted">Nenhuma categoria cadastrada.</p>}
        </div>
      )}
    </>
  );
}
