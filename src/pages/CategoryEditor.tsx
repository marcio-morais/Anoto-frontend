import { useState, type FormEvent } from "react";
import { api, ApiError } from "../api";
import IconColorPicker from "../IconColorPicker";
import { ErrorBox, Modal } from "../components";
import { TYPE_LABEL } from "../format";
import { errMsg } from "../hooks";
import type { Category } from "../types";

interface Props {
  category: Category;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export default function CategoryEditor({ category, onClose, onSaved }: Props) {
  const [name, setName] = useState(category.name);
  const [look, setLook] = useState({ icon: category.icon, color: category.color });
  const [hidden, setHidden] = useState(category.hidden);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError && err.status === 409 ? "Já existe uma categoria com esse nome." : errMsg(err));
      setBusy(false);
    }
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    return run(() =>
      api(`/categories/${category.id}`, {
        method: "PATCH",
        // keys left unset are not sent, so the API keeps what it has
        body: { name: name.trim(), hidden, icon: look.icon ?? undefined, color: look.color ?? undefined },
      }),
    );
  };

  const remove = () => {
    if (!window.confirm(`Excluir a categoria "${category.name}"? Os lançamentos dela ficam sem categoria e as regras dela somem.`)) return;
    return run(() => api(`/categories/${category.id}`, { method: "DELETE" }));
  };

  return (
    <Modal title="Editar categoria" onClose={onClose}>
      <form className="stack" onSubmit={save}>
        <label className="field">
          Nome
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
        </label>
        <span className="small muted">Tipo: {TYPE_LABEL[category.type]}</span>
        <IconColorPicker value={look} onChange={setLook} />
        <label className="inline">
          <input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} />
          <span>Ocultar</span>
        </label>
        <span className="small muted">
          Oculta, ela some das listas de escolha e as regras deixam de usá-la. Os lançamentos antigos continuam nela.
        </span>
        <ErrorBox message={error} />
        <button className="btn big" disabled={busy || !name.trim()}>
          Salvar
        </button>
        <button type="button" className="btn danger" disabled={busy} onClick={remove}>
          Excluir categoria
        </button>
      </form>
    </Modal>
  );
}
