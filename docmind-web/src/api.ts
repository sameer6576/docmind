export type DocumentStatus = 'UPLOADING' | 'PROCESSING' | 'INDEXED' | 'FAILED';

export interface DocumentInfo {
  id: string;
  filename: string;
  contentType: string;
  fileSize: number;
  totalPages: number | null;
  totalChunks: number | null;
  status: DocumentStatus;
  errorMessage: string | null;
  createdAt: string;
}

export interface Citation {
  documentId: string | null;
  fileName: string;
  chunkIndex: number | null;
  pageNumber: number | null;
  snippet: string;
  similarityScore: number | null;
}

export interface Chunk {
  chunkIndex: number;
  pageNumber: number | null;
  content: string;
}

export interface Scope {
  documentId?: string;
  topK?: number;
  minSimilarity?: number;
}

interface Envelope<T> {
  success: boolean;
  message: string | null;
  data: T;
}

const BASE = '/api/v1';

async function failure(response: Response): Promise<Error> {
  const body = await response.json().catch(() => null);
  return new Error(body?.message ?? `Could not reach the server (${response.status})`);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(BASE + path, init);
  if (!response.ok) throw await failure(response);
  return ((await response.json()) as Envelope<T>).data;
}

const json = (body: unknown, signal?: AbortSignal): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
  signal,
});

export const listDocuments = () => request<DocumentInfo[]>('/documents');

export const deleteDocument = (id: string) => request<null>(`/documents/${id}`, { method: 'DELETE' });

export const listChunks = (id: string, { q, offset, limit }: { q: string; offset: number; limit: number }, signal?: AbortSignal) =>
  request<{ total: number; chunks: Chunk[] }>(
    `/documents/${id}/chunks?${new URLSearchParams({ q, offset: `${offset}`, limit: `${limit}` })}`,
    { signal },
  );

export function uploadDocument(file: File) {
  const form = new FormData();
  form.append('file', file);
  return request<unknown>('/documents/upload', { method: 'POST', body: form });
}

export const ask = (question: string, scope: Scope, signal?: AbortSignal) =>
  request<{ answer: string; citations: Citation[] }>('/chat/query', json({ question, ...scope }, signal));

export const search = (query: string, { minSimilarity, ...scope }: Scope, signal?: AbortSignal) =>
  request<{ matches: Citation[] }>(
    '/chat/search/similarity',
    json({ query, ...scope, similaritySearch: minSimilarity }, signal),
  ).then((result) => result.matches);

/** Reads the server-sent events from /chat/stream and hands each token to onToken. */
export async function streamAnswer(
  question: string,
  scope: Scope,
  onToken: (token: string) => void,
  signal: AbortSignal,
) {
  const response = await fetch(`${BASE}/chat/stream`, json({ question, ...scope }, signal));
  if (!response.ok || !response.body) throw await failure(response);

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const events = buffer.split('\n\n');
    buffer = events.pop() ?? '';
    for (const event of events) {
      // Spring writes "data: " before every line, so exactly one space is framing
      const token = event
        .split('\n')
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).replace(/^ /, ''))
        .join('\n');
      if (token === '[DONE]') return;
      onToken(token);
    }
  }
  // the backend ends every complete answer with [DONE]
  throw new Error('The answer was cut off before it finished.');
}
