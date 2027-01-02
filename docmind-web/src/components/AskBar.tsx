import { useState, type KeyboardEvent } from 'react';
import { ArrowUp, Search, Square } from 'lucide-react';

interface Props {
  label: string;
  onSubmit: (text: string) => void;
  initial?: string;
  busy?: boolean;
  onStop?: () => void;
  search?: boolean;
  autoFocus?: boolean;
}

export function AskBar({ label, onSubmit, initial = '', busy, onStop, search, autoFocus }: Props) {
  const [text, setText] = useState(initial);

  const submit = () => {
    const value = text.trim();
    if (!value || busy) return;
    onSubmit(value);
    if (!initial) setText('');
  };

  const keyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <form className="ask" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      {search && <Search size={18} aria-hidden />}
      <textarea aria-label={label} placeholder={label} rows={1} value={text} autoFocus={autoFocus}
        onChange={(e) => setText(e.target.value)} onKeyDown={keyDown} />
      {busy && onStop ? (
        <button type="button" className="btn" onClick={onStop}><Square size={14} fill="currentColor" aria-hidden />Stop</button>
      ) : (
        <button className="btn primary" disabled={!text.trim() || busy}>{search ? 'Search' : <>Ask<ArrowUp size={16} aria-hidden /></>}</button>
      )}
    </form>
  );
}
