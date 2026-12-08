// Same rule as the server: ₹50 + ₹20 × kg, × 1.5 for express, rounded to the nearest rupee
export function calculateCharge(weightKg, serviceType) {
  const base = 50 + 20 * weightKg;
  return Math.round(serviceType === 'express' ? base * 1.5 : base);
}

export const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];
export const PARCEL_STATUSES = [...STATUS_FLOW, 'cancelled'];

export const STATUS_LABELS = {
  booked: 'Booked',
  'in-transit': 'In transit',
  'out-for-delivery': 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export function getNextStatus(status) {
  const index = STATUS_FLOW.indexOf(status);
  return index === -1 ? null : STATUS_FLOW[index + 1] || null;
}

export function homePathFor(role) {
  return role === 'agent' ? '/agent' : '/my-parcels';
}

export const formatRupees = (amount) => `₹${Number(amount).toLocaleString('en-IN')}`;

export const formatDate = (value) =>
  new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
