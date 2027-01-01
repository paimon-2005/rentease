import {
  CLAIM_STATUS_LABELS,
  CLAIM_STATUS_TONES,
  DISPUTE_STATUS_LABELS,
  DISPUTE_STATUS_TONES,
  MAINTENANCE_STATUS_LABELS,
  MAINTENANCE_STATUS_TONES,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONES,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_TONES,
  ROLE_LABELS,
} from '../lib/format.js';

const MAPS = {
  order: { labels: ORDER_STATUS_LABELS, tones: ORDER_STATUS_TONES },
  payment: { labels: PAYMENT_STATUS_LABELS, tones: PAYMENT_STATUS_TONES },
  maintenance: { labels: MAINTENANCE_STATUS_LABELS, tones: MAINTENANCE_STATUS_TONES },
  claim: { labels: CLAIM_STATUS_LABELS, tones: CLAIM_STATUS_TONES },
  dispute: { labels: DISPUTE_STATUS_LABELS, tones: DISPUTE_STATUS_TONES },
};

const ROLE_TONES = {
  admin: 'bg-[#FFF0E7] text-coral border-[#F6D6C8]',
  vendor: 'bg-sky-50 text-sky-800 border-sky-200',
  user: 'bg-stone-100 text-stone-700 border-stone-200',
};

export default function StatusBadge({ status, type = 'order', label, className = '' }) {
  if (type === 'role') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
          ROLE_TONES[status] || ROLE_TONES.user
        } ${className}`}
      >
        {label || ROLE_LABELS[status] || status}
      </span>
    );
  }

  const map = MAPS[type] || MAPS.order;
  const tone = map.tones[status] || 'bg-stone-100 text-stone-700 border-stone-200';
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold ${tone} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
      {label || map.labels[status] || status}
    </span>
  );
}
