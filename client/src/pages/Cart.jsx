import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatINR, TYPE_LABELS_SINGULAR } from '../lib/format.js';
import { EmptyState } from '../components/StateBlocks.jsx';

export default function Cart() {
  const {
    items,
    tenureMonths,
    tenureOptions,
    itemCount,
    monthlyTotal,
    depositTotal,
    dueToday,
    contractTotal,
    updateQty,
    removeItem,
    updateTenure,
    clearCart,
  } = useCart();
  const { toast } = useToast();
  const [confirmClear, setConfirmClear] = useState(false);

  if (items.length === 0) {
    return (
      <div className="container-x pb-16 pt-10 sm:pt-14">
        <div className="mx-auto max-w-2xl">
          <EmptyState
            icon={ShoppingBag}
            title="Your cart is feeling light"
            description="Add a bed, sofa, fridge or any other piece you love. You can mix furniture and appliances in one monthly plan."
            action={
              <Link to="/products" className="btn-primary">
                Start browsing <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const handleRemove = (item) => {
    removeItem(item._id);
    toast(`${item.name} removed from cart.`, 'info');
  };

  const handleClear = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    clearCart();
    setConfirmClear(false);
    toast('Cart cleared.', 'info');
  };

  return (
    <div className="container-x pb-12 pt-8 sm:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="eyebrow">Almost home</span>
          <h1 className="mt-2 font-display text-4xl font-semibold text-ink sm:text-5xl">Your rental cart</h1>
          <p className="mt-2 text-sm text-ink-soft">{itemCount} {itemCount === 1 ? 'item' : 'items'} ready for a new address.</p>
        </div>
        <button
          type="button"
          onClick={handleClear}
          onBlur={() => setConfirmClear(false)}
          className={`text-xs font-semibold transition-colors ${confirmClear ? 'text-red-600' : 'text-ink-soft hover:text-coral'}`}
        >
          {confirmClear ? 'Tap again to clear cart' : 'Clear cart'}
        </button>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_370px] lg:items-start">
        <div className="space-y-4">
          {items.map((item) => (
            <article key={item._id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
              <Link to={`/products/${item.slug}`} className="block shrink-0 overflow-hidden rounded-2xl bg-sand">
                <img
                  src={item.image || '/images/placeholder.svg'}
                  alt={item.name}
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = '/images/placeholder.svg';
                  }}
                  className="h-44 w-full object-cover transition-transform duration-500 hover:scale-105 sm:h-28 sm:w-36"
                />
              </Link>

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-coral">
                  {TYPE_LABELS_SINGULAR[item.type] || item.category}
                </p>
                <Link to={`/products/${item.slug}`} className="mt-1 block font-display text-xl font-semibold leading-snug text-ink hover:text-coral">
                  {item.name}
                </Link>
                <p className="mt-1.5 text-xs text-ink-soft">
                  {formatINR(item.monthlyRent)}/month · {formatINR(item.securityDeposit)} refundable deposit each
                </p>
                {item.stock <= 3 && (
                  <p className="mt-1.5 text-[11px] font-medium text-amber-700">Only {item.stock} available. Reduce quantity if needed at checkout.</p>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center rounded-full border border-[#EBDAD0] bg-white p-1">
                    <button
                      type="button"
                      onClick={() => updateQty(item._id, item.qty - 1)}
                      disabled={item.qty <= 1}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-ink transition-colors hover:bg-[#FFF0E7] disabled:opacity-35"
                      aria-label={`Decrease ${item.name} quantity`}
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="w-8 text-center text-sm font-semibold text-ink" aria-live="polite">{item.qty}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(item._id, item.qty + 1)}
                      disabled={item.qty >= Math.min(10, item.stock)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-ink transition-colors hover:bg-[#FFF0E7] disabled:opacity-35"
                      aria-label={`Increase ${item.name} quantity`}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-display text-lg font-semibold text-ink">{formatINR(item.monthlyRent * item.qty)}</p>
                      <p className="text-[10px] text-ink-soft">per month</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(item)}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-ink-light transition-colors hover:bg-red-50 hover:text-red-600"
                      aria-label={`Remove ${item.name} from cart`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}

          <div className="card-soft p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-sans text-sm font-semibold text-ink">Rental tenure for this plan</h2>
                <p className="mt-1 text-xs text-ink-soft">The tenure applies to every item in the cart. You can extend it later.</p>
              </div>
              <div className="flex shrink-0 gap-2">
                {[3, 6, 12].map((months) => {
                  const available = tenureOptions.includes(months);
                  return (
                    <button
                      key={months}
                      type="button"
                      disabled={!available}
                      onClick={() => updateTenure(months)}
                      aria-pressed={tenureMonths === months}
                      title={available ? `${months} month plan` : 'Not available for one of your items'}
                      className={`rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                        tenureMonths === months
                          ? 'bg-coral text-white shadow-card'
                          : available
                            ? 'bg-white text-ink-soft hover:text-coral'
                            : 'cursor-not-allowed bg-white/50 text-ink-light/40'
                      }`}
                    >
                      {months} mo
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <Link to="/products" className="inline-flex items-center gap-1.5 text-sm font-medium text-coral hover:text-coral-dark">
            ← Continue browsing
          </Link>
        </div>

        <aside className="card p-5 sm:p-6 lg:sticky lg:top-28">
          <h2 className="font-display text-2xl font-semibold text-ink">Order summary</h2>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-soft">Monthly rent ({tenureMonths} month plan)</dt>
              <dd className="font-medium text-ink">{formatINR(monthlyTotal)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-soft">Security deposit <span className="text-[11px]">(refundable)</span></dt>
              <dd className="font-medium text-ink">{formatINR(depositTotal)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#FFF3EC] px-4 py-3">
              <dt className="font-semibold text-ink">Due on delivery</dt>
              <dd className="font-display text-2xl font-semibold text-coral">{formatINR(dueToday)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 text-xs">
              <dt className="text-ink-soft">Total contract value over {tenureMonths} months</dt>
              <dd className="font-medium text-ink-soft">{formatINR(contractTotal)}</dd>
            </div>
          </dl>

          <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-[#FFF7F2] p-3.5 text-[11px] leading-relaxed text-ink-soft">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
            <p>Pay the deposit and first month’s rent on delivery by cash or UPI. No online payment is needed today.</p>
          </div>

          <Link to="/checkout" className="btn-primary mt-5 w-full">
            Proceed to checkout <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <p className="mt-3 text-center text-[11px] text-ink-light">Final price and stock are confirmed by the server at checkout.</p>
        </aside>
      </div>
    </div>
  );
}
