import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Filter, Package, PackagePlus, RotateCw, Truck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cancelParcel, getErrorMessage, getMyParcels } from '../services/api';
import { PARCEL_STATUSES, STATUS_LABELS } from '../utils/parcel';
import ParcelCard from '../components/ParcelCard';
import Loader from '../components/Loader';
import Alert from '../components/Alert';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';

function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [statusFilter, setStatusFilter] = useState('all');
  const [parcelToCancel, setParcelToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    let ignore = false;

    async function loadParcels() {
      setLoading(true);
      setError('');
      try {
        const res = await getMyParcels(token);
        if (!ignore) setParcels(res.data.data);
      } catch (err) {
        if (ignore) return;
        if (err.response?.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError('Unable to load your parcels. Please try again.');
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadParcels();
    return () => {
      ignore = true;
    };
  }, [token, reloadKey, logout, navigate]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Client-side filter on the already-fetched array (no new API request)
  const visibleParcels = statusFilter === 'all' ? parcels : parcels.filter((p) => p.status === statusFilter);
  const activeCount = parcels.filter((p) => !['delivered', 'cancelled'].includes(p.status)).length;
  const deliveredCount = parcels.filter((p) => p.status === 'delivered').length;

  function handleCancelRequest(trackingId) {
    setParcelToCancel(parcels.find((p) => p.trackingId === trackingId) || null);
  }

  async function confirmCancel() {
    setCancelling(true);
    try {
      const res = await cancelParcel(parcelToCancel._id, token);
      const updated = res.data.data;
      // Replace only that parcel in state, no full re-fetch
      setParcels((current) => current.map((p) => (p._id === updated._id ? updated : p)));
      setNotice({ type: 'success', text: `Parcel ${updated.trackingId} was cancelled.` });
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setNotice({ type: 'error', text: getErrorMessage(err, 'Could not cancel the parcel.') });
    } finally {
      setCancelling(false);
      setParcelToCancel(null);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My parcels</h1>
          <p className="mt-1 text-sm text-slate-500">Track every parcel you have booked, newest first.</p>
        </div>
        <Link to="/book" className="btn-primary">
          <PackagePlus className="h-4 w-4" aria-hidden="true" />
          Book a parcel
        </Link>
      </div>

      {!loading && !error && parcels.length > 0 && (
        <div className="mb-6 grid grid-cols-3 gap-3 sm:gap-4">
          {[
            { label: 'Total parcels', value: parcels.length, icon: Package, tone: 'bg-slate-100 text-slate-700' },
            { label: 'Active', value: activeCount, icon: Truck, tone: 'bg-indigo-100 text-indigo-700' },
            { label: 'Delivered', value: deliveredCount, icon: CheckCircle2, tone: 'bg-green-100 text-green-700' },
          ].map(({ label, value, icon: Icon, tone }) => (
            <div key={label} className="card flex items-center gap-3 px-3 py-3 sm:px-5 sm:py-4">
              <span className={`hidden h-11 w-11 shrink-0 place-items-center rounded-xl sm:grid ${tone}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-medium text-slate-500">{label}</p>
                <p className="text-2xl font-bold tracking-tight">{value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {notice && (
        <div className="mb-4">
          <Alert type={notice.type} onClose={() => setNotice(null)}>{notice.text}</Alert>
        </div>
      )}

      {loading && <Loader message="Loading your parcels…" />}

      {!loading && error && (
        <Alert
          action={
            <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline">
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" /> Retry
            </button>
          }
        >
          {error}
        </Alert>
      )}

      {!loading && !error && parcels.length === 0 && (
        <EmptyState
          title="No parcels yet"
          message="Book your first parcel and it will appear here with live status updates."
          action={<Link to="/book" className="btn-primary">Book a parcel</Link>}
        />
      )}

      {!loading && !error && parcels.length > 0 && (
        <>
          <div className="card mb-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <label htmlFor="statusFilter" className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <Filter className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Filter by status
            </label>
            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-500">
                Showing {visibleParcels.length} of {parcels.length}
              </span>
              <select id="statusFilter" className="input w-48" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">All</option>
                {PARCEL_STATUSES.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>

          {visibleParcels.length === 0 ? (
            <EmptyState
              title={`No ${STATUS_LABELS[statusFilter].toLowerCase()} parcels`}
              message="Try a different status filter."
              action={<button type="button" className="btn-secondary" onClick={() => setStatusFilter('all')}>Show all</button>}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {visibleParcels.map((parcel) => (
                <ParcelCard
                  key={parcel._id}
                  trackingId={parcel.trackingId}
                  destinationCity={parcel.destinationCity}
                  weightKg={parcel.weightKg}
                  serviceType={parcel.serviceType}
                  status={parcel.status}
                  charge={parcel.charge}
                  originHub={parcel.originHubId?.city}
                  createdAt={parcel.createdAt}
                  onCancel={handleCancelRequest}
                />
              ))}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(parcelToCancel)}
        title="Cancel this parcel?"
        message={`Parcel ${parcelToCancel?.trackingId} to ${parcelToCancel?.destinationCity} will be cancelled. This cannot be undone.`}
        confirmLabel="Cancel parcel"
        busy={cancelling}
        onConfirm={confirmCancel}
        onClose={() => setParcelToCancel(null)}
      />
    </div>
  );
}

export default MyParcelsPage;
