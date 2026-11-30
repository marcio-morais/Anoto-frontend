/** Display rules for the Lançamentos screen. Totals follow the same rules as the API summary. */
import type { Tx } from "./types";

/** What the row adds to the month's spending: refunds subtract; transfers and reconciled manual rows add nothing. */
export function spendOf(tx: Tx): number {
  if (tx.matchedTransactionId || tx.categoryType === "transfer") return 0;
  const isExpense = tx.categoryType === "expense" || (tx.categoryType === null && tx.amount < 0);
  return isExpense ? -tx.amount : 0;
}

/** "none" stands for entries without a category. */
export const categoryKey = (id: number | null) => (id === null ? "none" : String(id));

/** Banks often end the description with "03/10"; the installment chip already says it. */
export function cleanDescription(tx: Tx): string {
  if (!tx.installment) return tx.description;
  const [n, total] = tx.installment.split("/").map(Number);
  const tail = new RegExp(`\\s*0?${n}/0?${total}$`);
  return tx.description.replace(tail, "") || tx.description;
}

export interface DayGroup {
  date: string;
  spent: number;
  rows: Tx[];
}

/** Rows grouped by day, in the order the API returned them (newest first). */
export function byDay(rows: Tx[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const tx of rows) {
    let group = groups[groups.length - 1];
    if (!group || group.date !== tx.date) {
      group = { date: tx.date, spent: 0, rows: [] };
      groups.push(group);
    }
    group.rows.push(tx);
    group.spent += spendOf(tx);
  }
  return groups;
}
