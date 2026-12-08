import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// No token -> back to login (/). Optional role check -> wrong role goes to /my-parcels.
function ProtectedRoute({ children, role }) {
  const { token, role: userRole } = useAuth();
  const location = useLocation();

  if (!token) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />;
  }
  if (role && userRole !== role) {
    return <Navigate to="/my-parcels" replace />;
  }
  return children;
}

export default ProtectedRoute;
