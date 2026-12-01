// Builds the downloads offered under a chat answer. Everything happens on the device, from the rows the API
// sent: the model writes none of it.
import type { ChatFile } from "../types";

const money = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const brDate = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

export const fileTotal = (file: ChatFile) => Math.round(file.rows.reduce((sum, r) => sum + r.amount, 0) * 100) / 100;

export function fileName(title: string, extension: "xlsx" | "txt") {
  const slug = title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return `anoto-${slug || "lancamentos"}.${extension}`;
}

/** One entry per line. The BOM and CRLF keep accents and lines right in Windows editors. */
export function toTxt(file: ChatFile) {
  const lines = file.rows.map((r) =>
    [brDate(r.date), money(r.amount), r.description, r.category, r.account, r.installment && `parcela ${r.installment}`]
      .filter(Boolean)
      .join(" | "),
  );
  const count = `${file.rows.length} ${file.rows.length === 1 ? "lançamento" : "lançamentos"}`;
  return "﻿" + [file.title, "", ...lines, "", `Total (${count}): ${money(fileTotal(file))}`, ""].join("\r\n");
}

export const COLUMNS = [{ width: 12 }, { width: 44 }, { width: 24 }, { width: 18 }, { width: 9 }, { width: 14 }];

/** Cells for write-excel-file. Text is typed as text, so a description is never taken for a formula. */
export function sheetData(file: ChatFile) {
  const text = (value: string, bold = false) => ({ type: String, value, ...(bold && { fontWeight: "bold" as const }) });
  const amount = (value: number, bold = false) => ({ type: Number, value, format: "#,##0.00", ...(bold && { fontWeight: "bold" as const }) });
  return [
    ["Data", "Descrição", "Categoria", "Conta", "Parcela", "Valor"].map((v) => text(v, true)),
    ...file.rows.map((r) => [
      { type: Date, value: new Date(`${r.date}T00:00:00Z`), format: "dd/mm/yyyy" },
      text(r.description),
      text(r.category),
      text(r.account ?? ""),
      text(r.installment ?? ""),
      amount(r.amount),
    ]),
    [text(""), text(""), text(""), text(""), text("Total", true), amount(fileTotal(file), true)],
  ];
}
