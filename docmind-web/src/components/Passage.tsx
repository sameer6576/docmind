import { useState } from 'react';
import type { Citation } from '../api';

/** Extracted text is full of stray line breaks and Markdown marks; tidy it for reading. */
const tidy = (text: string) => text.replace(/^#+\s+/gm, '').replace(/\*\*|`{1,3}/g, '').replace(/\s+/g, ' ').trim();

function highlight(text: string, query: string) {
  const words = query.split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 3);
  if (!words.length) return text;
  // split with a capture group puts the matches at odd positions
  return text.split(new RegExp(`(${words.join('|')})`, 'giu')).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
}

export function Passage({ citation, query }: { citation: Citation; query: string }) {
  const [open, setOpen] = useState(false);
  const text = tidy(citation.snippet);
  const score = citation.similarityScore == null ? null : Math.round(citation.similarityScore * 100);

  return (
    <div className="passage">
      <div className="row between mute small">
        <span>{citation.pageNumber != null ? `Page ${citation.pageNumber}` : `Section ${(citation.chunkIndex ?? 0) + 1}`}</span>
        {score != null && (
          <span className="match"><span className="meter" aria-hidden="true"><i style={{ width: `${score}%` }} /></span>{score}% match</span>
        )}
      </div>
      <p className={open ? undefined : 'lines'}>{highlight(text, query)}</p>
      {text.length > 280 && <button className="btn quiet" onClick={() => setOpen(!open)}>{open ? 'Show less' : 'Show more'}</button>}
    </div>
  );
}
