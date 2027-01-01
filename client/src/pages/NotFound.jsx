import { Link } from 'react-router-dom';
import { ArrowLeft, Armchair } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="container-x flex min-h-[65vh] flex-col items-center justify-center py-16 text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-[1.75rem] bg-peach/60 text-coral shadow-card">
        <Armchair className="h-9 w-9" aria-hidden="true" />
      </span>
      <p className="mt-6 font-display text-7xl font-semibold text-coral/25 sm:text-8xl">404</p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">This room is empty.</h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-soft">
        The page you were looking for has moved, or it never existed. Let’s get you back to something comfortable.
      </p>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <Link to="/" className="btn-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to home
        </Link>
        <Link to="/products" className="btn-secondary">Browse rentals</Link>
      </div>
    </div>
  );
}
