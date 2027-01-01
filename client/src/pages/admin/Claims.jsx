import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Pencil, Plus, Search, ShieldAlert } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  CLAIM_STATUS_LABELS,
  formatDate,
  formatINR,
  initials,
  labelize,
} from '../../lib/format.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import Modal from '../../components/Modal.jsx';
import Pagination from '../../components/Pagination.jsx';
import { EmptyState, ErrorState, InlineLoader, ListSkeleton } from '../../components/StateBlocks.jsx';

const STATUSES = ['pending', 'approved', 'rejected', 'settled'];
const CLAIMABLE_ORDER_STATUSES = ['return_requested', 'returned', 'active'];

const EMPTY_FORM = {
  order: '',
  itemName: '',
  amount: '',
  description: '',
  deductFromDeposit: true,
  status: 'pending',
  adminNote: '',
};

export default function AdminClaims() {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
      const { data } = await api.get('/admin/claims', {
        params: { q: q || undefined, status: statusFilter || undefined, page, limit: 12 },
      });
      setItems(data.items || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(getErrorMessage(err, 'We could not load damage claims.'));
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter, page]);

  const loadOrders = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/orders', { params: { limit: 100 } });
      setOrders((data.items || []).filter((order) => CLAIMABLE_ORDER_STATUSES.includes(order.status)));
    } catch {
      setOrders([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const selectedOrder = useMemo(() => orders.find((order) => order._id === form.order), [orders, form.order]);
  const itemOptions = useMemo(() => {
    const names = (selectedOrder?.items || []).map((item) => item.name);
    return [...new Set(names)];
  }, [selectedOrder]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
    loadOrders();
  };

  const openEdit = (claim) => {
    setEditing(claim);
    setForm({
      order: claim.order?._id || '',
      itemName: claim.itemName || '',
      amount: String(claim.amount ?? ''),
      description: claim.description || '',
      deductFromDeposit: Boolean(claim.deductFromDeposit),
      status: claim.status || 'pending',
      adminNote: claim.adminNote || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const setField = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'order') {
        const order = orders.find((item) => item._id === value);
        next.itemName = order?.items?.length === 1 ? order.items[0].name : '';
      }
      return next;
    });
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    const amount = Number(form.amount);
    if (!editing && !form.order) return setFormError('Choose the order this claim belongs to.');
    if (form.amount === '' || !Number.isFinite(amount) || amount < 0) return setFormError('Enter a valid claim amount.');
    if (form.description.trim().length < 6) return setFormError('Describe the damage in at least 6 characters.');

    const payload = {
      itemName: form.itemName.trim(),
      amount,
      description: form.description.trim(),
      deductFromDeposit: form.deductFromDeposit,
      adminNote: form.adminNote.trim(),
      ...(editing ? { status: form.status } : { order: form.order }),
    };

    setSubmitting(true);
    try {
      if (editing) {
        const { data } = await api.patch(`/admin/claims/${editing._id}`, payload);
        toast('Damage claim updated.', 'success');
        setItems((prev) => prev.map((item) => (item._id === editing._id ? data.claim : item)));
      } else {
        await api.post('/admin/claims', payload);
        toast('Damage claim recorded.', 'success');
        load();
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(getErrorMessage(err, 'We could not save this claim.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h2 className="font-display text-3xl font-semibold text-ink">Damage claims</h2>
          <p className="mt-1.5 max-w-3xl text-sm text-ink-soft">
            Record damage found during pickup inspection, move claims through review, and note whether the amount should be deducted from the refundable deposit. Refunds are still recorded separately in Payments.
          </p>
        </div>
        <button type="button" onClick={openCreate} disabled={!orders.length} className="btn-primary w-fit" title={!orders.length ? 'No active or returned orders available' : undefined}>
          <Plus className="h-4 w-4" aria-hidden="true" /> New claim
        </button>
      </div>

      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light" aria-hidden="true" />
          <label htmlFor="admin-claim-search" className="sr-only">Search damage claims</label>
          <input
            id="admin-claim-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search description, item or order number..."
            className="input py-2.5 pl-10"
          />
        </div>
        <select
          aria-label="Filter claims by status"
          value={statusFilter}
          onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
          className="input py-2.5 sm:w-52"
        >
          <option value="">All statuses</option>
          {STATUSES.map((value) => <option key={value} value={value}>{CLAIM_STATUS_LABELS[value]}</option>)}
        </select>
      </div>

      {loading ? (
        <ListSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No damage claims found"
          description="Record a claim if an inspection finds damage. You can then track its review and settlement here."
          action={
            orders.length ? (
              <button type="button" onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" aria-hidden="true" /> New claim</button>
            ) : (
              (search || statusFilter) ? <button type="button" onClick={() => { setSearch(''); setStatusFilter(''); setPage(1); }} className="btn-secondary">Clear filters</button> : null
            )
          }
        />
      ) : (
        <>
          <div className="table-wrap">
            <table className="table-base min-w-[960px]">
              <thead>
                <tr>
                  <th>Order & customer</th>
                  <th>Item & damage</th>
                  <th>Amount</th>
                  <th>Deposit deduction</th>
                  <th>Status</th>
                  <th>Raised</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((claim) => (
                  <tr key={claim._id}>
                    <td>
                      <p className="font-mono text-xs font-semibold text-coral">{claim.order?.orderNumber || '—'}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-peach/60 text-[10px] font-bold text-ink">
                          {initials(claim.user?.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="max-w-[110px] truncate text-xs font-medium text-ink">{claim.user?.name || 'Unknown'}</p>
                          <p className="max-w-[110px] truncate text-[10px] text-ink-light">{claim.user?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <p className="max-w-[170px] truncate text-sm font-medium text-ink">{claim.itemName || 'Rental item'}</p>
                      <p className="mt-1 max-w-[200px] truncate text-xs text-ink-soft" title={claim.description}>{claim.description}</p>
                      {claim.adminNote && <p className="mt-1 max-w-[200px] truncate text-[11px] text-ink-light" title={claim.adminNote}>Note: {claim.adminNote}</p>}
                    </td>
                    <td className="whitespace-nowrap font-semibold text-ink">{formatINR(claim.amount)}</td>
                    <td>
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${claim.deductFromDeposit ? 'bg-amber-50 text-amber-800' : 'bg-stone-100 text-stone-600'}`}>
                        {claim.deductFromDeposit ? 'From deposit' : 'No deduction'}
                      </span>
                    </td>
                    <td><StatusBadge status={claim.status} type="claim" /></td>
                    <td className="whitespace-nowrap text-xs text-ink-soft">{formatDate(claim.createdAt)}</td>
                    <td className="text-right">
                      <button type="button" onClick={() => openEdit(claim)} className="btn-secondary btn-sm">
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-ink-soft">Showing {items.length} of {pagination.total} claims.</p>
          <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => (!submitting ? setModalOpen(false) : null)}
        title={editing ? 'Review damage claim' : 'Record a damage claim'}
        subtitle={editing ? `${editing.order?.orderNumber || ''} · ${editing.user?.name || ''}` : 'Claims are created as pending for review.'}
        size="max-w-2xl"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} disabled={submitting} className="btn-ghost">Cancel</button>
            <button type="submit" form="claim-form" disabled={submitting} className="btn-primary">
              {submitting ? <InlineLoader label="Saving..." /> : editing ? 'Save claim' : 'Record claim'}
            </button>
          </>
        }
      >
        {formError && (
          <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {formError}
          </div>
        )}

        <form id="claim-form" onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
          {!editing && (
            <>
              <div>
                <label htmlFor="claim-order" className="label">Order</label>
                <select id="claim-order" value={form.order} onChange={(event) => setField('order', event.target.value)} className="input" required>
                  <option value="">Choose an order</option>
                  {orders.map((order) => (
                    <option key={order._id} value={order._id}>
                      {order.orderNumber} · {order.user?.name} · {labelize(order.status)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="claim-item" className="label">Item</label>
                <select id="claim-item" value={form.itemName} onChange={(event) => setField('itemName', event.target.value)} className="input" disabled={!selectedOrder}>
                  <option value="">{selectedOrder ? 'Whole rental / not item specific' : 'Choose an order first'}</option>
                  {itemOptions.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
              </div>
            </>
          )}

          {editing && (
            <div className="sm:col-span-2 rounded-2xl bg-white p-4 shadow-card">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">Claim item</p>
              <p className="mt-1 text-sm font-semibold text-ink">{form.itemName || 'Rental item'}</p>
              <p className="mt-0.5 text-xs text-ink-soft">Order {editing.order?.orderNumber} · Deposit {formatINR(editing.order?.depositTotal || 0)}</p>
            </div>
          )}

          <div>
            <label htmlFor="claim-amount" className="label">Claim amount (₹)</label>
            <input
              id="claim-amount"
              type="number"
              min="0"
              step="1"
              value={form.amount}
              onChange={(event) => setField('amount', event.target.value)}
              className="input"
              placeholder="750"
              required
            />
          </div>

          {editing && (
            <div>
              <label htmlFor="claim-status" className="label">Status</label>
              <select id="claim-status" value={form.status} onChange={(event) => setField('status', event.target.value)} className="input">
                {STATUSES.map((value) => <option key={value} value={value}>{CLAIM_STATUS_LABELS[value]}</option>)}
              </select>
            </div>
          )}

          <div className="sm:col-span-2">
            <label htmlFor="claim-description" className="label">Damage description</label>
            <textarea
              id="claim-description"
              rows={3}
              maxLength={1500}
              value={form.description}
              onChange={(event) => setField('description', event.target.value)}
              className="input resize-none"
              placeholder="Describe the damage, where it is and how it was found."
              required
            />
          </div>

          <label className="flex items-start gap-2.5 rounded-2xl border border-[#EBDAD0] bg-white px-4 py-3 text-sm text-ink sm:col-span-2">
            <input
              type="checkbox"
              checked={form.deductFromDeposit}
              onChange={(event) => setField('deductFromDeposit', event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-coral"
            />
            <span>
              Propose deducting this amount from the security deposit
              <span className="mt-0.5 block text-[11px] leading-relaxed text-ink-soft">This flags the claim for the refund calculation. Record the actual refund in Payments after review.</span>
            </span>
          </label>

          <div className="sm:col-span-2">
            <label htmlFor="claim-note" className="label">Internal / customer-facing note <span className="normal-case tracking-normal text-ink-light">(optional)</span></label>
            <textarea
              id="claim-note"
              rows={3}
              maxLength={1000}
              value={form.adminNote}
              onChange={(event) => setField('adminNote', event.target.value)}
              className="input resize-none"
              placeholder="e.g. Scratch on table top confirmed by photos. Customer informed on 12 Dec."
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
