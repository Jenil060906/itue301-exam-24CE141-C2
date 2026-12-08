import { CalendarDays, MapPin, Package, Scale, Wallet, XCircle, Zap } from 'lucide-react';
import { STATUS_FLOW, STATUS_LABELS, formatDate, formatRupees } from '../utils/parcel';

// Colour map: status -> pill badge classes
const STATUS_COLORS = {
  booked: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  'in-transit': 'bg-orange-50 text-orange-700 ring-orange-600/20',
  'out-for-delivery': 'bg-purple-50 text-purple-700 ring-purple-600/20',
  delivered: 'bg-green-50 text-green-700 ring-green-600/20',
  cancelled: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};

// Presentational only: receives data + callbacks via props, never calls the API itself
function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
  originHub,
  customerName,
  createdAt,
  children,
}) {
  const stepIndex = STATUS_FLOW.indexOf(status);
  const isCancelled = status === 'cancelled';

  return (
    <article className="card flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-md">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Tracking ID</p>
          <p className="mt-0.5 flex items-center gap-1.5 truncate font-mono text-sm font-medium text-slate-900">
            <Package className="h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
            {trackingId}
          </p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
            STATUS_COLORS[status] || STATUS_COLORS.cancelled
          }`}
        >
          {STATUS_LABELS[status] || status}
        </span>
      </header>

      <div className="mt-4 flex items-center gap-2 text-sm">
        <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <span className="truncate text-slate-600">
          {originHub ? `${originHub} → ` : 'To '}
          <span className="font-semibold text-slate-900">{destinationCity}</span>
        </span>
        {serviceType === 'express' && (
          <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold tracking-wider text-amber-800">
            <Zap className="h-3 w-3" aria-hidden="true" />
            EXPRESS
          </span>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
        <div>
          <dt className="flex items-center justify-center gap-1 text-xs text-slate-500">
            <Scale className="h-3.5 w-3.5" aria-hidden="true" /> Weight
          </dt>
          <dd className="mt-0.5 text-sm font-semibold">{weightKg} kg</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Service</dt>
          <dd className="mt-0.5 text-sm font-semibold capitalize">{serviceType}</dd>
        </div>
        <div>
          <dt className="flex items-center justify-center gap-1 text-xs text-slate-500">
            <Wallet className="h-3.5 w-3.5" aria-hidden="true" /> Charge
          </dt>
          <dd className="mt-0.5 text-sm font-semibold">{formatRupees(charge)}</dd>
        </div>
      </dl>

      {/* Delivery progress: one segment per step in the forward-only flow */}
      <div className="mt-4" aria-label={`Progress: ${STATUS_LABELS[status] || status}`}>
        <div className="flex gap-1.5">
          {STATUS_FLOW.map((step, index) => (
            <span
              key={step}
              title={STATUS_LABELS[step]}
              className={`h-1.5 flex-1 rounded-full ${
                !isCancelled && index <= stepIndex ? 'bg-indigo-500' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>
      </div>

      {(createdAt || customerName) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
          {createdAt && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" /> {formatDate(createdAt)}
            </span>
          )}
          {customerName && <span>Customer: {customerName}</span>}
        </div>
      )}

      {((status === 'booked' && onCancel) || children) && (
        <footer className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {status === 'booked' && onCancel && (
            <button
              type="button"
              onClick={() => onCancel(trackingId)}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
            >
              <XCircle className="h-4 w-4" aria-hidden="true" />
              Cancel
            </button>
          )}
          {children}
        </footer>
      )}
    </article>
  );
}

export default ParcelCard;
