import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Pencil, Plus, Search, Star, X } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  CATEGORY_TYPES,
  TYPE_LABELS_SINGULAR,
  formatINR,
  labelize,
} from '../../lib/format.js';
import Modal from '../../components/Modal.jsx';
import Pagination from '../../components/Pagination.jsx';
import { EmptyState, ErrorState, InlineLoader, ListSkeleton } from '../../components/StateBlocks.jsx';

const EMPTY_FORM = {
  name: '',
  category: 'furniture',
  type: 'bed',
  description: '',
  monthlyRent: '',
  securityDeposit: '',
  tenureOptions: [3, 6, 12],
  totalStock: '8',
  image: '',
  highlightsText: '',
  featured: false,
  isActive: true,
};

function productToForm(product) {
  return {
    name: product.name || '',
    category: product.category || 'furniture',
    type: product.type || 'bed',
    description: product.description || '',
    monthlyRent: String(product.monthlyRent ?? ''),
    securityDeposit: String(product.securityDeposit ?? ''),
    tenureOptions: product.tenureOptions?.length ? product.tenureOptions : [3, 6, 12],
    totalStock: String(product.totalStock ?? 0),
    image: product.image || '',
    highlightsText: (product.highlights || []).join('\n'),
    featured: Boolean(product.featured),
    isActive: product.isActive !== false,
  };
}

