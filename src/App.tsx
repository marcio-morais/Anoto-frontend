import { useCallback, useEffect, useState, type ReactNode } from "react";
import { api, getToken, setToken, setUnauthorizedHandler } from "./api";
import type { Meta } from "./types";
import Logo from "./Logo";
import QuickAdd from "./QuickAdd";
import PullToRefresh from "./PullToRefresh";
import { refreshData } from "./hooks";
import { Modal, Skeleton } from "./components";
import { ALL_ACCOUNTS, scopeView, type AccountScope } from "./accountScope";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Profile from "./pages/Profile";
import Summary from "./pages/Summary";
import Transactions from "./pages/Transactions";
import ImportPage from "./pages/Import";
import Reconcile from "./pages/Reconcile";
import PluggyPage from "./pages/Pluggy";
import Settings from "./pages/Settings";
import Chat, { useChat } from "./pages/Chat";

type Tab = "summary" | "transactions" | "chat" | "import" | "reconcile" | "pluggy" | "settings" | "profile";

const icon = (d: string): ReactNode => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);

const TABS: { id: Tab; label: string; icon: ReactNode; primary: boolean }[] = [
  { id: "summary", label: "Resumo", icon: icon("M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"), primary: true },
  { id: "transactions", label: "Lançamentos", icon: icon("M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"), primary: true },
  { id: "reconcile", label: "Conciliação", icon: icon("M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"), primary: true },
  { id: "chat", label: "Perguntar", icon: icon("M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"), primary: false },
  { id: "import", label: "Importar", icon: icon("M12 4v11M7 10l5 5 5-5M5 20h14"), primary: false },
  { id: "pluggy", label: "Pluggy", icon: icon("M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"), primary: false },
  {
    id: "settings",
    label: "Ajustes",
    icon: icon("M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"),
    primary: false,
  },
  {
    id: "profile",
    label: "Perfil",
    icon: icon("M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20a8 8 0 0 1 16 0"),
    primary: false,
  },
];

const PLUS = icon("M12 5v14M5 12h14");
const MORE = icon("M5 12h.01M12 12h.01M19 12h.01");

interface SessionUser {
  id: number;
  name: string;
  email: string;
}

