import { useState } from 'react';
import { ArrowLeft, Layers, MessageSquare, Search as SearchIcon, Trash2 } from 'lucide-react';
import { Link, NavLink, useNavigate, useParams } from 'react-router-dom';
import { useChat } from '../chat';
import { FileIcon } from '../components/FileIcon';
import { StatusBadge } from '../components/StatusBadge';
import { useDocuments } from '../documents';
import { count, date, fileSize } from '../format';
import { Chat, ChatControls } from './Chat';
import { Chunks } from './Chunks';
import { Search } from './Search';

/** One document with its own chat, search and chunk list. */
export function DocumentPage() {
  const { id = '', tab } = useParams();
  const { documents, loading, error } = useDocuments();
  const doc = documents.find((d) => d.id === id);

  if (!doc) {
    return (
      <div className="page">
        {error ? <p className="error" role="alert">{error}</p>
          : <p className="mute">{loading ? 'Loading…' : 'This document no longer exists.'} <Link to="/documents">All documents</Link></p>}
      </div>
    );
  }

  const base = `/documents/${id}`;
  const facts = [
    fileSize(doc.fileSize),
    ...(doc.status === 'INDEXED' ? [count(doc.totalPages, 'page'), count(doc.totalChunks, 'chunk')] : []),
    `Uploaded ${date(doc.createdAt)}`,
  ];

  return (
    // the key gives each document fresh search filters and chunk lists
    <div className="doc-page" key={id}>
      <header className="doc-head">
        <div className="doc-title">
          <Link to="/documents" className="btn quiet icon" aria-label="All documents"><ArrowLeft size={18} aria-hidden /></Link>
          <FileIcon name={doc.filename} tile />
          <div>
            <h1 title={doc.filename}>{doc.filename}</h1>
            <span className="mute small">{facts.join(' · ')}</span>
          </div>
          <StatusBadge status={doc.status} />
          <DeleteButton id={id} />
        </div>
        {doc.status === 'INDEXED' && (
          <div className="row between">
            <nav className="tabs" aria-label="Document">
              <NavLink to={base} end><MessageSquare size={16} aria-hidden />Chat</NavLink>
              <NavLink to={`${base}/search`}><SearchIcon size={16} aria-hidden />Search</NavLink>
              <NavLink to={`${base}/chunks`}><Layers size={16} aria-hidden />Chunks</NavLink>
            </nav>
            {!tab && <ChatControls documentId={id} />}
          </div>
        )}
      </header>
      {doc.status !== 'INDEXED' ? (
        <div className="page">
          <p className="mute">{doc.status === 'FAILED'
            ? 'Indexing failed. Delete this document or upload the file again.'
            : 'Still indexing. Chat, search and chunks appear here when it is ready.'}</p>
        </div>
      ) : tab === 'search' ? <Search documentId={id} />
        : tab === 'chunks' ? <Chunks documentId={id} />
        : <Chat documentId={id} />}
    </div>
  );
}

function DeleteButton({ id }: { id: string }) {
  const navigate = useNavigate();
  const { remove } = useDocuments();
  const all = useChat();
  const own = useChat(id);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');

  const deleteIt = async () => {
    if (!confirming) return setConfirming(true);
    try {
      await remove(id);
      own.clear();
      if (all.scope === id) all.setScope('');
      navigate('/documents');
    } catch (e) {
      setError((e as Error).message);
      setConfirming(false);
    }
  };

  return (
    <>
      {error && <span className="small" role="alert" style={{ color: 'var(--danger)' }}>{error}</span>}
      <button className="btn danger" onClick={deleteIt} onBlur={() => setConfirming(false)}>
        <Trash2 size={16} aria-hidden />{confirming ? 'Confirm delete' : 'Delete'}
      </button>
    </>
  );
}
