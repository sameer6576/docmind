import { useSearchParams } from 'react-router-dom';
import { useDocuments } from '../documents';
import { count, fileSize } from '../format';
import { DocumentDialog } from '../components/DocumentDialog';
import { FileIcon } from '../components/FileIcon';
import { StatusBadge } from '../components/StatusBadge';
import { UploadBox } from '../components/UploadBox';

export function Documents() {
  const { documents, loading, error } = useDocuments();
  const [params, setParams] = useSearchParams();
  const open = documents.find((d) => d.id === params.get('open'));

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
          <div className="doc-row" key={d.id}>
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
            <button className="btn" aria-label={`Details for ${d.filename}`} onClick={() => setParams({ open: d.id })}>Details</button>
          </div>
        ))}
      </section>
      {open && <DocumentDialog key={open.id} document={open} onClose={() => setParams({})} />}
    </div>
  );
}
