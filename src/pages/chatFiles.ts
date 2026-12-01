// Builds the downloads offered under a chat answer. Everything happens on the device, from the rows the API
// sent: the model writes none of it.
import type { ChatFile } from "../types";

const money = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const brDate = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

export const fileTotal = (file: ChatFile) => Math.round(file.rows.reduce((sum, r) => sum + r.amount, 0) * 100) / 100;

export function fileName(title: string, extension: "xlsx" | "txt" | "pdf" | "png") {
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

// ---- PDF -------------------------------------------------------------------------------------------
// A small writer for one table, so the app needs no PDF library: A4, the built-in Helvetica, WinAnsi.

const PAGE = { width: 595, height: 842 };
const ROWS_PER_PAGE = 44;
const ROW_HEIGHT = 16;
const COLUMN = { date: 40, description: 104, category: 358, installment: 467, amountRight: 555 };

/** Characters outside Latin-1 that WinAnsi still has. Anything else becomes "?". */
const WIN_ANSI: Record<string, number> = { "€": 0x80, "…": 0x85, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "–": 0x96, "—": 0x97 };

const winAnsi = (text: string) =>
  Array.from(text, (c) => {
    const code = c.codePointAt(0)!;
    if (WIN_ANSI[c]) return String.fromCharCode(WIN_ANSI[c]);
    return code >= 32 && code <= 255 ? c : "?";
  }).join("");

/** Approximate Helvetica widths in thousandths of the font size: enough to align amounts and cut text. */
const widthOf = (c: string) => {
  if (/[0-9$]/.test(c)) return 556;
  if (/[ .,:;!/\\\u00a0]/.test(c)) return 278;
  if (/[-()]/.test(c)) return 333;
  if (/[ijl|'’]/.test(c)) return 240;
  if (/[MWmw%]/.test(c)) return 870;
  if (/[A-ZÀ-Þ]/.test(c)) return 690;
  return 540;
};
const textWidth = (text: string, size: number) => (Array.from(text).reduce((sum, c) => sum + widthOf(c), 0) * size) / 1000;

function fit(text: string, size: number, room: number) {
  if (textWidth(text, size) <= room) return text;
  let cut = text;
  while (cut && textWidth(`${cut}…`, size) > room) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

const draw = (text: string, x: number, y: number, size = 9, bold = false) =>
  `BT /F${bold ? 2 : 1} ${size} Tf ${x.toFixed(2)} ${y} Td (${winAnsi(text).replace(/[\\()]/g, "\\$&")}) Tj ET`;
const drawRight = (text: string, right: number, y: number, bold = false) => draw(text, right - textWidth(text, 9), y, 9, bold);
const rule = (y: number) => `0.8 G 0.5 w 40 ${y} m 555 ${y} l S 0 G`;

function pageContent(file: ChatFile, page: number, pages: number) {
  const rows = file.rows.slice(page * ROWS_PER_PAGE, (page + 1) * ROWS_PER_PAGE);
  const out = [
    draw(fit(file.title, 14, 515), 40, 800, 14, true),
    draw(`${file.rows.length} ${file.rows.length === 1 ? "lançamento" : "lançamentos"} · Anotô`, 40, 782),
    draw("Data", COLUMN.date, 760, 9, true),
    draw("Descrição", COLUMN.description, 760, 9, true),
    draw("Categoria", COLUMN.category, 760, 9, true),
    draw("Parc.", COLUMN.installment, 760, 9, true),
    drawRight("Valor", COLUMN.amountRight, 760, true),
    rule(754),
  ];
  rows.forEach((r, i) => {
    const y = 742 - i * ROW_HEIGHT;
    out.push(
      draw(brDate(r.date), COLUMN.date, y),
      draw(fit(r.description, 9, COLUMN.category - COLUMN.description - 8), COLUMN.description, y),
      draw(fit(r.category, 9, COLUMN.installment - COLUMN.category - 8), COLUMN.category, y),
      draw(r.installment ?? "", COLUMN.installment, y),
      drawRight(money(r.amount), COLUMN.amountRight, y),
    );
  });
  if (page === pages - 1) {
    const y = 742 - rows.length * ROW_HEIGHT;
    out.push(rule(y + 12), draw("Total", COLUMN.installment, y, 9, true), drawRight(money(fileTotal(file)), COLUMN.amountRight, y, true));
  }
  out.push(draw(`${page + 1} de ${pages}`, 520, 22, 8));
  return out.join("\n");
}

export function toPdf(file: ChatFile): Uint8Array<ArrayBuffer> {
  const pages = Math.max(1, Math.ceil(file.rows.length / ROWS_PER_PAGE));
  const font = (name: string) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;
  // objects 1 to 4 are fixed; each page then takes two: itself and its content
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${Array.from({ length: pages }, (_, i) => `${5 + i * 2} 0 R`).join(" ")}] /Count ${pages} >>`,
    font("Helvetica"),
    font("Helvetica-Bold"),
  ];
  for (let i = 0; i < pages; i++) {
    const content = pageContent(file, i, pages);
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.width} ${PAGE.height}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`,
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    );
  }

  // every character is one byte, so string positions are the byte offsets the cross-reference needs
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((body, i) => {
    const at = pdf.length;
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((at) => `${String(at).padStart(10, "0")} 00000 n \n`).join("")}`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Uint8Array.from(pdf, (c) => c.charCodeAt(0));
}

// ---- Image -----------------------------------------------------------------------------------------

const MAX_BARS = 6;
const cents = (n: number) => Math.round(n * 100) / 100;

/** What the summary image shows: the split that says most about these entries. */
export function chartData(file: ChatFile) {
  const sumBy = (key: (r: ChatFile["rows"][number]) => string) => {
    const totals = new Map<string, number>();
    for (const r of file.rows) totals.set(key(r), (totals.get(key(r)) ?? 0) + r.amount);
    return [...totals].map(([label, value]) => ({ label, value: cents(value) }));
  };
  const categories = new Set(file.rows.map((r) => r.category));
  const months = new Set(file.rows.map((r) => r.date.slice(0, 7)));

  if (categories.size === 1 && months.size > 1) {
    const names = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
    const bars = sumBy((r) => r.date.slice(0, 7))
      .sort((a, b) => a.label.localeCompare(b.label))
      .slice(-MAX_BARS)
      .map((b) => ({ ...b, label: `${names[Number(b.label.slice(5)) - 1]} ${b.label.slice(0, 4)}` }));
    return { heading: "Por mês", bars };
  }

  const byCategory = categories.size > 1;
  const all = sumBy((r) => (byCategory ? r.category : r.description))
    .filter((b) => b.value !== 0)
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  const rest = cents(all.slice(MAX_BARS).reduce((sum, b) => sum + b.value, 0));
  const bars = rest ? [...all.slice(0, MAX_BARS), { label: "Outros", value: rest }] : all.slice(0, MAX_BARS);
  return { heading: byCategory ? "Por categoria" : "Maiores", bars };
}
