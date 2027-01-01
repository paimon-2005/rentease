import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  CreditCard,
  Info,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Wrench,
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
  addMonthsToDate,
  dateInputValue,
  formatDate,
  formatDateTime,
  formatINR,
  todayInput,
} from '../../lib/format.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import Modal from '../../components/Modal.jsx';
import { ErrorState, InlineLoader, PageLoader } from '../../components/StateBlocks.jsx';

const KIND_ORDER = { deposit: 0, rent: 1, refund: 2 };
const STEPS = ['Order placed', 'Confirmed', 'Delivered & active', 'Returned'];

function sortPayments(rows) {
  return [...rows].sort((a, b) => {
    if (KIND_ORDER[a.kind] !== KIND_ORDER[b.kind]) return KIND_ORDER[a.kind] - KIND_ORDER[b.kind];
    if (a.kind === 'rent' && a.installmentNo !== b.installmentNo) return a.installmentNo - b.installmentNo;
    return new Date(a.dueDate) - new Date(b.dueDate);
  });
}

function PaymentRow({ payment }) {
  const eventDate = payment.kind === 'refund'
    ? payment.refundedAt || payment.paidAt
    : payment.status === 'paid' || payment.status === 'refunded'
      ? payment.paidAt
      : null;

  return (
    <li className="flex flex-col gap-2 border-t border-[#F6E9E1] py-3.5 first:border-0 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium leading-snug text-ink">{payment.label}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ink-soft">
          <span>{PAYMENT_KIND_LABELS[payment.kind]}</span>
          <span aria-hidden="true">·</span>
          <span>{PAYMENT_METHOD_LABELS[payment.method] || payment.method}</span>
          <span aria-hidden="true">·</span>
          <span>
            {payment.kind === 'refund'
              ? `Refunded ${formatDate(eventDate)}`
              : eventDate
                ? `${payment.status === 'refunded' ? 'Refunded' : 'Paid'} ${formatDate(eventDate)}`
                : `Due ${formatDate(payment.dueDate)}`}
          </span>
        </p>
        {payment.notes && payment.status !== 'pending' && (
          <p className="mt-1 text-[11px] text-ink-light">{payment.notes}</p>
        )}
      </div>
      <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
        <span className={`font-display text-lg font-semibold ${payment.kind === 'refund' ? 'text-violet-700' : 'text-ink'}`}>
          {payment.kind === 'refund' ? '− ' : ''}{formatINR(payment.amount)}
        </span>
        <StatusBadge status={payment.status} type="payment" />
      </div>
    </li>
  );
}

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const justPlaced = searchParams.get('placed') === '1';

  const [order, setOrder] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const [extendOpen, setExtendOpen] = useState(false);
  const [extendMonths, setExtendMonths] = useState(3);
  const [extendBusy, setExtendBusy] = useState(false);
  const [extendError, setExtendError] = useState('');

  const [returnOpen, setReturnOpen] = useState(false);
  const [returnForm, setReturnForm] = useState({ pickupDate: addDaysInput(1), pickupSlot: 'morning', reason: '' });
  const [returnBusy, setReturnBusy] = useState(false);
  const [returnError, setReturnError] = useState('');

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/orders/${id}`);
      setOrder(data.order);
      setPayments(sortPayments(data.payments || []));
    } catch (err) {
      setError(getErrorMessage(err, 'We could not load this rental.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const grouped = useMemo(() => ({
    deposits: payments.filter((payment) => payment.kind === 'deposit'),
    rents: payments.filter((payment) => payment.kind === 'rent'),
    refunds: payments.filter((payment) => payment.kind === 'refund'),
  }), [payments]);

  if (loading) return <PageLoader label="Opening your rental..." />;
  if (error || !order) {
    return (
      <div className="container-x pb-12 pt-10">
        <ErrorState message={error || 'Rental not found.'} onRetry={load} />
        <div className="mt-5 text-center">
          <Link to="/account/rentals" className="link text-sm">← Back to my rentals</Link>
        </div>
      </div>
    );
  }

  const isCancelled = order.status === 'cancelled';
  const stepIndex = order.status === 'pending'
    ? 0
    : order.status === 'confirmed'
      ? 1
      : ['active', 'return_requested'].includes(order.status)
        ? 2
        : order.status === 'returned'
          ? 3
          : -1;

  const maxExtension = 36 - order.tenureMonths;
  const hasValidEnd = Boolean(order.rentalEnd);
  const currentRentalEnd = hasValidEnd ? new Date(order.rentalEnd) : null;
  const extendedEnd = hasValidEnd ? addMonthsToDate(currentRentalEnd, extendMonths) : null;

  const pendingNextRent = grouped.rents.find((payment) => payment.status === 'pending');
  const depositsPendingRefund = grouped.deposits.filter((payment) => payment.status === 'paid' && order.status === 'returned');
  const refundsDone = grouped.refunds.length > 0;

  const openExtend = () => {
    const firstValid = [3, 6, 12].find((months) => months <= maxExtension) || 3;
    setExtendMonths(firstValid);
    setExtendError('');
    setExtendOpen(true);
  };

  const handleExtend = async () => {
    setExtendBusy(true);
    setExtendError('');
    try {
      const { data } = await api.post(`/orders/${order._id}/extend`, { months: extendMonths });
      setOrder(data.order);
      setPayments(sortPayments(data.payments || []));
      setExtendOpen(false);
      toast(`Rental extended by ${extendMonths} months.`, 'success');
    } catch (err) {
      setExtendError(getErrorMessage(err, 'We could not extend this rental.'));
    } finally {
      setExtendBusy(false);
    }
  };

  const openReturn = () => {
    setReturnForm({ pickupDate: addDaysInput(1), pickupSlot: 'morning', reason: '' });
    setReturnError('');
    setReturnOpen(true);
  };

  const handleReturn = async (event) => {
    event.preventDefault();
    setReturnError('');
    if (!returnForm.pickupDate) return setReturnError('Choose a preferred pickup date.');
    if (returnForm.pickupDate < todayInput()) return setReturnError('Pickup date cannot be in the past.');

    setReturnBusy(true);
    try {
      const { data } = await api.post(`/orders/${order._id}/return`, {
        pickupDate: returnForm.pickupDate,
        pickupSlot: returnForm.pickupSlot,
        reason: returnForm.reason.trim(),
      });
      setOrder(data.order);
      setPayments(sortPayments(data.payments || []));
      setReturnOpen(false);
      toast('Return requested. Our team will confirm your pickup.', 'success');
    } catch (err) {
      setReturnError(getErrorMessage(err, 'We could not submit your return request.'));
    } finally {
      setReturnBusy(false);
    }
  };

  const openCancel = () => {
    setCancelReason('');
    setCancelError('');
    setCancelOpen(true);
  };

  const handleCancel = async () => {
    setCancelBusy(true);
    setCancelError('');
    try {
      const { data } = await api.post(`/orders/${order._id}/cancel`, { reason: cancelReason.trim() });
      setOrder(data.order);
      const refreshed = await api.get(`/orders/${order._id}`);
      setPayments(sortPayments(refreshed.data.payments || []));
      setCancelOpen(false);
      toast('Rental request cancelled.', 'info');
    } catch (err) {
      setCancelError(getErrorMessage(err, 'We could not cancel this rental.'));
    } finally {
      setCancelBusy(false);
    }
  };

  const banner = (() => {
    switch (order.status) {
      case 'pending':
        return {
          title: 'We’ve received your rental request.',
          text: 'Our team will confirm your order shortly. Keep the security deposit and first month’s rent ready to pay on delivery.',
        };
      case 'confirmed':
        return {
          title: 'Your delivery is scheduled.',
          text: `We will arrive on ${formatDate(order.deliveryDate)} during the ${SLOT_LABELS[order.deliverySlot] || order.deliverySlot} slot. Please keep the deposit and first month’s rent ready.`,
        };
      case 'active':
        return {
          title: 'Your rental is active.',
          text: order.rentalEnd
            ? `Your plan runs until ${formatDate(order.rentalEnd)}. Extend it below, or request a pickup whenever you are ready to return.`
            : 'Extend your plan below, or request a pickup whenever you are ready to return.',
        };
      case 'return_requested':
        return {
          title: 'Pickup requested.',
          text: order.pickupDate
            ? `Preferred pickup: ${formatDate(order.pickupDate)} · ${SLOT_SHORT[order.pickupSlot] || 'slot to confirm'}. Our team will confirm before visiting.`
            : 'Our team will contact you to confirm a pickup slot.',
        };
      case 'returned':
        return {
          title: 'Rental closed. Thanks for staying with RentEase.',
          text: depositsPendingRefund.length
            ? 'Pickup is complete. Your security deposit refund is being processed by our team.'
            : refundsDone
              ? 'Pickup is complete and your security deposit refund has been recorded.'
              : 'Pickup is complete. Any eligible deposit refund will be recorded here.',
        };
      default:
        return { title: 'This rental was cancelled.', text: order.cancelReason || 'No amount is due for this rental.' };
    }
  })();

  return (
    <div className="container-x pb-12 pt-6 sm:pt-10">
      <Link to="/account/rentals" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft transition-colors hover:text-coral">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to my rentals
      </Link>

      {justPlaced && order.status === 'pending' && (
        <div className="mt-5 flex items-start gap-3 rounded-3xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
            <Check className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-xl font-semibold text-emerald-950">Rental request placed!</h2>
            <p className="mt-1 text-sm leading-relaxed text-emerald-900/80">
              Your stock is reserved. We will confirm your delivery soon, and you can pay the deposit and first month’s rent when it arrives.
            </p>
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="eyebrow">Rental {order.orderNumber}</span>
            <StatusBadge status={order.status} type="order" />
          </div>
          <h1 className="mt-3 max-w-3xl font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">{banner.title}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft sm:text-base">{banner.text}</p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2.5">
          {order.status === 'active' && (
            <>
              <button type="button" onClick={openExtend} disabled={!hasValidEnd || maxExtension < 3} className="btn-primary">
                Extend rental
              </button>
              <button type="button" onClick={openReturn} className="btn-secondary">
                <RotateCcw className="h-4 w-4" aria-hidden="true" /> Request return
              </button>
            </>
          )}
          {['pending', 'confirmed'].includes(order.status) && (
            <button type="button" onClick={openCancel} className="btn-danger">
              Cancel rental
            </button>
          )}
          {order.status === 'returned' && (
            <Link to="/products" className="btn-primary">
              Rent again <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      {actionError && (
        <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {actionError}
        </div>
      )}

      {!isCancelled && (
        <div className="card mt-7 p-4 sm:p-6">
          <ol className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-2">
            {STEPS.map((label, index) => {
              const done = index < stepIndex;
              const current = index === stepIndex;
              return (
                <li key={label} className="relative flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors ${
                      done
                        ? 'border-coral bg-coral text-white'
                        : current
                          ? 'border-coral bg-[#FFF0E7] text-coral'
                          : 'border-[#EBDAD0] bg-white text-ink-light'
                    }`}
                  >
                    {done ? <Check className="h-4 w-4" aria-hidden="true" /> : index + 1}
                  </span>
                  <div>
                    <p className={`text-xs font-semibold sm:text-sm ${current || done ? 'text-ink' : 'text-ink-light'}`}>{label}</p>
                    {current && <p className="text-[11px] text-coral">{ORDER_STATUS_LABELS[order.status]}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_350px] lg:items-start">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <h2 className="font-display text-2xl font-semibold text-ink">Items in this rental</h2>
            <ul className="mt-4 space-y-4">
              {order.items.map((item, index) => (
                <li key={`${item.product}-${index}`} className="flex gap-4">
                  <img
                    src={item.image || '/images/placeholder.svg'}
                    alt={item.name}
                    onError={(event) => {
                      event.currentTarget.onerror = null;
                      event.currentTarget.src = '/images/placeholder.svg';
                    }}
                    className="h-20 w-24 shrink-0 rounded-2xl object-cover sm:h-24 sm:w-28"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-lg font-semibold leading-snug text-ink">{item.name}</h3>
                    <p className="mt-1 text-xs text-ink-soft">
                      {formatINR(item.monthlyRent)}/month · {formatINR(item.securityDeposit)} deposit each
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                      <span className="rounded-full bg-[#FFF0E7] px-2.5 py-1 font-semibold text-coral">Qty {item.qty}</span>
                      <span className="text-ink-soft">{formatINR(item.monthlyRent * item.qty)}/month</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF0E7] text-coral">
                <CreditCard className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">Payment schedule</h2>
                <p className="text-xs text-ink-soft">Pay by {PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}. Your rental team records each payment.</p>
              </div>
            </div>

            {grouped.rents.length === 0 && grouped.deposits.length === 0 && grouped.refunds.length === 0 ? (
              <p className="mt-5 text-sm text-ink-soft">No payment records for this rental.</p>
            ) : (
              <div className="mt-5 space-y-6">
                {grouped.deposits.length > 0 && (
                  <div>
                    <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">Security deposits</h3>
                    <ul className="mt-2.5">
                      {grouped.deposits.map((payment) => <PaymentRow key={payment._id} payment={payment} />)}
                    </ul>
                  </div>
                )}
                {grouped.rents.length > 0 && (
                  <div>
                    <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">Monthly rent</h3>
                    <ul className="mt-2.5">
                      {grouped.rents.map((payment) => <PaymentRow key={payment._id} payment={payment} />)}
                    </ul>
                  </div>
                )}
                {grouped.refunds.length > 0 && (
                  <div>
                    <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">Refunds</h3>
                    <ul className="mt-2.5">
                      {grouped.refunds.map((payment) => <PaymentRow key={payment._id} payment={payment} />)}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {pendingNextRent && order.status === 'active' && (
              <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-[#FFF7F2] p-4 text-xs leading-relaxed text-ink-soft">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
                Next rent due: <span className="font-semibold text-ink">{formatINR(pendingNextRent.amount)}</span> by {formatDate(pendingNextRent.dueDate)}.
              </div>
            )}
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="font-display text-2xl font-semibold text-ink">Need a repair or help?</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
              Raise a maintenance request for this rental and our service team will take it from there.
            </p>
            <Link to="/account/maintenance" className="btn-secondary btn-sm mt-4">
              <Wrench className="h-4 w-4" aria-hidden="true" /> Go to maintenance
            </Link>
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-28">
          <div className="card p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-ink">Plan summary</h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-soft">Monthly rent</dt>
                <dd className="font-medium text-ink">{formatINR(order.monthlyTotal)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-soft">Security deposit</dt>
                <dd className="font-medium text-ink">{formatINR(order.depositTotal)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-soft">Tenure</dt>
                <dd className="font-medium text-ink">{order.tenureMonths} months{order.extensionCount > 0 ? ` (${order.extensionCount}× extended)` : ''}</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-dashed border-[#EBDAD0] pt-2.5">
                <dt className="text-ink-soft">Contract value</dt>
                <dd className="font-semibold text-ink">{formatINR(order.contractValue)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-soft">Payment method</dt>
                <dd className="font-medium text-ink">{PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}</dd>
              </div>
              {order.rentalStart && (
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-soft">Rental started</dt>
                  <dd className="font-medium text-ink">{formatDate(order.rentalStart)}</dd>
                </div>
              )}
              {order.rentalEnd && (
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-soft">{order.status === 'returned' ? 'Planned end' : 'Rental ends'}</dt>
                  <dd className="font-medium text-ink">{formatDate(order.rentalEnd)}</dd>
                </div>
              )}
              {order.returnedAt && (
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-soft">Returned on</dt>
                  <dd className="font-medium text-ink">{formatDate(order.returnedAt)}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
              <MapPin className="h-5 w-5 text-coral" aria-hidden="true" /> Delivery details
            </h2>
            <address className="mt-3 space-y-1 text-sm not-italic leading-relaxed text-ink-soft">
              <p className="font-medium text-ink">{order.deliveryAddress.line1}</p>
              {order.deliveryAddress.line2 && <p>{order.deliveryAddress.line2}</p>}
              <p>{order.deliveryAddress.city}, {order.deliveryAddress.state} — {order.deliveryAddress.pincode}</p>
              <p>Phone: {order.deliveryAddress.phone}</p>
            </address>
            <div className="mt-4 space-y-2 border-t border-dashed border-[#EBDAD0] pt-4 text-xs text-ink-soft">
              <p className="flex items-start gap-2">
                <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
                Delivery: {formatDate(order.deliveryDate)} · {SLOT_LABELS[order.deliverySlot] || order.deliverySlot}
              </p>
              {order.pickupDate && (
                <p className="flex items-start gap-2">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
                  Pickup: {formatDate(order.pickupDate)} · {SLOT_LABELS[order.pickupSlot] || 'slot to confirm'}
                </p>
              )}
              {order.deliveryNotes && <p className="rounded-xl bg-[#FFF7F2] p-3">Note: {order.deliveryNotes}</p>}
            </div>
          </div>

          <div className="card p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-ink">Rental timeline</h2>
            <ol className="mt-4 space-y-4">
              {[...(order.statusHistory || [])].reverse().map((entry, index) => (
                <li key={`${entry.status}-${entry.at}-${index}`} className="relative flex gap-3 pl-1">
                  <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${index === 0 ? 'bg-coral' : 'bg-peach'}`} aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold text-ink">{ORDER_STATUS_LABELS[entry.status] || entry.status}</p>
                    {entry.note && <p className="mt-0.5 text-[11px] leading-relaxed text-ink-soft">{entry.note}</p>}
                    <p className="mt-0.5 text-[10px] text-ink-light">{formatDateTime(entry.at)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>

      {/* Extend modal */}
      <Modal
        open={extendOpen}
        onClose={() => (!extendBusy ? setExtendOpen(false) : null)}
        title="Extend your rental"
        subtitle={`Current plan: ${order.tenureMonths} months${order.rentalEnd ? ` · ends ${formatDate(order.rentalEnd)}` : ''}`}
        size="max-w-lg"
        footer={
          <>
            <button type="button" onClick={() => setExtendOpen(false)} disabled={extendBusy} className="btn-ghost">Keep current plan</button>
            <button type="button" onClick={handleExtend} disabled={extendBusy || maxExtension < 3} className="btn-primary">
              {extendBusy ? <InlineLoader label="Extending..." /> : `Extend by ${extendMonths} months`}
            </button>
          </>
        }
      >
        {extendError && (
          <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {extendError}
          </div>
        )}
        <p className="text-sm leading-relaxed text-ink-soft">
          Add more months to the same plan. Your monthly rent stays the same, and the new rent payments begin after your current end date.
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {[3, 6, 12].map((months) => {
            const disabled = months > maxExtension;
            return (
              <button
                key={months}
                type="button"
                disabled={disabled}
                onClick={() => setExtendMonths(months)}
                className={`rounded-2xl border px-3 py-3.5 text-center transition-all ${
                  extendMonths === months
                    ? 'border-coral bg-coral text-white shadow-card'
                    : disabled
                      ? 'cursor-not-allowed border-[#EBDAD0] bg-sand/40 text-ink-light'
                      : 'border-[#EBDAD0] bg-white text-ink hover:border-coral/40'
                }`}
              >
                <span className="block font-display text-2xl font-semibold">{months}</span>
                <span className="block text-[11px] opacity-80">months</span>
              </button>
            );
          })}
        </div>
        {maxExtension < 3 ? (
          <p className="mt-4 rounded-2xl bg-amber-50 p-3.5 text-xs text-amber-800">This rental is already at the 36-month maximum tenure.</p>
        ) : (
          <div className="mt-5 rounded-2xl bg-white p-4 text-sm shadow-card">
            <div className="flex items-center justify-between gap-4">
              <span className="text-ink-soft">New tenure</span>
              <span className="font-semibold text-ink">{order.tenureMonths + extendMonths} months</span>
            </div>
            {extendedEnd && (
              <div className="mt-2.5 flex items-center justify-between gap-4">
                <span className="text-ink-soft">New end date</span>
                <span className="font-semibold text-ink">{formatDate(extendedEnd)}</span>
              </div>
            )}
            <div className="mt-2.5 flex items-center justify-between gap-4">
              <span className="text-ink-soft">Extra monthly rent</span>
              <span className="font-semibold text-coral">{formatINR(order.monthlyTotal)}</span>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-ink-light">
              Extra rent is added to your payment schedule as {extendMonths} monthly instalments after the current end date.
            </p>
          </div>
        )}
      </Modal>

      {/* Return modal */}
      <Modal
        open={returnOpen}
        onClose={() => (!returnBusy ? setReturnOpen(false) : null)}
        title="Request a return pickup"
        subtitle={`Rental ${order.orderNumber}`}
        size="max-w-lg"
        footer={
          <>
            <button type="button" onClick={() => setReturnOpen(false)} disabled={returnBusy} className="btn-ghost">Not now</button>
            <button type="submit" form="return-form" disabled={returnBusy} className="btn-primary">
              {returnBusy ? <InlineLoader label="Submitting..." /> : 'Request pickup'}
            </button>
          </>
        }
      >
        <form id="return-form" onSubmit={handleReturn} noValidate>
          {returnError && (
            <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {returnError}
            </div>
          )}
          <p className="text-sm leading-relaxed text-ink-soft">
            Tell us when it suits you to hand the items back. Our team will confirm the pickup slot before visiting.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pickup-date" className="label">Preferred pickup date</label>
              <input
                id="pickup-date"
                type="date"
                min={todayInput()}
                value={returnForm.pickupDate}
                onChange={(event) => setReturnForm((prev) => ({ ...prev, pickupDate: event.target.value }))}
                className="input"
                required
              />
            </div>
            <div>
              <label htmlFor="pickup-slot" className="label">Preferred slot</label>
              <select
                id="pickup-slot"
                value={returnForm.pickupSlot}
                onChange={(event) => setReturnForm((prev) => ({ ...prev, pickupSlot: event.target.value }))}
                className="input"
              >
                <option value="morning">Morning (9 AM – 12 PM)</option>
                <option value="afternoon">Afternoon (12 PM – 4 PM)</option>
                <option value="evening">Evening (4 PM – 8 PM)</option>
              </select>
            </div>
          </div>
          <div className="mt-4">
            <label htmlFor="return-reason" className="label">Reason <span className="normal-case tracking-normal text-ink-light">(optional)</span></label>
            <textarea
              id="return-reason"
              rows={3}
              maxLength={300}
              value={returnForm.reason}
              onChange={(event) => setReturnForm((prev) => ({ ...prev, reason: event.target.value }))}
              className="input resize-none"
              placeholder="e.g. Moving home, plan no longer needed..."
            />
          </div>
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-[#FFF7F2] p-4 text-xs leading-relaxed text-ink-soft">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
            Future rent stops once pickup is complete. Your security deposit is refunded after the items are inspected.
          </div>
        </form>
      </Modal>

      {/* Cancel modal */}
      <Modal
        open={cancelOpen}
        onClose={() => (!cancelBusy ? setCancelOpen(false) : null)}
        title="Cancel this rental?"
        subtitle={`Rental ${order.orderNumber}`}
        size="max-w-lg"
        footer={
          <>
            <button type="button" onClick={() => setCancelOpen(false)} disabled={cancelBusy} className="btn-ghost">Keep rental</button>
            <button type="button" onClick={handleCancel} disabled={cancelBusy} className="btn-danger">
              {cancelBusy ? <InlineLoader label="Cancelling..." /> : 'Yes, cancel rental'}
            </button>
          </>
        }
      >
        {cancelError && (
          <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {cancelError}
          </div>
        )}
        <p className="text-sm leading-relaxed text-ink-soft">
          This cancels your rental before delivery. The stock held for you will be released, and no payment will be due. You can place a new rental anytime.
        </p>
        <div className="mt-4">
          <label htmlFor="cancel-reason" className="label">Reason <span className="normal-case tracking-normal text-ink-light">(optional)</span></label>
          <textarea
            id="cancel-reason"
            rows={3}
            maxLength={300}
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
            className="input resize-none"
            placeholder="Help us understand why you are cancelling..."
          />
        </div>
      </Modal>
    </div>
  );
}
