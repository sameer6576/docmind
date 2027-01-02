import { CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react';
import type { DocumentStatus } from '../api';
import { statusLabel } from '../format';

export function StatusBadge({ status }: { status: DocumentStatus }) {
  const Icon = status === 'INDEXED' ? CircleCheck : status === 'FAILED' ? CircleAlert : LoaderCircle;
  const busy = status === 'PROCESSING' || status === 'UPLOADING';
  return <span className={`badge ${status}`}><Icon size={13} className={busy ? 'spin' : ''} aria-hidden />{statusLabel(status)}</span>;
}
