import { useState } from "react";
import { api } from "../api";
import { ErrorBox, Skeleton } from "../components";
import { errMsg, useLoad } from "../hooks";
import type { ItemSyncResult, PluggyItem } from "../types";

/** Far enough back to cover a few weeks without syncing; already imported rows are only updated. */
const DAYS = 30;

const when = (iso: string) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

export default function SyncCard({ onSynced }: { onSynced: () => Promise<void> }) {
  const items = useLoad(() => api<{ configured: boolean; items: PluggyItem[] }>("/pluggy/items"), []);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<ItemSyncResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const list = items.data?.items ?? [];
  const last = list.map((i) => i.lastSyncedAt).filter((d): d is string => d !== null).sort().pop();
  const failing = list.filter((i) => i.lastSyncStatus && i.lastSyncStatus !== "ok");

  const sync = async () => {
    setBusy(true);
    setError(null);
    setResults(null);
    try {
      const res = await api<{ results: ItemSyncResult[] }>("/pluggy/sync", { method: "POST", body: { days: DAYS } });
      setResults(res.results);
      items.reload();
      await onSynced();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card sync-card">
      <h3>Sincronização do banco</h3>
      <ErrorBox message={error ?? items.error} />
      {items.loading && !items.data && <Skeleton blocks={[34, 44]} />}
      {items.data && list.length === 0 && <p className="muted">Nenhuma conexão ainda. Adicione na aba Pluggy.</p>}
      {list.length > 0 && (
        <>
          <p className="small muted">
            Última sincronização: {last ? when(last) : "nunca"}. Busca os últimos {DAYS} dias do que o Pluggy já tem; o
            MeuPluggy atualiza os bancos a cada 24 horas.
          </p>
          <button className="btn" onClick={sync} disabled={busy}>
            {busy ? "Sincronizando…" : "Sincronizar agora"}
          </button>
        </>
      )}
      {results?.map((r) => (
        <div key={r.itemId} className={`alert ${r.ok ? "info" : "error"}`}>
          <strong>{r.label}</strong>: {r.ok ? `${r.inserted} novos, ${r.updated} atualizados.` : `falhou (${r.error ?? "erro desconhecido"})`}
        </div>
      ))}
      {!results && failing.map((i) => (
        <div key={i.itemId} className="alert error">
          A última tentativa de {i.label} falhou: {i.lastSyncStatus}
        </div>
      ))}
    </section>
  );
}
