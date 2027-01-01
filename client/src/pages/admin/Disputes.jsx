import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, MessagesSquare, Pencil, Search } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  DISPUTE_CATEGORY_LABELS,
  DISPUTE_STATUS_LABELS,
  formatDate,
  formatDateTime,
  initials,
} from '../../lib/format.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import Modal from '../../components/Modal.jsx';
import Pagination from '../../components/Pagination.jsx';
import { EmptyState, ErrorState, InlineLoader, ListSkeleton } from '../../components/StateBlocks.jsx';

const STATUSES = ['open', 'under_review', 'resolved', 'rejected'];

export default function AdminDisputes() {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ status: 'open', resolution: '' });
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
      const { data } = await api.get('/admin/disputes', {
        params: { q: q || undefined, status: statusFilter || undefined, page, limit: 12 },
      });
      setItems(data.items || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(getErrorMessage(err, 'We could not load disputes.'));
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  const openEdit = (dispute) => {
    setEditing(dispute);
    setForm({ status: dispute.status, resolution: dispute.resolution || '' });
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!editing) return;
    setFormError('');
    if (['resolved', 'rejected'].includes(form.status) && form.resolution.trim().length < 4) {
      return setFormError('Add a short resolution note before closing or rejecting a dispute.');
    }
    setSubmitting(true);
    try {
      const { data } = await api.patch(`/admin/disputes/${editing._id}`, form);
      setItems((prev) => prev.map((item) => (item._id === editing._id ? data.dispute : item)));
      toast(`Dispute marked ${DISPUTE_STATUS_LABELS[data.dispute.status].toLowerCase()}.`, 'success');
      setEditing(null);
    } catch (err) {
      setFormError(getErrorMessage(err, 'We could not update this dispute.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-semibold text-ink">Disputes</h2>
        <p className="mt-1.5 max-w-3xl text-sm text-ink-soft">
          Work through customer disputes about refunds, billing, damage claims or service. Write a clear resolution so the customer can see the outcome in their account.
        </p>
      </div>

      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light" aria-hidden="true" />
          <label htmlFor="admin-dispute-search" className="sr-only">Search disputes</label>
          <input
            id="admin-dispute-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search subject, description, customer or order number..."
            className="input py-2.5 pl-10"
          />
        </div>
        <select
          aria-label="Filter disputes by status"
          value={statusFilter}
          onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
          className="input py-2.5 sm:w-52"
        >
          <option value="">All statuses</option>
          {STATUSES.map((value) => <option key={value} value={value}>{DISPUTE_STATUS_LABELS[value]}</option>)}
        </select>
      </div>

      {loading ? (
        <ListSkeleton rows={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title="No disputes found"
          description="Try a different filter. New customer disputes will appear here for review."
          action={(search || statusFilter) ? <button type="button" onClick={() => { setSearch(''); setStatusFilter(''); setPage(1); }} className="btn-secondary">Clear filters</button> : null}
        />
      ) : (
        <>
          <div className="grid gap-4 xl:grid-cols-2">
            {items.map((dispute) => (
              <article key={dispute._id} className="card flex flex-col p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={dispute.status} type="dispute" />
                    <span className="rounded-full bg-[#FFF0E7] px-2.5 py-1 text-[11px] font-semibold text-coral">
                      {DISPUTE_CATEGORY_LABELS[dispute.category] || dispute.category}
                    </span>
                  </div>
                  <button type="button" onClick={() => openEdit(dispute)} className="btn-secondary btn-sm">
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Review
                  </button>
                </div>

                <h3 className="mt-3 font-display text-xl font-semibold leading-snug text-ink">{dispute.subject}</h3>
                <p className="mt-1 text-xs text-ink-soft">
                  {dispute.order?.orderNumber ? `Order ${dispute.order.orderNumber}` : 'Order'}
                  {dispute.order?.status ? ` · ${dispute.order.status.replace(/_/g, ' ')}` : ''}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">{dispute.description}</p>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-dashed border-[#EBDAD0] pt-3.5 text-xs text-ink-soft">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-peach/60 text-[10px] font-bold text-ink">
                      {initials(dispute.user?.name)}
                    </span>
                    {dispute.user?.name || 'Customer'}
                  </span>
                  <span>{dispute.user?.email}</span>
                  <span>Raised {formatDateTime(dispute.createdAt)}</span>
                  {dispute.resolvedAt && <span className="font-medium text-emerald-700">Closed {formatDate(dispute.resolvedAt)}</span>}
                </div>

                {dispute.resolution && (
                  <div className="mt-4 rounded-2xl bg-[#FFF3EC] p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-coral">Resolution shared with customer</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{dispute.resolution}</p>
                  </div>
                )}
              </article>
            ))}
          </div>
          <p className="text-xs text-ink-soft">Showing {items.length} of {pagination.total} disputes.</p>
          <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
        </>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => (!submitting ? setEditing(null) : null)}
        title="Review dispute"
        subtitle={editing ? `${editing.subject} · ${editing.order?.orderNumber || ''}` : ''}
        size="max-w-lg"
        footer={
          <>
            <button type="button" onClick={() => setEditing(null)} disabled={submitting} className="btn-ghost">Cancel</button>
            <button type="submit" form="dispute-update-form" disabled={submitting} className="btn-primary">
              {submitting ? <InlineLoader label="Saving..." /> : 'Save decision'}
            </button>
          </>
        }
      >
        {formError && (
          <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {formError}
          </div>
        )}
        <form id="dispute-update-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="dispute-status" className="label">Status</label>
            <select id="dispute-status" value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value }))} className="input">
              {STATUSES.map((value) => <option key={value} value={value}>{DISPUTE_STATUS_LABELS[value]}</option>)}
            </select>
            <p className="mt-1.5 text-[11px] text-ink-light">Resolved and rejected disputes store a closing time. Reopening clears it.</p>
          </div>
          <div>
            <label htmlFor="dispute-resolution" className="label">Resolution</label>
            <textarea
              id="dispute-resolution"
              rows={5}
              maxLength={1000}
              value={form.resolution}
              onChange={(event) => setForm((prev) => ({ ...prev, resolution: event.target.value }))}
              className="input resize-none"
              placeholder="Explain what was checked and what was agreed with the customer."
              required={['resolved', 'rejected'].includes(form.status)}
            />
            <p className="mt-1.5 text-[11px] text-ink-light">This note is visible to the customer in “Help & disputes”.</p>
          </div>
        </form>
      </Modal>
    </div>
  );
}
