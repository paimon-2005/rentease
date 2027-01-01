const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatINR(value) {
  const number = Number(value);
  return inrFormatter.format(Number.isFinite(number) ? number : 0);
}

export function formatDate(value, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', options).format(date);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function dateInputValue(value = new Date()) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayInput() {
  return dateInputValue(new Date());
}

export function addDaysInput(days, from = new Date()) {
  const date = new Date(from);
  date.setDate(date.getDate() + days);
  return dateInputValue(date);
}

export function addMonthsToDate(value, months) {
  const source = new Date(value);
  if (Number.isNaN(source.getTime())) return null;
  const day = source.getDate();
  const result = new Date(source);
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, lastDay));
  return result;
}

export const TYPE_LABELS = {
  bed: 'Beds',
  sofa: 'Sofas',
  table: 'Tables',
  fridge: 'Refrigerators',
  washing_machine: 'Washing Machines',
  tv: 'Televisions',
};

export const TYPE_LABELS_SINGULAR = {
  bed: 'Bed',
  sofa: 'Sofa',
  table: 'Table',
  fridge: 'Refrigerator',
  washing_machine: 'Washing Machine',
  tv: 'Television',
};

export const CATEGORY_LABELS = {
  furniture: 'Furniture',
  appliances: 'Appliances',
  other: 'Other',
};

export const CATEGORY_TYPES = {
  furniture: ['bed', 'sofa', 'table'],
  appliances: ['fridge', 'washing_machine', 'tv'],
};

export const SLOT_LABELS = {
  morning: 'Morning (9 AM – 12 PM)',
  afternoon: 'Afternoon (12 PM – 4 PM)',
  evening: 'Evening (4 PM – 8 PM)',
};

export const SLOT_SHORT = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
};

export const PAYMENT_METHOD_LABELS = {
  cash: 'Cash on delivery',
  upi: 'UPI on delivery',
  razorpay: 'Razorpay',
};

export const PAYMENT_METHOD_SHORT = {
  cash: 'Cash',
  upi: 'UPI',
  razorpay: 'Razorpay',
};

export const PAYMENT_KIND_LABELS = {
  rent: 'Rent',
  deposit: 'Security deposit',
  refund: 'Deposit refund',
};

export const ORDER_STATUS_LABELS = {
  pending: 'Awaiting confirmation',
  confirmed: 'Confirmed',
  active: 'Active rental',
  return_requested: 'Return requested',
  returned: 'Returned',
  cancelled: 'Cancelled',
};

export const ORDER_STATUS_TONES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  confirmed: 'bg-sky-50 text-sky-800 border-sky-200',
  active: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  return_requested: 'bg-orange-50 text-orange-800 border-orange-200',
  returned: 'bg-stone-100 text-stone-700 border-stone-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

export const PAYMENT_STATUS_LABELS = {
  pending: 'Pending',
  paid: 'Paid',
  refunded: 'Refunded',
  cancelled: 'Cancelled',
};

export const PAYMENT_STATUS_TONES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  refunded: 'bg-violet-50 text-violet-800 border-violet-200',
  cancelled: 'bg-stone-100 text-stone-600 border-stone-200',
};

export const MAINTENANCE_STATUS_LABELS = {
  open: 'Open',
  in_progress: 'In progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

export const MAINTENANCE_STATUS_TONES = {
  open: 'bg-amber-50 text-amber-800 border-amber-200',
  in_progress: 'bg-sky-50 text-sky-800 border-sky-200',
  resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  closed: 'bg-stone-100 text-stone-700 border-stone-200',
};

export const PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export const MAINTENANCE_CATEGORY_LABELS = {
  repair: 'Repair',
  replacement: 'Replacement',
  inspection: 'Inspection',
  other: 'Other',
};

export const CLAIM_STATUS_LABELS = {
  pending: 'Pending review',
  approved: 'Approved',
  rejected: 'Rejected',
  settled: 'Settled',
};

export const CLAIM_STATUS_TONES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-sky-50 text-sky-800 border-sky-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  settled: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

export const DISPUTE_STATUS_LABELS = {
  open: 'Open',
  under_review: 'Under review',
  resolved: 'Resolved',
  rejected: 'Rejected',
};

export const DISPUTE_STATUS_TONES = {
  open: 'bg-amber-50 text-amber-800 border-amber-200',
  under_review: 'bg-sky-50 text-sky-800 border-sky-200',
  resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
};

export const DISPUTE_CATEGORY_LABELS = {
  damage: 'Damage claim',
  refund: 'Deposit refund',
  billing: 'Billing',
  service: 'Service quality',
  other: 'Other',
};

export const ROLE_LABELS = {
  user: 'Customer',
  admin: 'Admin',
  vendor: 'Vendor',
};

export function labelize(value = '') {
  return String(value)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function initials(name = '') {
  return String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export function hoursLabel(hours) {
  const value = Number(hours) || 0;
  if (value > 0 && value < 1) return 'Under 1 hr';
  if (value >= 24) {
    const days = Math.round((value / 24) * 10) / 10;
    return `${days} ${days === 1 ? 'day' : 'days'}`;
  }
  return `${Math.round(value * 10) / 10} hrs`;
}
