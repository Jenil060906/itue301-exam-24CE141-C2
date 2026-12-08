import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Copy, Loader2, PackagePlus, Truck, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { bookParcel, getErrorMessage, getHubs } from '../services/api';
import { calculateCharge, formatRupees } from '../utils/parcel';
import Alert from '../components/Alert';

const SERVICE_OPTIONS = [
  { value: 'standard', label: 'Standard', hint: '3–5 business days', icon: Truck },
  { value: 'express', label: 'Express', hint: '1–2 business days · 1.5×', icon: Zap },
];

function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  // Controlled form inputs
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let ignore = false;
    getHubs()
      .then((res) => !ignore && setHubs(res.data.data))
      .catch(() => !ignore && setHubsError('Unable to load hubs. Please refresh the page.'))
      .finally(() => !ignore && setHubsLoading(false));
    return () => {
      ignore = true;
    };
  }, []);

  // Derived during render, not stored in state
  const weight = parseFloat(weightKg);
  const hasValidWeight = weight >= 0.1 && weight <= 30;
  const estimate = hasValidWeight ? calculateCharge(weight, serviceType) : null;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!hasValidWeight) {
      setError('Weight must be between 0.1 kg and 30 kg.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await bookParcel(
        { originHubId, destinationCity: destinationCity.trim(), weightKg: weight, serviceType },
        token
      );
      setBookedParcel(res.data.data);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(getErrorMessage(err, 'Booking failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setBookedParcel(null);
    setDestinationCity('');
    setWeightKg('');
    setServiceType('standard');
    setCopied(false);
  }

  async function copyTrackingId() {
    try {
      await navigator.clipboard.writeText(bookedParcel.trackingId);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  if (bookedParcel) {
    return (
      <div className="mx-auto max-w-lg">
        <div className="card p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-green-100 text-green-600">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-2xl font-bold">Parcel booked!</h1>
          <p className="mt-1 text-sm text-slate-500">Share this tracking ID with the recipient.</p>

          <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-dashed border-indigo-300 bg-indigo-50 px-4 py-3">
            <span className="font-mono text-lg font-medium text-indigo-900">{bookedParcel.trackingId}</span>
            <button type="button" onClick={copyTrackingId} className="btn-secondary px-3 py-1.5" aria-label="Copy tracking ID">
              <Copy className="h-4 w-4" aria-hidden="true" />
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>

          <dl className="mt-6 grid grid-cols-3 gap-3 text-sm">
            <div><dt className="text-slate-500">To</dt><dd className="font-semibold">{bookedParcel.destinationCity}</dd></div>
            <div><dt className="text-slate-500">Weight</dt><dd className="font-semibold">{bookedParcel.weightKg} kg</dd></div>
            <div><dt className="text-slate-500">Charged</dt><dd className="font-semibold">{formatRupees(bookedParcel.charge)}</dd></div>
          </dl>

          <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button type="button" onClick={resetForm} className="btn-secondary">Book another</button>
            <Link to="/my-parcels" className="btn-primary">View my parcels</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Book a parcel</h1>
        <p className="mt-1 text-sm text-slate-500">Choose a pickup hub, enter the parcel details and get an instant price.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={handleSubmit} className="card space-y-5 p-6 lg:col-span-2" noValidate={false}>
          {error && <Alert onClose={() => setError('')}>{error}</Alert>}
          {hubsError && <Alert>{hubsError}</Alert>}

          <div>
            <label htmlFor="originHub" className="label">Origin hub</label>
            <select id="originHub" className="input" value={originHubId} onChange={(e) => setOriginHubId(e.target.value)} required disabled={hubsLoading}>
              <option value="">{hubsLoading ? 'Loading hubs…' : 'Select a pickup hub'}</option>
              {hubs.map((hub) => (
                <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>
                  {hub.name}, {hub.city} ({hub.pincode}){hub.isOperational ? '' : ' (not operational)'}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="destinationCity" className="label">Destination city</label>
              <input id="destinationCity" className="input" value={destinationCity} onChange={(e) => setDestinationCity(e.target.value)} required placeholder="e.g. Rajkot" />
            </div>
            <div>
              <label htmlFor="weightKg" className="label">Weight (kg)</label>
              <input id="weightKg" type="number" inputMode="decimal" min="0.1" max="30" step="0.1" className="input" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} required placeholder="0.1 – 30" />
            </div>
          </div>

          <fieldset>
            <legend className="label">Service type</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {SERVICE_OPTIONS.map(({ value, label, hint, icon: Icon }) => (
                <label
                  key={value}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                    serviceType === value ? 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-100' : 'border-slate-300 hover:border-slate-400'
                  }`}
                >
                  <input type="radio" name="serviceType" value={value} checked={serviceType === value} onChange={(e) => setServiceType(e.target.value)} className="sr-only" />
                  <Icon className={`h-5 w-5 ${serviceType === value ? 'text-indigo-600' : 'text-slate-400'}`} aria-hidden="true" />
                  <span>
                    <span className="block text-sm font-semibold">{label}</span>
                    <span className="block text-xs text-slate-500">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <button type="submit" className="btn-primary w-full py-3 sm:w-auto" disabled={submitting || hubsLoading}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <PackagePlus className="h-4 w-4" aria-hidden="true" />}
            {submitting ? 'Booking…' : 'Book parcel'}
          </button>
        </form>

        <aside className="card h-fit p-6 lg:sticky lg:top-24">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Price summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Base charge</dt><dd>₹50</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Weight (₹20 × {hasValidWeight ? weight : 0} kg)</dt><dd>{formatRupees(hasValidWeight ? 20 * weight : 0)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Express multiplier</dt><dd>{serviceType === 'express' ? '× 1.5' : 'None'}</dd></div>
          </dl>
          <div className="mt-4 border-t border-slate-200 pt-4" aria-live="polite">
            <p className="text-sm text-slate-500">Estimated charge:</p>
            <p className="text-3xl font-bold tracking-tight text-indigo-700">{estimate !== null ? formatRupees(estimate) : '₹___'}</p>
            <p className="mt-2 text-xs text-slate-400">The final charge is calculated by the server at booking time.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default BookParcelPage;
