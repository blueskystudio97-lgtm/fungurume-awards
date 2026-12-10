import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import App from './App';
import { Meta } from './components/Meta';
import { NotFound } from './pages/NotFound';
import './index.css';

// Pages privées chargées à la demande : le portail public reste léger.
const AdminDashboard = lazy(() => import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
const TicketScanner = lazy(() => import('./pages/TicketScanner').then((m) => ({ default: m.TicketScanner })));
const Policies = lazy(() => import('./pages/Policies').then((m) => ({ default: m.Policies })));
const TicketDownload = lazy(() => import('./pages/TicketDownload').then((m) => ({ default: m.TicketDownload })));

const Loading = () => (
  <div className="min-h-screen bg-zinc-950 text-zinc-400 flex items-center justify-center text-sm">Chargement…</div>
);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<App />} />
          <Route
            path="/politiques"
            element={
              <Meta title="Politiques et règlements — FUNGURUME AWARDS">
                <Policies />
              </Meta>
            }
          />
          <Route
            path="/admin"
            element={
              <Meta title="Administration — FUNGURUME AWARDS" noindex>
                <AdminDashboard />
              </Meta>
            }
          />
          <Route
            path="/scanner"
            element={
              <Meta title="Contrôle d'accès — FUNGURUME AWARDS" noindex>
                <TicketScanner />
              </Meta>
            }
          />
          <Route
            path="/billet"
            element={
              <Meta title="Votre billet — FUNGURUME AWARDS" noindex>
                <TicketDownload />
              </Meta>
            }
          />
          <Route
            path="/billetterie"
            element={
              <Meta title="Votre billet — FUNGURUME AWARDS" noindex>
                <TicketDownload />
              </Meta>
            }
          />
          <Route
            path="*"
            element={
              <Meta title="Page introuvable — FUNGURUME AWARDS" noindex>
                <NotFound />
              </Meta>
            }
          />
        </Routes>
      </Suspense>
    </BrowserRouter>
  </React.StrictMode>
);
