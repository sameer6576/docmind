import { useEffect, useRef, useState } from 'react';
import { MessageSquare, Trash2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { search, type Citation, type DocumentInfo } from '../api';
import { useChat } from '../chat';
import { useDocuments } from '../documents';
import { date, fileSize } from '../format';
import { FileIcon } from './FileIcon';
import { StatusBadge } from './StatusBadge';

export function DocumentDialog({ document: doc, onClose }: { document: DocumentInfo; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const chat = useChat();
  const { remove } = useDocuments();
  const [passages, setPassages] = useState<Citation[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  useEffect(() => {
    if (doc.status !== 'INDEXED') return;
    // the API cannot list chunks, so show a few found by searching inside this document
    search(doc.filename, { documentId: doc.id, topK: 3, minSimilarity: 0 })
      .then((found) => setPassages(found.sort((a, b) => (a.chunkIndex ?? 0) - (b.chunkIndex ?? 0))))
      .catch(() => setPassages([]));
  }, [doc.id, doc.filename, doc.status]);

  const deleteIt = async () => {
    if (!confirming) return setConfirming(true);
    try {
      await remove(doc.id);
      if (chat.scope === doc.id) chat.setScope('');
      onClose();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const chatWith = () => {
    chat.clear();
    chat.setScope(doc.id);
    navigate('/chat');
  };

  const stats = [
    ['File size', fileSize(doc.fileSize)],
    ['Chunks', doc.totalChunks ?? '–'],
    ['Pages', doc.totalPages ?? '–'],
    ['Uploaded', date(doc.createdAt)],
  ];

  return (
    <dialog ref={ref} aria-label={doc.filename} onClose={onClose}>
      <div className="dialog-part">
        <div className="title" style={{ gap: 12 }}>
          <FileIcon name={doc.filename} tile />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 style={{ fontSize: 18, overflowWrap: 'anywhere' }}>{doc.filename}</h2>
            <StatusBadge status={doc.status} />
          </div>
          <button className="btn quiet icon" aria-label="Close" onClick={onClose}><X size={18} aria-hidden /></button>
        </div>
      </div>
      <div className="dialog-part">
        <div className="stats">
          {stats.map(([name, value]) => (
            <div className="card stat" key={name}><div className="mute small">{name}</div><strong>{value}</strong></div>
          ))}
        </div>
      </div>
      {passages.length > 0 && (
        <div className="dialog-part">
          <h2>Sample passages</h2>
          {passages.map((p, i) => (
            <div className="card source" key={i}>
              <span className="mute small">Chunk #{p.chunkIndex}</span>
              <p className="clamp">{p.snippet}</p>
            </div>
          ))}
        </div>
      )}
      <div className="dialog-part">
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row between">
          <button className="btn danger" onClick={deleteIt}><Trash2 size={16} aria-hidden />{confirming ? 'Confirm delete' : 'Delete document'}</button>
          <button className="btn primary" disabled={doc.status !== 'INDEXED'} onClick={chatWith}><MessageSquare size={16} aria-hidden />Chat with document</button>
        </div>
      </div>
    </dialog>
  );
}
