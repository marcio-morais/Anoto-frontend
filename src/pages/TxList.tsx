import { CategoryIcon } from "../categoryLooks";
import { Money } from "../components";
import { brl, dayLabel } from "../format";
import { bankName, byDay, cleanDescription } from "../txView";
import type { Meta, Tx } from "../types";

export default function TxList({ rows, meta, onOpen }: { rows: Tx[]; meta: Meta; onOpen: (tx: Tx) => void }) {
  // with one account or one person, repeating it on every row says nothing
  const showAccount = new Set(rows.map((t) => t.accountName).filter(Boolean)).size > 1;
  const showPerson = new Set(rows.map((t) => t.paidByName).filter(Boolean)).size > 1;

  return (
    <div className="tx-list">
      {byDay(rows).map((day) => (
        <section key={day.date}>
          <div className="day-head">
            <span>{dayLabel(day.date)}</span>
            {day.spent !== 0 && <span className="day-total">{brl(-day.spent)}</span>}
          </div>
          {day.rows.map((tx) => {
            // "pending" from the bank is the normal state of card purchases: only flag what was typed by hand
            const due = tx.status === "pending" && tx.source === "manual" ? (tx.amount < 0 ? "a pagar" : "a receber") : null;
            return (
              <button key={tx.id} className={`tx-row${tx.matchedTransactionId ? " dim" : ""}`} onClick={() => onOpen(tx)}>
                <CategoryIcon category={meta.categories.find((c) => c.id === tx.categoryId)} size={36} />
                <span className="tx-main">
                  <span className="tx-desc">{cleanDescription(tx)}</span>
                  <span className="tx-sub">
                    {[tx.categoryName ?? "Sem categoria", tx.nickname && bankName(tx), showAccount && tx.accountName, showPerson && tx.paidByName]
                      .filter(Boolean)
                      .join(" · ")}
                    {tx.installment && <span className="badge">{tx.installment.replace("/", " de ")}</span>}
                    {tx.isShared && <span className="badge">compartilhado</span>}
                    {due && <span className="badge warn">{due}</span>}
                    {tx.matchedTransactionId && <span className="badge ok">conciliado (não conta)</span>}
                  </span>
                </span>
                <Money value={tx.amount} />
              </button>
            );
          })}
        </section>
      ))}
    </div>
  );
}
