import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { HomePage } from '@/pages/home/HomePage';
import { NotFoundPage } from '@/pages/not-found/NotFoundPage';
import { routes } from './routes';

// Il designer (React Flow, CodeMirror) si carica solo quando serve.
const DesignerPage = lazy(() => import('@/pages/designer/DesignerPage').then((m) => ({ default: m.DesignerPage })));

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Suspense fallback={null}>
        <Routes>
          <Route path={routes.home} element={<HomePage />} />
          <Route path={routes.designer} element={<DesignerPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
