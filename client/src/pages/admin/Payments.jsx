import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  IndianRupee,
  PiggyBank,
  RotateCcw,
  Search,
  Wallet,
} from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  PAYMENT_KIND_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  formatDate,
  formatINR,
  initials,
  labelize,
} from '../../lib/format.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import Pagination from '../../components/Pagination.jsx';
import OrderModal from '../../components/admin/OrderModal.jsx';
import RefundModal from '../../components/admin/RefundModal.jsx';
import { EmptyState, ErrorState, InlineLoader, ListSkeleton } from '../../components/StateBlocks.jsx';

const STATUS_OPTIONS = ['pending', 'paid', 'refunded', 'cancelled'];
const KIND_OPTIONS = ['rent', 'deposit', 'refund'];

export default function AdminPayments() {
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') || '';

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [kind, setKind] = useState('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const [refundTarget, setRefundTarget] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/admin/payments', {
        params: {
          status: status || undefined,
          kind: kind || undefined,
          q: q || undefined,
          page,
          limit: 15,
        },
      });
      setItems(data.items || []);
      setSummary(data.summary || null);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(getErrorMessage(err, 'We could not load payments.'));
    } finally {
      setLoading(false);
    }
  }, [status, kind, q, page]);

  useEffect(() => {
    load();
  }, [load]);

  const changeStatus = (value) => {
    setPage(1);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set('status', value);
        else next.delete('status');
        return next;
      },
      { replace: true }
    );
  };

  const markPaid = async (payment) => {
    setBusyId(payment._id);
    try {
      await api.patch(`/admin/payments/${payment._id}/paid`, {});
      toast(`${PAYMENT_KIND_LABELS[payment.kind] || 'Payment'} of ${formatINR(payment.amount)} marked as paid.`, 'success');
      await load();
    } catch (err) {
      toast(getErrorMessage(err, 'Could not mark this payment as paid.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const summaryCards = [
    { label: 'Pending dues', value: formatINR(summary?.pendingAmount || 0), hint: `${summary?.pendingCount || 0} unpaid rows`, icon: Wallet, tone: 'bg-[#FFF0E7] text-coral' },
    { label: 'Rent collected', value: formatINR(summary?.rentCollected || 0), hint: 'Paid rent payments', icon: IndianRupee, tone: 'bg-emerald-50 text-emerald-700' },
    { label: 'Deposits held', value: formatINR(summary?.depositsHeld || 0), hint: 'Paid, not yet refunded', icon: PiggyBank, tone: 'bg-sky-50 text-sky-700' },
    { label: 'Refunds paid', value: formatINR(summary?.refundsPaid || 0), hint: 'Security deposits returned', icon: RotateCcw, tone: 'bg-violet-50 text-violet-700' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-semibold text-ink">Payments</h2>
        <p className="mt-1.5 max-w-3xl text-sm text-ink-soft">
          Every rent instalment, security deposit and refund is tracked here. Mark cash or UPI collections as paid, and record deposit refunds after pickup is complete.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <div key={card.label} className="card flex items-start gap-3.5 p-5">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${card.tone}`}>
              <card.icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">{card.label}</p>
              <p className="mt-1 font-display text-2xl font-semibold leading-tight text-ink">{card.value}</p>
              <p className="mt-1 text-[11px] text-ink-light">{card.hint}</p>
            </div>
          </div>
        ))}
      </div>
      <p className="-mt-3 text-[11px] text-ink-light">Summary totals follow the current search and payment type filters. Clear the status filter to see all pending dues.</p>

      <div className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light" aria-hidden="true" />
          <label htmlFor="admin-payment-search" className="sr-only">Search payments</label>
          <input
            id="admin-payment-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by order number or payment label..."
            className="input py-2.5 pl-10"
          />
        </div>
        <select
          aria-label="Filter by payment status"
          value={status}
          onChange={(event) => changeStatus(event.target.value)}
          className="input py-2.5 lg:w-48"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((value) => (
            <option key={value} value={value}>{PAYMENT_STATUS_LABELS[value]}</option>
          ))}
        </select>
        <select
          aria-label="Filter by payment type"
          value={kind}
          onChange={(event) => { setKind(event.target.value); setPage(1); }}
          className="input py-2.5 lg:w-48"
        >
          <option value="">All payment types</option>
          {KIND_OPTIONS.map((value) => (
            <option key={value} value={value}>{PAYMENT_KIND_LABELS[value]}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <ListSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No payments match these filters"
          description="Try clearing the search or selecting a different status or payment type."
          action={
            (status || kind || search) ? (
              <button type="button" onClick={() => { setSearch(''); setKind(''); changeStatus(''); }} className="btn-secondary">Clear filters</button>
            ) : null
          }
        />
      ) : (
        <>
          <div className="table-wrap">
            <table className="table-base min-w-[1000px]">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Payment</th>
                  <th>Due date</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((payment) => {
                  const orderStatus = payment.order?.status;
                  return (
                    <tr key={payment._id}>
                      <td>
                        {payment.order?._id ? (
                          <button type="button" onClick={() => setSelectedOrder(payment.order._id)} className="font-mono text-xs font-semibold text-coral hover:underline">
                            {payment.order.orderNumber}
                          </button>
                        ) : (
                          <span className="text-xs text-ink-light">—</span>
                        )}
                        {orderStatus && <p className="mt-1 text-[11px] text-ink-light">{labelize(orderStatus)}</p>}
                      </td>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-peach/60 text-[10px] font-bold text-ink">
                            {initials(payment.user?.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="max-w-[120px] truncate text-sm font-medium text-ink">{payment.user?.name || 'Unknown'}</p>
                            <p className="max-w-[120px] truncate text-[11px] text-ink-soft">{payment.user?.email}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <p className="max-w-[180px] truncate text-sm text-ink" title={payment.label}>{payment.label}</p>
                        <p className="text-[11px] text-ink-soft">{PAYMENT_KIND_LABELS[payment.kind]}</p>
                      </td>
                      <td className="whitespace-nowrap text-ink-soft">
                        {payment.kind === 'refund'
                          ? formatDate(payment.refundedAt || payment.paidAt)
                          : payment.status === 'paid' || payment.status === 'refunded'
                            ? formatDate(payment.status === 'refunded' ? payment.refundedAt || payment.paidAt : payment.paidAt)
                            : formatDate(payment.dueDate)}
                        <p className="text-[11px] text-ink-light">
                          {payment.status === 'pending' ? 'Due' : payment.status === 'refunded' ? 'Refunded' : payment.status === 'paid' ? 'Paid' : payment.kind === 'refund' ? 'Refunded' : 'Cancelled'}
                        </p>
                      </td>
                      <td className="text-xs text-ink-soft">{PAYMENT_METHOD_LABELS[payment.method] || payment.method}</td>
                      <td className="whitespace-nowrap font-semibold text-ink">{formatINR(payment.amount)}</td>
                      <td><StatusBadge status={payment.status} type="payment" /></td>
                      <td>
                        <div className="flex items-center justify-end gap-2">
                          {payment.status === 'pending' && payment.kind !== 'refund' && (
                            <button type="button" onClick={() => markPaid(payment)} disabled={busyId === payment._id} className="btn-primary btn-sm">
                              {busyId === payment._id ? <InlineLoader label="Saving" /> : <><CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Mark paid</>}
                            </button>
                          )}
                          {payment.kind === 'deposit' && payment.status === 'paid' && orderStatus === 'returned' && (
                            <button type="button" onClick={() => setRefundTarget(payment)} className="btn-primary btn-sm">
                              Refund deposit
                            </button>
                          )}
                          {payment.kind === 'deposit' && payment.status === 'paid' && orderStatus !== 'returned' && (
                            <span className="text-[11px] text-ink-light">Refund after pickup</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-ink-soft">Showing {items.length} of {pagination.total} payment rows.</p>
          <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
        </>
      )}

      <RefundModal
        open={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        payment={refundTarget}
        onDone={load}
      />
      <OrderModal
        orderId={selectedOrder}
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        onChanged={load}
      />
    </div>
  );
}
