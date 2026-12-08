import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Clock, Loader2, MapPinned, ShieldCheck, Truck, User, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, loginUser, registerUser } from '../services/api';
import { homePathFor } from '../utils/parcel';
import Alert from '../components/Alert';

const EMPTY_FORM = { name: '', email: '', phone: '', password: '' };

// Seeded by backend/seed.js
const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@swiftparcel.com', password: 'Customer@123', icon: User },
  { label: 'Delivery agent', email: 'agent@swiftparcel.com', password: 'Agent@123', icon: Wrench },
];

const FEATURES = [
  { icon: MapPinned, title: 'Live parcel status', text: 'See exactly where every parcel is, from booking to doorstep.' },
  { icon: Clock, title: 'Instant booking', text: 'Book in under a minute with an upfront price estimate.' },
  { icon: ShieldCheck, title: 'Secure accounts', text: 'Encrypted passwords and token-based sessions.' },
];

function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (token) {
    return <Navigate to={homePathFor(role)} replace />;
  }

  const isRegister = mode === 'register';

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const response = isRegister
        ? await registerUser(form)
        : await loginUser({ email: form.email, password: form.password });

      login(response.data);
      const userRole = response.data.customer.role;
      const from = location.state?.from;
      const canReturn = from && (userRole === 'agent' ? from === '/agent' : from !== '/agent');
      navigate(canReturn ? from : homePathFor(userRole), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-[calc(100vh-61px)] lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-indigo-950 bg-[radial-gradient(circle_at_85%_15%,rgba(99,102,241,0.35),transparent_55%)] p-12 text-white lg:flex">
        <div className="flex items-center gap-2 text-indigo-200">
          <Truck className="h-5 w-5" aria-hidden="true" />
          <span className="text-sm font-semibold uppercase tracking-widest">Regional courier network</span>
        </div>
        <div>
          <h1 className="text-4xl font-bold leading-tight">
            Book, track and deliver
            <br />
            <span className="text-indigo-300">without the spreadsheet.</span>
          </h1>
          <ul className="mt-10 space-y-6">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10">
                  <Icon className="h-5 w-5 text-indigo-200" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold">{title}</p>
                  <p className="text-sm text-indigo-200">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-indigo-300">© {new Date().getFullYear()} SwiftParcel Logistics</p>
      </section>

      <section className="flex items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-8 flex items-center gap-3 rounded-2xl bg-indigo-950 p-4 text-white lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10">
              <Truck className="h-5 w-5 text-indigo-200" aria-hidden="true" />
            </span>
            <p className="text-sm text-indigo-100">Book, track and deliver parcels across the region.</p>
          </div>
          <h2 className="text-2xl font-bold tracking-tight">{isRegister ? 'Create your account' : 'Welcome back'}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {isRegister ? 'Start booking parcels in minutes.' : 'Sign in to book and track your parcels.'}
          </p>

          <div className="mt-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-semibold" role="tablist">
            {[
              ['login', 'Sign in'],
              ['register', 'Register'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={mode === value}
                onClick={() => switchMode(value)}
                className={`rounded-lg py-2 transition ${
                  mode === value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && <Alert>{error}</Alert>}

            {isRegister && (
              <div>
                <label htmlFor="name" className="label">Full name</label>
                <input id="name" name="name" className="input" value={form.name} onChange={handleChange} required autoComplete="name" placeholder="Priya Shah" />
              </div>
            )}

            <div>
              <label htmlFor="email" className="label">Email</label>
              <input id="email" name="email" type="email" className="input" value={form.email} onChange={handleChange} required autoComplete="email" placeholder="you@example.com" />
            </div>

            {isRegister && (
              <div>
                <label htmlFor="phone" className="label">Phone <span className="font-normal text-slate-400">(optional)</span></label>
                <input id="phone" name="phone" type="tel" inputMode="numeric" pattern="[0-9]{10}" title="10-digit mobile number" className="input" value={form.phone} onChange={handleChange} autoComplete="tel" placeholder="9876543210" />
              </div>
            )}

            <div>
              <label htmlFor="password" className="label">Password</label>
              <input id="password" name="password" type="password" className="input" value={form.password} onChange={handleChange} required minLength={isRegister ? 6 : undefined} autoComplete={isRegister ? 'new-password' : 'current-password'} placeholder={isRegister ? 'At least 6 characters' : '••••••••'} />
            </div>

            <button type="submit" className="btn-primary w-full py-3" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {isRegister ? 'Create account' : 'Sign in'}
            </button>
          </form>

          {!isRegister && (
            <div className="mt-8 rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Demo accounts</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {DEMO_ACCOUNTS.map(({ label, email, password, icon: Icon }) => (
                  <button
                    key={email}
                    type="button"
                    onClick={() => setForm({ ...form, email, password })}
                    className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-left transition hover:border-indigo-300 hover:bg-indigo-50"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{label}</span>
                      <span className="block truncate text-xs text-slate-500">{email}</span>
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-400">Click an account to fill in its details, then sign in.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default LoginPage;
