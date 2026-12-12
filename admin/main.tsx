import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { AdminAccess } from './AdminAccess';
import './panel.css';

const Panel = import.meta.env.VITE_ADMIN_CATALOG_READ_ONLY === '1'
  ? lazy(() => import('./ReadOnlyCatalog').then(module => ({ default: module.ReadOnlyCatalog })))
  : lazy(() => import('./Panel'));

createRoot(document.getElementById('root')!).render(
  <AdminAccess>{logout => <Suspense fallback={<p role="status">Carregando painel…</p>}>
    <Panel logout={logout}/>
  </Suspense>}</AdminAccess>,
);
