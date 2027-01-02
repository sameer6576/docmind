import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { ask, search, streamAnswer, type Citation } from './api';

export interface Turn {
  id: number;
  question: string;
  answer: string;
  /** null until they arrive, or when they could not be loaded; empty when nothing matched. */
  citations: Citation[] | null;
  pending: boolean;
  /** Time from sending the question to the complete answer. */
  tookMs?: number;
  error?: string;
}

interface Chat {
  turns: Turn[];
  busy: boolean;
  scope: string;
  streaming: boolean;
  setScope: (documentId: string) => void;
  setStreaming: (value: boolean) => void;
  send: (question: string, documentId?: string) => void;
  stop: () => void;
  clear: () => void;
}

const Context = createContext<Chat | null>(null);

// lives above the router, so the conversation survives moving between pages
export function ChatProvider({ children }: { children: ReactNode }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [scope, setScope] = useState('');
  const [streaming, setStreaming] = useState(true);
  const running = useRef<AbortController | null>(null);
  const nextId = useRef(1);
  const busy = turns.some((t) => t.pending);

  const update = (id: number, change: (turn: Turn) => Partial<Turn>) =>
    setTurns((current) => current.map((t) => (t.id === id ? { ...t, ...change(t) } : t)));

  const send = async (question: string, documentId = scope) => {
    running.current?.abort();
    const controller = new AbortController();
    running.current = controller;
    const id = nextId.current++;
    setScope(documentId);
    setTurns((current) => [
      ...current.map((t) => ({ ...t, pending: false })),
      { id, question, answer: '', citations: null, pending: true },
    ]);
    const options = { documentId: documentId || undefined };
    const started = performance.now();
    const took = () => ({ tookMs: performance.now() - started });

    try {
      if (streaming) {
        // the stream carries text only; a search with the same settings returns the same sources
        const sources = search(question, options, controller.signal)
          .then((citations) => update(id, () => ({ citations })))
          .catch(() => {});
        await streamAnswer(question, options, (token) => update(id, (t) => ({ answer: t.answer + token })), controller.signal);
        update(id, took);
        await sources;
      } else {
        const result = await ask(question, options, controller.signal);
        update(id, () => ({ answer: result.answer, citations: result.citations, ...took() }));
      }
    } catch (e) {
      if (!controller.signal.aborted) update(id, () => ({ error: (e as Error).message }));
    } finally {
      update(id, () => ({ pending: false }));
    }
  };

  const stop = () => running.current?.abort();
  const clear = () => {
    stop();
    setTurns([]);
  };

  return (
    <Context.Provider value={{ turns, busy, scope, streaming, setScope, setStreaming, send, stop, clear }}>
      {children}
    </Context.Provider>
  );
}

export const useChat = () => useContext(Context)!;
