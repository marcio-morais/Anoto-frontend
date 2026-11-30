import { useState, type FormEvent } from "react";
import { api } from "../api";
import { authError } from "../authErrors";
import AuthShell from "./AuthShell";

export default function ForgotPassword({ onBack }: { onBack: () => void }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/auth/forgot-password", { method: "POST", body: { email: email.trim() } });
      setSent(true);
    } catch (err) {
      setError(authError(err));
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <AuthShell tagline="Confira o seu e-mail.">
        <div className="alert info">
          Se <strong>{email.trim()}</strong> tiver uma conta, enviamos um link para criar uma nova senha. Ele vale por 30
          minutos e só funciona uma vez. Se não chegar, olhe a caixa de spam.
        </div>
        <button type="button" className="btn big" onClick={onBack}>
          Voltar ao login
        </button>
      </AuthShell>
    );
  }

  return (
    <AuthShell onSubmit={submit} tagline="Vamos recuperar o seu acesso.">
      <p className="muted small">Informe o e-mail da sua conta e enviaremos um link para criar uma nova senha.</p>
      <label className="field">
        E-mail
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required autoFocus />
      </label>
      {error && <div className="alert error">{error}</div>}
      <button className="btn big" disabled={busy}>
        {busy ? "Enviando…" : "Enviar link"}
      </button>
      <button type="button" className="link auth-link" onClick={onBack}>
        Voltar ao login
      </button>
    </AuthShell>
  );
}
