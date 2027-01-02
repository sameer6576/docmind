import type { Citation } from './api';

export function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export const date = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

export const count = (n: number | null, word: string) => `${n ?? '–'} ${word}${n === 1 ? '' : 's'}`;

export const statusLabel = (status: string) => status.charAt(0) + status.slice(1).toLowerCase();

export const place = (c: Citation) =>
  c.pageNumber != null ? `Page ${c.pageNumber}` : `Section ${(c.chunkIndex ?? 0) + 1}`;

export function where(citation: Citation) {
  const parts = [];
  if (citation.pageNumber != null) parts.push(`Page ${citation.pageNumber}`);
  if (citation.similarityScore != null) parts.push(`${Math.round(citation.similarityScore * 100)}% match`);
  return parts.join(' · ');
}
