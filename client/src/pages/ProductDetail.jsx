import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Wrench,
} from 'lucide-react';
import api, { getErrorMessage } from '../lib/api.js';
import { formatINR, TYPE_LABELS_SINGULAR } from '../lib/format.js';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { ErrorState } from '../components/StateBlocks.jsx';

const DEFAULT_HIGHLIGHTS = [
  'Quality-checked and deep-cleaned before every delivery',
  'Free delivery, assembly and pickup',
  'Refundable security deposit',
  'Maintenance support included',
];

function DetailSkeleton() {
  return (
    <div className="container-x pb-12 pt-8">
      <div className="skeleton h-4 w-64" />
      <div className="mt-8 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="skeleton aspect-[4/3] w-full rounded-[2rem]" />
        <div className="space-y-4">
          <div className="skeleton h-4 w-28" />
          <div className="skeleton h-12 w-4/5" />
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-11/12" />
          <div className="skeleton h-28 w-full rounded-3xl" />
          <div className="skeleton h-12 w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { toast } = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tenure, setTenure] = useState(3);
  const [qty, setQty] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/products/${slug}`);
      const loaded = data.product;
      setProduct(loaded);
      setTenure(loaded.tenureOptions?.[0] || 3);
      setQty(1);

      try {
        const relatedRes = await api.get('/products', { params: { category: loaded.category, limit: 8 } });
        setRelated((relatedRes.data.items || []).filter((item) => item._id !== loaded._id).slice(0, 4));
      } catch {
        setRelated([]);
      }
    } catch (err) {
      setProduct(null);
      setError(getErrorMessage(err, 'We could not find this product.'));
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  const totals = useMemo(() => {
    if (!product) return { monthly: 0, deposit: 0, dueToday: 0, contract: 0 };
    const monthly = Number(product.monthlyRent) * qty;
    const deposit = Number(product.securityDeposit) * qty;
    return {
      monthly,
      deposit,
      dueToday: monthly + deposit,
      contract: monthly * tenure + deposit,
    };
  }, [product, qty, tenure]);

  if (loading) return <DetailSkeleton />;

  if (error || !product) {
    return (
      <div className="container-x pb-12 pt-10">
        <ErrorState
          message={error || 'This product is not available.'}
          onRetry={load}
        />
        <div className="mt-5 text-center">
          <Link to="/products" className="link inline-flex items-center gap-1.5 text-sm">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to catalog
          </Link>
        </div>
      </div>
    );
  }

  const stock = Number(product.stock) || 0;
  const outOfStock = stock <= 0;
  const maxQty = Math.max(1, Math.min(10, stock));
  const highlights = product.highlights?.length ? product.highlights : DEFAULT_HIGHLIGHTS;

  const handleAdd = (goToCart = false) => {
    if (outOfStock) return;
    const actualTenure = addItem(product, qty, tenure);
    const note = actualTenure === tenure
      ? `Added to cart · ${actualTenure}-month plan`
      : `Added to cart · plan set to ${actualTenure} months to match your other items`;
    toast(note, 'success');
    if (goToCart) navigate('/cart');
  };

  return (
    <div className="container-x pb-10 pt-6 sm:pt-8">
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-ink-soft" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-coral">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <Link to={`/products?category=${product.category}`} className="capitalize hover:text-coral">{product.category}</Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="font-medium text-ink">{product.name}</span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12">
        <div>
          <div className="relative overflow-hidden rounded-[2rem] border-[6px] border-white bg-sand shadow-soft">
            <img
              src={product.image || '/images/placeholder.svg'}
              alt={product.name}
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = '/images/placeholder.svg';
              }}
              className={`aspect-[4/3] h-full w-full object-cover ${outOfStock ? 'opacity-65 grayscale-[30%]' : ''}`}
            />
            <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-coral shadow-card backdrop-blur">
              {TYPE_LABELS_SINGULAR[product.type] || product.type}
            </span>
            {product.featured && !outOfStock && (
              <span className="absolute right-4 top-4 rounded-full bg-coral px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-card">
                Most loved
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { icon: Truck, title: 'Free delivery', text: 'And assembly' },
              { icon: ShieldCheck, title: 'Refundable deposit', text: 'Back after pickup' },
              { icon: Wrench, title: 'Service support', text: 'Request anytime' },
            ].map((item) => (
              <div key={item.title} className="flex items-center gap-3 rounded-2xl border border-white bg-white/80 px-4 py-3 shadow-card">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF0E7] text-coral">
                  <item.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-ink">{item.title}</p>
                  <p className="text-[11px] text-ink-soft">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow">{product.category}</span>
            <span className="text-ink-light">·</span>
            {outOfStock ? (
              <span className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700">Out of stock</span>
            ) : stock <= 3 ? (
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">Only {stock} left</span>
            ) : (
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">Available now</span>
            )}
          </div>

          <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.1] text-ink sm:text-5xl">{product.name}</h1>
          <p className="mt-4 text-sm leading-relaxed text-ink-soft sm:text-base">{product.description}</p>

          <div className="mt-6 flex flex-wrap items-end gap-x-3 gap-y-1 rounded-3xl bg-gradient-to-r from-[#FFF0E7] to-[#FBE7EA] px-5 py-4">
            <span className="font-display text-4xl font-semibold text-coral">{formatINR(product.monthlyRent)}</span>
            <span className="pb-1 text-sm font-medium text-ink-soft">/ month</span>
            <span className="ml-auto pb-1 text-xs text-ink-soft">
              + {formatINR(product.securityDeposit)} refundable deposit
            </span>
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-ink">Choose your tenure</p>
              <span className="text-xs text-ink-soft">Applies to all items in your cart</span>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2.5">
              {(product.tenureOptions || [3, 6, 12]).map((months) => (
                <button
                  key={months}
                  type="button"
                  onClick={() => setTenure(months)}
                  aria-pressed={tenure === months}
                  className={`rounded-2xl border px-3 py-3 text-center transition-all duration-200 ${
                    tenure === months
                      ? 'border-coral bg-coral text-white shadow-card'
                      : 'border-[#EBDAD0] bg-white text-ink hover:border-coral/40'
                  }`}
                >
                  <span className="block font-display text-xl font-semibold">{months}</span>
                  <span className={`block text-[11px] ${tenure === months ? 'text-white/80' : 'text-ink-soft'}`}>months</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">Quantity</p>
              <div className="inline-flex items-center rounded-full border border-[#EBDAD0] bg-white p-1">
                <button
                  type="button"
                  onClick={() => setQty((value) => Math.max(1, value - 1))}
                  disabled={qty <= 1 || outOfStock}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-ink transition-colors hover:bg-[#FFF0E7] disabled:opacity-35"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="w-9 text-center text-sm font-semibold text-ink" aria-live="polite">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((value) => Math.min(maxQty, value + 1))}
                  disabled={qty >= maxQty || outOfStock}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-ink transition-colors hover:bg-[#FFF0E7] disabled:opacity-35"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            {!outOfStock && <p className="text-xs text-ink-soft sm:mt-5">{stock} {stock === 1 ? 'unit' : 'units'} available right now</p>}
          </div>

          <div className="mt-6 rounded-3xl border border-[#F5E3D8] bg-white/80 p-5 shadow-card">
            <dl className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-soft">Monthly rent {qty > 1 ? `(${qty} units)` : ''}</dt>
                <dd className="font-medium text-ink">{formatINR(totals.monthly)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-soft">Security deposit <span className="text-[11px]">(refundable)</span></dt>
                <dd className="font-medium text-ink">{formatINR(totals.deposit)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-dashed border-[#EBDAD0] pt-2.5">
                <dt className="font-semibold text-ink">Pay on delivery</dt>
                <dd className="font-display text-xl font-semibold text-coral">{formatINR(totals.dueToday)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 text-xs">
                <dt className="text-ink-soft">Total over {tenure} months</dt>
                <dd className="font-medium text-ink-soft">{formatINR(totals.contract)}</dd>
              </div>
            </dl>
            <p className="mt-3 text-[11px] leading-relaxed text-ink-light">
              Pay the deposit and first month’s rent on delivery. Remaining rent is paid monthly, by cash or UPI.
            </p>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={() => handleAdd(false)} disabled={outOfStock} className="btn-secondary flex-1">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {outOfStock ? 'Out of stock' : 'Add to cart'}
            </button>
            <button type="button" onClick={() => handleAdd(true)} disabled={outOfStock} className="btn-primary flex-1">
              Rent now
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-7">
            <h2 className="font-sans text-sm font-semibold text-ink">What’s included</h2>
            <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {highlights.map((highlight) => (
                <li key={highlight} className="flex items-start gap-2.5 text-sm leading-snug text-ink-soft">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-peach/50 text-ink">
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                  {highlight}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex items-start gap-3 rounded-2xl bg-[#FFF7F2] p-4 text-xs leading-relaxed text-ink-soft">
            <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
            <p>
              Renting for a short stay or a long one? Extend your plan in 3, 6 or 12 month steps, or request a pickup whenever you are ready to return.
            </p>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16 sm:mt-20">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <span className="eyebrow">Pairs well with</span>
              <h2 className="section-title mt-2">You may also like</h2>
            </div>
            <Link to={`/products?category=${product.category}`} className="link text-sm">See all {product.category}</Link>
          </div>
          <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