export default function App() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [booting, setBooting] = useState(Boolean(getToken()));
  const [meta, setMeta] = useState<Meta | null>(null);
  const [tab, setTab] = useState<Tab>("summary");
  const [addOpen, setAddOpen] = useState(false);
  // Lançamentos opened from the Resumo starts on that month and category; the tab bar clears it.
  const [txStart, setTxStart] = useState<{ month: string; category: string | null } | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const chat = useChat();
  // accounts shown by Resumo and Lançamentos
  const [scope, setScope] = useState<AccountScope>(ALL_ACCOUNTS);
  // Bumped after a quick add so the visible page reloads its data.
  const [refresh, setRefresh] = useState(0);
  // Signed-out screens: login, "forgot password" and the reset page opened from the e-mail link (?reset=TOKEN).
  const [authView, setAuthView] = useState<"login" | "forgot">("login");
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState<string | null>(() => {
    const token = new URLSearchParams(window.location.search).get("reset");
    // keep the token out of the address bar and the browser history
    if (token) window.history.replaceState(null, "", window.location.pathname);
    return token;
  });

  const clearChat = chat.clear;
  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setMeta(null);
    setMoreOpen(false);
    setScope(ALL_ACCOUNTS);
    clearChat();
  }, [clearChat]);

  const reloadMeta = useCallback(async () => {
    setMeta(await api<Meta>("/meta"));
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!getToken()) return;
    api<{ user: SessionUser }>("/auth/me")
      .then(async (res) => {
        setUser(res.user);
        await reloadMeta();
      })
      .catch(() => logout())
      .finally(() => setBooting(false));
  }, [logout, reloadMeta]);

  const onLoggedIn = async (token: string, loggedUser: SessionUser) => {
    setToken(token);
    setUser(loggedUser);
    await reloadMeta();
  };

  if (booting) {
    return (
      <div className="boot">
        <Skeleton blocks={[48, 140, 120, 120]} />
      </div>
    );
  }
  if (resetToken) {
    return (
      <ResetPassword
        token={resetToken}
        onDone={() => {
          setResetToken(null);
          setAuthView("login");
          setAuthNotice("Senha alterada. Entre com a nova senha.");
        }}
        onRequestNew={() => {
          setResetToken(null);
          setAuthView("forgot");
        }}
      />
    );
  }
  if (!user || !meta) {
    if (authView === "forgot") return <ForgotPassword onBack={() => setAuthView("login")} />;
    return <Login onLoggedIn={onLoggedIn} onForgot={() => { setAuthNotice(null); setAuthView("forgot"); }} notice={authNotice} />;
  }

  const go = (id: Tab) => {
    setTab(id);
    setTxStart(null);
    setMoreOpen(false);
  };
  const inMore = !TABS.find((t) => t.id === tab)?.primary;
  const tabs = TABS.filter((t) => t.id !== "chat" || meta.chatEnabled);
  // the ids follow the current accounts, so a reset or a restore never leaves a stale filter
  const accounts = scopeView(meta.accounts, scope).ids;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <Logo size={30} />
          Anotô
        </div>
        <button className="btn add-side" onClick={() => setAddOpen(true)}>
          {PLUS}
          Anotar
        </button>
        <nav className="side-nav">
          {tabs.map((t) => (
            <button key={t.id} className={`nav-item${tab === t.id ? " active" : ""}`} onClick={() => go(t.id)}>
              {t.icon}
              {t.label}
            </button>
          ))}
        </nav>
        <div className="side-user">
          <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
          <span className="grow">{user.name}</span>
          <button className="btn secondary small" onClick={logout}>
            Sair
          </button>
        </div>
      </aside>

      <header className="topbar">
        <span className="brand">
          <Logo size={28} />
          Anotô
        </span>
        <button className="avatar" onClick={() => setMoreOpen(true)} aria-label="Menu e conta">
          {user.name.charAt(0).toUpperCase()}
        </button>
      </header>

      {/* only where nothing is being typed into a form */}
      <PullToRefresh
        enabled={(tab === "summary" || tab === "transactions" || tab === "reconcile") && !addOpen && !moreOpen}
        onRefresh={() => Promise.all([reloadMeta(), refreshData()])}
      />

      <main>
        {tab === "summary" && (
          <Summary
            key={refresh}
            meta={meta}
            accounts={accounts}
            scope={scope}
            onScope={setScope}
            onOpenTransactions={(month, category) => {
              setTxStart({ month, category });
              setTab("transactions");
              window.scrollTo(0, 0);
            }}
          />
        )}
        {tab === "transactions" && (
          <Transactions key={refresh} meta={meta} currentUserId={user.id} start={txStart} accounts={accounts} scope={scope} onScope={setScope} />
        )}
        {tab === "chat" && <Chat chat={chat} name={user.name} />}
        {tab === "import" && <ImportPage meta={meta} reloadMeta={reloadMeta} />}
        {tab === "reconcile" && <Reconcile key={refresh} />}
        {tab === "pluggy" && <PluggyPage meta={meta} reloadMeta={reloadMeta} />}
        {tab === "settings" && <Settings meta={meta} reloadMeta={reloadMeta} />}
        {tab === "profile" && (
          <Profile
            user={user}
            onUserChanged={(updated) => {
              setUser(updated);
              reloadMeta().catch(() => {});
            }}
          />
        )}
      </main>

      {/* the floating button stays on the day-to-day tabs, so it does not cover forms elsewhere */}
      {!inMore && (
        <button className="fab" onClick={() => setAddOpen(true)} aria-label="Anotar um lançamento">
          {PLUS}
          Anotar
        </button>
      )}

      <nav className="tabbar" aria-label="Navegação principal">
        {TABS.filter((t) => t.primary).map((t) => (
          <button key={t.id} className={tab === t.id ? "on" : ""} onClick={() => go(t.id)}>
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
        <button className={inMore ? "on" : ""} onClick={() => setMoreOpen(true)}>
          {MORE}
          <span>Mais</span>
        </button>
      </nav>

      {addOpen && (
        <QuickAdd currentUserId={user.id} onAdded={() => setRefresh((n) => n + 1)} onClose={() => setAddOpen(false)} />
      )}
      {moreOpen && (
        <Modal title="Mais" onClose={() => setMoreOpen(false)}>
          <div className="more-list">
            {tabs.filter((t) => !t.primary).map((t) => (
              <button key={t.id} className={`nav-item${tab === t.id ? " active" : ""}`} onClick={() => go(t.id)}>
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>
          <div className="row">
            <span className="muted grow">
              {user.name} · {user.email}
            </span>
            <button className="btn secondary" onClick={logout}>
              Sair
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
