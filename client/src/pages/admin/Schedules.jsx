import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarClock, Clock, MapPin, Truck, Undo2 } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { SLOT_LABELS, SLOT_SHORT, addDaysInput, dateInputValue, formatDate } from '../../lib/format.js';
import OrderModal from '../../components/admin/OrderModal.jsx';
import { EmptyState, ErrorState, InlineLoader, ListSkeleton } from '../../components/StateBlocks.jsx';

function groupByDate(items, dateGetter, fallbackKey, fallbackLabel) {
  const map = new Map();
  for (const item of items) {
    const raw = dateGetter(item);
    const key = raw ? dateInputValue(raw) : fallbackKey;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  return [...map.entries()]
    .sort(([a], [b]) => {
      if (a === fallbackKey) return 1;
      if (b === fallbackKey) return -1;
      return a.localeCompare(b);
    })
    .map(([key, entries]) => ({
      key,
      label: key === fallbackKey ? fallbackLabel : formatDate(entries[0].deliveryDate && dateGetter(entries[0]) === entries[0].deliveryDate ? entries[0].deliveryDate : entries[0].pickupDate),
      relative: key === fallbackKey ? '' : key === addDaysInput(0) ? 'Today' : key === addDaysInput(1) ? 'Tomorrow' : '',
      entries,
    }));
}

function ScheduleCard({ order, type, busy, onDeliver, onManage }) {
  const isDelivery = type === 'delivery';
  const slot = isDelivery ? order.deliverySlot : order.pickupSlot;
  const units = order.items.reduce((sum, item) => sum + item.qty, 0);
  const canDeliverNow = isDelivery && dateInputValue(order.deliveryDate) <= addDaysInput(0);

  return (
    <article className="flex flex-col gap-4 rounded-3xl border border-white bg-white p-4 shadow-card sm:flex-row sm:items-center sm:p-5">
      <div className="flex shrink-0 items-center gap-3 sm:w-44">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${isDelivery ? 'bg-[#FFF0E7] text-coral' : 'bg-sky-50 text-sky-700'}`}>
          {isDelivery ? <Truck className="h-5 w-5" aria-hidden="true" /> : <Undo2 className="h-5 w-5" aria-hidden="true" />}
        </span>
        <div>
          <p className="text-xs font-semibold text-ink">{SLOT_LABELS[slot]?.split(' (')[0] || 'Slot to confirm'}</p>
          <p className="text-[11px] text-ink-soft">{slot ? SLOT_LABELS[slot]?.match(/\((.*)\)/)?.[1] || SLOT_SHORT[slot] : 'Not scheduled yet'}</p>
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold text-coral">{order.orderNumber}</span>
          <span className="text-[11px] text-ink-light">· {order.user?.name || 'Customer'}</span>
        </div>
        <p className="mt-1 line-clamp-1 text-sm font-medium text-ink">
          {order.items.map((item) => `${item.name}${item.qty > 1 ? ` × ${item.qty}` : ''}`).join(' · ')}
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-soft">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
            {order.deliveryAddress.line1}, {order.deliveryAddress.city} — {order.deliveryAddress.pincode}
          </span>
          <span>{units} {units === 1 ? 'unit' : 'units'}</span>
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {isDelivery && canDeliverNow && (
          <button type="button" onClick={() => onDeliver(order)} disabled={busy} className="btn-primary btn-sm">
            {busy ? <InlineLoader label="Saving..." /> : 'Mark delivered'}
          </button>
        )}
        <button type="button" onClick={() => onManage(order._id)} className="btn-secondary btn-sm">
          Manage
        </button>
      </div>
    </article>
  );
}

export default function AdminSchedules() {
  const { toast } = useToast();
  const [data, setData] = useState({ deliveries: [], pickups: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data: result } = await api.get('/admin/orders/schedules');
      setData({ deliveries: result.deliveries || [], pickups: result.pickups || [] });
    } catch (err) {
      setError(getErrorMessage(err, 'We could not load delivery and pickup schedules.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const deliveryGroups = useMemo(() => groupByDate(data.deliveries, (order) => order.deliveryDate, 'unknown', 'Date to confirm'), [data.deliveries]);
  const pickupGroups = useMemo(() => groupByDate(data.pickups, (order) => order.pickupDate, 'unscheduled', 'Pickup date to confirm'), [data.pickups]);

  const handleDeliver = async (order) => {
    setBusyId(order._id);
    try {
      await api.patch(`/admin/orders/${order._id}/status`, { status: 'active' });
      toast(`${order.orderNumber} marked delivered and active.`, 'success');
      await load();
    } catch (err) {
      toast(getErrorMessage(err, 'Could not mark this order delivered.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-semibold text-ink">Delivery & pickup schedules</h2>
        <p className="mt-1.5 max-w-2xl text-sm text-ink-soft">
          Every confirmed delivery and requested return pickup, grouped by day. Deliveries unlock on their scheduled date; pickups can be rescheduled or completed from the order panel.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card flex items-center gap-4 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0E7] text-coral">
            <Truck className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-3xl font-semibold leading-none text-ink">{data.deliveries.length}</p>
            <p className="mt-1.5 text-xs text-ink-soft">Confirmed deliveries waiting to be handed over</p>
          </div>
        </div>
        <div className="card flex items-center gap-4 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-700">
            <Undo2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-3xl font-semibold leading-none text-ink">{data.pickups.length}</p>
            <p className="mt-1.5 text-xs text-ink-soft">Return pickups waiting to be completed</p>
          </div>
        </div>
      </div>

      {loading ? (
        <ListSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : data.deliveries.length === 0 && data.pickups.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="Nothing on the schedule right now"
          description="Confirmed deliveries and return pickups will appear here automatically."
        />
      ) : (
        <div className="space-y-8">
          <section>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0E7] text-coral">
                <Truck className="h-4 w-4" aria-hidden="true" />
              </span>
              <h3 className="font-display text-2xl font-semibold text-ink">Upcoming deliveries</h3>
              <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-ink-soft">{data.deliveries.length}</span>
            </div>
            {data.deliveries.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-[#EBDAD0] bg-white/60 px-4 py-5 text-sm text-ink-soft">No confirmed deliveries are waiting right now.</p>
            ) : (
              <div className="mt-4 space-y-6">
                {deliveryGroups.map((group) => (
                  <div key={group.key}>
                    <div className="mb-2.5 flex items-center gap-2">
                      <CalendarClock className="h-4 w-4 text-coral" aria-hidden="true" />
                      <h4 className="font-sans text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">{group.label}</h4>
                      {group.relative && <span className="rounded-full bg-coral px-2 py-0.5 text-[10px] font-semibold text-white">{group.relative}</span>}
                      <span className="text-[11px] text-ink-light">· {group.entries.length} {group.entries.length === 1 ? 'delivery' : 'deliveries'}</span>
                    </div>
                    <div className="space-y-3">
                      {group.entries.map((order) => (
                        <ScheduleCard
                          key={order._id}
                          order={order}
                          type="delivery"
                          busy={busyId === order._id}
                          onDeliver={handleDeliver}
                          onManage={setSelectedOrder}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                <Undo2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <h3 className="font-display text-2xl font-semibold text-ink">Return pickups</h3>
              <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-ink-soft">{data.pickups.length}</span>
            </div>
            {data.pickups.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-[#EADAD0] bg-white/60 px-4 py-5 text-sm text-ink-soft">No return pickups are pending right now.</p>
            ) : (
              <div className="mt-4 space-y-6">
                {pickupGroups.map((group) => (
                  <div key={group.key}>
                    <div className="mb-2.5 flex items-center gap-2">
                      <Clock className="h-4 w-4 text-sky-700" aria-hidden="true" />
                      <h4 className="font-sans text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">{group.label}</h4>
                      {group.relative && <span className="rounded-full bg-coral px-2 py-0.5 text-[10px] font-semibold text-white">{group.relative}</span>}
                      <span className="text-[11px] text-ink-light">· {group.entries.length} {group.entries.length === 1 ? 'pickup' : 'pickups'}</span>
                    </div>
                    <div className="space-y-3">
                      {group.entries.map((order) => (
                        <ScheduleCard
                          key={order._id}
                          order={order}
                          type="pickup"
                          busy={busyId === order._id}
                          onDeliver={handleDeliver}
                          onManage={setSelectedOrder}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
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
