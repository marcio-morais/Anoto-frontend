import { useState } from "react";
import { api } from "../api";
import { ErrorBox, Money, Skeleton } from "../components";
import { SOURCE_LABEL, formatDate } from "../format";
import { errMsg, useLoad } from "../hooks";
import type { Suggestion } from "../types";

export default function Reconcile() {
  const { data, error, loading, reload } = useLoad(() => api<Suggestion[]>("/reconcile/suggestions"), []);
  const [actionError, setActionError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const match = async (manualId: number, importedId: number) => {
    setActionError(null);
    try {
      await api("/reconcile/match", { method: "POST", body: { manualId, importedId } });
      reload();
    } catch (err) {
      setActionError(errMsg(err));
    }
  };

  const auto = async () => {
    setActionError(null);
    setInfo(null);
    try {
      const res = await api<{ matched: number; ambiguous: number }>("/reconcile/auto", { method: "POST", body: {} });
      setInfo(
        res.matched === 0
          ? "Nada para conciliar automaticamente."
          : `${res.matched} lançamento(s) conciliado(s).${res.ambiguous > 0 ? ` ${res.ambiguous} precisam de escolha manual.` : ""}`,
      );
      reload();
    } catch (err) {
      setActionError(errMsg(err));
    }
  };

  const list = data ?? [];

  return (
    <>
      <div className="card-head">
        <h2>Conciliação</h2>
        <button className="btn" onClick={auto} disabled={list.length === 0}>
          Conciliar os sem ambiguidade
        </button>
      </div>
      <p className="muted">
        Cruza o que você lançou à mão (por exemplo, os gastos do grupo da família) com o que veio do banco, pelo mesmo valor e
        data próxima. O lançamento do banco passa a valer, herdando categoria, quem pagou e a divisão; o manual deixa de contar
        nos totais.
      </p>
      <ErrorBox message={error ?? actionError} />
      {info && <div className="alert info">{info}</div>}
      {loading && !data && <Skeleton blocks={[150, 150]} />}
      {data && list.length === 0 && (
        <section className="card">
          <p className="empty">Nenhum par encontrado. Lançamentos manuais sem correspondente no banco aparecem em Lançamentos.</p>
        </section>
      )}
      {list.map((s) => (
        <section key={s.manual.id} className="card">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div>
              <span className="badge">Manual</span> <strong>{s.manual.description}</strong>
              <div className="small muted">{formatDate(s.manual.date)}</div>
            </div>
            <Money value={s.manual.amount} />
          </div>
          <div className="table-wrap">
            <table className="cards">
              <tbody>
                {s.candidates.map((c, i) => (
                  <tr key={c.id}>
                    <td className="small muted" style={{ width: 90 }}>
                      {formatDate(c.date)}
                    </td>
                    <td>
                      {c.description} <span className="badge">{SOURCE_LABEL[c.source] ?? c.source}</span>
                      {c.dayDiff > 0 && <span className="badge warn">{c.dayDiff} dia(s) de diferença</span>}
                      {i === 0 && s.candidates.length > 1 && <span className="badge ok">mais parecido</span>}
                    </td>
                    <td>
                      <Money value={c.amount} />
                    </td>
                    <td style={{ width: 110 }}>
                      <button className="btn small" onClick={() => match(s.manual.id, c.id)}>
                        Conciliar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  );
}
