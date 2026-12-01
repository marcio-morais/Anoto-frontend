// Dictation with the browser's own speech recognition. The audio goes to the browser's speech service
// (Google's in Chrome), not to Anotô, and the screen says so. Firefox has none: no button there.
import { useCallback, useEffect, useRef, useState } from "react";

// the parts of SpeechRecognition used here; TypeScript's DOM types do not include it
interface Recognition {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

const recognitionClass = () => {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

export function useSpeech(onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = useRef<Recognition | null>(null);

  /** Drops what is being heard, so a late result never refills the box. */
  const cancel = useCallback(() => {
    const recognition = current.current;
    if (!recognition) return;
    current.current = null;
    recognition.onresult = null;
    recognition.abort();
    setListening(false);
  }, []);

  useEffect(() => cancel, [cancel]);

  /** Listens once; what is said goes after `typed`. */
  const start = (typed: string) => {
    const Class = recognitionClass();
    if (!Class || current.current) return;
    const recognition = new Class();
    recognition.lang = "pt-BR";
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      const heard = Array.from(event.results, (result) => result[0].transcript).join("");
      onText(typed.trim() ? `${typed.trimEnd()} ${heard}` : heard);
    };
    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") setError("Permita o uso do microfone para falar a pergunta.");
      else if (event.error !== "no-speech" && event.error !== "aborted") setError("Não consegui ouvir. Tente de novo.");
    };
    recognition.onend = () => {
      if (current.current !== recognition) return;
      current.current = null;
      setListening(false);
    };
    current.current = recognition;
    setError(null);
    setListening(true);
    try {
      recognition.start();
    } catch {
      cancel();
      setError("Não consegui ligar o microfone.");
    }
  };

  /** Stops listening but keeps what was already said. */
  const stop = () => current.current?.stop();

  return { supported: Boolean(recognitionClass()), listening, error, start, stop, cancel };
}
