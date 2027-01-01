import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, MessageCircle, Plus, ShieldAlert, X } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  CLAIM_STATUS_TONES,
  DISPUTE_CATEGORY_LABELS,
  DISPUTE_STATUS_TONES,
  formatDate,
  formatINR,
} from '../../lib/format.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import { EmptyState, ErrorState, InlineLoader, ListSkeleton } from '../../components/StateBlocks.jsx';

const DISPUTE_CATEGORIES = ['refund', 'billing', 'damage', 'service', 'other'];

export default function Support() {
  const { toast } = useToast();
  const [tab, setTab] = useState('disputes');
  const [orders, setOrders] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ order: '', category: 'refund', subject: '', description: '' });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ordersRes, disputesRes, claimsRes] = await Promise.all([
        api.get('/orders/my', { params: { limit: 50 } }),
        api.get('/disputes/my'),
        api.get('/disputes/claims/my'),
      ]);
      setOrders(ordersRes.data.items || []);
      setDisputes(disputesRes.data.items || []);
      setClaims(claimsRes.data.items || []);
    } catch (err) {
      setError(getErrorMessage(err, 'We could not load your support records.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const orderOptions = useMemo(() => orders, [orders]);

  const openForm = () => {
    setForm({ order: orderOptions[0]?._id || '', category: 'refund', subject: '', description: '' });
    setFormError('');
    setShowForm(true);
    window.setTimeout(() => {
      document.getElementById('dispute-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!form.order) return setFormError('Choose the rental this dispute is about.');
    if (form.subject.trim().length < 4) return setFormError('Add a short subject (at least 4 characters).');
    if (form.description.trim().length < 10) return setFormError('Describe the issue in at least 10 characters.');

    setSubmitting(true);
    try {
      const { data } = await api.post('/disputes', {
        order: form.order,
        category: form.category,
        subject: form.subject.trim(),
        description: form.description.trim(),
      });
      setDisputes((prev) => [data.dispute, ...prev]);
      setShowForm(false);
      setTab('disputes');
      toast('Dispute raised. Our support team will review it.', 'success');
    } catch (err) {
      setFormError(getErrorMessage(err, 'We could not submit your dispute. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-x pb-12 pt-8 sm:pt-12">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="eyebrow">Help centre</span>
          <h1 className="mt-2 font-display text-4xl font-semibold text-ink sm:text-5xl">Disputes & claims</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
            Have a question about a bill, a refund or a damage claim? Raise a dispute and our support team will review it with you.
          </p>
        </div>
        <button
          type="button"
          onClick={showForm ? () => setShowForm(false) : openForm}
          disabled={!orderOptions.length || loading}
          className="btn-primary w-fit"
          title={!orderOptions.length && !loading ? 'Place a rental first to raise a dispute' : undefined}
        >
          {showForm ? <X className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
          {showForm ? 'Close form' : 'Raise a dispute'}
        </button>
      </div>

      {!loading && !error && !orderOptions.length && (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#F5DDD0] bg-[#FFF7F2] p-4 text-sm text-ink-soft">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
          <p>
            You can raise a dispute once you have a rental.{' '}
            <Link to="/products" className="link">Browse rentals</Link>
          </p>
        </div>
      )}

      {showForm && (
        <section id="dispute-form" className="card mt-7 scroll-mt-28 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF0E7] text-coral">
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-semibold text-ink">Raise a dispute</h2>
              <p className="text-xs text-ink-soft">Give us the details and we will get back to you with a resolution.</p>
            </div>
          </div>

          {formError && (
            <div role="alert" className="mt-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="dispute-order" className="label">Rental</label>
              <select id="dispute-order" value={form.order} onChange={(event) => setField('order', event.target.value)} className="input" required>
                <option value="">Choose a rental</option>
                {orderOptions.map((order) => (
                  <option key={order._id} value={order._id}>
                    {order.orderNumber} · {order.items.map((item) => item.name).join(', ').slice(0, 48)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="dispute-category" className="label">What is this about?</label>
              <select id="dispute-category" value={form.category} onChange={(event) => setField('category', event.target.value)} className="input">
                {DISPUTE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>{DISPUTE_CATEGORY_LABELS[category]}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="dispute-subject" className="label">Subject</label>
              <input
                id="dispute-subject"
                value={form.subject}
                onChange={(event) => setField('subject', event.target.value)}
                className="input"
                placeholder="e.g. Deposit refund not received"
                maxLength={120}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="dispute-description" className="label">Tell us what happened</label>
              <textarea
                id="dispute-description"
                rows={4}
                value={form.description}
                onChange={(event) => setField('description', event.target.value)}
                className="input resize-none"
                placeholder="Include dates, amounts and anything you have already tried."
                maxLength={1500}
                required
              />
            </div>
            <div className="flex items-end gap-3 sm:col-span-2 sm:justify-end">
              <button type="button" onClick={() => setShowForm(false)} disabled={submitting} className="btn-ghost">Cancel</button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? <InlineLoader label="Submitting..." /> : 'Submit dispute'}
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Support records">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'disputes'}
          onClick={() => setTab('disputes')}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all ${
            tab === 'disputes' ? 'bg-coral text-white shadow-card' : 'bg-white text-ink-soft hover:text-coral'
          }`}
        >
          My disputes
          <span className={`rounded-full px-2 py-0.5 text-[11px] ${tab === 'disputes' ? 'bg-white/20' : 'bg-[#FFF0E7] text-coral'}`}>{disputes.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'claims'}
          onClick={() => setTab('claims')}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all ${
            tab === 'claims' ? 'bg-coral text-white shadow-card' : 'bg-white text-ink-soft hover:text-coral'
          }`}
        >
          Damage claims
          <span className={`rounded-full px-2 py-0.5 text-[11px] ${tab === 'claims' ? 'bg-white/20' : 'bg-[#FFF0E7] text-coral'}`}>{claims.length}</span>
        </button>
      </div>

      <div className="mt-6">
        {loading ? (
          <ListSkeleton rows={2} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : tab === 'disputes' ? (
          disputes.length === 0 ? (
            <EmptyState
              icon={MessageCircle}
              title="No disputes raised"
              description="If something about a payment, refund or service does not feel right, raise a dispute and we will look into it."
              action={orderOptions.length ? <button type="button" onClick={openForm} className="btn-primary">Raise a dispute</button> : null}
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {disputes.map((dispute) => (
                <article key={dispute._id} className="card flex flex-col p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge status={dispute.status} type="dispute" />
                    <span className="text-[11px] text-ink-light">Raised {formatDate(dispute.createdAt)}</span>
                  </div>
                  <h2 className="mt-3 font-display text-xl font-semibold leading-snug text-ink">{dispute.subject}</h2>
                  <p className="mt-1.5 text-xs font-medium text-coral">
                    {DISPUTE_CATEGORY_LABELS[dispute.category] || dispute.category}
                    {dispute.order?.orderNumber ? ` · Rental ${dispute.order.orderNumber}` : ''}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-ink-soft">{dispute.description}</p>
                  {dispute.resolution && (
                    <div className="mt-4 rounded-2xl bg-[#FFF3EC] p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-coral">Resolution</p>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{dispute.resolution}</p>
                      {dispute.resolvedAt && <p className="mt-2 text-[11px] text-ink-light">Closed {formatDate(dispute.resolvedAt)}</p>}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )
        ) : claims.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="No damage claims on your rentals"
            description="If our pickup team notices damage, the claim and its status will appear here. You can raise a dispute if you disagree with a claim."
            action={orderOptions.length ? <button type="button" onClick={openForm} className="btn-secondary">Raise a dispute</button> : null}
          />
        ) : (
          <>
            <p className="mb-4 rounded-2xl bg-[#FFF7F2] px-4 py-3 text-xs leading-relaxed text-ink-soft">
              Damage claims are raised by our team after a pickup inspection. Approved claims may be deducted from your refundable deposit. If something looks wrong, raise a dispute with the rental number.
            </p>
            <div className="grid gap-4 lg:grid-cols-2">
              {claims.map((claim) => (
                <article key={claim._id} className="card flex flex-col p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${CLAIM_STATUS_TONES[claim.status] || CLAIM_STATUS_TONES.pending}`}>
                      {claim.status.charAt(0).toUpperCase() + claim.status.slice(1)}
                    </span>
                    <span className="text-[11px] text-ink-light">Raised {formatDate(claim.createdAt)}</span>
                  </div>
                  <div className="mt-3 flex items-start justify-between gap-4">
                    <div>
                      <h2 className="font-display text-xl font-semibold leading-snug text-ink">{claim.itemName || 'Rental item'}</h2>
                      <p className="mt-1 text-xs font-medium text-coral">
                        {claim.order?.orderNumber ? `Rental ${claim.order.orderNumber}` : 'Damage claim'}
                      </p>
                    </div>
                    <span className="shrink-0 font-display text-2xl font-semibold text-coral">{formatINR(claim.amount)}</span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-ink-soft">{claim.description}</p>
                  <div className="mt-4 border-t border-dashed border-[#EBDAD0] pt-3 text-xs text-ink-soft">
                    {claim.deductFromDeposit ? 'Proposed deduction from security deposit' : 'Not deducted from security deposit'}
                    {claim.resolvedAt ? ` · Reviewed ${formatDate(claim.resolvedAt)}` : ''}
                  </div>
                  {claim.adminNote && (
                    <div className="mt-4 rounded-2xl bg-[#FFF3EC] p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-coral">Note from RentEase</p>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{claim.adminNote}</p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
