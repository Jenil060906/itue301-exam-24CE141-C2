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
    <div className="min-h-screen">
      <NavBar />
      <main className={isLoginPage ? '' : 'mx-auto max-w-6xl px-4 py-8 sm:px-6'}>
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
    </div>
  );
}

export default App;
