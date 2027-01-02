import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { deleteDocument, listDocuments, uploadDocument, type DocumentInfo } from './api';

interface Documents {
  documents: DocumentInfo[];
  loading: boolean;
  error: string | null;
  uploading: string[];
  uploadErrors: string[];
  upload: (files: File[]) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

const Context = createContext<Documents | null>(null);

export function DocumentsProvider({ children }: { children: ReactNode }) {
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState<string[]>([]);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);

  const refresh = useCallback(async () => {
    try {
      setDocuments(await listDocuments());
      setError(null);
    } catch {
      setError('Could not load documents. Check that the backend is running.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const busy = uploading.length > 0 || documents.some((d) => d.status === 'PROCESSING' || d.status === 'UPLOADING');
  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(refresh, 3000);
    return () => clearInterval(timer);
  }, [busy, refresh]);

  // one request per file, which keeps each one under the server's request size limit
  const upload = async (files: File[]) => {
    setUploadErrors([]);
    setUploading((current) => [...current, ...files.map((f) => f.name)]);
    for (const file of files) {
      try {
        if (file.size > 25 * 1024 * 1024) throw new Error('Larger than 25 MB');
        await uploadDocument(file);
      } catch (e) {
        setUploadErrors((current) => [...current, `${file.name}: ${(e as Error).message}`]);
      }
      setUploading((current) => {
        const index = current.indexOf(file.name);
        return current.filter((_, i) => i !== index);
      });
      await refresh();
    }
  };

  const remove = async (id: string) => {
    await deleteDocument(id);
    await refresh();
  };

  return (
    <Context.Provider value={{ documents, loading, error, uploading, uploadErrors, upload, remove }}>
      {children}
    </Context.Provider>
  );
}

export const useDocuments = () => useContext(Context)!;
