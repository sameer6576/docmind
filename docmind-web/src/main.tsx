import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ChatProvider } from './chat';
import { Layout } from './components/Layout';
import { DocumentsProvider } from './documents';
import { Chat } from './pages/Chat';
import { DocumentPage } from './pages/DocumentPage';
import { Documents } from './pages/Documents';
import { Home } from './pages/Home';
import { Search } from './pages/Search';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DocumentsProvider>
      <ChatProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="chat" element={<Chat />} />
              <Route path="search" element={<Search />} />
              <Route path="documents" element={<Documents />} />
              <Route path="documents/:id/:tab?" element={<DocumentPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ChatProvider>
    </DocumentsProvider>
  </StrictMode>,
);
