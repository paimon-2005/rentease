import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, MapPin, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import Modal from '../../components/Modal.jsx';
import { EmptyState, ErrorState, InlineLoader, ListSkeleton } from '../../components/StateBlocks.jsx';

const EMPTY_FORM = { name: '', state: '', isActive: true };

export default function AdminCities() {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/admin/cities');
      setItems(data.items || []);
    } catch (err) {
      setError(getErrorMessage(err, 'We could not load service cities.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter((city) => city.name.toLowerCase().includes(term) || city.state.toLowerCase().includes(term));
  }, [items, search]);

  const activeCount = items.filter((city) => city.isActive).length;

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (city) => {
    setEditing(city);
    setForm({ name: city.name, state: city.state, isActive: city.isActive });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (form.name.trim().length < 2) return setFormError('City name must be at least 2 characters.');
    if (form.state.trim().length < 2) return setFormError('State name must be at least 2 characters.');
    setSubmitting(true);
    try {
      const payload = { name: form.name.trim(), state: form.state.trim(), isActive: form.isActive };
      if (editing) {
        const { data } = await api.patch(`/admin/cities/${editing._id}`, payload);
        setItems((prev) => prev.map((item) => (item._id === editing._id ? data.city : item)));
        toast(`${data.city.name} updated.`, 'success');
      } else {
        const { data } = await api.post('/admin/cities', payload);
        setItems((prev) => [...prev, data.city].sort((a, b) => a.name.localeCompare(b.name)));
        toast(`${data.city.name} added as a service city.`, 'success');
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(getErrorMessage(err, 'We could not save this service city.'));
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (city) => {
    setBusyId(city._id);
    try {
      const { data } = await api.patch(`/admin/cities/${city._id}`, { isActive: !city.isActive });
      setItems((prev) => prev.map((item) => (item._id === city._id ? data.city : item)));
      toast(`${city.name} is now ${data.city.isActive ? 'accepting orders' : 'inactive'}.`, 'success');
    } catch (err) {
      toast(getErrorMessage(err, 'Could not update this city.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (city) => {
    if (deletingId !== city._id) {
      setDeletingId(city._id);
      return;
    }
    setBusyId(city._id);
    try {
      await api.delete(`/admin/cities/${city._id}`);
      setItems((prev) => prev.filter((item) => item._id !== city._id));
      setDeletingId(null);
      toast(`${city.name} removed from service cities.`, 'success');
    } catch (err) {
      toast(getErrorMessage(err, 'Could not delete this city.'), 'error');
      setDeletingId(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h2 className="font-display text-3xl font-semibold text-ink">Service cities</h2>
          <p className="mt-1.5 max-w-3xl text-sm text-ink-soft">
            Customers can choose only active cities at checkout. Deactivate a city to stop new deliveries there while keeping its past orders intact.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary w-fit">
          <Plus className="h-4 w-4" aria-hidden="true" /> Add city
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card flex items-center gap-4 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0E7] text-coral"><MapPin className="h-6 w-6" aria-hidden="true" /></span>
          <div>
            <p className="font-display text-3xl font-semibold leading-none text-ink">{activeCount}</p>
            <p className="mt-1.5 text-xs text-ink-soft">Active service cities accepting new rentals</p>
          </div>
        </div>
        <div className="card flex items-center gap-4 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-stone-600"><MapPin className="h-6 w-6" aria-hidden="true" /></span>
          <div>
            <p className="font-display text-3xl font-semibold leading-none text-ink">{items.length}</p>
            <p className="mt-1.5 text-xs text-ink-soft">Total cities configured ({items.length - activeCount} inactive)</p>
          </div>
        </div>
      </div>

      <div className="card p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light" aria-hidden="true" />
          <label htmlFor="admin-city-search" className="sr-only">Search service cities</label>
          <input
            id="admin-city-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search city or state..."
            className="input py-2.5 pl-10"
          />
        </div>
      </div>

      {loading ? (
        <ListSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title={items.length === 0 ? 'No service cities yet' : 'No matching cities'}
          description={items.length === 0 ? 'Add your first city so customers can place orders.' : 'Try a different search term.'}
          action={items.length === 0 ? <button type="button" onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" aria-hidden="true" /> Add city</button> : <button type="button" onClick={() => setSearch('')} className="btn-secondary">Clear search</button>}
        />
      ) : (
        <div className="table-wrap">
          <table className="table-base min-w-[720px]">
            <thead>
              <tr>
                <th>City</th>
                <th>State</th>
                <th>Checkout status</th>
                <th>Added</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((city) => {
                const busy = busyId === city._id;
                return (
                  <tr key={city._id} className={!city.isActive ? 'opacity-70' : ''}>
                    <td>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0E7] text-coral"><MapPin className="h-4 w-4" aria-hidden="true" /></span>
                        <span className="font-semibold text-ink">{city.name}</span>
                      </div>
                    </td>
                    <td className="text-ink-soft">{city.state}</td>
                    <td>
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${city.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-600'}`}>
                        {city.isActive ? 'Active at checkout' : 'Inactive'}
                      </span>
                    </td>
                    <td className="text-xs text-ink-soft">{new Date(city.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                    <td>
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button type="button" onClick={() => openEdit(city)} className="btn-secondary btn-sm">
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                        </button>
                        <button type="button" onClick={() => toggleActive(city)} disabled={busy} className="btn-ghost btn-sm">
                          {busy ? 'Saving...' : city.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(city)}
                          onBlur={() => { if (deletingId === city._id) setDeletingId(null); }}
                          disabled={busy}
                          className={deletingId === city._id ? 'btn-danger btn-sm bg-red-600 text-white hover:bg-red-700' : 'btn-danger btn-sm'}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {deletingId === city._id ? 'Confirm delete' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-[11px] leading-relaxed text-ink-light">
        Cities with existing orders cannot be deleted; deactivate them instead. Checkout always checks the active city list on the server, so hiding a city here blocks new orders immediately.
      </p>

      <Modal
        open={modalOpen}
        onClose={() => (!submitting ? setModalOpen(false) : null)}
        title={editing ? 'Edit service city' : 'Add a service city'}
        subtitle={editing ? editing.name : 'Customers in active cities can complete checkout.'}
        size="max-w-md"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} disabled={submitting} className="btn-ghost">Cancel</button>
            <button type="submit" form="city-form" disabled={submitting} className="btn-primary">
              {submitting ? <InlineLoader label="Saving..." /> : editing ? 'Save city' : 'Add city'}
            </button>
          </>
        }
      >
        {formError && (
          <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {formError}
          </div>
        )}
        <form id="city-form" onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="city-name" className="label">City name</label>
            <input
              id="city-name"
              value={form.name}
              onChange={(event) => { setForm((prev) => ({ ...prev, name: event.target.value })); setFormError(''); }}
              className="input"
              placeholder="e.g. Jaipur"
              maxLength={60}
              required
            />
          </div>
          <div>
            <label htmlFor="city-state" className="label">State</label>
            <input
              id="city-state"
              value={form.state}
              onChange={(event) => { setForm((prev) => ({ ...prev, state: event.target.value })); setFormError(''); }}
              className="input"
              placeholder="e.g. Rajasthan"
              maxLength={60}
              required
            />
          </div>
          <label className="flex items-start gap-2.5 rounded-2xl border border-[#EBDAD0] bg-white px-4 py-3 text-sm text-ink">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) => setForm((prev) => ({ ...prev, isActive: event.target.checked }))}
              className="mt-0.5 h-4 w-4 accent-coral"
            />
            <span>
              Active at checkout
              <span className="mt-0.5 block text-[11px] leading-relaxed text-ink-soft">Inactive cities stay on record but cannot be selected for new orders.</span>
            </span>
          </label>
        </form>
      </Modal>
    </div>
  );
}
