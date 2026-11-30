import { CategoryIcon, colorOf } from "../categoryLooks";
import { brl, monthLabel } from "../format";
import { categoryKey } from "../txView";
import type { Meta, Summary } from "../types";

interface Props {
  summary: Summary;
  meta: Meta;
  selected: string | null;
  onSelect: (key: string) => void;
}

/** The month's total and one bar per expense category; tapping a bar filters the list. */
export default function MonthSummary({ summary, meta, selected, onSelect }: Props) {
  const lines = summary.expenseByCategory.filter((l) => l.total > 0);
  const max = Math.max(1, ...lines.map((l) => l.total));
  const look = (id: number | null) => meta.categories.find((c) => c.id === id);

  return (
    <div className="tx-summary">
      <div className="month-card">
        <span className="small">Gastos de {monthLabel(summary.month).split(" ")[0].toLowerCase()}</span>
        <b className="spent num">{brl(summary.expense)}</b>
        <span className="small in-out">
          <span>Entradas {brl(summary.income)}</span>
          <span>Saldo {brl(summary.net)}</span>
        </span>
        <div className="share" aria-hidden="true">
          {lines.map((l) => (
            <span key={categoryKey(l.categoryId)} style={{ flexGrow: l.total, background: colorOf(look(l.categoryId)?.color) }} />
          ))}
        </div>
      </div>
      <div className="cat-bars card">
        {lines.length === 0 && <p className="empty">Nenhum gasto neste mês.</p>}
        {lines.map((l) => {
          const key = categoryKey(l.categoryId);
          return (
            <button key={key} type="button" className="cat-bar" aria-pressed={selected === key} onClick={() => onSelect(key)}>
              <CategoryIcon category={look(l.categoryId)} size={28} />
              <span className="cat-text">
                <span>
                  <span>{l.category}</span>
                  <b className="num">{brl(l.total)}</b>
                </span>
                <span className="track">
                  <span style={{ width: `${(l.total / max) * 100}%`, background: colorOf(look(l.categoryId)?.color) }} />
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
