import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homePathFor } from '../utils/parcel';

function NotFoundPage() {
  const { token, role } = useAuth();
  return (
    <div className="py-24 text-center">
      <p className="text-sm font-semibold text-indigo-600">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-2 text-slate-500">The page you are looking for does not exist.</p>
      <Link to={token ? homePathFor(role) : '/'} className="btn-primary mt-6">
        Go back home
      </Link>
    </div>
  );
}

export default NotFoundPage;
