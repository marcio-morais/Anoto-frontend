const brlFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const brl = (value: number) => brlFormatter.format(value);

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

export function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  const label = new Date(y, m - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/** "1.234,56" | "1234.56" | "12,5" -> number (NaN when invalid). */
export function parseAmount(input: string): number {
  let s = input.trim().replace(/R\$|\s/g, "");
  if (!s) return NaN;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

export const SOURCE_LABEL: Record<string, string> = {
  manual: "Manual",
  csv: "CSV",
  ofx: "OFX",
  pluggy: "Pluggy",
};

export const KIND_LABEL: Record<string, string> = {
  checking: "Conta corrente",
  credit: "Cartão de crédito",
  cash: "Dinheiro",
  other: "Outra",
};

export const TYPE_LABEL: Record<string, string> = {
  expense: "Despesa",
  income: "Receita",
  transfer: "Transferência (fora do resumo)",
};

/** Stable chart color for a category (one of --c1..--c6 from styles.css). */
export const categoryColor = (id: number | null | undefined): string => `var(--c${((id ?? 0) % 6) + 1})`;

/** "sex., 16 de out." for day headers. */
export function dayLabel(iso: string): string {
  return new Date(iso.slice(0, 10) + "T00:00:00").toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" });
}
