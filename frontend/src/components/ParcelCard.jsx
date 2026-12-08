import { CalendarDays, MapPin, Package, Scale, Wallet, XCircle, Zap } from 'lucide-react';
import { STATUS_FLOW, STATUS_LABELS, formatDate, formatRupees } from '../utils/parcel';

// Colour map: status -> pill badge classes + accent colour
const STATUS_COLORS = {
  booked: { pill: 'bg-blue-50 text-blue-700 ring-blue-600/20', accent: 'bg-blue-500' },
  'in-transit': { pill: 'bg-orange-50 text-orange-700 ring-orange-600/20', accent: 'bg-orange-500' },
  'out-for-delivery': { pill: 'bg-purple-50 text-purple-700 ring-purple-600/20', accent: 'bg-purple-500' },
  delivered: { pill: 'bg-green-50 text-green-700 ring-green-600/20', accent: 'bg-green-500' },
  cancelled: { pill: 'bg-slate-100 text-slate-600 ring-slate-500/20', accent: 'bg-slate-400' },
};

const STEP_SHORT_LABELS = {
  booked: 'Booked',
  'in-transit': 'In transit',
  'out-for-delivery': 'Out for delivery',
  delivered: 'Delivered',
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
  const colors = STATUS_COLORS[status] || STATUS_COLORS.cancelled;
  const stepIndex = STATUS_FLOW.indexOf(status);
  const isCancelled = status === 'cancelled';

  return (
    <article className="card relative flex flex-col overflow-hidden p-5 pl-6 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/70">
      <span className={`absolute inset-y-0 left-0 w-1 ${colors.accent}`} aria-hidden="true" />

      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
            <Package className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Tracking ID</p>
            <p className="truncate font-mono text-sm font-medium text-slate-900">{trackingId}</p>
          </div>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${colors.pill}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${colors.accent}`} aria-hidden="true" />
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
          <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold tracking-wider text-amber-800 ring-1 ring-inset ring-amber-600/20">
            <Zap className="h-3 w-3 fill-amber-500 text-amber-600" aria-hidden="true" />
            EXPRESS
          </span>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-3 divide-x divide-slate-200 rounded-xl bg-slate-50 py-3 text-center">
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
          <dd className="mt-0.5 text-sm font-semibold text-indigo-700">{formatRupees(charge)}</dd>
        </div>
      </dl>

      {isCancelled ? (
        <p className="mt-4 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-center text-xs text-slate-500">
          This parcel was cancelled. No further updates.
        </p>
      ) : (
        <ol className="mt-4 grid grid-cols-4 gap-1.5" aria-label={`Progress: ${STATUS_LABELS[status] || status}`}>
          {STATUS_FLOW.map((step, index) => {
            const done = index <= stepIndex;
            return (
              <li key={step} aria-current={index === stepIndex ? 'step' : undefined}>
                <span className={`block h-1.5 rounded-full transition-colors ${done ? colors.accent : 'bg-slate-200'}`} />
                <span
                  className={`mt-1.5 block text-[10px] leading-tight ${
                    index === stepIndex ? 'font-semibold text-slate-800' : done ? 'text-slate-500' : 'text-slate-400'
                  }`}
                >
                  {STEP_SHORT_LABELS[step]}
                </span>
              </li>
            );
          })}
        </ol>
      )}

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
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-500"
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
