import { useEffect, useRef, useState } from "react";

const THRESHOLD = 110; // px the finger travels before letting go refreshes
const SHOWN_FROM = 24; // shorter drags are just a touch
const MIN_BUSY_MS = 400; // a faster answer would only flash the indicator

/**
 * Drag down at the top of the page to load the data again. The browser's own gesture, which reloads
 * the whole app, is turned off in the stylesheet (overscroll-behavior).
 */
export default function PullToRefresh({ enabled, onRefresh }: { enabled: boolean; onRefresh: () => Promise<unknown> }) {
  const [pulled, setPulled] = useState(0);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const refresh = useRef(onRefresh);
  refresh.current = onRefresh;

  useEffect(() => {
    if (!enabled) return;
    let from: { x: number; y: number } | null = null;
    let distance = 0;

    const stop = () => {
      from = null;
      distance = 0;
      setPulled(0);
    };
    const start = (e: TouchEvent) => {
      const inSheet = (e.target as Element).closest(".overlay, .month-grid");
      const ready = e.touches.length === 1 && window.scrollY <= 0 && !busyRef.current && !inSheet;
      from = ready ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
      distance = 0;
    };
    const move = (e: TouchEvent) => {
      if (!from) return;
      const down = e.touches[0].clientY - from.y;
      const sideways = Math.abs(e.touches[0].clientX - from.x);
      distance = window.scrollY <= 0 && down > sideways ? down : 0;
      setPulled(distance);
    };
    const end = () => {
      const go = distance >= THRESHOLD;
      stop();
      if (!go) return;
      busyRef.current = true;
      setBusy(true);
      const wait = new Promise((resolve) => setTimeout(resolve, MIN_BUSY_MS));
      // a failed load shows its own message on the screen
      void Promise.allSettled([refresh.current(), wait]).then(() => {
        busyRef.current = false;
        setBusy(false);
      });
    };

    const passive = { passive: true };
    window.addEventListener("touchstart", start, passive);
    window.addEventListener("touchmove", move, passive);
    window.addEventListener("touchend", end);
    window.addEventListener("touchcancel", stop);
    return () => {
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", end);
      window.removeEventListener("touchcancel", stop);
      stop();
    };
  }, [enabled]);

  if (!busy && pulled < SHOWN_FROM) return null;
  const ready = pulled >= THRESHOLD;
  return (
    <div className={`ptr${busy ? " busy" : ""}`} role="status" style={busy ? undefined : { transform: `translate(-50%, ${Math.min(pulled / 4, 32)}px)` }}>
      <span className="ptr-icon" aria-hidden="true">
        {busy ? "" : ready ? "↑" : "↓"}
      </span>
      {busy ? "Atualizando…" : ready ? "Solte para atualizar" : "Puxe para atualizar"}
    </div>
  );
}
