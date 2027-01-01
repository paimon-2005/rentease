import { Link } from 'react-router-dom';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { formatINR, TYPE_LABELS_SINGULAR } from '../lib/format.js';

export default function ProductCard({ product }) {
  const outOfStock = Number(product.stock) <= 0;
  const lowStock = !outOfStock && Number(product.stock) <= 3;
  const tenure = product.tenureOptions?.length
    ? `${Math.min(...product.tenureOptions)}–${Math.max(...product.tenureOptions)} months`
    : 'Flexible tenure';

  return (
    <Link
      to={`/products/${product.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-white/80 bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift focus:outline-none focus-visible:ring-2 focus-visible:ring-coral/40"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-sand">
        <img
          src={product.image || '/images/placeholder.svg'}
          alt={product.name}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = '/images/placeholder.svg';
          }}
          className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${
            outOfStock ? 'opacity-60 grayscale-[35%]' : ''
          }`}
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <span className="rounded-full bg-white/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-coral backdrop-blur">
            {TYPE_LABELS_SINGULAR[product.type] || product.type}
          </span>
          {outOfStock ? (
            <span className="rounded-full bg-ink/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">
              Out of stock
            </span>
          ) : lowStock ? (
            <span className="rounded-full bg-[#FFF0E7] px-3 py-1 text-[10px] font-semibold text-coral">
              Only {product.stock} left
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="line-clamp-2 font-display text-lg font-semibold leading-snug text-ink sm:text-xl">{product.name}</h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-soft">{product.description}</p>

        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="font-display text-2xl font-semibold text-coral">{formatINR(product.monthlyRent)}</p>
              <p className="text-[11px] font-medium text-ink-soft">per month</p>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFF0E7] text-coral transition-all duration-300 group-hover:bg-coral group-hover:text-white">
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#F6E9E1] pt-3 text-[11px] text-ink-soft">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-coral/80" aria-hidden="true" />
              Deposit {formatINR(product.securityDeposit)}
            </span>
            <span className="ml-auto rounded-full bg-[#FFF7F2] px-2.5 py-1 font-medium text-ink-soft">{tenure}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
