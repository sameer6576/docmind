import { useEffect, useRef } from 'react';
import { Download, Info, MessageSquare, Trash2 } from 'lucide-react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useChat, type Turn } from '../chat';
import { AskBar } from '../components/AskBar';
import { CopyButton } from '../components/CopyButton';
import { ScopeSelect } from '../components/ScopeSelect';
import { Sources } from '../components/Sources';
import { seconds, where } from '../format';

function exportChat(turns: Turn[]) {
  const text = turns
    .map((t) => {
      const sources = (t.citations ?? []).map((c) => `- ${c.fileName} (${where(c)})`).join('\n');
      return `## ${t.question}\n\n${t.answer}${sources ? `\n\nSources:\n${sources}` : ''}`;
    })
    .join('\n\n');
  const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'docmind-chat.md';
  link.click();
  URL.revokeObjectURL(url);
}

export function ChatControls({ documentId }: { documentId?: string }) {
  const { turns, busy, streaming, setStreaming, clear } = useChat(documentId);
  return (
    <div className="row">
      <label className="switch" title="Show the answer as it is written">
        <input type="checkbox" role="switch" checked={streaming} onChange={(e) => setStreaming(e.target.checked)} />
        Stream
      </label>
      <button className="btn" disabled={!turns.length || busy} onClick={() => exportChat(turns)}><Download size={16} aria-hidden />Export</button>
      <button className="btn" disabled={!turns.length} onClick={clear}><Trash2 size={16} aria-hidden />Clear</button>
    </div>
  );
}

/** The main chat, or with a document id the chat on that document's page. */
export function Chat({ documentId }: { documentId?: string }) {
  const { turns, busy, scope, setScope, send, stop } = useChat(documentId);
  const end = useRef<HTMLDivElement>(null);
  const length = turns.at(-1)?.answer.length;

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [turns.length, length]);

  return (
    <>
      {!documentId && (
        <header className="chat-head row between">
          <h1>{turns[0]?.question ?? 'New chat'}</h1>
          <div className="row">
            <ScopeSelect value={scope} onChange={setScope} />
            <ChatControls />
          </div>
        </header>
      )}
      <div className="page narrow thread">
        {!turns.length && (
          <div className="empty">
            <span className="chip-icon"><MessageSquare size={24} aria-hidden /></span>
            <strong>Ask anything about {documentId ? 'this document' : 'your documents'}</strong>
            <p>Each question is answered on its own, without earlier messages.</p>
          </div>
        )}
        {turns.map((t) => (
          <section key={t.id} style={{ display: 'contents' }}>
            <div className="you">{t.question}</div>
            <div className="answer" aria-busy={t.pending}>
              <Markdown remarkPlugins={[remarkGfm]}>{t.answer}</Markdown>
              {t.pending && <span className="caret" role="img" aria-label="Writing" />}
            </div>
            {!t.pending && !t.answer && !t.error && <p className="mute">Stopped before an answer arrived.</p>}
            {t.error && <p className="error" role="alert">{t.error}</p>}
            {t.citations && t.citations.length > 0 && <Sources citations={t.citations} />}
            {!t.pending && t.answer && t.citations?.length === 0 && (
              <p className="mute small title"><Info size={14} aria-hidden />No matching passages found. Answered from general knowledge, not your documents.</p>
            )}
            {!t.pending && t.answer && (
              <div className="row">
                <CopyButton text={t.answer} />
                {t.tookMs != null && <span className="mute small">Answered in {seconds(t.tookMs)}</span>}
              </div>
            )}
          </section>
        ))}
        <div ref={end} />
      </div>
      <div className="composer">
        <div className="page narrow" style={{ paddingBlock: 0, gap: 6 }}>
          <AskBar label="Ask a question" onSubmit={send} busy={busy} onStop={stop} autoFocus />
          <p className="mute small" style={{ textAlign: 'center' }}>Enter to send · Shift+Enter for a new line</p>
        </div>
      </div>
    </>
  );
}
