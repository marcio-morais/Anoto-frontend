import { useEffect, useRef, useState, type ReactNode } from "react";
import { scopeView, type AccountScope } from "./accountScope";
import { brl, monthLabel } from "./format";
import type { Account, AccountKind } from "./types";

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

const KIND_CHIP: Record<AccountKind, string> = { checking: "Conta corrente", savings: "Poupança", credit: "Cartão", cash: "Dinheiro", other: "Outras" };

/** `?accounts=` for the API; no selection means every account. */
export const accountsParam = (ids: number[]) => (ids.length ? ids.join(",") : "");

/** One line of the filter: a label and chips of which exactly one is pressed. */
export function ChipRow<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="chip-row" role="group" aria-label={label}>
      <span className="chip-label" aria-hidden="true">{label}</span>
      <div className="chips">
        {options.map((o) => (
          <button key={o.value} type="button" className="account-chip" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

interface FilterProps {
  accounts: Account[];
  scope: AccountScope;
  onChange: (s: AccountScope) => void;
  /** extra rows of one screen, and what they have chosen (shown while collapsed) */
  children?: ReactNode;
  note?: string;
}

/** Which accounts the Resumo and Lançamentos show: connection, then type. On phones it opens from one button. */
export function AccountFilter({ accounts, scope, onChange, children, note }: FilterProps) {
  const [open, setOpen] = useState(false);
  const view = scopeView(accounts, scope);
  const chosen = [view.sources.find((s) => s.key === view.source)?.label, view.kind && KIND_CHIP[view.kind], note].filter(Boolean).join(" · ");
  const pickSource = (source: string) => {
    // keep the type only if the new source has it, so it does not come back later by surprise
    const next = { source, kind: view.kind };
    onChange({ source, kind: scopeView(accounts, next).kind });
  };

  if (view.sources.length < 2 && view.kinds.length < 2 && !children) return null;

  return (
    <div className={`account-filter${open ? " open" : ""}`}>
      <button type="button" className="btn secondary account-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        Contas: {chosen || "todas"} {open ? "▴" : "▾"}
      </button>
      {view.sources.length > 1 && (
        <ChipRow label="Conexão" value={view.source} onChange={pickSource}
          options={[{ value: "", label: "Todas" }, ...view.sources.map((s) => ({ value: s.key, label: s.label }))]} />
      )}
      {view.kinds.length > 1 && (
        <ChipRow<AccountKind | ""> label="Tipo" value={view.kind} onChange={(kind) => onChange({ source: view.source, kind })}
          options={[{ value: "", label: "Tudo" }, ...view.kinds.map((k) => ({ value: k, label: KIND_CHIP[k] }))]} />
      )}
      {children}
    </div>
  );
}

export function Money({ value, signed = true }: { value: number; signed?: boolean }) {
  const cls = signed ? (value < 0 ? "neg" : value > 0 ? "pos" : "") : "";
  return <span className={`num ${cls}`}>{brl(value)}</span>;
}

export function ErrorBox({ message }: { message: string | null }) {
  return message ? <div className="alert error">{message}</div> : null;
}

/** Grey blocks where content is on its way. `blocks` are heights in px, roughly those of what will appear. */
export function Skeleton({ blocks }: { blocks: number[] }) {
  return (
    <div className="skeleton-group" role="status">
      <span className="sr-only">Carregando…</span>
      {blocks.map((height, i) => (
        <div key={i} className="skeleton" style={{ height }} aria-hidden="true" />
      ))}
    </div>
  );
}

const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString("pt-BR", { month: "long" }));

/** Arrows for the neighbouring months, and a grid to jump to any month of any year. */
export function MonthPicker({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(Number(month.slice(0, 4)));
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", outside);
    window.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", outside);
      window.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div className="month-picker" ref={box}>
      <button type="button" className="btn secondary" onClick={() => onChange(shift(month, -1))} aria-label="Mês anterior">
        ←
      </button>
      <button
        type="button"
        className="btn secondary month-current"
        aria-expanded={open}
        aria-label={`Escolher mês: ${monthLabel(month)}`}
        onClick={() => {
          setYear(Number(month.slice(0, 4)));
          setOpen((o) => !o);
        }}
      >
        {monthLabel(month)}
      </button>
      <button type="button" className="btn secondary" onClick={() => onChange(shift(month, 1))} aria-label="Próximo mês">
        →
      </button>
      {open && (
        <div className="month-grid">
          <div className="month-year">
            <button type="button" className="btn secondary" onClick={() => setYear((y) => y - 1)} aria-label="Ano anterior">
              ←
            </button>
            <b>{year}</b>
            <button type="button" className="btn secondary" onClick={() => setYear((y) => y + 1)} aria-label="Próximo ano">
              →
            </button>
          </div>
          {MONTHS.map((name, i) => {
            const value = `${year}-${String(i + 1).padStart(2, "0")}`;
            return (
              <button
                key={value}
                type="button"
                className="month-cell"
                aria-pressed={value === month}
                aria-label={`${name} de ${year}`}
                onClick={() => {
                  onChange(value);
                  setOpen(false);
                }}
              >
                {name.slice(0, 3)}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function shift(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
