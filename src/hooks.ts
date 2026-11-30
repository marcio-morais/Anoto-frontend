import { useCallback, useEffect, useRef, useState } from "react";

// the loads of whatever is on screen, for pull to refresh
const mounted = new Set<() => Promise<void>>();

/** Loads again everything on screen, keeping what is shown until the answers arrive. */
export const refreshData = () => Promise.all([...mounted].map((reload) => reload()));

/** Loads data on mount and whenever `deps` change. Ignores stale responses. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const counter = useRef(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const reload = useCallback(() => {
    const id = ++counter.current;
    setLoading(true);
    return fnRef.current().then(
      (result) => {
        if (id !== counter.current) return;
        setData(result);
        setError(null);
        setLoading(false);
      },
      (err: unknown) => {
        if (id !== counter.current) return;
        setError(err instanceof Error ? err.message : String(err));
        setLoading(false);
      },
    );
  }, []);

  useEffect(() => {
    mounted.add(reload);
    return () => void mounted.delete(reload);
  }, [reload]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => void reload(), deps);
  return { data, error, loading, reload };
}

export const errMsg = (err: unknown) => (err instanceof Error ? err.message : String(err));
