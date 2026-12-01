import { bankTotals } from "../accountScope";
import { CategoryIcon, colorOf } from "../categoryLooks";
import { brl, monthLabel } from "../format";
import { categoryKey } from "../txView";
import type { CategoryLine, Meta, Summary } from "../types";

const monthName = (month: string) => monthLabel(month).split(" ")[0].toLowerCase();

interface Props {
  meta: Meta;
  /** oldest first; the last one is the chosen month */
  months: Summary[];
  onOpenCategory: (key: string) => void;
}

/** The Resumo of checking and savings accounts: what came in, what went out and where. */
export default function AccountSummary({ meta, months, onOpenCategory }: Props) {
  const now = months[months.length - 1];
  const { moneyIn, moneyOut, left } = bankTotals(now);
  const history = months.map((s) => ({ month: s.month, ...bankTotals(s) }));
  const historyMax = Math.max(1, ...history.flatMap((h) => [h.moneyIn, h.moneyOut]));
  const name = monthName(now.month);

  return (
    <>
      <div className="month-card summary-card account-totals">
        <span className="small">{name.charAt(0).toUpperCase() + name.slice(1)} na conta</span>
        <dl>
          <dt>Entradas</dt>
          <dd className="num">{brl(moneyIn)}</dd>
          <dt>Saídas</dt>
          <dd className="num">{brl(moneyOut)}</dd>
          <dt className="left">{left < 0 ? "Faltou" : "Sobrou"}</dt>
          <dd className="num left">{brl(Math.abs(left))}</dd>
        </dl>
      </div>

      <div className="summary-grid">
        <div className="summary-col">
          <Origin title="De onde veio" empty="Nada entrou neste mês." meta={meta} lines={now.incomeByCategory}
            transfers={{ label: "Transferências recebidas", total: now.transfersIn ?? 0 }} onOpen={onOpenCategory} />
        </div>
        <div className="summary-col">
          <Origin title="Para onde foi" empty="Nada saiu neste mês." meta={meta} lines={now.expenseByCategory}
            transfers={{ label: "Pagamento de fatura e transferências", total: now.transfersOut ?? 0 }} onOpen={onOpenCategory} />
        </div>
      </div>

      <section className="card history">
        <h3>Entradas e saídas, últimos {history.length} meses</h3>
        <ul className="bar-list">
          {history.map((h) => (
            <li key={h.month}>
              <span className="bar-month">{monthName(h.month).slice(0, 3)}</span>
              <span className="pair">
                {([["Entradas", h.moneyIn, "var(--pos)"], ["Saídas", h.moneyOut, "var(--neg)"]] as const).map(([label, value, color]) => (
                  <span key={label}>
                    <span className="sr-only">{label}</span>
                    <span className="track" aria-hidden="true">
                      <span style={{ width: `${(value / historyMax) * 100}%`, background: color }} />
                    </span>
                    <b className="num">{brl(value)}</b>
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
        <p className="small muted history-key">
          <span className="pos">■</span> Entradas <span className="neg">■</span> Saídas
        </p>
      </section>
    </>
  );
}

interface OriginProps {
  title: string;
  empty: string;
  meta: Meta;
  lines: CategoryLine[];
  transfers: { label: string; total: number };
  onOpen: (key: string) => void;
}

/** One bar per category, plus one for transfers, so the card adds up to the total above. */
function Origin({ title, empty, meta, lines, transfers, onOpen }: OriginProps) {
  const rows = [
    ...lines.map((l) => ({
      key: categoryKey(l.categoryId),
      label: l.category,
      total: l.total,
      look: meta.categories.find((c) => c.id === l.categoryId),
      // the list's "Sem categoria" filter holds money out only, so uncategorized income does not link there
      opens: l.categoryId !== null || l.items.every((i) => i.amount < 0),
    })),
    { key: "transfers", label: transfers.label, total: transfers.total, look: meta.categories.find((c) => c.type === "transfer"), opens: false },
  ]
    .filter((r) => r.total !== 0)
    .sort((a, b) => b.total - a.total);
  const max = Math.max(1, ...rows.map((r) => r.total));

  return (
    <section className="card top-categories">
      <h3>{title}</h3>
      {rows.length === 0 && <p className="empty">{empty}</p>}
      {rows.map((r) => {
        const content = (
          <>
            <CategoryIcon category={r.look} size={28} />
            <span className="cat-text">
              <span>
                <span>{r.label}</span>
                <b className="num">{brl(r.total)}</b>
              </span>
              <span className="track">
                <span style={{ width: `${(Math.max(0, r.total) / max) * 100}%`, background: colorOf(r.look?.color) }} />
              </span>
            </span>
          </>
        );
        return r.opens ? (
          <button key={r.key} type="button" className="cat-bar" onClick={() => onOpen(r.key)}>
            {content}
          </button>
        ) : (
          <div key={r.key} className="cat-bar">
            {content}
          </div>
        );
      })}
    </section>
  );
}
