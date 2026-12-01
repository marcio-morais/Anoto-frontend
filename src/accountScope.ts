import type { Account, AccountKind, Summary, Tx } from "./types";

/** What Resumo and Lançamentos show: a connection (or manual account) and a type of account. "" is "all". */
export interface AccountScope {
  source: string;
  kind: AccountKind | "";
}

export const ALL_ACCOUNTS: AccountScope = { source: "", kind: "" };

const KIND_ORDER: AccountKind[] = ["checking", "savings", "credit", "cash", "other"];

/** Pluggy accounts group by connection; any other account stands on its own. */
const sourceOf = (a: Account) => a.connectionId ?? `account:${a.id}`;

/**
 * The choices to offer and the account ids the scope stands for (empty means every account).
 * Parts of the scope that no longer exist are dropped, so it never filters down to nothing.
 */
export function scopeView(accounts: Account[], scope: AccountScope) {
  const usable = accounts.filter((a) => a.syncEnabled !== false);

  const byKey = new Map<string, { key: string; label: string; connected: boolean }>();
  for (const a of usable) {
    byKey.set(sourceOf(a), { key: sourceOf(a), label: (a.connection ?? a.name).trim(), connected: Boolean(a.connectionId) });
  }
  const sources = [...byKey.values()].sort((a, b) => Number(b.connected) - Number(a.connected) || a.label.localeCompare(b.label, "pt-BR"));

  const source = byKey.has(scope.source) ? scope.source : "";
  const inSource = usable.filter((a) => !source || sourceOf(a) === source);
  const kinds = KIND_ORDER.filter((k) => inSource.some((a) => a.kind === k));
  // with a single type there is nothing to choose (and no chips to undo it with)
  const kind: AccountKind | "" = scope.kind && kinds.length > 1 && kinds.includes(scope.kind) ? scope.kind : "";
  const ids = source || kind ? inSource.filter((a) => !kind || a.kind === kind).map((a) => a.id).sort((a, b) => a - b) : [];

  const chosen = inSource.filter((a) => !kind || a.kind === kind);
  // checking and savings only: what matters there is money in and out, not card bills ahead
  const bankOnly = chosen.length > 0 && chosen.every((a) => a.kind === "checking" || a.kind === "savings");

  // credit cards only: purchases, at once or in installments, instead of money in and out
  const cardOnly = chosen.length > 0 && chosen.every((a) => a.kind === "credit");

  return { sources, kinds, source, kind, ids, bankOnly, cardOnly };
}

/** "single" is paid at once. Bill payments and transfers are not purchases. */
export type Purchase = "" | "single" | "installments";

export function byPurchase<T extends Pick<Tx, "installment" | "categoryType">>(rows: T[], purchase: Purchase): T[] {
  if (!purchase) return rows;
  return rows.filter((t) => t.categoryType !== "transfer" && Boolean(t.installment) === (purchase === "installments"));
}

const cents = (n: number) => Math.round(n * 100) / 100;

/** A bank account's month: everything that came in and went out, card bill payments included. */
export function bankTotals(s: Pick<Summary, "income" | "expense" | "transfersIn" | "transfersOut">) {
  const moneyIn = cents(s.income + (s.transfersIn ?? 0));
  const moneyOut = cents(s.expense + (s.transfersOut ?? 0));
  return { moneyIn, moneyOut, left: cents(moneyIn - moneyOut) };
}

/** What the listed purchases add up to. A manual entry reconciled with the bank's does not count twice. */
export const spentIn = (rows: Pick<Tx, "amount" | "matchedTransactionId">[]) =>
  cents(rows.reduce((sum, t) => (t.matchedTransactionId ? sum : sum - t.amount), 0));
