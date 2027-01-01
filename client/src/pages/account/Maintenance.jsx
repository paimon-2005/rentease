import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CalendarDays, Plus, Wrench, X } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  MAINTENANCE_CATEGORY_LABELS,
  MAINTENANCE_STATUS_TONES,
  PRIORITY_LABELS,
  SLOT_SHORT,
  addDaysInput,
  formatDate,
  todayInput,
} from '../../lib/format.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import { EmptyState, ErrorState, InlineLoader, ListSkeleton } from '../../components/StateBlocks.jsx';

const CATEGORIES = ['repair', 'replacement', 'inspection', 'other'];
const PRIORITIES = ['low', 'medium', 'high'];

const PRIORITY_TONES = {
  low: 'bg-stone-100 text-stone-700',
  medium: 'bg-amber-50 text-amber-800',
  high: 'bg-red-50 text-red-700',
};

function emptyForm(order) {
  return {
    order: order?._id || '',
    product: '',
    title: '',
    category: 'repair',
    priority: 'medium',
    description: '',
    preferredDate: addDaysInput(1),
  };
}

export default function Maintenance() {
  const { toast } = useToast();
  const [orders, setOrders] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm(null));
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ordersRes, requestsRes] = await Promise.all([
        api.get('/orders/my', { params: { limit: 50 } }),
        api.get('/maintenance/my'),
      ]);
      setOrders(ordersRes.data.items || []);
      setRequests(requestsRes.data.items || []);
    } catch (err) {
      setError(getErrorMessage(err, 'We could not load your maintenance requests.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const eligibleOrders = useMemo(() => orders.filter((order) => order.status !== 'cancelled'), [orders]);
  const selectedOrder = useMemo(
    () => eligibleOrders.find((order) => order._id === form.order),
    [eligibleOrders, form.order]
  );

  const openForm = () => {
    const first = eligibleOrders[0] || null;
    setForm(emptyForm(first));
    setFormError('');
    setShowForm(true);
    window.setTimeout(() => {
      document.getElementById('maintenance-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const setField = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'order') next.product = '';
      return next;
    });
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!form.order) return setFormError('Choose the rental this request is for.');
    if (form.title.trim().length < 4) return setFormError('Add a short title (at least 4 characters).');
    if (form.description.trim().length < 10) return setFormError('Describe the issue in at least 10 characters.');
    if (form.preferredDate && form.preferredDate < todayInput()) return setFormError('Preferred visit date cannot be in the past.');

    setSubmitting(true);
    try {
      const { data } = await api.post('/maintenance', {
        order: form.order,
        product: form.product || undefined,
        title: form.title.trim(),
        category: form.category,
        priority: form.priority,
        description: form.description.trim(),
        preferredDate: form.preferredDate || undefined,
      });
      setRequests((prev) => [data.request, ...prev]);
      setShowForm(false);
      toast('Maintenance request raised. Our service team will contact you.', 'success');
    } catch (err) {
      setFormError(getErrorMessage(err, 'We could not submit your request. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-x pb-12 pt-8 sm:pt-12">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="eyebrow">Service & care</span>
          <h1 className="mt-2 font-display text-4xl font-semibold text-ink sm:text-5xl">Maintenance requests</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
            Something not working as it should? Tell us about it and our service team will arrange a visit.
          </p>
        </div>
        <button
          type="button"
          onClick={openForm}
          disabled={!eligibleOrders.length || loading}
          className="btn-primary w-fit"
          title={!eligibleOrders.length && !loading ? 'Place a rental first to raise a request' : undefined}
        >
          {showForm ? <X className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
          {showForm ? 'Close form' : 'New request'}
        </button>
      </div>

      {!loading && !error && !eligibleOrders.length && (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#F5DDD0] bg-[#FFF7F2] p-4 text-sm text-ink-soft">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
          <p>
            You can raise a maintenance request once you have an active or upcoming rental.{' '}
            <Link to="/products" className="link">Browse rentals</Link>
          </p>
        </div>
      )}

      {showForm && (
        <section id="maintenance-form" className="card mt-7 scroll-mt-28 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF0E7] text-coral">
              <Wrench className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-semibold text-ink">Raise a maintenance request</h2>
              <p className="text-xs text-ink-soft">Share a few details and pick a day that works for a visit.</p>
            </div>
          </div>

          {formError && (
            <div role="alert" className="mt-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="maint-order" className="label">Rental</label>
              <select id="maint-order" value={form.order} onChange={(event) => setField('order', event.target.value)} className="input" required>
                <option value="">Choose a rental</option>
                {eligibleOrders.map((order) => (
                  <option key={order._id} value={order._id}>
                    {order.orderNumber} · {order.items.map((item) => item.name).join(', ').slice(0, 48)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="maint-item" className="label">Item <span className="normal-case tracking-normal text-ink-light">(optional)</span></label>
              <select id="maint-item" value={form.product} onChange={(event) => setField('product', event.target.value)} className="input" disabled={!selectedOrder}>
                <option value="">{selectedOrder?.items.length === 1 ? `${selectedOrder.items[0].name} (whole item)` : 'Not sure / whole rental'}</option>
                {(selectedOrder?.items || []).map((item, index) => (
                  <option key={`${item.product}-${index}`} value={item.product}>{item.name}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="maint-title" className="label">Short title</label>
              <input
                id="maint-title"
                value={form.title}
                onChange={(event) => setField('title', event.target.value)}
                className="input"
                placeholder="e.g. Sofa cushion zip is stuck"
                maxLength={120}
                required
              />
            </div>

            <div>
              <label htmlFor="maint-category" className="label">Issue type</label>
              <select id="maint-category" value={form.category} onChange={(event) => setField('category', event.target.value)} className="input">
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>{MAINTENANCE_CATEGORY_LABELS[category]}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="maint-priority" className="label">Priority</label>
              <select id="maint-priority" value={form.priority} onChange={(event) => setField('priority', event.target.value)} className="input">
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>{PRIORITY_LABELS[priority]}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="maint-description" className="label">What is happening?</label>
              <textarea
                id="maint-description"
                rows={4}
                value={form.description}
                onChange={(event) => setField('description', event.target.value)}
                className="input resize-none"
                placeholder="Tell us what you noticed, when it started and anything we should know before visiting."
                maxLength={1500}
                required
              />
            </div>

            <div>
              <label htmlFor="maint-date" className="label">Preferred visit date <span className="normal-case tracking-normal text-ink-light">(optional)</span></label>
              <input
                id="maint-date"
                type="date"
                min={todayInput()}
                value={form.preferredDate}
                onChange={(event) => setField('preferredDate', event.target.value)}
                className="input"
              />
            </div>

            <div className="flex items-end gap-3 sm:justify-end">
              <button type="button" onClick={() => setShowForm(false)} disabled={submitting} className="btn-ghost">Cancel</button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? <InlineLoader label="Submitting..." /> : 'Submit request'}
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="mt-8">
        {loading ? (
          <ListSkeleton rows={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : requests.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="No maintenance requests yet"
            description="If a piece needs a repair, a replacement part or a quick inspection, raise a request and we will take care of it."
            action={
              eligibleOrders.length ? (
                <button type="button" onClick={openForm} className="btn-primary">
                  <Plus className="h-4 w-4" aria-hidden="true" /> Raise a request
                </button>
              ) : (
                <Link to="/products" className="btn-primary">Browse rentals</Link>
              )
            }
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {requests.map((request) => (
              <article key={request._id} className="card flex flex-col p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={request.status} type="maintenance" />
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${PRIORITY_TONES[request.priority] || PRIORITY_TONES.medium}`}>
                      {PRIORITY_LABELS[request.priority] || request.priority} priority
                    </span>
                  </div>
                  <span className="text-[11px] text-ink-light">Raised {formatDate(request.createdAt)}</span>
                </div>

                <h2 className="mt-3 font-display text-xl font-semibold leading-snug text-ink">{request.title}</h2>
                <p className="mt-1.5 text-xs font-medium text-coral">
                  {MAINTENANCE_CATEGORY_LABELS[request.category] || request.category}
                  {request.order?.orderNumber ? ` · Rental ${request.order.orderNumber}` : ''}
                </p>
                {request.itemName && <p className="mt-1 text-xs text-ink-soft">Item: {request.itemName}</p>}

                <p className="mt-3 text-sm leading-relaxed text-ink-soft">{request.description}</p>

                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-dashed border-[#EBDAD0] pt-4 text-xs text-ink-soft">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
                    Preferred visit: {request.preferredDate ? formatDate(request.preferredDate) : 'Any day'}
                  </span>
                  {request.resolvedAt && <span className="text-emerald-700">Resolved {formatDate(request.resolvedAt)}</span>}
                </div>

                {request.adminNote && (
                  <div className="mt-4 rounded-2xl bg-[#FFF3EC] p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-coral">Update from RentEase</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{request.adminNote}</p>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
