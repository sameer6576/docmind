import { CalendarCheck, Lightbulb, ListChecks, MessageCircleQuestionMark } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useChat } from '../chat';
import { AskBar } from '../components/AskBar';
import { FileIcon } from '../components/FileIcon';
import { ScopeSelect } from '../components/ScopeSelect';
import { useDocuments } from '../documents';
import { date, statusLabel } from '../format';

const STARTERS = [
  [ListChecks, 'Summarise key points', 'Summarise the key points and highlights.'],
  [MessageCircleQuestionMark, 'Questions and answers', 'What are the most important questions and answers covered?'],
  [CalendarCheck, 'Action items and deadlines', 'List all action items, deadlines and responsibilities mentioned.'],
  [Lightbulb, 'Explain the concepts', 'Explain the main concepts in plain language.'],
] as const;

export function Home() {
  const navigate = useNavigate();
  const { documents, error } = useDocuments();
  const { send, clear, scope, setScope } = useChat();

  const start = (question: string) => {
    clear();
    send(question);
    navigate('/chat');
  };

  return (
    <div className="page narrow hero">
      <h1>What do you want to know?</h1>
      <AskBar label="Ask a question about your documents" onSubmit={start} />
      <div className="row center"><ScopeSelect value={scope} onChange={setScope} /></div>
      <div className="grid two">
        {STARTERS.map(([Icon, title, question]) => (
          <button key={title} className="card tile side-by" onClick={() => start(question)}>
            <span className="chip-icon"><Icon size={18} aria-hidden /></span>
            <div><strong>{title}</strong><span className="mute">{question}</span></div>
          </button>
        ))}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row between">
        <h2>Recent documents</h2>
        <Link to="/documents">{documents.length ? 'View all' : 'Upload your first document'}</Link>
      </div>
      <div className="grid">
        {documents.slice(0, 3).map((d) => (
          <Link key={d.id} to={`/documents?open=${d.id}`} className="card tile side-by">
            <FileIcon name={d.filename} tile />
            <div><strong>{d.filename}</strong><span className="mute small">{statusLabel(d.status)} · {date(d.createdAt)}</span></div>
          </Link>
        ))}
      </div>
    </div>
  );
}
