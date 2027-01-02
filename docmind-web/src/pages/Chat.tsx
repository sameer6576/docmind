import { useEffect, useRef } from 'react';
import { ChevronDown, Download, MessageSquare, Trash2 } from 'lucide-react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useChat, type Turn } from '../chat';
import { AskBar } from '../components/AskBar';
import { CopyButton } from '../components/CopyButton';
import { FileIcon } from '../components/FileIcon';
import { ScopeSelect } from '../components/ScopeSelect';
import { where } from '../format';

function exportChat(turns: Turn[]) {
  const text = turns
    .map((t) => {
      const sources = t.citations.map((c) => `- ${c.fileName} (${where(c)})`).join('\n');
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

export function Chat() {
  const { turns, busy, scope, setScope, streaming, setStreaming, send, stop, clear } = useChat();
  const end = useRef<HTMLDivElement>(null);
  const length = turns.at(-1)?.answer.length;

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [turns.length, length]);

  return (
    <>
      <header className="chat-head row between">
        <h1>{turns[0]?.question ?? 'New chat'}</h1>
        <div className="row">
          <ScopeSelect value={scope} onChange={setScope} />
          <label className="row mute">
            <input type="checkbox" checked={streaming} onChange={(e) => setStreaming(e.target.checked)} />
            Stream answer
          </label>
          <button className="btn" disabled={!turns.length || busy} onClick={() => exportChat(turns)}><Download size={16} aria-hidden />Export</button>
          <button className="btn" disabled={!turns.length} onClick={clear}><Trash2 size={16} aria-hidden />Clear</button>
        </div>
      </header>
      <div className="page narrow thread">
        {!turns.length && (
          <div className="empty">
            <span className="chip-icon"><MessageSquare size={24} aria-hidden /></span>
            <strong>Ask anything about your documents</strong>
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
            {t.citations.length > 0 && (
              <div className="grid" aria-label="Sources">
                {t.citations.map((c, i) => (
                  <details key={i} className="card source">
                    <summary><span className="title"><FileIcon name={c.fileName} /><strong>{i + 1}. {c.fileName}</strong><ChevronDown size={14} aria-hidden /></span><span className="mute small">{where(c)}</span></summary>
                    <p>{c.snippet}</p>
                  </details>
                ))}
              </div>
            )}
            {!t.pending && t.answer && <div><CopyButton text={t.answer} /></div>}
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
