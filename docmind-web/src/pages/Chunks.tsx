import { useEffect, useState } from 'react';
import { Layers, Search } from 'lucide-react';
import { listChunks, type Chunk } from '../api';
import { highlight } from '../components/Passage';
import { count } from '../format';

const PAGE = 50;

export function Chunks({ documentId }: { documentId: string }) {
  const [filter, setFilter] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [chunks, setChunks] = useState<Chunk[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const text = filter.trim();

  useEffect(() => {
    const controller = new AbortController();
    const offset = limit - PAGE;
    const timer = setTimeout(async () => {
      try {
        const page = await listChunks(documentId, { q: text, offset, limit: PAGE }, controller.signal);
        setChunks((current) => (offset ? [...(current ?? []).slice(0, offset), ...page.chunks] : page.chunks));
        setTotal(page.total);
        setError('');
      } catch (e) {
        if (!controller.signal.aborted) setError((e as Error).message);
      }
    }, text ? 250 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [documentId, text, limit]);

  return (
    <div className="page narrow">
      <label className="pick filter">
        <Search size={16} aria-hidden />
        <input type="search" aria-label="Filter chunks by text" placeholder="Filter chunks by text" value={filter}
          onChange={(e) => { setFilter(e.target.value); setLimit(PAGE); }} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      {chunks && <h2 className="mute" role="status">{count(total, 'chunk')}{text && ` containing “${text}”`}</h2>}
      {chunks?.length === 0 && (
        <div className="empty">
          <span className="chip-icon"><Layers size={24} aria-hidden /></span>
          <strong>No chunks to show</strong>
          <p>The filter looks for this exact text. To search by meaning, use the Search tab.</p>
        </div>
      )}
      {chunks?.map((chunk) => <ChunkCard key={chunk.chunkIndex} chunk={chunk} filter={text} />)}
      {chunks && chunks.length > 0 && chunks.length < total && (
        <button className="btn" style={{ alignSelf: 'center' }} onClick={() => setLimit(chunks.length + PAGE)}>
          Load more ({total - chunks.length} left)
        </button>
      )}
    </div>
  );
}

function ChunkCard({ chunk, filter }: { chunk: Chunk; filter: string }) {
  const [open, setOpen] = useState(false);
  // keep the line breaks, which carry the document's structure, but not the runs of blank ones
  const text = chunk.content.replace(/[ \t]+/g, ' ').replace(/\s*\n\s*\n\s*/g, '\n\n').trim();
  const long = text.length > 500 || text.split('\n').length > 6;

  return (
    <article className="card passage chunk">
      <div className="row between small">
        <strong>Chunk {chunk.chunkIndex + 1}</strong>
        <span className="mute">{chunk.pageNumber != null && `Page ${chunk.pageNumber} · `}{count(text.length, 'character')}</span>
      </div>
      {/* a filtered chunk opens in full, so the match is never hidden */}
      <p className={open || filter ? undefined : 'lines'}>{highlight(text, filter ? [filter] : [])}</p>
      {long && !filter && <button className="btn quiet" onClick={() => setOpen(!open)}>{open ? 'Show less' : 'Show more'}</button>}
    </article>
  );
}
