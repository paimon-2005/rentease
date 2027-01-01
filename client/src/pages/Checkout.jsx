import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Banknote, CalendarDays, Clock, MapPin, QrCode, ShieldCheck } from 'lucide-react';
import api, { getErrorMessage } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { SLOT_LABELS, addDaysInput, formatINR, todayInput } from '../lib/format.js';
import { InlineLoader } from '../components/StateBlocks.jsx';

const SLOTS = ['morning', 'afternoon', 'evening'];

const INITIAL_ERRORS = {};

export default function Checkout() {
  const { user } = useAuth();
  const { items, tenureMonths, itemCount, monthlyTotal, depositTotal, dueToday, contractTotal, clearCart } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [cities, setCities] = useState([]);
  const [citiesLoading, setCitiesLoading] = useState(true);
  const [citiesError, setCitiesError] = useState('');
  const [form, setForm] = useState({
    line1: '',
    line2: '',
    city: '',
    state: '',
    pincode: '',
    phone: user?.phone || '',
    deliveryDate: addDaysInput(1),
    deliverySlot: 'morning',
    deliveryNotes: '',
    paymentMethod: 'upi',
  });
  const [errors, setErrors] = useState(INITIAL_ERRORS);
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadCities = async () => {
    setCitiesLoading(true);
    setCitiesError('');
    try {
      const { data } = await api.get('/cities');
      setCities(data.items || []);
    } catch (err) {
      setCitiesError(getErrorMessage(err, 'We could not load the service cities.'));
    } finally {
      setCitiesLoading(false);
    }
  };

  useEffect(() => {
    loadCities();
  }, []);

  const selectedCity = useMemo(() => cities.find((city) => city.name === form.city), [cities, form.city]);
  const minDate = todayInput();

  if (items.length === 0) return <Navigate to="/cart" replace />;

  const setField = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'city') {
        const city = cities.find((item) => item.name === value);
        next.state = city?.state || '';
      }
      return next;
    });
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setSubmitError('');
  };

  const validate = () => {
    const next = {};
    if (form.line1.trim().length < 5) next.line1 = 'Enter your flat, house number and street.';
    if (!form.city) next.city = 'Choose a service city.';
    if (!form.state.trim()) next.state = 'State is required.';
    if (!/^[1-9][0-9]{5}$/.test(form.pincode.trim())) next.pincode = 'Enter a valid 6-digit PIN code.';
    if (!/^[6-9][0-9]{9}$/.test(form.phone.trim())) next.phone = 'Enter a valid 10-digit mobile number.';
    if (!form.deliveryDate) next.deliveryDate = 'Choose a delivery date.';
    else if (form.deliveryDate < minDate) next.deliveryDate = 'Delivery date cannot be in the past.';
    if (!SLOTS.includes(form.deliverySlot)) next.deliverySlot = 'Choose a delivery slot.';
    setErrors(next);
    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');
    const validationErrors = validate();
    if (Object.keys(validationErrors).length) return;

    setSubmitting(true);
    try {
      const payload = {
        items: items.map((item) => ({ product: item._id, qty: item.qty })),
        tenureMonths,
        deliveryAddress: {
          line1: form.line1.trim(),
          line2: form.line2.trim(),
          city: form.city,
          state: form.state.trim(),
          pincode: form.pincode.trim(),
          phone: form.phone.trim(),
        },
        deliveryDate: form.deliveryDate,
        deliverySlot: form.deliverySlot,
        deliveryNotes: form.deliveryNotes.trim(),
        paymentMethod: form.paymentMethod,
      };
      const { data } = await api.post('/orders', payload);
      clearCart();
      toast('Rental request placed. Pay on delivery.', 'success');
      navigate(`/account/orders/${data.order._id}?placed=1`, { replace: true });
    } catch (err) {
      setSubmitError(getErrorMessage(err, 'We could not place your order. Please try again.'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-x pb-12 pt-8 sm:pt-12">
      <div className="max-w-2xl">
        <span className="eyebrow">Checkout</span>
        <h1 className="mt-2 font-display text-4xl font-semibold text-ink sm:text-5xl">Where should we bring it?</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base">
          Add your delivery details and pick a slot. You pay the deposit and first month’s rent when your rental arrives.
        </p>
      </div>

      {submitError && (
        <div role="alert" className="mt-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p>{submitError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-8 grid gap-8 lg:grid-cols-[1fr_370px] lg:items-start">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF0E7] text-coral">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">Delivery address</h2>
                <p className="text-xs text-ink-soft">We deliver and set up inside your home.</p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="line1" className="label">Flat, house no. and street</label>
                <input
                  id="line1"
                  value={form.line1}
                  onChange={(event) => setField('line1', event.target.value)}
                  className={`input ${errors.line1 ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : ''}`}
                  placeholder="e.g. B-402, Sunshine Residency"
                  autoComplete="address-line1"
                  maxLength={160}
                  aria-invalid={Boolean(errors.line1)}
                />
                {errors.line1 && <p className="mt-1.5 text-xs text-red-600">{errors.line1}</p>}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="line2" className="label">Area, landmark <span className="normal-case tracking-normal text-ink-light">(optional)</span></label>
                <input
                  id="line2"
                  value={form.line2}
                  onChange={(event) => setField('line2', event.target.value)}
                  className="input"
                  placeholder="e.g. Baner Road, near Metro Station"
                  autoComplete="address-line2"
                  maxLength={160}
                />
              </div>

              <div>
                <label htmlFor="city" className="label">Service city</label>
                <select
                  id="city"
                  value={form.city}
                  onChange={(event) => setField('city', event.target.value)}
                  className={`input ${errors.city ? 'border-red-300' : ''}`}
                  disabled={citiesLoading || Boolean(citiesError)}
                  aria-invalid={Boolean(errors.city)}
                >
                  <option value="">{citiesLoading ? 'Loading cities...' : 'Choose city'}</option>
                  {cities.map((city) => (
                    <option key={city._id} value={city.name}>{city.name}</option>
                  ))}
                </select>
                {errors.city && <p className="mt-1.5 text-xs text-red-600">{errors.city}</p>}
                {citiesError && (
                  <p className="mt-1.5 text-xs text-red-600">
                    {citiesError}{' '}
                    <button type="button" onClick={loadCities} className="font-semibold underline">Retry</button>
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="state" className="label">State</label>
                <input
                  id="state"
                  value={form.state}
                  onChange={(event) => setField('state', event.target.value)}
                  className={`input ${errors.state ? 'border-red-300' : ''}`}
                  placeholder="e.g. Maharashtra"
                  autoComplete="address-level1"
                  maxLength={60}
                  aria-invalid={Boolean(errors.state)}
                />
                {errors.state && <p className="mt-1.5 text-xs text-red-600">{errors.state}</p>}
                {selectedCity && <p className="mt-1.5 text-[11px] text-ink-light">Auto-filled from your city. You can edit it.</p>}
              </div>

              <div>
                <label htmlFor="pincode" className="label">PIN code</label>
                <input
                  id="pincode"
                  value={form.pincode}
                  onChange={(event) => setField('pincode', event.target.value.replace(/\D/g, '').slice(0, 6))}
                  className={`input ${errors.pincode ? 'border-red-300' : ''}`}
                  placeholder="6-digit PIN code"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={6}
                  aria-invalid={Boolean(errors.pincode)}
                />
                {errors.pincode && <p className="mt-1.5 text-xs text-red-600">{errors.pincode}</p>}
              </div>

              <div>
                <label htmlFor="phone" className="label">Mobile number</label>
                <div className="flex">
                  <span className="flex items-center rounded-l-2xl border border-r-0 border-[#EBDAD0] bg-[#FFF7F2] px-3 text-sm text-ink-soft">+91</span>
                  <input
                    id="phone"
                    value={form.phone}
                    onChange={(event) => setField('phone', event.target.value.replace(/\D/g, '').slice(0, 10))}
                    className={`input rounded-l-none ${errors.phone ? 'border-red-300' : ''}`}
                    placeholder="10-digit mobile number"
                    inputMode="tel"
                    autoComplete="tel-national"
                    maxLength={10}
                    aria-invalid={Boolean(errors.phone)}
                  />
                </div>
                {errors.phone && <p className="mt-1.5 text-xs text-red-600">{errors.phone}</p>}
              </div>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF0E7] text-coral">
                <CalendarDays className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">Delivery date & slot</h2>
                <p className="text-xs text-ink-soft">Pick a day and a time window that works for you.</p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="deliveryDate" className="label">Preferred delivery date</label>
                <input
                  id="deliveryDate"
                  type="date"
                  min={minDate}
                  value={form.deliveryDate}
                  onChange={(event) => setField('deliveryDate', event.target.value)}
                  className={`input ${errors.deliveryDate ? 'border-red-300' : ''}`}
                  aria-invalid={Boolean(errors.deliveryDate)}
                />
                {errors.deliveryDate && <p className="mt-1.5 text-xs text-red-600">{errors.deliveryDate}</p>}
                <p className="mt-1.5 text-[11px] text-ink-light">Same-day delivery is available if you order early.</p>
              </div>
              <div>
                <span className="label">Delivery notes <span className="normal-case tracking-normal text-ink-light">(optional)</span></span>
                <textarea
                  id="deliveryNotes"
                  value={form.deliveryNotes}
                  onChange={(event) => setField('deliveryNotes', event.target.value)}
                  rows={3}
                  maxLength={400}
                  className="input resize-none"
                  placeholder="Gate code, lift availability, best time to call..."
                />
              </div>
            </div>

            <fieldset className="mt-4">
              <legend className="label">Time slot</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {SLOTS.map((slot) => (
                  <label
                    key={slot}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-xs font-medium transition-all ${
                      form.deliverySlot === slot
                        ? 'border-coral bg-[#FFF3EC] text-coral shadow-card'
                        : 'border-[#EBDAD0] bg-white text-ink-soft hover:border-coral/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name="deliverySlot"
                      value={slot}
                      checked={form.deliverySlot === slot}
                      onChange={(event) => setField('deliverySlot', event.target.value)}
                      className="sr-only"
                    />
                    <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{SLOT_LABELS[slot]}</span>
                  </label>
                ))}
              </div>
              {errors.deliverySlot && <p className="mt-1.5 text-xs text-red-600">{errors.deliverySlot}</p>}
            </fieldset>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF0E7] text-coral">
                <Banknote className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">Payment on delivery</h2>
                <p className="text-xs text-ink-soft">No online payment needed today. Choose how you want to pay.</p>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {[
                { value: 'upi', title: 'UPI on delivery', text: 'Pay by any UPI app when the team arrives.', icon: QrCode },
                { value: 'cash', title: 'Cash on delivery', text: 'Keep the exact amount ready in cash.', icon: Banknote },
              ].map((option) => (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-all ${
                    form.paymentMethod === option.value
                      ? 'border-coral bg-[#FFF3EC] shadow-card'
                      : 'border-[#EBDAD0] bg-white hover:border-coral/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={option.value}
                    checked={form.paymentMethod === option.value}
                    onChange={(event) => setField('paymentMethod', event.target.value)}
                    className="sr-only"
                  />
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${form.paymentMethod === option.value ? 'bg-coral text-white' : 'bg-[#FFF0E7] text-coral'}`}>
                    <option.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-ink">{option.title}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-ink-soft">{option.text}</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-ink-light">
              Your deposit and monthly rent will be recorded against this rental. Each month’s rent is due on the same date you receive delivery.
            </p>
          </section>
        </div>

        <aside className="card p-5 sm:p-6 lg:sticky lg:top-28">
          <h2 className="font-display text-2xl font-semibold text-ink">Your plan</h2>
          <p className="mt-1 text-xs text-ink-soft">{itemCount} {itemCount === 1 ? 'item' : 'items'} · {tenureMonths}-month tenure</p>

          <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
            {items.map((item) => (
              <li key={item._id} className="flex items-center gap-3">
                <img
                  src={item.image || '/images/placeholder.svg'}
                  alt=""
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = '/images/placeholder.svg';
                  }}
                  className="h-12 w-12 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-ink">{item.name}</p>
                  <p className="text-[11px] text-ink-soft">Qty {item.qty} · {formatINR(item.monthlyRent)}/mo</p>
                </div>
                <span className="text-xs font-semibold text-ink">{formatINR(item.monthlyRent * item.qty)}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-5 space-y-2.5 border-t border-dashed border-[#EBDAD0] pt-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Monthly rent</dt>
              <dd className="font-medium text-ink">{formatINR(monthlyTotal)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Security deposit</dt>
              <dd className="font-medium text-ink">{formatINR(depositTotal)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#FFF3EC] px-4 py-3">
              <dt className="font-semibold text-ink">Pay on delivery</dt>
              <dd className="font-display text-2xl font-semibold text-coral">{formatINR(dueToday)}</dd>
            </div>
            <div className="flex justify-between gap-4 text-xs">
              <dt className="text-ink-soft">Contract value ({tenureMonths} months)</dt>
              <dd className="font-medium text-ink-soft">{formatINR(contractTotal)}</dd>
            </div>
          </dl>

          <button type="submit" disabled={submitting || citiesLoading} className="btn-primary mt-5 w-full">
            {submitting ? <InlineLoader label="Placing your rental..." /> : 'Place rental request'}
          </button>
          <div className="mt-3 flex items-start justify-center gap-2 text-[11px] text-ink-light">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-coral" aria-hidden="true" />
            <p>Your deposit is refundable after pickup. Stock is reserved only when the order is placed.</p>
          </div>
          <Link to="/cart" className="mt-3 block text-center text-xs font-medium text-coral hover:text-coral-dark">
            Edit cart
          </Link>
        </aside>
      </form>
    </div>
  );
}
