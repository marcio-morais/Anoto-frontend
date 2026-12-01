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

// Card statements glue "CITY BRA" to the merchant, the city cut at 13 characters. Only known cities are
// removed, so a name that merely ends in "bra" is left alone.
const CITIES = [
  "ARACAJU", "BARUERI", "BELEM", "BELO HORIZONTE", "BOA VISTA", "BRASILIA", "CAMPINAS", "CAMPO GRANDE", "CUIABA",
  "CURITIBA", "DUQUE DE CAXIAS", "FLORIANOPOLIS", "FORTALEZA", "GOIANIA", "GUARULHOS", "JOAO PESSOA", "MACAPA",
  "MACEIO", "MANAUS", "NATAL", "NITEROI", "NOVA IGUACU", "OSASCO", "PALMAS", "PORTO ALEGRE", "PORTO VELHO", "RECIFE",
  "RIBEIRAO PRETO", "RIO BRANCO", "RIO DE JANEIRO", "SALVADOR", "SANTO ANDRE", "SANTOS", "SAO BERNARDO DO CAMPO",
  "SAO GONCALO", "SAO LUIS", "SAO PAULO", "SOROCABA", "TERESINA", "UBERLANDIA", "VITORIA",
];
// longest first, each whole and as its 13-character cut
const CITY_TAIL = new RegExp(
  `\\s*(?:${[...new Set(CITIES.flatMap((c) => [c, c.slice(0, 13).trim()]))].sort((a, b) => b.length - a.length).join("|")})\\s*BRA$`,
  "i",
);
/** Payment middlemen put their mark before the merchant. */
const PREFIX = /^(?:IFD|DL|PG|PAG|MP|EC|SUMUP)\s*\*\s*/i;

/** The merchant's name without the statement's clutter; the original when nothing sensible would be left. */
export function cleanMerchant(description: string): string {
  const clean = description.replace(CITY_TAIL, "").replace(PREFIX, "").trim();
  return clean.length >= 2 ? clean : description;
}

/** The bank's text as shown: cleaned, and without the "03/10" the installment chip already says. */
export function bankName(tx: Pick<Tx, "description" | "installment">): string {
  let text = tx.description;
  if (tx.installment) {
    const [n, total] = tx.installment.split("/").map(Number);
    text = text.replace(new RegExp(`\\s*0?${n}/0?${total}$`), "") || text;
  }
  return cleanMerchant(text);
}

export const cleanDescription = (tx: Pick<Tx, "description" | "installment" | "nickname">) => tx.nickname || bankName(tx);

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
