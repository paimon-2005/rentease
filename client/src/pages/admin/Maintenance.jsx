import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CalendarDays, Pencil, Search, Wrench } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  MAINTENANCE_CATEGORY_LABELS,
  MAINTENANCE_STATUS_LABELS,
  PRIORITY_LABELS,
  formatDate,
  formatDateTime,
  initials,
} from '../../lib/format.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import Modal from '../../components/Modal.jsx';
import Pagination from '../../components/Pagination.jsx';
import { EmptyState, ErrorState, InlineLoader, ListSkeleton } from '../../components/StateBlocks.jsx';

const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];
const PRIORITY_TONES = {
  low: 'bg-stone-100 text-stone-700',
  medium: 'bg-amber-50 text-amber-800',
  high: 'bg-red-50 text-red-700',
};

export default function AdminMaintenance() {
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
  const [form, setForm] = useState({ status: 'open', adminNote: '' });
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
      const { data } = await api.get('/admin/maintenance', {
        params: { q: q || undefined, status: statusFilter || undefined, page, limit: 12 },
      });
      setItems(data.items || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(getErrorMessage(err, 'We could not load maintenance requests.'));
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  const openEdit = (request) => {
    setEditing(request);
    setForm({ status: request.status, adminNote: request.adminNote || '' });
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!editing) return;
    setSubmitting(true);
    setFormError('');
    try {
      const { data } = await api.patch(`/admin/maintenance/${editing._id}`, form);
      setItems((prev) => prev.map((item) => (item._id === editing._id ? data.request : item)));
      toast(`Request marked ${MAINTENANCE_STATUS_LABELS[data.request.status].toLowerCase()}.`, 'success');
      setEditing(null);
    } catch (err) {
      setFormError(getErrorMessage(err, 'We could not update this request.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-semibold text-ink">Maintenance requests</h2>
        <p className="mt-1.5 max-w-3xl text-sm text-ink-soft">
          Review repair, replacement and inspection requests from customers. Add a clear update so the customer can see what happens next. Resolving a request records the resolution time used in reports.
        </p>
      </div>

      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light" aria-hidden="true" />
          <label htmlFor="admin-maint-search" className="sr-only">Search maintenance requests</label>
          <input
            id="admin-maint-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search title, description or order number..."
            className="input py-2.5 pl-10"
          />
        </div>
        <select
          aria-label="Filter maintenance by status"
          value={statusFilter}
          onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
          className="input py-2.5 sm:w-52"
        >
          <option value="">All statuses</option>
          {STATUSES.map((value) => <option key={value} value={value}>{MAINTENANCE_STATUS_LABELS[value]}</option>)}
        </select>
      </div>

      {loading ? (
        <ListSkeleton rows={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No maintenance requests found"
          description="Try a different filter, or wait for customers to raise a request."
          action={(search || statusFilter) ? <button type="button" onClick={() => { setSearch(''); setStatusFilter(''); setPage(1); }} className="btn-secondary">Clear filters</button> : null}
        />
      ) : (
        <>
          <div className="grid gap-4 xl:grid-cols-2">
            {items.map((request) => (
              <article key={request._id} className="card flex flex-col p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={request.status} type="maintenance" />
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${PRIORITY_TONES[request.priority] || PRIORITY_TONES.medium}`}>
                      {PRIORITY_LABELS[request.priority] || request.priority} priority
                    </span>
                    <span className="rounded-full bg-[#FFF0E7] px-2.5 py-1 text-[11px] font-semibold text-coral">
                      {MAINTENANCE_CATEGORY_LABELS[request.category] || request.category}
                    </span>
                  </div>
                  <button type="button" onClick={() => openEdit(request)} className="btn-secondary btn-sm">
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Update
                  </button>
                </div>

                <h3 className="mt-3 font-display text-xl font-semibold leading-snug text-ink">{request.title}</h3>
                <p className="mt-1 text-xs text-ink-soft">
                  {request.order?.orderNumber ? `Order ${request.order.orderNumber}` : 'Order'}
                  {request.itemName ? ` · ${request.itemName}` : ''}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">{request.description}</p>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-dashed border-[#EBDAD0] pt-3.5 text-xs text-ink-soft">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-peach/60 text-[10px] font-bold text-ink">
                      {initials(request.user?.name)}
                    </span>
                    {request.user?.name || 'Customer'}
                  </span>
                  <span>{request.user?.phone || request.user?.email}</span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
                    Preferred: {request.preferredDate ? formatDate(request.preferredDate) : 'Any day'}
                  </span>
                  <span>Raised {formatDateTime(request.createdAt)}</span>
                  {request.resolvedAt && <span className="font-medium text-emerald-700">Resolved {formatDateTime(request.resolvedAt)}</span>}
                </div>

                {request.adminNote && (
                  <div className="mt-4 rounded-2xl bg-[#FFF3EC] p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-coral">Customer-facing update</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{request.adminNote}</p>
                  </div>
                )}
              </article>
            ))}
          </div>
          <p className="text-xs text-ink-soft">Showing {items.length} of {pagination.total} requests.</p>
          <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
        </>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => (!submitting ? setEditing(null) : null)}
        title="Update maintenance request"
        subtitle={editing ? `${editing.title}${editing.order?.orderNumber ? ` · ${editing.order.orderNumber}` : ''}` : ''}
        size="max-w-lg"
        footer={
          <>
            <button type="button" onClick={() => setEditing(null)} disabled={submitting} className="btn-ghost">Cancel</button>
            <button type="submit" form="maintenance-update-form" disabled={submitting} className="btn-primary">
              {submitting ? <InlineLoader label="Saving..." /> : 'Save update'}
            </button>
          </>
        }
      >
        {formError && (
          <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {formError}
          </div>
        )}
        <form id="maintenance-update-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="maint-status" className="label">Status</label>
            <select id="maint-status" value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value }))} className="input">
              {STATUSES.map((value) => <option key={value} value={value}>{MAINTENANCE_STATUS_LABELS[value]}</option>)}
            </select>
            <p className="mt-1.5 text-[11px] text-ink-light">Resolved and closed requests store a resolution timestamp. Reopening clears it.</p>
          </div>
          <div>
            <label htmlFor="maint-note" className="label">Update for the customer</label>
            <textarea
              id="maint-note"
              rows={5}
              maxLength={1000}
              value={form.adminNote}
              onChange={(event) => setForm((prev) => ({ ...prev, adminNote: event.target.value }))}
              className="input resize-none"
              placeholder="e.g. Technician will visit on Friday between 11 AM and 1 PM."
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
