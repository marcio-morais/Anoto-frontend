import { useState, type FormEvent } from "react";
import { api } from "../api";
import { authError } from "../authErrors";
import AuthShell from "./AuthShell";

interface Props {
  onLoggedIn: (token: string, user: { id: number; name: string; email: string }) => Promise<void>;
  onForgot: () => void;
  notice?: string | null;
}

export default function Login({ onLoggedIn, onForgot, notice }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ token: string; user: { id: number; name: string; email: string } }>("/auth/login", {
        method: "POST",
        body: { email, password },
      });
      await onLoggedIn(res.token, res.user);
    } catch (err) {
      setError(authError(err));
      setBusy(false);
    }
  };

  return (
    <AuthShell onSubmit={submit}>
      {notice && <div className="alert info">{notice}</div>}
      <label className="field">
        E-mail
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
      </label>
      <label className="field">
        Senha
        <span className="pw">
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
          <button type="button" className="pw-toggle" onClick={() => setShowPassword((s) => !s)} aria-pressed={showPassword}>
            {showPassword ? "ocultar" : "mostrar"}
          </button>
        </span>
      </label>
      {error && <div className="alert error">{error}</div>}
      <button className="btn big" disabled={busy}>
        {busy ? "Entrando…" : "Entrar"}
      </button>
      <button type="button" className="link auth-link" onClick={onForgot}>
        Esqueci minha senha
      </button>
    </AuthShell>
  );
}
