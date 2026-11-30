import { useState, type FormEvent } from "react";
import { api } from "../api";
import { ErrorBox, Skeleton } from "../components";
import { brl } from "../format";
import { errMsg, useLoad } from "../hooks";
import { KIND_LABEL } from "../format";
import type { ItemSyncResult, Meta, PluggyAccountInfo, PluggyItem } from "../types";

interface DebugAccount {
  account: { id: string; name: string; type: string; subtype?: string; kind: string };
  sample: { description: string; pluggyAmount: number; pluggyType?: string; storedAs: number }[];
}

export default function PluggyPage({ meta, reloadMeta }: { meta: Meta; reloadMeta: () => Promise<void> }) {
  const { data, error, loading, reload } = useLoad(() => api<{ configured: boolean; items: PluggyItem[] }>("/pluggy/items"), []);
  const [itemId, setItemId] = useState("");
  const [label, setLabel] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [found, setFound] = useState<PluggyAccountInfo[] | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [days, setDays] = useState("90");
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [results, setResults] = useState<ItemSyncResult[] | null>(null);
  const [debug, setDebug] = useState<{ itemId: string; accounts: DebugAccount[] } | null>(null);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    setActionError(null);
    try {
      await fn();
    } catch (err) {
      setActionError(errMsg(err));
    } finally {
      setBusy(null);
    }
  };

  const lookup = () =>
    run("lookup", async () => {
      const accounts = await api<PluggyAccountInfo[]>(`/pluggy/items/${itemId.trim()}/accounts`);
      setFound(accounts);
      // Credit cards by default; a checking account may hold someone else's movements
      setSelected(new Set(accounts.filter((a) => a.kind === "credit").map((a) => a.id)));
    });

  const add = () =>
    run("add", async () => {
      await api("/pluggy/items", {
        method: "POST",
        body: {
          itemId: itemId.trim(),
          label: label.trim(),
          syncAccountIds: [...selected],
          ...(ownerId ? { ownerUserId: Number(ownerId) } : {}),
        },
      });
      setItemId("");
      setLabel("");
      setFound(null);
      reload();
      await reloadMeta();
    });

  const submitForm = (e: FormEvent) => {
    e.preventDefault();
    return found ? add() : lookup();
  };

  const toggleAccount = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const sync = (id?: string) =>
    run(id ?? "all", async () => {
      const res = await api<{ results: ItemSyncResult[] }>("/pluggy/sync", {
        method: "POST",
        body: { ...(id ? { itemId: id } : {}), days: Number(days) },
      });
      setResults(res.results);
      reload();
      await reloadMeta();
    });

  const remove = async (item: PluggyItem) => {
    if (!window.confirm(`Remover "${item.label}"? Os lançamentos já importados continuam no app.`)) return;
    await run(item.itemId, async () => {
      await api(`/pluggy/items/${item.itemId}`, { method: "DELETE" });
      reload();
    });
  };

  const showDebug = (id: string) =>
    run(`debug-${id}`, async () => {
      setDebug({ itemId: id, accounts: await api<DebugAccount[]>(`/pluggy/debug/${id}`) });
    });

  const items = data?.items ?? [];

  return (
    <>
      <h2>Pluggy (Open Finance)</h2>
      {data && !data.configured && (
        <div className="alert warn">
          O servidor ainda não tem <code>PLUGGY_CLIENT_ID</code> e <code>PLUGGY_CLIENT_SECRET</code>. Configure as variáveis
          no Railway para poder sincronizar.
        </div>
      )}
      <ErrorBox message={error ?? actionError} />

      <section className="card">
        <div className="card-head">
          <h3>Conexões</h3>
          <div className="row">
            <select value={days} onChange={(e) => setDays(e.target.value)} aria-label="Período da sincronização">
              <option value="7">Últimos 7 dias</option>
              <option value="30">Últimos 30 dias</option>
              <option value="90">Últimos 90 dias</option>
              <option value="365">Último ano</option>
            </select>
            <button className="btn" onClick={() => sync()} disabled={busy !== null || items.length === 0}>
              {busy === "all" ? "Sincronizando…" : "Sincronizar tudo"}
            </button>
          </div>
        </div>
        {loading && !data && <Skeleton blocks={[56, 56]} />}
        {data && items.length === 0 && <p className="empty">Nenhuma conexão cadastrada ainda.</p>}
        {items.length > 0 && (
          <div className="table-wrap">
            <table className="cards">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Dono</th>
                  <th>Última sincronização</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.itemId}>
                    <td>
                      {item.label}
                      <div className="small muted">{item.itemId}</div>
                    </td>
                    <td data-label="Dono">{item.ownerName}</td>
                    <td data-label="Última sincronização">
                      {item.lastSyncedAt ? new Date(item.lastSyncedAt).toLocaleString("pt-BR") : "nunca"}
                      {item.lastSyncStatus && item.lastSyncStatus !== "ok" && (
                        <div className="small neg">{item.lastSyncStatus}</div>
                      )}
                    </td>
                    <td>
                      <div className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
                        <button className="btn secondary small" onClick={() => sync(item.itemId)} disabled={busy !== null}>
                          Sincronizar
                        </button>
                        <button className="btn secondary small" onClick={() => showDebug(item.itemId)} disabled={busy !== null}>
                          Conferir sinais
                        </button>
                        <button className="btn danger small" onClick={() => remove(item)} disabled={busy !== null}>
                          Remover
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {results && (
          <div className="alert info">
            {results.map((r) => (
              <div key={r.itemId}>
                <strong>{r.label}</strong>:{" "}
                {r.ok
                  ? `${r.accounts - r.skippedAccounts} conta(s) importada(s)${r.skippedAccounts ? ` (${r.skippedAccounts} desligada(s) em Ajustes)` : ""}, ${r.inserted} novos, ${r.updated} atualizados.`
                  : `falhou (${r.error ?? "erro desconhecido"})`}
              </div>
            ))}
          </div>
        )}
        <p className="small muted">
          O Meu Pluggy atualiza os bancos a cada 24 horas; não existe "atualizar agora" pela API. Para puxar um período maior
          que 90 dias, escolha o período acima e sincronize.
        </p>
      </section>

      {debug && (
        <section className="card">
          <div className="card-head">
            <h3>Conferência de sinais</h3>
            <button className="btn secondary small" onClick={() => setDebug(null)}>
              Fechar
            </button>
          </div>
          <p className="small muted">
            Mostra o valor que o Pluggy devolveu e como ele foi gravado aqui (negativo = saída). Se algo estiver invertido,
            me avise antes de confiar nos totais.
          </p>
          {debug.accounts.map((a) => (
            <div key={a.account.id} className="table-wrap">
              <strong>
                {a.account.name} <span className="badge">{a.account.kind}</span>
              </strong>
              <table className="cards">
                <thead>
                  <tr>
                    <th>Descrição</th>
                    <th>Tipo (Pluggy)</th>
                    <th className="num">Valor (Pluggy)</th>
                    <th className="num">Gravado como</th>
                  </tr>
                </thead>
                <tbody>
                  {a.sample.map((s, i) => (
                    <tr key={i}>
                      <td>{s.description}</td>
                      <td data-label="Tipo (Pluggy)">{s.pluggyType ?? "—"}</td>
                      <td className="num" data-label="Valor (Pluggy)">{brl(s.pluggyAmount)}</td>
                      <td className={`num ${s.storedAs < 0 ? "neg" : "pos"}`} data-label="Gravado como">{brl(s.storedAs)}</td>
                    </tr>
                  ))}
                  {a.sample.length === 0 && (
                    <tr>
                      <td colSpan={4} className="muted">
                        Sem transações nos últimos 30 dias.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ))}
        </section>
      )}

      <section className="card">
        <h3>Adicionar conexão</h3>
        <form className="form-grid" onSubmit={submitForm}>
          <label className="field span-2">
            itemId (UUID do Item do MeuPluggy)
            <input
              value={itemId}
              onChange={(e) => {
                setItemId(e.target.value);
                setFound(null);
              }}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              required
            />
          </label>
          <label className="field">
            Nome
            <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Cartão da família" required />
          </label>
          <label className="field">
            Dono dos lançamentos
            <select value={ownerId} onChange={(e) => setOwnerId(e.target.value)}>
              <option value="">Eu</option>
              {meta.users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
          {found && (
            <div className="span-2 card" style={{ background: "var(--surface-2)" }}>
              <strong>Quais contas importar?</strong>
              <p className="small muted">
                Marque só o que é seu. Uma conta corrente de outra pessoa traria débitos e saques dela para o seu resumo.
              </p>
              {found.map((a) => (
                <label key={a.id} className="inline">
                  <input type="checkbox" checked={selected.has(a.id)} onChange={() => toggleAccount(a.id)} />
                  <span>
                    {a.name} <span className="badge">{KIND_LABEL[a.kind] ?? a.kind}</span>{" "}
                    {(a.owner || a.last4) && (
                      <span className="small muted">
                        {[a.owner, a.last4 && `final ${a.last4}`].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </span>
                </label>
              ))}
              {selected.size === 0 && <div className="alert warn">Nenhuma conta marcada: nada será importado.</div>}
            </div>
          )}
          <div className="span-2 row end">
            {found && (
              <button type="button" className="btn secondary" onClick={() => setFound(null)} disabled={busy !== null}>
                Voltar
              </button>
            )}
            <button className="btn" disabled={busy !== null}>
              {busy === "lookup" ? "Buscando…" : busy === "add" ? "Adicionando…" : found ? "Adicionar" : "Buscar contas"}
            </button>
          </div>
        </form>
        <p className="small muted">
          Cada pessoa conecta os próprios bancos em meu.pluggy.ai e autoriza o MeuPluggy no dashboard do Pluggy (Connect
          Account). O itemId aparece no detalhe do Item. Um banco adicionado depois no Meu Pluggy precisa de nova autorização.
        </p>
      </section>
    </>
  );
}