export default function AdminProducts() {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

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
      const { data } = await api.get('/admin/products', {
        params: {
          q: q || undefined,
          category: categoryFilter || undefined,
          status: statusFilter || undefined,
          page,
          limit: 15,
        },
      });
      setItems(data.items || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(getErrorMessage(err, 'We could not load products.'));
    } finally {
      setLoading(false);
    }
  }, [q, categoryFilter, statusFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (product) => {
    setEditing(product);
    setForm(productToForm(product));
    setFormError('');
    setModalOpen(true);
  };

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFormError('');
  };

  const toggleTenure = (months) => {
    setForm((prev) => {
      const exists = prev.tenureOptions.includes(months);
      return {
        ...prev,
        tenureOptions: exists ? prev.tenureOptions.filter((value) => value !== months) : [...prev.tenureOptions, months].sort((a, b) => a - b),
      };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const rent = Number(form.monthlyRent);
    const deposit = Number(form.securityDeposit);
    const stock = Number(form.totalStock);
    if (form.name.trim().length < 2) return setFormError('Product name must be at least 2 characters.');
    if (form.description.trim().length < 10) return setFormError('Description must be at least 10 characters.');
    if (form.monthlyRent === '' || !Number.isFinite(rent) || rent < 0) return setFormError('Enter a valid monthly rent.');
    if (form.securityDeposit === '' || !Number.isFinite(deposit) || deposit < 0) return setFormError('Enter a valid security deposit.');
    if (!form.tenureOptions.length) return setFormError('Select at least one tenure option.');
    if (!Number.isInteger(stock) || stock < 0) return setFormError('Total stock must be a whole number, 0 or more.');
    if (!CATEGORY_TYPES[form.category]?.includes(form.type)) return setFormError('Product type does not match the category.');

    const payload = {
      name: form.name.trim(),
      category: form.category,
      type: form.type,
      description: form.description.trim(),
      monthlyRent: rent,
      securityDeposit: deposit,
      tenureOptions: form.tenureOptions,
      totalStock: stock,
      image: form.image.trim(),
      highlights: form.highlightsText.split('\n').map((line) => line.trim()).filter(Boolean).slice(0, 8),
      featured: form.featured,
      isActive: form.isActive,
    };

    setSubmitting(true);
    try {
      if (editing) {
        await api.patch(`/admin/products/${editing._id}`, payload);
        toast(`${payload.name} updated.`, 'success');
      } else {
        await api.post('/admin/products', payload);
        toast(`${payload.name} added to the catalog.`, 'success');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setFormError(getErrorMessage(err, 'We could not save this product.'));
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (product) => {
    setTogglingId(product._id);
    try {
      const { data } = await api.patch(`/admin/products/${product._id}`, { isActive: !product.isActive });
      setItems((prev) => prev.map((item) => (item._id === product._id ? data.product : item)));
      toast(`${product.name} is now ${data.product.isActive ? 'active' : 'inactive'}.`, 'success');
    } catch (err) {
      toast(getErrorMessage(err, 'Could not update product status.'), 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const typesForCategory = CATEGORY_TYPES[form.category] || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h2 className="font-display text-3xl font-semibold text-ink">Product catalog</h2>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-soft">
            Manage products, rent, deposits, tenure options and stock. Total stock sets how many units you own; available stock drops automatically when orders are placed.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary w-fit">
          <Plus className="h-4 w-4" aria-hidden="true" /> Add product
        </button>
      </div>

      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light" aria-hidden="true" />
          <label htmlFor="admin-product-search" className="sr-only">Search products</label>
          <input
            id="admin-product-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, type or description..."
            className="input py-2.5 pl-10"
          />
        </div>
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(event) => { setCategoryFilter(event.target.value); setPage(1); }}
          className="input py-2.5 sm:w-44"
        >
          <option value="">All categories</option>
          <option value="furniture">Furniture</option>
          <option value="appliances">Appliances</option>
        </select>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
          className="input py-2.5 sm:w-40"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {loading ? (
        <ListSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No products found"
          description="Try a different search or filter, or add a new product to the catalog."
          action={<button type="button" onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" aria-hidden="true" /> Add product</button>}
        />
      ) : (
        <>
          <div className="table-wrap">
            <table className="table-base min-w-[900px]">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Rent / month</th>
                  <th>Deposit</th>
                  <th>Tenures</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((product) => {
                  const rented = Math.max(0, product.totalStock - product.stock);
                  return (
                    <tr key={product._id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <img
                            src={product.image || '/images/placeholder.svg'}
                            alt=""
                            onError={(event) => {
                              event.currentTarget.onerror = null;
                              event.currentTarget.src = '/images/placeholder.svg';
                            }}
                            className="h-12 w-14 shrink-0 rounded-xl object-cover"
                          />
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 font-semibold text-ink">
                              <span className="max-w-[230px] truncate">{product.name}</span>
                              {product.featured && <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" aria-label="Featured" />}
                            </p>
                            <p className="text-[11px] text-ink-soft">{TYPE_LABELS_SINGULAR[product.type] || labelize(product.type)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="font-semibold text-ink">{formatINR(product.monthlyRent)}</td>
                      <td className="text-ink-soft">{formatINR(product.securityDeposit)}</td>
                      <td className="text-ink-soft">{product.tenureOptions.join(', ')} mo</td>
                      <td>
                        <span className={`font-semibold ${product.stock === 0 ? 'text-red-600' : 'text-ink'}`}>{product.stock}</span>
                        <span className="text-ink-soft"> / {product.totalStock}</span>
                        <p className="text-[11px] text-ink-light">{rented} out on rent</p>
                      </td>
                      <td>
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${product.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-600'}`}>
                          {product.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-2">
                          <button type="button" onClick={() => openEdit(product)} className="btn-secondary btn-sm">
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleActive(product)}
                            disabled={togglingId === product._id}
                            className="btn-ghost btn-sm"
                          >
                            {product.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
            <p className="text-xs text-ink-soft">Showing {items.length} of {pagination.total} products.</p>
          </div>
          <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => (!submitting ? setModalOpen(false) : null)}
        title={editing ? 'Edit product' : 'Add a product'}
        subtitle={editing ? editing.name : 'New pieces appear in the storefront right away when active.'}
        size="max-w-3xl"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} disabled={submitting} className="btn-ghost">Cancel</button>
            <button type="submit" form="product-form" disabled={submitting} className="btn-primary">
              {submitting ? <InlineLoader label="Saving..." /> : editing ? 'Save changes' : 'Add product'}
            </button>
          </>
        }
      >
        {formError && (
          <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {formError}
          </div>
        )}

        <form id="product-form" onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="product-name" className="label">Product name</label>
            <input
              id="product-name"
              value={form.name}
              onChange={(event) => setField('name', event.target.value)}
              className="input"
              placeholder="e.g. Cloud Nine Queen Bed"
              maxLength={100}
              required
            />
          </div>

          <div>
            <label htmlFor="product-category" className="label">Category</label>
            <select
              id="product-category"
              value={form.category}
              onChange={(event) => {
                const nextCategory = event.target.value;
                setForm((prev) => ({
                  ...prev,
                  category: nextCategory,
                  type: CATEGORY_TYPES[nextCategory]?.includes(prev.type) ? prev.type : CATEGORY_TYPES[nextCategory][0],
                }));
                setFormError('');
              }}
              className="input"
            >
              <option value="furniture">Furniture</option>
              <option value="appliances">Appliances</option>
            </select>
          </div>

          <div>
            <label htmlFor="product-type" className="label">Type</label>
            <select id="product-type" value={form.type} onChange={(event) => setField('type', event.target.value)} className="input">
              {typesForCategory.map((type) => (
                <option key={type} value={type}>{TYPE_LABELS_SINGULAR[type] || labelize(type)}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="product-rent" className="label">Monthly rent (₹)</label>
            <input
              id="product-rent"
              type="number"
              min="0"
              step="1"
              value={form.monthlyRent}
              onChange={(event) => setField('monthlyRent', event.target.value)}
              className="input"
              placeholder="1499"
              required
            />
          </div>

          <div>
            <label htmlFor="product-deposit" className="label">Security deposit (₹)</label>
            <input
              id="product-deposit"
              type="number"
              min="0"
              step="1"
              value={form.securityDeposit}
              onChange={(event) => setField('securityDeposit', event.target.value)}
              className="input"
              placeholder="4999"
              required
            />
          </div>

          <div>
            <span className="label">Total stock (units owned)</span>
            <input
              aria-label="Total stock"
              type="number"
              min={editing ? Math.max(0, editing.totalStock - editing.stock) : 0}
              step="1"
              value={form.totalStock}
              onChange={(event) => setField('totalStock', event.target.value)}
              className="input"
              required
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink-light">
              {editing
                ? `${Math.max(0, editing.totalStock - editing.stock)} unit(s) are currently out on rent. You cannot set total stock below that.`
                : 'Available stock starts equal to total stock.'}
            </p>
          </div>

          <div>
            <span className="label">Tenure options (months)</span>
            <div className="flex gap-2">
              {[3, 6, 12].map((months) => {
                const active = form.tenureOptions.includes(months);
                return (
                  <button
                    key={months}
                    type="button"
                    onClick={() => toggleTenure(months)}
                    aria-pressed={active}
                    className={`flex-1 rounded-2xl border px-3 py-3 text-sm font-semibold transition-all ${
                      active ? 'border-coral bg-coral text-white shadow-card' : 'border-[#EBDAD0] bg-white text-ink-soft hover:border-coral/40'
                    }`}
                  >
                    {months} mo
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="product-image" className="label">Image path or URL</label>
            <div className="flex items-start gap-3">
              <img
                src={form.image || '/images/placeholder.svg'}
                alt="Product preview"
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = '/images/placeholder.svg';
                }}
                className="h-20 w-24 shrink-0 rounded-2xl border border-[#EBDAD0] bg-white object-cover"
              />
              <div className="flex-1">
                <input
                  id="product-image"
                  value={form.image}
                  onChange={(event) => setField('image', event.target.value)}
                  className="input"
                  placeholder="/images/products/my-product.jpg or https://..."
                  maxLength={500}
                />
                <p className="mt-1.5 text-[11px] leading-relaxed text-ink-light">
                  Store product photos in <code className="rounded bg-sand px-1">client/public/images/products/</code> and use a path like <code className="rounded bg-sand px-1">/images/products/file.jpg</code>.
                </p>
              </div>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="product-description" className="label">Description</label>
            <textarea
              id="product-description"
              rows={3}
              value={form.description}
              onChange={(event) => setField('description', event.target.value)}
              className="input resize-none"
              placeholder="Describe the piece, its comfort and what makes it a great rental."
              maxLength={2000}
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="product-highlights" className="label">Highlights <span className="normal-case tracking-normal text-ink-light">(one per line, up to 8)</span></label>
            <textarea
              id="product-highlights"
              rows={4}
              value={form.highlightsText}
              onChange={(event) => setField('highlightsText', event.target.value)}
              className="input resize-none"
              placeholder={'Free delivery and assembly\nDeep-cleaned before delivery\nSturdy solid-wood frame'}
            />
          </div>

          <label className="flex items-center gap-2.5 rounded-2xl border border-[#EBDAD0] bg-white px-4 py-3 text-sm text-ink">
            <input type="checkbox" checked={form.featured} onChange={(event) => setField('featured', event.target.checked)} className="h-4 w-4 accent-coral" />
            Show on the home page as a featured piece
          </label>
          <label className="flex items-center gap-2.5 rounded-2xl border border-[#EBDAD0] bg-white px-4 py-3 text-sm text-ink">
            <input type="checkbox" checked={form.isActive} onChange={(event) => setField('isActive', event.target.checked)} className="h-4 w-4 accent-coral" />
            Active and visible in the storefront
          </label>
        </form>
      </Modal>
    </div>
  );
}
