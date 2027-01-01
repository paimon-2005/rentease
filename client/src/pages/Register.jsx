import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Phone, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getErrorMessage } from '../lib/api.js';
import AuthShell from '../components/AuthShell.jsx';
import { InlineLoader } from '../components/StateBlocks.jsx';

function safeRedirect(value) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '';
  return value;
}

export default function Register() {
  const { register, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = safeRedirect(searchParams.get('redirect'));

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) return <Navigate to={redirect || '/account/rentals'} replace />;

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (form.name.trim().length < 2) return setError('Enter your full name.');
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return setError('Enter a valid email address.');
    if (form.phone.trim() && !/^[0-9+\-\s]{7,15}$/.test(form.phone.trim())) return setError('Enter a valid phone number.');
    if (form.password.length < 6) return setError('Password must be at least 6 characters.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');

    setSubmitting(true);
    setError('');
    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      toast(`Welcome to RentEase, ${user.name.split(' ')[0]}.`, 'success');
      navigate(redirect || '/account/rentals', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'We could not create your account. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Make yourself at home."
      subtitle="Create your free RentEase account and furnish your place on a plan that fits."
      footer={
        <>
          Already have an account?{' '}
          <Link to={`/login${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`} className="link">
            Sign in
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
          <label htmlFor="register-name" className="label">Full name</label>
          <div className="relative">
            <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light" aria-hidden="true" />
            <input
              id="register-name"
              value={form.name}
              onChange={(event) => setField('name', event.target.value)}
              placeholder="e.g. Ananya Rao"
              autoComplete="name"
              className="input pl-10"
              maxLength={60}
              required
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="register-email" className="label">Email address</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light" aria-hidden="true" />
              <input
                id="register-email"
                type="email"
                value={form.email}
                onChange={(event) => setField('email', event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="input pl-10"
                required
              />
            </div>
          </div>
          <div>
            <label htmlFor="register-phone" className="label">Mobile <span className="normal-case tracking-normal text-ink-light">(optional)</span></label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light" aria-hidden="true" />
              <input
                id="register-phone"
                type="tel"
                value={form.phone}
                onChange={(event) => setField('phone', event.target.value)}
                placeholder="10-digit number"
                autoComplete="tel"
                className="input pl-10"
                maxLength={15}
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="register-password" className="label">Password</label>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light" aria-hidden="true" />
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(event) => setField('password', event.target.value)}
                placeholder="At least 6 characters"
                autoComplete="new-password"
                className="input pl-10 pr-10"
                required
              />
            </div>
          </div>
          <div>
            <label htmlFor="register-confirm" className="label">Confirm password</label>
            <input
              id="register-confirm"
              type={showPassword ? 'text' : 'password'}
              value={form.confirm}
              onChange={(event) => setField('confirm', event.target.value)}
              placeholder="Type it again"
              autoComplete="new-password"
              className="input"
              required
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-ink-soft">
          <input
            type="checkbox"
            checked={showPassword}
            onChange={(event) => setShowPassword(event.target.checked)}
            className="h-4 w-4 rounded border-[#EBDAD0] accent-coral"
          />
          Show passwords
        </label>

        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? <InlineLoader label="Creating your account..." /> : <>Create my account <ArrowRight className="h-4 w-4" aria-hidden="true" /></>}
        </button>
        <p className="text-center text-[11px] leading-relaxed text-ink-light">
          By creating an account, you agree to use RentEase responsibly and keep your delivery details accurate.
        </p>
      </form>
    </AuthShell>
  );
}
