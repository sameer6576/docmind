import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDocuments } from '../documents';
import { count, fileSize } from '../format';
import { FileIcon } from '../components/FileIcon';
import { StatusBadge } from '../components/StatusBadge';
import { UploadBox } from '../components/UploadBox';

export function Documents() {
  const { documents, loading, error } = useDocuments();

  return (
    <div className="page">
      <h1>Documents</h1>
      <UploadBox />
      {error && <p className="error" role="alert">{error}</p>}
      <section className="card" aria-label="Your documents">
        <div className="row between" style={{ padding: '12px 20px' }}>
          <h2>{loading ? 'Loading…' : count(documents.length, 'document')}</h2>
          <span className="mute">Newest first</span>
        </div>
        {documents.map((d) => (
          <Link className="doc-row" key={d.id} to={`/documents/${d.id}`}>
            <FileIcon name={d.filename} tile />
            <div className="doc-name">
              <strong>{d.filename}</strong>
              <div className="mute small">
                {fileSize(d.fileSize)}
                {d.status === 'INDEXED' && ` · ${count(d.totalPages, 'page')} · ${count(d.totalChunks, 'chunk')}`}
              </div>
              {d.status === 'FAILED' && <div className="small" style={{ color: 'var(--danger)' }}>Indexing failed. Delete it or upload the file again.</div>}
            </div>
            <StatusBadge status={d.status} />
            <ChevronRight size={18} className="mute" aria-hidden />
          </Link>
        ))}
      </section>
    </div>
  );
}
