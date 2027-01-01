import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CreditCard,
  MapPin,
  Phone,
  User,
} from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_KIND_LABELS,
  PAYMENT_METHOD_LABELS,
  SLOT_LABELS,
  SLOT_SHORT,
  addDaysInput,
  dateInputValue,
  formatDate,
  formatDateTime,
  formatINR,
  todayInput,
} from '../../lib/format.js';
import Modal from '../Modal.jsx';
import StatusBadge from '../StatusBadge.jsx';
import RefundModal from './RefundModal.jsx';
import { ErrorState, InlineLoader, PageLoader } from '../StateBlocks.jsx';

export default function OrderModal({ orderId, open, onClose, onChanged }) {
  const { toast } = useToast();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [confirmState, setConfirmState] = useState(null);
  const [pickupForm, setPickupForm] = useState({ pickupDate: addDaysInput(1), pickupSlot: 'morning' });
  const [refundTarget, setRefundTarget] = useState(null);

  const load = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/admin/orders/${orderId}`);
      setDetail(data);
      setPickupForm({
        pickupDate: dateInputValue(data.order.pickupDate) || addDaysInput(1),
        pickupSlot: data.order.pickupSlot || 'morning',
      });
    } catch (err) {
      setError(getErrorMessage(err, 'We could not load this order.'));
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (!open || !orderId) return;
    setDetail(null);
    setActionError('');
    setConfirmState(null);
    setRefundTarget(null);
    load();
  }, [open, orderId, load]);

  const runAction = async (request, successMessage) => {
    setBusy(true);
    setActionError('');
    setConfirmState(null);
    try {
      await request();
      toast(successMessage, 'success');
      await load();
      onChanged?.();
    } catch (err) {
      setActionError(getErrorMessage(err, 'The action could not be completed.'));
    } finally {
      setBusy(false);
    }
  };

  const handleBackdropClose = () => {
    if (!busy) onClose();
  };

  if (!open) return null;

  const order = detail?.order;
  const payments = detail?.payments || [];
  const deliveryInFuture = order ? dateInputValue(order.deliveryDate) > todayInput() : false;

  const markPaid = (payment) =>
    runAction(
      () => api.patch(`/admin/payments/${payment._id}/paid`, {}),
      `${PAYMENT_KIND_LABELS[payment.kind] || 'Payment'} marked as paid.`
    );

  return (
    <>
      <Modal
        open={open}
        onClose={handleBackdropClose}
        title={order ? `Order ${order.orderNumber}` : 'Order details'}
        subtitle={order ? `Placed ${formatDateTime(order.createdAt)} · ${PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}` : undefined}
        size="max-w-5xl"
      >
        {loading && !detail ? (
          <PageLoader label="Loading order..." />
        ) : error && !detail ? (
          <ErrorState message={error} onRetry={load} compact />
        ) : order ? (
          <div className="space-y-5">
            {actionError && (
              <div role="alert" className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {actionError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={order.status} type="order" />
                {deliveryInFuture && order.status === 'confirmed' && (
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                    Delivery on {formatDate(order.deliveryDate)}
                  </span>
                )}
              </div>
              <button type="button" onClick={load} disabled={loading || busy} className="btn-ghost btn-sm">
                {loading ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-3xl bg-white p-4 shadow-card">
                <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  <User className="h-4 w-4 text-coral" aria-hidden="true" /> Customer
                </h3>
                <p className="mt-2.5 text-sm font-semibold text-ink">{order.user?.name || 'Unknown customer'}</p>
                <p className="text-xs text-ink-soft">{order.user?.email}</p>
                {order.deliveryAddress.phone && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-soft">
                    <Phone className="h-3.5 w-3.5 text-coral" aria-hidden="true" /> {order.deliveryAddress.phone}
                  </p>
                )}
              </div>

              <div className="rounded-3xl bg-white p-4 shadow-card">
                <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  <MapPin className="h-4 w-4 text-coral" aria-hidden="true" /> Delivery address
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink">
                  {order.deliveryAddress.line1}
                  {order.deliveryAddress.line2 ? `, ${order.deliveryAddress.line2}` : ''}
                </p>
                <p className="text-xs leading-relaxed text-ink-soft">
                  {order.deliveryAddress.city}, {order.deliveryAddress.state} — {order.deliveryAddress.pincode}
                </p>
                <p className="mt-2 flex items-start gap-1.5 text-xs text-ink-soft">
                  <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0 text-coral" aria-hidden="true" />
                  Delivery: {formatDate(order.deliveryDate)} · {SLOT_LABELS[order.deliverySlot] || order.deliverySlot}
                </p>
                {order.deliveryNotes && <p className="mt-2 rounded-xl bg-[#FFF7F2] p-2.5 text-[11px] text-ink-soft">Note: {order.deliveryNotes}</p>}
              </div>
            </div>

            {/* Action panel */}
            <div className="rounded-3xl border border-[#F5DDD0] bg-[#FFF9F5] p-4 sm:p-5">
              <h3 className="font-display text-xl font-semibold text-ink">Next step</h3>

              {order.status === 'pending' && (
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runAction(() => api.patch(`/admin/orders/${order._id}/status`, { status: 'confirmed' }), 'Order confirmed.')}
                    className="btn-primary btn-sm"
                  >
                    {busy ? <InlineLoader label="Working..." /> : 'Confirm order'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (confirmState === 'cancel') {
                        runAction(() => api.patch(`/admin/orders/${order._id}/status`, { status: 'cancelled', reason: 'Cancelled by RentEase' }), 'Order cancelled and stock released.');
                      } else {
                        setConfirmState('cancel');
                      }
                    }}
                    className={confirmState === 'cancel' ? 'btn-danger btn-sm bg-red-600 text-white hover:bg-red-700' : 'btn-danger btn-sm'}
                  >
                    {confirmState === 'cancel' ? 'Tap again to cancel order' : 'Cancel order'}
                  </button>
                  <p className="w-full text-xs text-ink-soft">Confirm the request after checking stock and the delivery date. Cancel only if the customer asked, or the slot cannot be served.</p>
                </div>
              )}

              {order.status === 'confirmed' && (
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={busy || deliveryInFuture}
                    title={deliveryInFuture ? 'This delivery is scheduled for a future date.' : undefined}
                    onClick={() => runAction(() => api.patch(`/admin/orders/${order._id}/status`, { status: 'active' }), 'Order marked delivered and active.')}
                    className="btn-primary btn-sm"
                  >
                    Mark delivered & active
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (confirmState === 'cancel') {
                        runAction(() => api.patch(`/admin/orders/${order._id}/status`, { status: 'cancelled', reason: 'Cancelled by RentEase' }), 'Order cancelled and stock released.');
                      } else {
                        setConfirmState('cancel');
                      }
                    }}
                    className={confirmState === 'cancel' ? 'btn-danger btn-sm bg-red-600 text-white hover:bg-red-700' : 'btn-danger btn-sm'}
                  >
                    {confirmState === 'cancel' ? 'Tap again to cancel order' : 'Cancel order'}
                  </button>
                  <p className="w-full text-xs text-ink-soft">
                    {deliveryInFuture
                      ? `This delivery is scheduled for ${formatDate(order.deliveryDate)}. The “Mark delivered” action unlocks on that day.`
                      : 'Mark delivered when the team has handed over and set up the items. Pending payment due dates shift to the delivery day.'}
                  </p>
                </div>
              )}

              {order.status === 'active' && (
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  This rental is active{order.rentalEnd ? ` until ${formatDate(order.rentalEnd)}` : ''}. The customer can extend it or request a return pickup. Collect monthly rent and mark each payment as paid below.
                </p>
              )}

              {order.status === 'return_requested' && (
                <div className="mt-1">
                  <p className="text-sm leading-relaxed text-ink-soft">
                    {order.pickupDate
                      ? `Customer requested pickup for ${formatDate(order.pickupDate)} (${SLOT_SHORT[order.pickupSlot] || 'slot to confirm'}).`
                      : 'Customer requested a return. Set a pickup date and slot, then complete the pickup when the items are back.'}
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                    <div>
                      <label htmlFor="admin-pickup-date" className="label">Pickup date</label>
                      <input
                        id="admin-pickup-date"
                        type="date"
                        min={todayInput()}
                        value={pickupForm.pickupDate}
                        onChange={(event) => setPickupForm((prev) => ({ ...prev, pickupDate: event.target.value }))}
                        className="input py-2.5"
                      />
                    </div>
                    <div>
                      <label htmlFor="admin-pickup-slot" className="label">Pickup slot</label>
                      <select
                        id="admin-pickup-slot"
                        value={pickupForm.pickupSlot}
                        onChange={(event) => setPickupForm((prev) => ({ ...prev, pickupSlot: event.target.value }))}
                        className="input py-2.5"
                      >
                        <option value="morning">Morning</option>
                        <option value="afternoon">Afternoon</option>
                        <option value="evening">Evening</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      disabled={busy || !pickupForm.pickupDate}
                      onClick={() => runAction(() => api.patch(`/admin/orders/${order._id}/pickup`, pickupForm), 'Pickup schedule updated.')}
                      className="btn-secondary btn-sm h-[42px]"
                    >
                      Save pickup slot
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        if (confirmState === 'complete') {
                          runAction(() => api.patch(`/admin/orders/${order._id}/complete-return`, {}), 'Pickup completed. Stock released.');
                        } else {
                          setConfirmState('complete');
                        }
                      }}
                      className={confirmState === 'complete' ? 'btn-primary btn-sm bg-emerald-700 hover:bg-emerald-800' : 'btn-primary btn-sm'}
                    >
                      {confirmState === 'complete' ? 'Tap again to complete pickup' : 'Complete pickup & close rental'}
                    </button>
                    <p className="w-full text-xs text-ink-soft">
                      Completing the pickup releases stock, cancels future rent rows and makes the deposit refundable below.
                    </p>
                  </div>
                </div>
              )}

              {order.status === 'returned' && (
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  Pickup was completed on {formatDate(order.returnedAt)}. Future rent is cancelled. Refund any paid security deposit below once the inspection is done.
                </p>
              )}

              {order.status === 'cancelled' && (
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  Cancelled on {formatDate(order.cancelledAt)}. {order.cancelReason || 'No reason recorded.'} Stock was released and pending payments were cancelled.
                </p>
              )}
            </div>

            {/* Items */}
            <div className="rounded-3xl bg-white p-4 shadow-card sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-xl font-semibold text-ink">Items</h3>
                <span className="text-xs text-ink-soft">{order.tenureMonths}-month plan{order.extensionCount > 0 ? ` · ${order.extensionCount}× extended` : ''}</span>
              </div>
              <ul className="mt-3 divide-y divide-[#F6E9E1]">
                {order.items.map((item, index) => (
                  <li key={`${item.product}-${index}`} className="flex items-center gap-3 py-3 first:pt-1 last:pb-0">
                    <img
                      src={item.image || '/images/placeholder.svg'}
                      alt=""
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = '/images/placeholder.svg';
                      }}
                      className="h-12 w-14 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink">{item.name}</p>
                      <p className="text-[11px] text-ink-soft">Qty {item.qty} · {formatINR(item.monthlyRent)}/month · {formatINR(item.securityDeposit)} deposit each</p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-ink">{formatINR(item.monthlyRent * item.qty)}/mo</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-3 grid gap-2 rounded-2xl bg-[#FFF7F2] p-4 text-sm sm:grid-cols-4">
                <div>
                  <dt className="text-[11px] text-ink-soft">Monthly rent</dt>
                  <dd className="font-semibold text-ink">{formatINR(order.monthlyTotal)}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-ink-soft">Security deposit</dt>
                  <dd className="font-semibold text-ink">{formatINR(order.depositTotal)}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-ink-soft">Contract value</dt>
                  <dd className="font-semibold text-ink">{formatINR(order.contractValue)}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-ink-soft">Rental period</dt>
                  <dd className="font-semibold text-ink">
                    {order.rentalStart ? `${formatDate(order.rentalStart)} → ${order.rentalEnd ? formatDate(order.rentalEnd) : '—'}` : 'Starts on delivery'}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Payments */}
            <div className="rounded-3xl bg-white p-4 shadow-card sm:p-5">
              <h3 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
                <CreditCard className="h-5 w-5 text-coral" aria-hidden="true" /> Payment ledger
              </h3>
              <ul className="mt-3 divide-y divide-[#F6E9E1]">
                {payments.map((payment) => (
                  <li key={payment._id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink">{payment.label}</p>
                      <p className="mt-1 text-[11px] text-ink-soft">
                        {PAYMENT_KIND_LABELS[payment.kind]} · {PAYMENT_METHOD_LABELS[payment.method] || payment.method} ·{' '}
                        {payment.status === 'paid' && payment.paidAt
                          ? `Paid ${formatDate(payment.paidAt)}`
                          : payment.status === 'refunded' && payment.refundedAt
                            ? `Refunded ${formatDate(payment.refundedAt)}`
                            : payment.kind === 'refund'
                              ? `Refunded ${formatDate(payment.refundedAt || payment.paidAt)}`
                              : `Due ${formatDate(payment.dueDate)}`}
                      </p>
                      {payment.notes && <p className="mt-1 text-[11px] text-ink-light">{payment.notes}</p>}
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                      <span className="font-display text-lg font-semibold text-ink">{formatINR(payment.amount)}</span>
                      <StatusBadge status={payment.status} type="payment" />
                      {payment.status === 'pending' && payment.kind !== 'refund' && (
                        <button type="button" disabled={busy} onClick={() => markPaid(payment)} className="btn-secondary btn-sm">
                          Mark paid
                        </button>
                      )}
                      {payment.kind === 'deposit' && payment.status === 'paid' && order.status === 'returned' && (
                        <button type="button" disabled={busy} onClick={() => setRefundTarget(payment)} className="btn-primary btn-sm">
                          Refund deposit
                        </button>
                      )}
                      {payment.kind === 'deposit' && payment.status === 'paid' && order.status !== 'returned' && (
                        <span className="text-[11px] text-ink-light">Refund after pickup</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Timeline */}
            <div className="rounded-3xl bg-white p-4 shadow-card sm:p-5">
              <h3 className="font-display text-xl font-semibold text-ink">Status history</h3>
              <ol className="mt-3 space-y-3">
                {[...(order.statusHistory || [])].reverse().map((entry, index) => (
                  <li key={`${entry.status}-${entry.at}-${index}`} className="flex gap-3">
                    <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${index === 0 ? 'bg-coral' : 'bg-peach'}`} aria-hidden="true" />
                    <div>
                      <p className="text-xs font-semibold text-ink">{ORDER_STATUS_LABELS[entry.status] || entry.status}</p>
                      {entry.note && <p className="mt-0.5 text-[11px] text-ink-soft">{entry.note}</p>}
                      <p className="mt-0.5 text-[10px] text-ink-light">{formatDateTime(entry.at)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        ) : null}
      </Modal>

      <RefundModal
        open={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        payment={refundTarget}
        onDone={() => {
          load();
          onChanged?.();
        }}
      />
    </>
  );
}
