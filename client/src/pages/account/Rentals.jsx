import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, ClipboardList, PackageOpen, Plus } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api.js';
import {
  ORDER_STATUS_LABELS,
  SLOT_SHORT,
  formatDate,
  formatINR,
} from '../../lib/format.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import { EmptyState, ErrorState, ListSkeleton } from '../../components/StateBlocks.jsx';

const ACTIVE_STATUSES = ['pending', 'confirmed', 'active', 'return_requested'];

function orderSummaryLine(order) {
  if (order.status === 'pending') {
    return `Delivery requested for ${formatDate(order.deliveryDate)} · ${SLOT_SHORT[order.deliverySlot] || order.deliverySlot}`;
  }
  if (order.status === 'confirmed') {
    return `Delivery scheduled for ${formatDate(order.deliveryDate)} · ${SLOT_SHORT[order.deliverySlot] || order.deliverySlot}`;
  }
  if (order.status === 'active') {
    return order.rentalEnd ? `Rental period ends ${formatDate(order.rentalEnd)}` : 'Rental period is active';
  }
  if (order.status === 'return_requested') {
    return order.pickupDate
      ? `Pickup requested for ${formatDate(order.pickupDate)} · ${SLOT_SHORT[order.pickupSlot] || 'slot to confirm'}`
      : 'Pickup requested · our team will confirm the slot';
  }
  if (order.status === 'returned') {
    return `Returned on ${formatDate(order.returnedAt || order.updatedAt)}`;
  }
  if (order.status === 'cancelled') {
    return `Cancelled on ${formatDate(order.cancelledAt || order.updatedAt)}`;
  }
  return '';
}

function OrderCard({ order }) {
  const itemCount = order.items.reduce((sum, item) => sum + item.qty, 0);
  const extraCount = order.items.length - 2;

  return (
    <article className="card p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:p-5">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs font-semibold tracking-wide text-ink-soft">{order.orderNumber}</span>
            <StatusBadge status={order.status} type="order" />
          </div>
          <span className="text-[11px] text-ink-light">Placed {formatDate(order.createdAt)}</span>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex shrink-0 items-center">
            {order.items.slice(0, 2).map((item, index) => (
              <img
                key={`${item.product}-${index}`}
                src={item.image || '/images/placeholder.svg'}
                alt={item.name}
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = '/images/placeholder.svg';
                }}
                className={`h-16 w-20 rounded-2xl border-2 border-white object-cover shadow-card ${index > 0 ? '-ml-4' : ''}`}
              />
            ))}
            {extraCount > 0 && (
              <span className="-ml-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-white bg-peach/70 text-xs font-bold text-ink shadow-card">
                +{extraCount}
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-1 font-display text-lg font-semibold text-ink sm:text-xl">
              {order.items.map((item) => `${item.name}${item.qty > 1 ? ` × ${item.qty}` : ''}`).join(' · ')}
            </h3>
            <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-ink-soft">
              <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0 text-coral" aria-hidden="true" />
              {orderSummaryLine(order)}
            </p>
            <p className="mt-1.5 text-[11px] text-ink-light">{itemCount} {itemCount === 1 ? 'unit' : 'units'} · {order.tenureMonths}-month plan</p>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-dashed border-[#EBDAD0] pt-4 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
            <div className="sm:text-right">
              <p className="font-display text-xl font-semibold text-coral">{formatINR(order.monthlyTotal)}</p>
              <p className="text-[10px] text-ink-soft">per month</p>
            </div>
            <Link to={`/account/orders/${order._id}`} className="btn-secondary btn-sm">
              View details <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function Rentals() {
  const [tab, setTab] = useState('active');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/orders/my', { params: { limit: 50 } });
      setOrders(data.items || []);
    } catch (err) {
      setError(getErrorMessage(err, 'We could not load your rentals.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const { active, history } = useMemo(() => {
    const sorted = [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return {
      active: sorted.filter((order) => ACTIVE_STATUSES.includes(order.status)),
      history: sorted.filter((order) => ['returned', 'cancelled'].includes(order.status)),
    };
  }, [orders]);

  const shown = tab === 'active' ? active : history;

  return (
    <div className="container-x pb-12 pt-8 sm:pt-12">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="eyebrow">Your account</span>
          <h1 className="mt-2 font-display text-4xl font-semibold text-ink sm:text-5xl">My rentals</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
            Track upcoming deliveries, manage active plans and look back at your rental history.
          </p>
        </div>
        <Link to="/products" className="btn-primary w-fit">
          <Plus className="h-4 w-4" aria-hidden="true" /> Rent something new
        </Link>
      </div>

      <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Rental filters">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'active'}
          onClick={() => setTab('active')}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all ${
            tab === 'active' ? 'bg-coral text-white shadow-card' : 'bg-white text-ink-soft hover:text-coral'
          }`}
        >
          Active & upcoming
          <span className={`rounded-full px-2 py-0.5 text-[11px] ${tab === 'active' ? 'bg-white/20' : 'bg-[#FFF0E7] text-coral'}`}>{active.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'history'}
          onClick={() => setTab('history')}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all ${
            tab === 'history' ? 'bg-coral text-white shadow-card' : 'bg-white text-ink-soft hover:text-coral'
          }`}
        >
          History
          <span className={`rounded-full px-2 py-0.5 text-[11px] ${tab === 'history' ? 'bg-white/20' : 'bg-[#FFF0E7] text-coral'}`}>{history.length}</span>
        </button>
      </div>

      <div className="mt-6">
        {loading ? (
          <ListSkeleton rows={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : shown.length === 0 ? (
          tab === 'active' ? (
            <EmptyState
              icon={PackageOpen}
              title="No active rentals yet"
              description="When you place a rental, you can track delivery, extend the plan and request a return right here."
              action={<Link to="/products" className="btn-primary">Find your first piece <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>}
            />
          ) : (
            <EmptyState
              icon={ClipboardList}
              title="Your rental history is empty"
              description="Completed and cancelled rentals will appear here, along with their payment records."
              action={<Link to="/products" className="btn-secondary">Browse the catalog</Link>}
            />
          )
        ) : (
          <div className="space-y-4">
            {shown.map((order) => (
              <OrderCard key={order._id} order={order} />
            ))}
          </div>
        )}
      </div>

      {!loading && !error && shown.length > 0 && (
        <p className="mt-5 text-center text-[11px] text-ink-light">
          Showing {shown.length} {shown.length === 1 ? 'rental' : 'rentals'} · {ORDER_STATUS_LABELS.active} plans can be extended or returned from the details page.
        </p>
      )}
    </div>
  );
}
