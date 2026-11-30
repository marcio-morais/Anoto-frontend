import { useEffect, useState, type ReactNode } from "react";
import { brl, monthLabel } from "./format";

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-label={title}>
        <div className="card-head">
          <h2>{title}</h2>
          <button className="btn secondary small" onClick={onClose}>
            Fechar
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** A card that starts closed on phones and opens on tap; on larger screens it is always open. */
export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section className={`card collapsible${open ? " open" : ""}`}>
      <div className="card-head">
        <h3>
          <button type="button" className="section-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {title}
          </button>
        </h3>
        {action}
      </div>
      <div className="section-body">{children}</div>
    </section>
  );
}

export function Money({ value, signed = true }: { value: number; signed?: boolean }) {
  const cls = signed ? (value < 0 ? "neg" : value > 0 ? "pos" : "") : "";
  return <span className={`num ${cls}`}>{brl(value)}</span>;
}

export function ErrorBox({ message }: { message: string | null }) {
  return message ? <div className="alert error">{message}</div> : null;
}

export function MonthPicker({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  return (
    <div className="row month-picker">
      <button className="btn secondary small" onClick={() => onChange(shift(month, -1))} aria-label="Mês anterior">
        ←
      </button>
      {/* on phones the app draws the field and the real input sits invisible on top, to open the system picker */}
      <span className="month-field">
        <span className="month-text" aria-hidden="true">
          {monthLabel(month)}
        </span>
        <input type="month" aria-label="Mês e ano" value={month} onChange={(e) => e.target.value && onChange(e.target.value)} />
      </span>
      <button className="btn secondary small" onClick={() => onChange(shift(month, 1))} aria-label="Próximo mês">
        →
      </button>
    </div>
  );
}

function shift(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
