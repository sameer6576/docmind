import { useEffect, useRef, useState } from 'react';
import type { Citation } from '../api';
import { place } from '../format';
import { FileIcon } from './FileIcon';
import { Passage } from './Passage';

/** One line per document with a chip per passage; the chosen passage opens below, full width. */
export function Sources({ citations }: { citations: Citation[] }) {
  const [selected, setSelected] = useState<Citation | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selected) panel.current?.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  const files = new Map<string, Citation[]>();
  for (const c of citations) {
    const key = c.documentId ?? c.fileName;
    files.set(key, [...(files.get(key) ?? []), c]);
  }

  return (
    <section className="sources" aria-label="Sources">
      <h2 className="mute small">Sources</h2>
      {[...files].map(([key, found]) => (
        <div className="source-file" key={key}>
          <span className="title"><FileIcon name={found[0].fileName} /><span className="name">{found[0].fileName}</span></span>
          {found.map((c, i) => (
            <button key={i} className="chip" aria-expanded={c === selected} onClick={() => setSelected(c === selected ? null : c)}>
              {place(c)}
            </button>
          ))}
        </div>
      ))}
      {selected && (
        <div className="card source-panel" ref={panel}>
          <Passage key={citations.indexOf(selected)} citation={selected} query="" />
        </div>
      )}
    </section>
  );
}
