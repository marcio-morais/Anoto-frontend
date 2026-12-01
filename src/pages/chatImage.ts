// The summary picture of a list: title, total and bars, drawn on a canvas. Light colours always, since it is
// made to be sent to someone.
import { brl } from "../format";
import type { ChatFile } from "../types";
import { chartData, fileTotal } from "./chatFiles";

const WIDTH = 1080;
const MARGIN = 64;
const HEADER = 300;
const BAR_ROW = 108;
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const COLORS = { bg: "#ffffff", head: "#6b3fa0", headText: "#ffffff", text: "#1f1a2b", muted: "#6c6578", track: "#efe9f7", out: "#6b3fa0", in: "#2f7d4f" };

function fit(ctx: CanvasRenderingContext2D, text: string, room: number) {
  if (ctx.measureText(text).width <= room) return text;
  let cut = text;
  while (cut && ctx.measureText(`${cut}…`).width > room) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

export function toImage(file: ChatFile): Promise<Blob> {
  const { heading, bars } = chartData(file);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEADER + 120 + bars.length * BAR_ROW + 90;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("no canvas"));

  const text = (value: string, x: number, y: number, size: number, color: string, weight = 400, align: CanvasTextAlign = "left") => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  };
  const box = (x: number, y: number, width: number, height: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  };

  box(0, 0, WIDTH, canvas.height, COLORS.bg);
  box(0, 0, WIDTH, HEADER, COLORS.head);
  ctx.font = `600 40px ${FONT}`;
  text(fit(ctx, file.title, WIDTH - MARGIN * 2), MARGIN, 90, 40, COLORS.headText, 600);
  text(brl(fileTotal(file)), MARGIN, 200, 96, COLORS.headText, 700);
  text(`${file.rows.length} ${file.rows.length === 1 ? "lançamento" : "lançamentos"}`, MARGIN, 255, 32, COLORS.headText);

  text(heading, MARGIN, HEADER + 76, 36, COLORS.text, 600);
  const max = Math.max(1, ...bars.map((b) => Math.abs(b.value)));
  bars.forEach((bar, i) => {
    const y = HEADER + 120 + i * BAR_ROW;
    const value = brl(bar.value);
    ctx.font = `600 32px ${FONT}`;
    const valueWidth = ctx.measureText(value).width;
    text(value, WIDTH - MARGIN, y + 34, 32, bar.value > 0 ? COLORS.in : COLORS.text, 600, "right");
    ctx.font = `400 32px ${FONT}`;
    text(fit(ctx, bar.label, WIDTH - MARGIN * 2 - valueWidth - 32), MARGIN, y + 34, 32, COLORS.text);
    box(MARGIN, y + 54, WIDTH - MARGIN * 2, 18, COLORS.track);
    box(MARGIN, y + 54, ((WIDTH - MARGIN * 2) * Math.abs(bar.value)) / max, 18, bar.value > 0 ? COLORS.in : COLORS.out);
  });
  text("Anotô", WIDTH - MARGIN, canvas.height - 40, 28, COLORS.muted, 600, "right");

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no image"))), "image/png"));
}
