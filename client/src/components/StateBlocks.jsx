import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';

export function PageLoader({ label = 'Loading...' }) {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-soft">
        <Loader2 className="h-6 w-6 animate-spin text-coral" aria-hidden="true" />
      </span>
      <p className="text-sm text-ink-soft">{label}</p>
    </div>
  );
}

export function InlineLoader({ label = 'Working...' }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      {label}
    </span>
  );
}

export function ErrorState({ message = 'We could not load this page.', onRetry, compact = false }) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center rounded-3xl border border-red-100 bg-white/80 px-6 text-center ${
        compact ? 'py-8' : 'py-14'
      }`}
    >
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </span>
      <p className="max-w-md text-sm leading-relaxed text-ink-soft">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary btn-sm mt-4">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#EBDAD0] bg-white/65 px-6 py-14 text-center">
      {Icon && (
        <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#FFF0E7] text-coral">
          <Icon className="h-7 w-7" aria-hidden="true" />
        </span>
      )}
      <h3 className="font-display text-2xl font-semibold text-ink">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-soft">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ProductCardSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="overflow-hidden rounded-3xl bg-white shadow-card">
          <div className="skeleton h-52 w-full rounded-none" />
          <div className="space-y-3 p-5">
            <div className="skeleton h-3 w-20" />
            <div className="skeleton h-5 w-4/5" />
            <div className="skeleton h-4 w-1/2" />
            <div className="flex items-center justify-between pt-2">
              <div className="skeleton h-6 w-24" />
              <div className="skeleton h-9 w-9 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 4 }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <div className="skeleton h-24 w-full sm:w-32" />
          <div className="flex-1 space-y-3">
            <div className="skeleton h-3 w-24" />
            <div className="skeleton h-5 w-3/5" />
            <div className="skeleton h-3 w-2/5" />
          </div>
          <div className="skeleton h-10 w-28 rounded-full" />
        </div>
      ))}
    </div>
  );
}
