import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;

  let start = Math.max(1, page - 2);
  const end = Math.min(pages, start + 4);
  start = Math.max(1, end - 4);
  const numbers = [];
  for (let value = start; value <= end; value += 1) numbers.push(value);

  return (
    <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
      <button type="button" className="chip disabled:cursor-not-allowed disabled:opacity-40" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Prev
      </button>
      {numbers.map((value) => (
        <button
          key={value}
          type="button"
          aria-current={value === page ? 'page' : undefined}
          onClick={() => onChange(value)}
          className={`h-9 w-9 rounded-full text-sm font-semibold transition-colors ${
            value === page ? 'bg-coral text-white shadow-card' : 'bg-white text-ink-soft hover:text-coral'
          }`}
        >
          {value}
        </button>
      ))}
      <button type="button" className="chip disabled:cursor-not-allowed disabled:opacity-40" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Next
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
