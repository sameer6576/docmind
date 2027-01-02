import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { ask, search, streamAnswer, type Citation } from './api';

export interface Turn {
  id: number;
  /** The document whose own chat this belongs to; empty for the main chat. */
  room: string;
  question: string;
  answer: string;
  /** null until they arrive, or when they could not be loaded; empty when nothing matched. */
  citations: Citation[] | null;
  pending: boolean;
  /** Time from sending the question to the complete answer. */
  tookMs?: number;
  error?: string;
}

interface Chats {
  turns: Turn[];
  scope: string;
  streaming: boolean;
  setScope: (documentId: string) => void;
  setStreaming: (value: boolean) => void;
  send: (room: string, question: string, documentId: string) => void;
  stop: (room: string) => void;
  clear: (room: string) => void;
}

const Context = createContext<Chats | null>(null);

// lives above the router, so conversations survive moving between pages
export function ChatProvider({ children }: { children: ReactNode }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [scope, setScope] = useState('');
  const [streaming, setStreaming] = useState(true);
  const running = useRef(new Map<string, AbortController>());
  const nextId = useRef(1);

  const update = (id: number, change: (turn: Turn) => Partial<Turn>) =>
    setTurns((current) => current.map((t) => (t.id === id ? { ...t, ...change(t) } : t)));

  const send = async (room: string, question: string, documentId: string) => {
    stop(room);
    const controller = new AbortController();
    running.current.set(room, controller);
    const id = nextId.current++;
    setTurns((current) => [
      ...current.map((t) => (t.room === room ? { ...t, pending: false } : t)),
      { id, room, question, answer: '', citations: null, pending: true },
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

  const stop = (room: string) => running.current.get(room)?.abort();
  const clear = (room: string) => {
    stop(room);
    setTurns((current) => current.filter((t) => t.room !== room));
  };

  return (
    <Context.Provider value={{ turns, scope, streaming, setScope, setStreaming, send, stop, clear }}>
      {children}
    </Context.Provider>
  );
}

/** The main chat, or with a document id that document's own chat. */
export function useChat(documentId = '') {
  const chats = useContext(Context)!;
  const turns = chats.turns.filter((t) => t.room === documentId);
  return {
    turns,
    busy: turns.some((t) => t.pending),
    scope: chats.scope,
    setScope: chats.setScope,
    streaming: chats.streaming,
    setStreaming: chats.setStreaming,
    send: (question: string, scope = chats.scope) => {
      if (!documentId) chats.setScope(scope);
      chats.send(documentId, question, documentId || scope);
    },
    stop: () => chats.stop(documentId),
    clear: () => chats.clear(documentId),
  };
}
