import { useState, type FormEvent } from "react";
import { api } from "../api";
import { ErrorBox, Modal } from "../components";
import { parseAmount, todayIso } from "../format";
import { errMsg } from "../hooks";
import type { Meta, Tx } from "../types";
import NicknameBox from "./NicknameBox";

interface Props {
  meta: Meta;
  currentUserId: number;
  editing: Tx | null;
  onClose: () => void;
  onSaved: () => void;
  /** Shown only when editing; the parent confirms and deletes. */
  onDelete?: () => void;
}

export default function TransactionForm({ meta, currentUserId, editing, onClose, onSaved, onDelete }: Props) {
  const [kind, setKind] = useState<"expense" | "income">(editing && editing.amount > 0 ? "income" : "expense");
  const [date, setDate] = useState(editing?.date ?? todayIso());
  const [description, setDescription] = useState(editing?.description ?? "");
  const [amount, setAmount] = useState(editing ? String(Math.abs(editing.amount)).replace(".", ",") : "");
  const [categoryId, setCategoryId] = useState<string>(editing?.categoryId ? String(editing.categoryId) : "");
  const [accountId, setAccountId] = useState<string>(editing?.accountId ? String(editing.accountId) : "");
  const [paidBy, setPaidBy] = useState<string>(String(editing?.paidByUserId ?? currentUserId));
  const [isShared, setIsShared] = useState(editing?.isShared ?? false);
  const [splitPercent, setSplitPercent] = useState(String(editing?.splitPercent ?? 50));
  const [status, setStatus] = useState<"paid" | "pending">(editing?.status ?? "paid");
  const [dueDate, setDueDate] = useState(editing?.dueDate ?? "");
  const [installment, setInstallment] = useState(editing?.installment ?? "");
  const [notes, setNotes] = useState(editing?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const value = parseAmount(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Informe um valor maior que zero.");
      return;
    }
    const split = Number(splitPercent.replace(",", "."));
    if (!Number.isFinite(split) || split < 0 || split > 100) {
      setError("A divisão deve ficar entre 0 e 100.");
      return;
    }
    const payload = {
      date,
      description: description.trim(),
      amount: kind === "expense" ? -value : value,
      categoryId: categoryId ? Number(categoryId) : null,
      accountId: accountId ? Number(accountId) : null,
      paidByUserId: paidBy ? Number(paidBy) : null,
      isShared,
      splitPercent: split,
      status,
      dueDate: status === "pending" && dueDate ? dueDate : null,
      installment: installment.trim() || null,
      notes: notes.trim() || null,
    };
    setBusy(true);
    setError(null);
    try {
      if (editing) await api(`/transactions/${editing.id}`, { method: "PATCH", body: payload });
      else await api("/transactions", { method: "POST", body: payload });
      onSaved();
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <Modal title={editing ? "Editar lançamento" : "Novo lançamento"} onClose={onClose}>
      {/* outside the form: it saves on its own */}
      {editing && <NicknameBox tx={editing} ai={Boolean(meta.chatEnabled)} onSaved={onSaved} />}
      <form className="form-grid" onSubmit={submit}>
        <div className="span-2 seg" role="radiogroup" aria-label="Tipo">
          <label>
            <input type="radio" checked={kind === "expense"} onChange={() => setKind("expense")} /> Saída
          </label>
          <label>
            <input type="radio" checked={kind === "income"} onChange={() => setKind("income")} /> Entrada
          </label>
        </div>
        <label className="field">
          Data
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </label>
        <label className="field">
          Valor (R$)
          <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0,00" required />
        </label>
        <label className="field span-2">
          Descrição
          <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} required />
        </label>
        <label className="field">
          Categoria
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Automática / sem categoria</option>
            {meta.categories.filter((c) => !c.hidden || c.id === editing?.categoryId).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Conta
          <select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            <option value="">Sem conta</option>
            {meta.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Quem pagou
          <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
            {meta.users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Parcela (ex.: 3/10)
          <input value={installment} onChange={(e) => setInstallment(e.target.value)} maxLength={20} />
        </label>
        <div className="span-2 row">
          <label className="inline">
            <input type="checkbox" checked={isShared} onChange={(e) => setIsShared(e.target.checked)} /> Gasto compartilhado
          </label>
          {isShared && (
            <label className="inline small muted split-field">
              % de quem pagou
              <input
                inputMode="decimal"
                value={splitPercent}
                onChange={(e) => setSplitPercent(e.target.value)}
              />
            </label>
          )}
        </div>
        <label className="field">
          Situação
          <select value={status} onChange={(e) => setStatus(e.target.value as "paid" | "pending")}>
            <option value="paid">{kind === "expense" ? "Pago" : "Recebido"}</option>
            <option value="pending">{kind === "expense" ? "A pagar" : "A receber"}</option>
          </select>
        </label>
        {status === "pending" && (
          <label className="field">
            Vencimento
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>
        )}
        <label className="field span-2">
          Observações
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} />
        </label>
        <div className="span-2">
          <ErrorBox message={error} />
        </div>
        <div className="span-2 row end">
          {editing && onDelete && (
            <button type="button" className="btn danger" onClick={onDelete} style={{ marginRight: "auto" }}>
              Excluir
            </button>
          )}
          <button type="button" className="btn secondary" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn" disabled={busy}>
            {busy ? "Salvando…" : "Salvar"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
