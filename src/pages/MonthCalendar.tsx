import { brl } from "../format";
import { spendOf } from "../txView";
import type { Tx } from "../types";

const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

interface Props {
  month: string; // yyyy-mm
  rows: Tx[];
  selected: number | null;
  onSelect: (day: number | null) => void;
}

export default function MonthCalendar({ month, rows, selected, onSelect }: Props) {
  const [year, number] = month.split("-").map(Number);
  const days = new Date(year, number, 0).getDate();
  const offset = new Date(year, number - 1, 1).getDay();
  const spent = new Map<number, number>();
  for (const tx of rows) {
    const day = Number(tx.date.slice(8, 10));
    spent.set(day, (spent.get(day) ?? 0) + spendOf(tx));
  }
  const max = Math.max(1, ...spent.values());

  return (
    <div className="calendar card">
      {WEEKDAYS.map((w) => (
        <span key={w} className="weekday">
          {w}
        </span>
      ))}
      {Array.from({ length: offset }, (_, i) => (
        <span key={`blank-${i}`} />
      ))}
      {Array.from({ length: days }, (_, i) => {
        const day = i + 1;
        const value = spent.get(day) ?? 0;
        return (
          <button
            key={day}
            type="button"
            className="day"
            aria-pressed={selected === day}
            aria-label={`Dia ${day}, ${value > 0 ? `gastos ${brl(value)}` : "sem gastos"}`}
            // heavier days get a stronger tint
            style={value > 0 ? { background: `color-mix(in srgb, var(--neg) ${8 + Math.round((value / max) * 22)}%, var(--surface))` } : undefined}
            onClick={() => onSelect(selected === day ? null : day)}
          >
            <b>{day}</b>
            <span>{value > 0 ? Math.round(value).toLocaleString("pt-BR") : ""}</span>
          </button>
        );
      })}
    </div>
  );
}
