import { useState, type FormEvent } from "react";
import { api } from "../api";
import { authError } from "../authErrors";
import AuthShell from "./AuthShell";

interface Props {
  token: string;
  onDone: () => void;
  onRequestNew: () => void;
}

export default function ResetPassword({ token, onDone, onRequestNew }: Props) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError("A senha precisa ter pelo menos 8 caracteres.");
    if (password !== confirm) return setError("As senhas não são iguais.");
    setBusy(true);
    setError(null);
    try {
      await api("/auth/reset-password", { method: "POST", body: { token, password } });
      onDone();
    } catch (err) {
      setError(authError(err));
      if (err instanceof Error && err.message.startsWith("Reset link is invalid")) setExpired(true);
      setBusy(false);
    }
  };

  return (
    <AuthShell onSubmit={submit} tagline="Crie uma nova senha.">
      <label className="field">
        Nova senha
        <span className="pw">
          <input
            type={show ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
            autoFocus
          />
          <button type="button" className="pw-toggle" onClick={() => setShow((s) => !s)} aria-pressed={show}>
            {show ? "ocultar" : "mostrar"}
          </button>
        </span>
      </label>
      <label className="field">
        Repita a nova senha
        <input
          type={show ? "text" : "password"}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          required
        />
      </label>
      <p className="muted small">Use pelo menos 8 caracteres.</p>
      {error && <div className="alert error">{error}</div>}
      {expired ? (
        <button type="button" className="btn big" onClick={onRequestNew}>
          Pedir um novo link
        </button>
      ) : (
        <button className="btn big" disabled={busy}>
          {busy ? "Salvando…" : "Salvar nova senha"}
        </button>
      )}
    </AuthShell>
  );
}
