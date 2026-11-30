import { useState, type FormEvent } from "react";
import { api, setToken } from "../api";
import { authError } from "../authErrors";
import { ErrorBox } from "../components";

interface SessionUser {
  id: number;
  name: string;
  email: string;
}

export default function Profile({ user, onUserChanged }: { user: SessionUser; onUserChanged: (user: SessionUser) => void }) {
  // ---- dados
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileBusy, setProfileBusy] = useState(false);
  const emailChanged = email.trim().toLowerCase() !== user.email.toLowerCase();

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileBusy(true);
    setProfileError(null);
    setProfileSaved(false);
    try {
      const res = await api<{ token: string; user: SessionUser }>("/auth/me", {
        method: "PATCH",
        body: { name: name.trim(), email: email.trim(), ...(emailChanged ? { currentPassword: confirmPassword } : {}) },
      });
      setToken(res.token); // the token carries the name and e-mail
      onUserChanged(res.user);
      setConfirmPassword("");
      setProfileSaved(true);
    } catch (err) {
      setProfileError(authError(err));
    } finally {
      setProfileBusy(false);
    }
  };

  // ---- senha
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSaved, setPwSaved] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);

  const savePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwSaved(false);
    if (next.length < 8) return setPwError("A nova senha precisa ter pelo menos 8 caracteres.");
    if (next !== repeat) return setPwError("As senhas novas não são iguais.");
    setPwBusy(true);
    setPwError(null);
    try {
      const session = await api<{ token: string }>("/auth/change-password", {
        method: "POST",
        body: { currentPassword: current, newPassword: next },
      });
      setToken(session.token); // the old token stops working with the old password
      setCurrent("");
      setNext("");
      setRepeat("");
      setPwSaved(true);
    } catch (err) {
      setPwError(authError(err));
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <>
      <div className="card-head">
        <h2>Perfil</h2>
      </div>

      <section className="card">
        <div className="row">
          <span className="avatar big-avatar">{user.name.charAt(0).toUpperCase()}</span>
          <div>
            <h3>{user.name}</h3>
            <p className="muted small">{user.email}</p>
          </div>
        </div>
      </section>

      <form className="card" onSubmit={saveProfile}>
        <h3>Meus dados</h3>
        <div className="form-grid">
          <label className="field">
            Nome
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required autoComplete="name" />
          </label>
          <label className="field">
            E-mail
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={200} required autoComplete="email" />
          </label>
          {emailChanged && (
            <label className="field span-2">
              Senha atual (necessária para trocar o e-mail)
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </label>
          )}
        </div>
        <ErrorBox message={profileError} />
        {profileSaved && <div className="alert info">Dados salvos.</div>}
        <div className="row end">
          <button className="btn" disabled={profileBusy}>
            {profileBusy ? "Salvando…" : "Salvar dados"}
          </button>
        </div>
      </form>

      <form className="card" onSubmit={savePassword}>
        <h3>Trocar senha</h3>
        <div className="form-grid">
          <label className="field span-2">
            Senha atual
            <input
              type={showPw ? "text" : "password"}
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          <label className="field">
            Nova senha
            <input
              type={showPw ? "text" : "password"}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </label>
          <label className="field">
            Repita a nova senha
            <input
              type={showPw ? "text" : "password"}
              value={repeat}
              onChange={(e) => setRepeat(e.target.value)}
              autoComplete="new-password"
              required
            />
          </label>
        </div>
        <label className="inline small muted">
          <input type="checkbox" checked={showPw} onChange={(e) => setShowPw(e.target.checked)} /> mostrar senhas
        </label>
        <ErrorBox message={pwError} />
        {pwSaved && <div className="alert info">Senha alterada.</div>}
        <div className="row end">
          <button className="btn" disabled={pwBusy}>
            {pwBusy ? "Salvando…" : "Trocar senha"}
          </button>
        </div>
        <p className="small muted">Esqueceu a senha atual? Saia e use "Esqueci minha senha" na tela de login.</p>
      </form>
    </>
  );
}
