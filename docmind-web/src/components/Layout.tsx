import { useEffect } from 'react';
import { BookOpenText, FolderOpen, House, MessageSquare, Plus, Search } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useChat } from '../chat';
import { useDocuments } from '../documents';
import { statusLabel } from '../format';
import { FileIcon } from './FileIcon';
import { ThemeToggle } from './ThemeToggle';
import { UploadBox } from './UploadBox';

export function Layout() {
  const navigate = useNavigate();
  const { documents } = useDocuments();
  const { clear } = useChat();
  // the Documents page has its own, larger upload area
  const sideUpload = useLocation().pathname !== '/documents';

  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        navigate('/search', { state: { focus: Date.now() } });
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [navigate]);

  return (
    <div className="app">
      <ThemeToggle />
      <nav className="side" aria-label="Main">
        <Link to="/" className="brand"><span className="logo"><BookOpenText size={16} aria-hidden /></span>DocMind</Link>
        <button className="btn side-extra" onClick={() => { clear(); navigate('/chat'); }}><Plus size={16} aria-hidden />New chat</button>
        <NavLink to="/" end className="nav"><House size={17} aria-hidden />Home</NavLink>
        <NavLink to="/chat" className="nav"><MessageSquare size={17} aria-hidden />Chat</NavLink>
        <NavLink to="/search" className="nav" title="⌘K or Ctrl+K"><Search size={17} aria-hidden />Search<kbd aria-hidden="true">⌘K</kbd></NavLink>
        <NavLink to="/documents" end className="nav"><FolderOpen size={17} aria-hidden />Documents</NavLink>
        {sideUpload && <div className="side-upload"><UploadBox compact /></div>}
        <div className="side-label">KNOWLEDGE BASE · {documents.length}</div>
        {documents.slice(0, 8).map((d) => (
          <NavLink key={d.id} to={`/documents/${d.id}`} className="side-file" title={d.filename}>
            <FileIcon name={d.filename} /><span className="name">{d.filename}</span>
            <span className={`dot ${d.status}`} role="img" aria-label={statusLabel(d.status)} />
          </NavLink>
        ))}
      </nav>
      <main className="main"><Outlet /></main>
    </div>
  );
}
