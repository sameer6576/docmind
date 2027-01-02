import { Files } from 'lucide-react';
import { useDocuments } from '../documents';
import { Pick } from './Pick';

export function ScopeSelect({ value, onChange }: { value: string; onChange: (documentId: string) => void }) {
  const indexed = useDocuments().documents.filter((d) => d.status === 'INDEXED');
  return (
    <Pick icon={Files} label="Documents to use" value={value} onChange={onChange}>
      <option value="">All documents ({indexed.length})</option>
      {indexed.map((d) => <option key={d.id} value={d.id}>{d.filename}</option>)}
    </Pick>
  );
}
