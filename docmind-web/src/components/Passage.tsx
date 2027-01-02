import { useState } from 'react';
import type { Citation } from '../api';
import { place } from '../format';

/** Extracted text is full of stray line breaks and Markdown marks; tidy it for reading. */
const tidy = (text: string) => text.replace(/^#+\s+/gm, '').replace(/\*\*|`{1,3}/g, '').replace(/\s+/g, ' ').trim();

const wordsOf = (query: string) => query.split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 3);

/** Marks every occurrence of the given terms, ignoring case and the kind of spacing between words. */
export function highlight(text: string, terms: string[]) {
  if (!terms.length) return text;
  const escaped = terms.map((term) => term.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(/\s+/g, '\\s+'));
  // split with a capture group puts the matches at odd positions
  return text.split(new RegExp(`(${escaped.join('|')})`, 'giu')).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
}

export function Passage({ citation, query }: { citation: Citation; query: string }) {
  const [open, setOpen] = useState(false);
  const text = tidy(citation.snippet);
  const score = citation.similarityScore == null ? null : Math.round(citation.similarityScore * 100);

  return (
    <div className="passage">
      <div className="row between mute small">
        <span>{place(citation)}</span>
        {score != null && (
          <span className="match"><span className="meter" aria-hidden="true"><i style={{ width: `${score}%` }} /></span>{score}% match</span>
        )}
      </div>
      <p className={open ? undefined : 'lines'}>{highlight(text, wordsOf(query))}</p>
      {text.length > 280 && <button className="btn quiet" onClick={() => setOpen(!open)}>{open ? 'Show less' : 'Show more'}</button>}
    </div>
  );
}
