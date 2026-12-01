import { useEffect, useState } from "react";

const PHRASES = [
  "Revirando as notinhas…",
  "Contando as moedinhas…",
  "Interrogando o porquinho…",
  "Procurando onde foi parar o salário…",
  "Somando os cafezinhos…",
  "Folheando o caderninho…",
  "Julgando o delivery em silêncio…",
  "Desamassando os recibos…",
  "Fazendo conta nos dedos…",
  "Olhando embaixo do sofá…",
  "Negociando com as parcelas…",
  "Apontando o lápis…",
  "Perguntando ao boleto…",
  "Respirando fundo antes de somar…",
];
const CHANGE_EVERY = 3; // seconds

/** A random phrase other than the one showing. */
const another = (current?: string) => {
  const others = PHRASES.filter((p) => p !== current);
  return others[Math.floor(Math.random() * others.length)];
};

/** Shown while the answer is on its way: dots, a joke that changes and how long it has been. */
export default function Thinking({ since }: { since: number }) {
  const [phrase, setPhrase] = useState(() => another());
  const [seconds, setSeconds] = useState(() => Math.floor((Date.now() - since) / 1000));

  useEffect(() => {
    const tick = setInterval(() => setSeconds(Math.floor((Date.now() - since) / 1000)), 500);
    const change = setInterval(() => setPhrase(another), CHANGE_EVERY * 1000);
    return () => {
      clearInterval(tick);
      clearInterval(change);
    };
  }, [since]);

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
