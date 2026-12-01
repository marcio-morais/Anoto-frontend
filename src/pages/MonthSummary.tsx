import { bankTotals } from "../accountScope";
import { CategoryIcon, colorOf } from "../categoryLooks";
import { brl, monthLabel } from "../format";
import { categoryKey } from "../txView";
import type { Meta, Summary } from "../types";

interface Props {
  summary: Summary;
  meta: Meta;
  selected: string | null;
  onSelect: (key: string) => void;
  /** checking and savings only: card bill payments and transfers count as money out and in */
  bankOnly?: boolean;
}

/** The month's total and one bar per expense category; tapping a bar filters the list. */
export default function MonthSummary({ summary, meta, selected, onSelect, bankOnly }: Props) {
  const lines = summary.expenseByCategory.filter((l) => l.total > 0);
  const max = Math.max(1, ...lines.map((l) => l.total));
  const look = (id: number | null) => meta.categories.find((c) => c.id === id);
  const bank = bankOnly ? bankTotals(summary) : null;
  const name = monthLabel(summary.month).split(" ")[0].toLowerCase();

  return (
    <div className="tx-summary">
      <div className="month-card">
        <span className="small">{bank ? "Saídas" : "Gastos"} de {name}</span>
        <b className="spent num">{brl(bank ? bank.moneyOut : summary.expense)}</b>
        <span className="small in-out">
          <span>Entradas {brl(bank ? bank.moneyIn : summary.income)}</span>
          <span>
            {bank ? (bank.left < 0 ? "Faltou" : "Sobrou") : "Saldo"} {brl(bank ? Math.abs(bank.left) : summary.net)}
          </span>
        </span>
        {bank && (summary.transfersOut ?? 0) > 0 && (
          <span className="small">inclui {brl(summary.transfersOut ?? 0)} de fatura e transferências</span>
        )}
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
