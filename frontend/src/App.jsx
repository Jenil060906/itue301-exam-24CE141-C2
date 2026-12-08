import { lazy, Suspense } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import Loader from './components/Loader';
import LoginPage from './pages/LoginPage';
import BookParcelPage from './pages/BookParcelPage';
import MyParcelsPage from './pages/MyParcelsPage';
import NotFoundPage from './pages/NotFoundPage';

// Code-split: AgentPanel is a separate JS chunk, downloaded only when /agent is opened by an agent
const AgentPanel = lazy(() => import('./pages/AgentPanel'));

function App() {
  const { pathname } = useLocation();
  const isLoginPage = pathname === '/';

  return (
    <div className="flex min-h-screen flex-col">
      <NavBar />
      <main key={pathname} className={isLoginPage ? 'flex-1' : 'mx-auto w-full max-w-6xl flex-1 animate-fade-up px-4 py-8 sm:px-6'}>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route path="/book" element={<ProtectedRoute><BookParcelPage /></ProtectedRoute>} />
          <Route path="/my-parcels" element={<ProtectedRoute><MyParcelsPage /></ProtectedRoute>} />
          <Route
            path="/agent"
            element={
              <ProtectedRoute role="agent">
                <Suspense fallback={<Loader message="Loading agent tools…" />}>
                  <AgentPanel />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      {!isLoginPage && (
        <footer className="border-t border-slate-200 bg-white/60">
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:justify-between sm:px-6">
            <span>© {new Date().getFullYear()} SwiftParcel Logistics</span>
            <span>Book · Track · Deliver</span>
          </div>
        </footer>
      )}
    </div>
  );
}

export default App;
