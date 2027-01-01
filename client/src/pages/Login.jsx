import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getErrorMessage } from '../lib/api.js';
import AuthShell from '../components/AuthShell.jsx';
import { InlineLoader } from '../components/StateBlocks.jsx';

function safeRedirect(value) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '';
  return value;
}

export default function Login() {
  const { login, isAuthenticated, user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = safeRedirect(searchParams.get('redirect'));

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    const target = redirect || (user?.role === 'admin' || user?.role === 'vendor' ? '/admin' : '/account/rentals');
    return <Navigate to={target} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.email.trim() || !form.password) {
      setError('Enter your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const loggedIn = await login(form.email.trim(), form.password);
      toast(`Welcome back, ${loggedIn.name.split(' ')[0]}.`, 'success');
      const fallback = loggedIn.role === 'admin' || loggedIn.role === 'vendor' ? '/admin' : '/account/rentals';
      navigate(redirect || fallback, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'We could not sign you in. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const useDemo = (kind) => {
    setForm(
      kind === 'admin'
        ? { email: 'admin@rentease.in', password: 'Admin@123' }
        : { email: 'aarav@example.com', password: 'User@123' }
    );
    setError('');
  };

  return (
    <AuthShell
      title="Welcome back."
      subtitle="Sign in to manage your rentals, payments, repairs and returns in one place."
      footer={
        <>
          New to RentEase?{' '}
          <Link to={`/register${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`} className="link">
            Create an account
          </Link>
        </>
      }
    >
      {error && (
        <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="login-email" className="label">Email address</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light" aria-hidden="true" />
            <input
              id="login-email"
              type="email"
              value={form.email}
              onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
              placeholder="you@example.com"
              autoComplete="email"
              className="input pl-10"
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="login-password" className="label">Password</label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light" aria-hidden="true" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
              placeholder="Enter your password"
              autoComplete="current-password"
              className="input pl-10 pr-11"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-ink-light hover:bg-sand hover:text-ink"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? <InlineLoader label="Signing you in..." /> : <>Sign in <ArrowRight className="h-4 w-4" aria-hidden="true" /></>}
        </button>
      </form>

      <div className="mt-6 rounded-2xl border border-dashed border-[#EBDAD0] bg-[#FFF9F5] p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft">Try a seeded demo account</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <button type="button" onClick={() => useDemo('user')} className="chip">Customer · aarav@example.com</button>
          <button type="button" onClick={() => useDemo('admin')} className="chip">Admin · admin@rentease.in</button>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-ink-light">
          This fills the form only. Press “Sign in” to continue. Demo passwords: User@123 and Admin@123.
        </p>
      </div>
    </AuthShell>
  );
}
