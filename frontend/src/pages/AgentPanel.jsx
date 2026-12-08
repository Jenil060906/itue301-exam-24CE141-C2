import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, Database, Loader2, Power, RotateCw, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getAllParcels, getErrorMessage, getHubs, toggleHub, updateParcelStatus } from '../services/api';
import { PARCEL_STATUSES, STATUS_LABELS, getNextStatus } from '../utils/parcel';
import ParcelCard from '../components/ParcelCard';
import Loader from '../components/Loader';
import Alert from '../components/Alert';
import EmptyState from '../components/EmptyState';

const SUMMARY = [
  { status: 'booked', label: 'To pick up', tone: 'bg-blue-500' },
  { status: 'in-transit', label: 'In transit', tone: 'bg-orange-500' },
  { status: 'out-for-delivery', label: 'Out for delivery', tone: 'bg-purple-500' },
  { status: 'delivered', label: 'Delivered', tone: 'bg-green-500' },
];

function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [parcelsLoading, setParcelsLoading] = useState(true);
  const [parcelsError, setParcelsError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [updatingId, setUpdatingId] = useState(null);

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [cacheStatus, setCacheStatus] = useState('');
  const [togglingId, setTogglingId] = useState(null);

  const [notice, setNotice] = useState(null);

  const handleAuthError = useCallback(
    (err) => {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return true;
      }
      return false;
    },
    [logout, navigate]
  );

  const loadParcels = useCallback(async () => {
    setParcelsLoading(true);
    setParcelsError('');
    try {
      const res = await getAllParcels(token);
      setParcels(res.data.data);
    } catch (err) {
      if (!handleAuthError(err)) setParcelsError(getErrorMessage(err, 'Unable to load parcels.'));
    } finally {
      setParcelsLoading(false);
    }
  }, [token, handleAuthError]);

  const loadHubs = useCallback(async () => {
    setHubsLoading(true);
    try {
      const res = await getHubs();
      setHubs(res.data.data);
      setCacheStatus(res.headers['x-cache'] || '');
    } catch (err) {
      setNotice({ type: 'error', text: getErrorMessage(err, 'Unable to load hubs.') });
    } finally {
      setHubsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadParcels();
    loadHubs();
  }, [loadParcels, loadHubs]);

  async function advanceStatus(parcel) {
    const next = getNextStatus(parcel.status);
    setUpdatingId(parcel._id);
    try {
      const res = await updateParcelStatus(parcel._id, next, token);
      const updated = res.data.data;
      setParcels((current) => current.map((p) => (p._id === updated._id ? updated : p)));
      setNotice({ type: 'success', text: `${updated.trackingId} moved to ${STATUS_LABELS[next].toLowerCase()}.` });
    } catch (err) {
      if (!handleAuthError(err)) setNotice({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleToggleHub(hub) {
    setTogglingId(hub._id);
    try {
      const res = await toggleHub(hub._id, token);
      setNotice({ type: 'success', text: res.data.message });
      await loadHubs(); // cache was invalidated, so this request is a MISS
    } catch (err) {
      if (!handleAuthError(err)) setNotice({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setTogglingId(null);
    }
  }

  const visibleParcels = statusFilter === 'all' ? parcels : parcels.filter((p) => p.status === statusFilter);

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-600 text-white">
          <Wrench className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Agent Panel</h1>
          <p className="text-sm text-slate-500">Move parcels forward through delivery and manage hub availability.</p>
        </div>
      </div>

      {notice && (
        <div className="mb-4">
          <Alert type={notice.type} onClose={() => setNotice(null)}>{notice.text}</Alert>
        </div>
      )}

      {!parcelsLoading && !parcelsError && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SUMMARY.map(({ status, label, tone }) => {
            const count = parcels.filter((p) => p.status === status).length;
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(active ? 'all' : status)}
                aria-pressed={active}
                className={`card px-4 py-3 text-left transition hover:shadow-md ${active ? 'ring-2 ring-indigo-500' : ''}`}
              >
                <span className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <span className={`h-2 w-2 rounded-full ${tone}`} aria-hidden="true" />
                  {label}
                </span>
                <span className="mt-1 block text-2xl font-bold tracking-tight">{count}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2" aria-labelledby="status-updates">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="status-updates" className="text-lg font-semibold">Parcel status updates</h2>
            <div className="flex items-center gap-2">
              <label htmlFor="agentFilter" className="sr-only">Filter by status</label>
              <select id="agentFilter" className="input w-44" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">All statuses</option>
                {PARCEL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <button type="button" onClick={loadParcels} className="btn-secondary px-3" aria-label="Refresh parcels">
                <RotateCw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {parcelsLoading && <Loader message="Loading parcels…" />}
          {!parcelsLoading && parcelsError && <Alert>{parcelsError}</Alert>}
          {!parcelsLoading && !parcelsError && visibleParcels.length === 0 && (
            <EmptyState title="No parcels to show" message="Parcels booked by customers will appear here." />
          )}
          {!parcelsLoading && !parcelsError && visibleParcels.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {visibleParcels.map((parcel) => {
                const next = getNextStatus(parcel.status);
                return (
                  <ParcelCard
                    key={parcel._id}
                    trackingId={parcel.trackingId}
                    destinationCity={parcel.destinationCity}
                    weightKg={parcel.weightKg}
                    serviceType={parcel.serviceType}
                    status={parcel.status}
                    charge={parcel.charge}
                    originHub={parcel.originHubId?.city}
                    customerName={parcel.customerId?.name}
                    createdAt={parcel.createdAt}
                  >
                    {next ? (
                      <button type="button" className="btn-primary w-full py-2" disabled={updatingId === parcel._id} onClick={() => advanceStatus(parcel)}>
                        {updatingId === parcel._id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                        Mark as {STATUS_LABELS[next].toLowerCase()}
                      </button>
                    ) : (
                      <p className="w-full text-center text-sm text-slate-500">No further updates</p>
                    )}
                  </ParcelCard>
                );
              })}
            </div>
          )}
        </section>

        <section aria-labelledby="hub-status" className="card h-fit p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 id="hub-status" className="flex items-center gap-2 text-lg font-semibold">
              <Building2 className="h-5 w-5 text-slate-400" aria-hidden="true" /> Hubs
            </h2>
            {cacheStatus && (
              <span
                title="X-Cache header returned by GET /api/v1/hubs"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-xs font-medium ${
                  cacheStatus === 'HIT' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                }`}
              >
                <Database className="h-3 w-3" aria-hidden="true" /> X-Cache: {cacheStatus}
              </span>
            )}
          </div>

          {hubsLoading && hubs.length === 0 ? (
            <Loader message="Loading hubs…" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {hubs.map((hub) => (
                <li key={hub._id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{hub.name}</p>
                    <p className="text-xs text-slate-500">{hub.city} · {hub.pincode}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleHub(hub)}
                    disabled={togglingId === hub._id}
                    aria-label={`Toggle ${hub.name}, currently ${hub.isOperational ? 'operational' : 'closed'}`}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset transition disabled:opacity-60 ${
                      hub.isOperational ? 'bg-green-50 text-green-700 ring-green-600/20 hover:bg-green-100' : 'bg-slate-100 text-slate-600 ring-slate-500/20 hover:bg-slate-200'
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" aria-hidden="true" />
                    {hub.isOperational ? 'Operational' : 'Closed'}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button type="button" onClick={loadHubs} className="btn-secondary mt-3 w-full" disabled={hubsLoading}>
            <RotateCw className={`h-4 w-4 ${hubsLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh hubs
          </button>
        </section>
      </div>
    </div>
  );
}

export default AgentPanel;
