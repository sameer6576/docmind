import { useEffect, useState } from 'react';
import { ChevronRight, Gauge, ListFilter, MessageSquare, SearchX, Sparkles, TextSearch } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ask, search, type Citation } from '../api';
import { useChat } from '../chat';
import { AskBar } from '../components/AskBar';
import { CopyButton } from '../components/CopyButton';
import { FileIcon } from '../components/FileIcon';
import { Passage } from '../components/Passage';
import { ScopeSelect } from '../components/ScopeSelect';
import { Pick } from '../components/Pick';
import { count } from '../format';

/** Searches everything, or with a document id only that document. */
export function Search({ documentId: only }: { documentId?: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  const chat = useChat(only);
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const [documentId, setDocumentId] = useState(only ?? '');
  const [topK, setTopK] = useState(5);
  const [minimum, setMinimum] = useState(30);
  const [matches, setMatches] = useState<Citation[] | null>(null);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [run, setRun] = useState(0);

  useEffect(() => {
    setMatches(null);
    setAnswer('');
    setError('');
    if (!query) return;
    const controller = new AbortController();
    const scope = { documentId: documentId || undefined, topK, minSimilarity: minimum / 100 };
    // wait briefly so dragging a filter does not send a request per step
    const timer = setTimeout(async () => {
      try {
        const found = await search(query, scope, controller.signal);
        setMatches(found);
        if (found.length) setAnswer((await ask(query, scope, controller.signal)).answer);
      } catch (e) {
        if (!controller.signal.aborted) setError((e as Error).message);
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, documentId, topK, minimum, run]);

  const submit = (text: string) => {
    setParams({ q: text });
    setRun((n) => n + 1);
  };

  const continueInChat = () => {
    chat.clear();
    chat.send(query, documentId);
    navigate(only ? `/documents/${only}` : '/chat');
  };

  const groups = new Map<string, Citation[]>();
  for (const match of matches ?? []) {
    const key = match.documentId ?? match.fileName;
    groups.set(key, [...(groups.get(key) ?? []), match]);
  }

  return (
    <div className="page narrow">
      {!only && <h1>Search</h1>}
      <div className="results" style={{ gap: 10 }}>
        <AskBar key={`${location.state?.focus ?? ''}${query}`} label={only ? 'Search this document' : 'Search your documents'} initial={query}
          search onSubmit={submit} autoFocus />
        <div className="row" role="group" aria-label="Filters">
          {!only && <ScopeSelect value={documentId} onChange={setDocumentId} />}
          <Pick icon={ListFilter} label="Number of results" value={topK} onChange={(v) => setTopK(Number(v))}>
            {[3, 5, 10, 20].map((n) => <option key={n} value={n}>Top {n}</option>)}
          </Pick>
          <Pick icon={Gauge} label="Minimum match" value={minimum} onChange={(v) => setMinimum(Number(v))}>
            <option value={0}>Any match</option>
            {[20, 30, 40, 50, 70].map((n) => <option key={n} value={n}>{n}% match or more</option>)}
          </Pick>
        </div>
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      {!query && (
        <div className="empty">
          <span className="chip-icon"><TextSearch size={24} aria-hidden /></span>
          <strong>Find the exact passage</strong>
          <p>Search by meaning, not just keywords. You get a short answer and the passages it came from.</p>
        </div>
      )}

      {query && !matches && !error && (
        <div className="card passage" role="status" aria-label="Searching">
          {['40%', '100%', '92%', '70%'].map((width) => <div key={width} className="bone" style={{ width }} />)}
        </div>
      )}

      {matches?.length === 0 && (
        <div className="empty">
          <span className="chip-icon"><SearchX size={24} aria-hidden /></span>
          <strong>No matching passages</strong>
          <p>Try other words{!only && ', all documents'} or a lower minimum match.</p>
        </div>
      )}

      {matches && matches.length > 0 && (
        <div className="results">
          <section className="answer-box" aria-label="Answer">
            <h2 className="title"><Sparkles size={16} aria-hidden />Answer</h2>
            {answer ? <div className="answer"><Markdown remarkPlugins={[remarkGfm]}>{answer}</Markdown></div>
              : error ? <p className="mute">No answer could be written. The passages are below.</p>
              : <div role="status" aria-label="Writing an answer" className="results" style={{ gap: 8 }}><div className="bone" style={{ width: '90%' }} /><div className="bone" style={{ width: '60%' }} /></div>}
            <div className="row">
              <button className="btn" onClick={continueInChat}><MessageSquare size={16} aria-hidden />Continue in chat</button>
              {answer && <CopyButton text={answer} />}
            </div>
          </section>
          <h2 className="mute">{count(matches.length, 'passage')}{!only && ` in ${count(groups.size, 'document')}`}</h2>
          {[...groups].map(([key, found]) => (
            <article className="card" key={key}>
              {!only && (
                <header className="group-head">
                  <FileIcon name={found[0].fileName} tile />
                  <div><h3>{found[0].fileName}</h3></div>
                  {found[0].documentId && <Link className="btn quiet" to={`/documents/${found[0].documentId}`}>Open<ChevronRight size={16} aria-hidden /></Link>}
                </header>
              )}
              {found.map((match, i) => <Passage key={i} citation={match} query={query} />)}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
