import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import api, { getErrorMessage } from '../lib/api.js';
import { CATEGORY_TYPES, TYPE_LABELS } from '../lib/format.js';
import ProductCard from '../components/ProductCard.jsx';
import Pagination from '../components/Pagination.jsx';
import { EmptyState, ErrorState, ProductCardSkeleton } from '../components/StateBlocks.jsx';

const CATEGORY_TABS = [
  { value: '', label: 'All pieces' },
  { value: 'furniture', label: 'Furniture' },
  { value: 'appliances', label: 'Appliances' },
];

const TYPE_TABS = [
  { value: '', label: 'All types' },
  ...Object.entries(TYPE_LABELS).map(([value, label]) => ({ value, label })),
];

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured first' },
  { value: 'price_low', label: 'Rent: low to high' },
  { value: 'price_high', label: 'Rent: high to low' },
  { value: 'newest', label: 'Newest arrivals' },
  { value: 'name', label: 'Name: A to Z' },
];

export default function Products() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || '';
  const type = params.get('type') || '';
  const sort = params.get('sort') || 'featured';
  const qParam = params.get('q') || '';
  const page = Math.max(1, parseInt(params.get('page') || '1', 10) || 1);

  const [search, setSearch] = useState(qParam);
  const [data, setData] = useState({ items: [], pagination: { total: 0, page: 1, pages: 1, limit: 12 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const resultsRef = useRef(null);

  useEffect(() => {
    setSearch(qParam);
  }, [qParam]);

  // Debounce typing into the search box, then mirror it in the URL.
  useEffect(() => {
    if (search === qParam) return undefined;
    const timer = window.setTimeout(() => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (search.trim()) next.set('q', search.trim());
          else next.delete('q');
          next.delete('page');
          return next;
        },
        { replace: true }
      );
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search, qParam, setParams]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data: result } = await api.get('/products', {
        params: {
          category: category || undefined,
          type: type || undefined,
          sort,
          q: qParam || undefined,
          page,
          limit: 12,
        },
      });
      setData(result);
    } catch (err) {
      setError(getErrorMessage(err, 'We could not load the catalog. Please try again.'));
    } finally {
      setLoading(false);
    }
  }, [category, type, sort, qParam, page]);

  useEffect(() => {
    load();
  }, [load]);

  const updateParams = (updater, { resetPage = true } = {}) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        updater(next);
        if (resetPage) next.delete('page');
        return next;
      },
      { replace: false }
    );
  };

  const chooseCategory = (value) => {
    updateParams((next) => {
      if (value) next.set('category', value);
      else next.delete('category');
      next.delete('type');
    });
  };

  const chooseType = (value) => {
    updateParams((next) => {
      if (!value) {
        next.delete('type');
        return;
      }
      next.set('type', value);
      const currentCategory = next.get('category');
      if (currentCategory && !CATEGORY_TYPES[currentCategory]?.includes(value)) next.delete('category');
    });
  };

  const clearFilters = () => {
    setParams({}, { replace: false });
    setSearch('');
  };

  const changePage = (nextPage) => {
    updateParams((next) => {
      if (nextPage > 1) next.set('page', String(nextPage));
      else next.delete('page');
    }, { resetPage: false });
    window.setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const hasFilters = Boolean(category || type || qParam || sort !== 'featured');
  const heading = category === 'furniture'
    ? 'Furniture rentals'
    : category === 'appliances'
      ? 'Appliance rentals'
      : type
        ? `${TYPE_LABELS[type] || 'Pieces'} for rent`
        : 'Browse everything';
  const total = data.pagination?.total || 0;

  return (
    <div className="container-x pb-10 pt-8 sm:pt-12">
      <div className="max-w-3xl">
        <span className="eyebrow">The collection</span>
        <h1 className="mt-3 font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">{heading}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft sm:text-base">
          Quality-checked furniture and appliances, delivered and set up for you. Pick a tenure that fits, and change your mind later with an easy extension or return.
        </p>
      </div>

      <div className="card mt-8 p-4 sm:p-5">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Category">
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={category === tab.value}
                  onClick={() => chooseCategory(tab.value)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${
                    category === tab.value ? 'bg-coral text-white shadow-card' : 'bg-[#FFF4EE] text-ink-soft hover:text-coral'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1 sm:w-72">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light" aria-hidden="true" />
                <label htmlFor="product-search" className="sr-only">Search products</label>
                <input
                  id="product-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search beds, sofas, fridges..."
                  className="input py-2.5 pl-10 pr-9"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-light hover:bg-sand hover:text-ink"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="relative sm:w-52">
                <SlidersHorizontal className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light" aria-hidden="true" />
                <label htmlFor="product-sort" className="sr-only">Sort products</label>
                <select
                  id="product-sort"
                  value={sort}
                  onChange={(event) =>
                    updateParams((next) => {
                      if (event.target.value === 'featured') next.delete('sort');
                      else next.set('sort', event.target.value);
                    })
                  }
                  className="input appearance-none py-2.5 pl-10 pr-8"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {TYPE_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => chooseType(tab.value)}
                className={`chip shrink-0 ${type === tab.value && (tab.value === '' ? !type : true) ? 'chip-active' : ''}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div ref={resultsRef} className="mt-7 scroll-mt-28">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-soft">
            {loading ? 'Finding the best pieces for you...' : (
              <>
                Showing <span className="font-semibold text-ink">{data.items.length}</span> of{' '}
                <span className="font-semibold text-ink">{total}</span> {total === 1 ? 'piece' : 'pieces'}
                {qParam && <> for “<span className="font-medium text-ink">{qParam}</span>”</>}
              </>
            )}
          </p>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1.5 text-xs font-semibold text-coral hover:text-coral-dark">
              <X className="h-3.5 w-3.5" aria-hidden="true" /> Clear filters
            </button>
          )}
        </div>

        {loading ? (
          <ProductCardSkeleton count={8} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : data.items.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No matching pieces yet"
            description="Try a different search or clear a filter. New pieces are added regularly."
            action={<button type="button" onClick={clearFilters} className="btn-primary">Clear all filters</button>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {data.items.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}

        <Pagination page={data.pagination?.page || page} pages={data.pagination?.pages || 1} onChange={changePage} />
      </div>
    </div>
  );
}
