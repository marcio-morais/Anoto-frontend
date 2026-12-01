import { useEffect, useState } from "react";
import { phrasesFor } from "./thinkingPhrases";

const CHANGE_EVERY = 3; // seconds

/** A random phrase other than the one showing. */
const another = (phrases: string[], current?: string) => {
  const others = phrases.filter((p) => p !== current);
  return others[Math.floor(Math.random() * others.length)];
};

/** Shown while the answer is on its way: dots, a joke about the question that changes, and how long it has been. */
export default function Thinking({ since, question }: { since: number; question: string }) {
  const [phrase, setPhrase] = useState(() => another(phrasesFor(question)));
  const [seconds, setSeconds] = useState(() => Math.floor((Date.now() - since) / 1000));

  useEffect(() => {
    const tick = setInterval(() => setSeconds(Math.floor((Date.now() - since) / 1000)), 500);
    const change = setInterval(() => setPhrase((current) => another(phrasesFor(question), current)), CHANGE_EVERY * 1000);
    return () => {
      clearInterval(tick);
      clearInterval(change);
    };
  }, [since, question]);

  return (
    <p className="chat-busy">
      <span className="dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {/* screen readers hear one plain line, not every joke */}
      <span className="sr-only">Consultando…</span>
      <span className="phrase" aria-hidden="true">
        {phrase}
      </span>
      <span className="elapsed" aria-hidden="true">
        {seconds} s
      </span>
    </p>
  );
}
