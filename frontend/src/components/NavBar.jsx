import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ClipboardList, LogOut, PackagePlus, Truck, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const LINKS = {
  customer: [
    { to: '/book', label: 'Book Parcel', icon: PackagePlus },
    { to: '/my-parcels', label: 'My Parcels', icon: ClipboardList },
  ],
  agent: [{ to: '/agent', label: 'Agent Panel', icon: Wrench }],
};

function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const links = token ? LINKS[role] || LINKS.customer : [];

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link to={token ? links[0]?.to || '/' : '/'} className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Truck className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight">
            Swift<span className="text-indigo-600">Parcel</span>
          </span>
        </Link>

        {token && (
          <>
            <ul className="order-3 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
              {links.map(({ to, label, icon: Icon }) => {
                const active = pathname === to;
                return (
                  <li key={to}>
                    <Link
                      to={to}
                      aria-current={active ? 'page' : undefined}
                      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${
                        active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="ml-auto flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold leading-tight">{customer?.name}</p>
                <p className="text-xs capitalize text-slate-500">{role}</p>
              </div>
              <span
                className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-sm font-semibold text-slate-700"
                aria-hidden="true"
              >
                {customer?.name?.charAt(0).toUpperCase()}
              </span>
              <button type="button" onClick={handleLogout} className="btn-secondary px-3 py-2" title="Log out">
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </>
        )}
      </nav>
    </header>
  );
}

export default NavBar;
