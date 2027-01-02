import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export function CopyButton({ text }: { text: string }) {
  const [label, setLabel] = useState('Copy');
  const copy = () =>
    navigator.clipboard.writeText(text).then(() => setLabel('Copied'), () => setLabel('Could not copy'));
  return (
    <button className="btn quiet" onClick={copy}>
      {label === 'Copied' ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}{label}
    </button>
  );
}
