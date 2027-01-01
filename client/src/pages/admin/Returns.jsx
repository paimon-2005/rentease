import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, Eye, RotateCcw, ShieldCheck, Undo2 } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api.js';
import { SLOT_LABELS, formatDate, formatINR, initials } from '../../lib/format.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import OrderModal from '../../components/admin/OrderModal.jsx';
import { EmptyState, ErrorState, ListSkeleton } from '../../components/StateBlocks.jsx';

function depositSummary(deposits, orderStatus) {
  if (!deposits.length) return { label: 'No deposit record', tone: 'bg-stone-100 text-stone-600', amount: 0 };
  const total = deposits.reduce((sum, payment) => sum + payment.amount, 0);
  if (deposits.every((payment) => payment.status === 'refunded')) {
    return { label: 'Deposit refunded', tone: 'bg-violet-50 text-violet-700', amount: total };
  }
  if (deposits.every((payment) => payment.status === 'pending')) {
    return { label: 'Deposit not yet paid', tone: 'bg-amber-50 text-amber-800', amount: total };
  }
  if (orderStatus === 'returned') {
    return { label: 'Deposit refund pending', tone: 'bg-orange-50 text-orange-800', amount: total };
  }
  return { label: 'Deposit held', tone: 'bg-sky-50 text-sky-800', amount: total };
}

export default function AdminReturns() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('requested');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/admin/orders/returns');
      setItems(data.items || []);
    } catch (err) {
      setError(getErrorMessage(err, 'We could not load returns.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const { requested, completed } = useMemo(() => ({
    requested: items.filter((order) => order.status === 'return_requested'),
    completed: items.filter((order) => order.status === 'returned'),
  }), [items]);

  const shown = tab === 'requested' ? requested : completed;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-semibold text-ink">Returns & deposit refunds</h2>
        <p className="mt-1.5 max-w-3xl text-sm text-ink-soft">
          Schedule pickup visits, close rentals when items are back, and record security deposit refunds. A deposit can only be refunded after pickup is completed.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Return status">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'requested'}
          onClick={() => setTab('requested')}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all ${
            tab === 'requested' ? 'bg-coral text-white shadow-card' : 'bg-white text-ink-soft hover:text-coral'
          }`}
        >
          Pickups pending
          <span className={`rounded-full px-2 py-0.5 text-[11px] ${tab === 'requested' ? 'bg-white/20' : 'bg-[#FFF0E7] text-coral'}`}>{requested.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'completed'}
          onClick={() => setTab('completed')}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all ${
            tab === 'completed' ? 'bg-coral text-white shadow-card' : 'bg-white text-ink-soft hover:text-coral'
          }`}
        >
          Completed returns
          <span className={`rounded-full px-2 py-0.5 text-[11px] ${tab === 'completed' ? 'bg-white/20' : 'bg-[#FFF0E7] text-coral'}`}>{completed.length}</span>
        </button>
      </div>

      {loading ? (
        <ListSkeleton rows={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={tab === 'requested' ? Undo2 : ShieldCheck}
          title={tab === 'requested' ? 'No pickups waiting' : 'No completed returns yet'}
          description={
            tab === 'requested'
              ? 'When a customer requests a return, the pickup will appear here so you can schedule and complete it.'
              : 'Completed pickups and their deposit refund status will appear here.'
          }
        />
      ) : (
        <div className="space-y-4">
          {shown.map((order) => {
            const deposit = depositSummary(order.deposits || [], order.status);
            const units = order.items.reduce((sum, item) => sum + item.qty, 0);
            return (
              <article key={order._id} className="card p-4 sm:p-5">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-coral">{order.orderNumber}</span>
                      <StatusBadge status={order.status} type="order" />
                    </div>
                    <div className="mt-2.5 flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-peach/60 text-[10px] font-bold text-ink">
                        {initials(order.user?.name)}
                      </span>
                      <p className="text-sm font-medium text-ink">{order.user?.name || 'Customer'}</p>
                      <span className="text-[11px] text-ink-light">· {order.user?.phone || order.deliveryAddress.phone}</span>
                    </div>
                    <p className="mt-2 text-sm text-ink-soft">
                      {order.items.map((item) => `${item.name}${item.qty > 1 ? ` × ${item.qty}` : ''}`).join(' · ')}
                    </p>
                    <p className="mt-1 text-[11px] text-ink-light">{units} {units === 1 ? 'unit' : 'units'} · {order.tenureMonths}-month plan</p>
                  </div>

                  <div className="grid shrink-0 gap-3 sm:grid-cols-2 xl:w-[380px]">
                    <div className="rounded-2xl bg-[#FFF7F2] p-3.5">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-light">Pickup</p>
                      <p className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-ink">
                        <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0 text-coral" aria-hidden="true" />
                        {order.pickupDate ? formatDate(order.pickupDate) : 'Date to confirm'}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-soft">
                        {order.pickupSlot ? SLOT_LABELS[order.pickupSlot]?.split(' (')[0] : 'Slot to confirm'}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#FFF7F2] p-3.5">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-light">Security deposit</p>
                      <p className="mt-1.5 font-display text-lg font-semibold leading-none text-ink">{formatINR(deposit.amount)}</p>
                      <span className={`mt-1.5 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${deposit.tone}`}>{deposit.label}</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2 xl:justify-end">
                    <button type="button" onClick={() => setSelectedOrder(order._id)} className="btn-primary btn-sm">
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Manage return
                    </button>
                  </div>
                </div>

                {order.status === 'returned' && (
                  <p className="mt-3 flex items-start gap-2 border-t border-dashed border-[#EBDAD0] pt-3 text-[11px] leading-relaxed text-ink-soft">
                    <RotateCcw className="mt-0.5 h-3.5 w-3.5 shrink-0 text-coral" aria-hidden="true" />
                    Completed on {formatDate(order.returnedAt)}. Open “Manage return” to record the deposit refund once it has been handed over.
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      <OrderModal
        orderId={selectedOrder}
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        onChanged={load}
      />
    </div>
  );
}
