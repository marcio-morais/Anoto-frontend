import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "./api";
import { parseAmount, todayIso } from "./format";
import { errMsg } from "./hooks";

/** "Anotar" sheet: amount + description, saved as today's entry with the automatic category. */
export default function QuickAdd({ currentUserId, onAdded, onClose }: { currentUserId: number; onAdded: () => void; onClose: () => void }) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [income, setIncome] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const amountRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    amountRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const value = parseAmount(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Informe o valor.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api("/transactions", {
        method: "POST",
        body: {
          date: todayIso(),
          description: description.trim(),
          amount: income ? value : -value,
          paidByUserId: currentUserId,
        },
      });
      onAdded();
      onClose();
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal sheet" role="dialog" aria-label="Anotar" onSubmit={submit}>
        <div className="grab" aria-hidden="true" />
        <div className="seg" role="group" aria-label="Tipo">
          <label>
            <input type="radio" name="kind" checked={!income} onChange={() => setIncome(false)} />
            Saída
          </label>
          <label>
            <input type="radio" name="kind" checked={income} onChange={() => setIncome(true)} />
            Entrada
          </label>
        </div>
        <label className="field">
          Valor
          <input
            ref={amountRef}
            className="amount-input"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            placeholder="0,00"
            required
          />
        </label>
        <label className="field">
          O que foi?
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="ex.: padaria"
            maxLength={300}
            required
          />
        </label>
        {error && <div className="alert error">{error}</div>}
        <button className="btn big" disabled={busy}>
          {busy ? "Salvando…" : "Anotar"}
        </button>
        <p className="small muted">
          Entra como lançamento de hoje, com a categoria automática pelas suas regras. Para parcela, vencimento ou gasto
          compartilhado, use Lançamento completo na aba Lançamentos.
        </p>
      </form>
    </div>
  );
}
