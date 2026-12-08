import { Route, Routes, useLocation } from 'react-router-dom';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import BookParcelPage from './pages/BookParcelPage';
import MyParcelsPage from './pages/MyParcelsPage';
import AgentPanel from './pages/AgentPanel';
import NotFoundPage from './pages/NotFoundPage';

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
          <Route path="/agent" element={<ProtectedRoute role="agent"><AgentPanel /></ProtectedRoute>} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
