import { useRef, useState, type DragEvent } from 'react';
import { CloudUpload, LoaderCircle } from 'lucide-react';
import { useDocuments } from '../documents';

export function UploadBox({ compact }: { compact?: boolean }) {
  const { uploading, uploadErrors, upload } = useDocuments();
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    void upload([...e.dataTransfer.files]);
  };

  const dropZone = {
    onDrop: drop,
    onDragOver: (e: DragEvent) => { e.preventDefault(); setOver(true); },
    onDragLeave: () => setOver(false),
  };
  const choose = () => input.current?.click();

  return (
    <>
      {compact ? (
        <button className={over ? 'drop compact over' : 'drop compact'} onClick={choose} {...dropZone}>
          <CloudUpload size={20} aria-hidden />
          <div><strong>Upload or drop files</strong><span className="mute small">PDF, DOCX, TXT, MD, CSV</span></div>
        </button>
      ) : (
        <div className={over ? 'drop over' : 'drop'} {...dropZone}>
          <span className="chip-icon"><CloudUpload size={20} aria-hidden /></span>
          <strong>Drop files here to add them</strong>
          <span className="mute small">PDF, DOCX, TXT, MD or CSV · 25 MB per file</span>
          <button className="btn primary" onClick={choose}>Choose files</button>
        </div>
      )}
      <input ref={input} type="file" multiple hidden accept=".pdf,.docx,.txt,.md,.csv"
        onChange={(e) => { void upload([...(e.target.files ?? [])]); e.target.value = ''; }} />
      {uploading.length > 0 && (
        <p className="mute title" role="status"><LoaderCircle size={16} className="spin" aria-hidden />Uploading and indexing: {uploading.join(', ')}</p>
      )}
      {uploadErrors.map((message) => <p className="error" role="alert" key={message}>{message}</p>)}
    </>
  );
}
