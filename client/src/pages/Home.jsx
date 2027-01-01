import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BedDouble,
  CalendarCheck,
  Check,
  PackageCheck,
  Refrigerator,
  ShieldCheck,
  Sofa,
  Sparkles,
  Table2,
  Truck,
  Tv,
  WashingMachine,
  Wrench,
} from 'lucide-react';
import api, { getErrorMessage } from '../lib/api.js';
import ProductCard from '../components/ProductCard.jsx';
import { EmptyState, ErrorState, ProductCardSkeleton } from '../components/StateBlocks.jsx';

const TYPE_LINKS = [
  { label: 'Beds', type: 'bed', icon: BedDouble },
  { label: 'Sofas', type: 'sofa', icon: Sofa },
  { label: 'Tables', type: 'table', icon: Table2 },
  { label: 'Fridges', type: 'fridge', icon: Refrigerator },
  { label: 'Washers', type: 'washing_machine', icon: WashingMachine },
  { label: 'TVs', type: 'tv', icon: Tv },
];

const STEPS = [
  {
    icon: Sparkles,
    title: 'Pick what feels like home',
    text: 'Browse curated furniture and appliances. Choose your pieces, quantity and a rental tenure that suits you.',
  },
  {
    icon: CalendarCheck,
    title: 'Choose your delivery day',
    text: 'Tell us where and when. We deliver, assemble and set everything up in your chosen time slot, free of cost.',
  },
  {
    icon: PackageCheck,
    title: 'Live light, pay monthly',
    text: 'Pay your rent and refundable deposit by cash or UPI on delivery. Extend, request a repair or return whenever you like.',
  },
];

const TRUST_POINTS = [
  { icon: Truck, title: 'Free delivery & setup', text: 'Doorstep delivery, assembly and pickup at no extra cost.' },
  { icon: ShieldCheck, title: 'Refundable deposits', text: 'Your security deposit goes back after a smooth pickup.' },
  { icon: Wrench, title: 'Service built in', text: 'Raise a repair request from your account whenever you need.' },
];

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [productRes, cityRes] = await Promise.all([
        api.get('/products', { params: { featured: 'true', limit: 8, sort: 'featured' } }),
        api.get('/cities'),
      ]);
      setFeatured(productRes.data.items || []);
      setCities(cityRes.data.items || []);
    } catch (err) {
      setError(getErrorMessage(err, 'We could not load the storefront. Please try again.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="overflow-hidden">
      {/* Hero */}
      <section className="relative">
        <div className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-blush/50 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-peach/40 blur-3xl" aria-hidden="true" />

        <div className="container-x relative grid gap-12 pb-16 pt-10 lg:grid-cols-[1.04fr_0.96fr] lg:items-center lg:gap-14 lg:pb-24 lg:pt-16">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#F5DDD0] bg-white/85 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-coral shadow-card">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Furniture & appliance rentals
            </span>

            <h1 className="mt-6 font-display text-[2.7rem] font-semibold leading-[1.05] tracking-tight text-ink sm:text-6xl xl:text-[4.4rem]">
              A beautiful home,
              <span className="block italic text-coral">without the big price tag.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
              Rent beds, sofas, tables, fridges, washing machines and TVs on easy monthly plans. We deliver, set up and look after everything, so you can settle in and live light.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/products?category=furniture" className="btn-primary">
                Explore furniture
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/products?category=appliances" className="btn-secondary">
                Browse appliances
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-ink-soft">
              {['3, 6 or 12 month plans', 'Cash or UPI on delivery', 'Free pickup at return'].map((item) => (
                <span key={item} className="inline-flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-peach/50 text-ink">
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="relative animate-fade-up [animation-delay:120ms]">
            <div className="absolute -left-5 top-10 hidden h-24 w-24 rounded-full border-[10px] border-peach/60 sm:block" aria-hidden="true" />
            <div className="relative mx-auto max-w-[520px]">
              <div className="overflow-hidden rounded-[2.5rem] border-[6px] border-white bg-sand shadow-lift">
                <img
                  src="/images/hero-living.jpg"
                  alt="A warm, softly lit bedroom with a wooden bed and neutral linens"
                  className="h-[420px] w-full object-cover object-center sm:h-[540px]"
                />
              </div>

              <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-white/90 px-3.5 py-2 text-xs font-semibold text-ink shadow-card backdrop-blur sm:left-6 sm:top-6">
                <span className="flex h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                Ready to rent
              </div>

              <div className="absolute -bottom-5 left-3 right-3 flex items-center gap-3 rounded-3xl border border-white bg-white/95 p-3.5 shadow-lift backdrop-blur sm:left-6 sm:right-auto sm:w-[330px] sm:p-4">
                <img
                  src="/images/products/cloud-bed.jpg"
                  alt="Cloud Nine Queen Bed"
                  className="h-16 w-16 shrink-0 rounded-2xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-base font-semibold text-ink">Cloud Nine Queen Bed</p>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    From <span className="font-semibold text-coral">₹1,499</span>/month
                  </p>
                </div>
                <Link
                  to="/products/cloud-nine-queen-bed"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-coral text-white transition-transform hover:scale-105"
                  aria-label="View Cloud Nine Queen Bed"
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="container-x -mt-2 pb-4 lg:mt-2">
        <div className="grid gap-4 rounded-[2rem] border border-white bg-white/75 p-4 shadow-card backdrop-blur sm:grid-cols-3 sm:p-5">
          {TRUST_POINTS.map((point) => (
            <div key={point.title} className="flex items-start gap-3 rounded-2xl p-3 transition-colors hover:bg-[#FFF7F2]">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFF0E7] text-coral">
                <point.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-sans text-sm font-semibold text-ink">{point.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">{point.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="container-x py-16 sm:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="eyebrow">Shop by category</span>
            <h2 className="section-title mt-3 text-balance">Pick your kind of comfort.</h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-ink-soft">
            Start with the big pieces, then add the everyday essentials. Mix furniture and appliances in one monthly plan.
          </p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <Link
            to="/products?category=furniture"
            className="group relative flex min-h-[320px] flex-col justify-end overflow-hidden rounded-[2rem] border-[5px] border-white shadow-soft transition-all duration-500 hover:-translate-y-1 hover:shadow-lift sm:min-h-[390px]"
          >
            <img
              src="/images/category-furniture.jpg"
              alt="A calm living room with a grey sofa, coffee table and soft lighting"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/30 to-transparent" aria-hidden="true" />
            <div className="relative p-6 text-white sm:p-8">
              <span className="inline-flex rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] backdrop-blur">
                Beds · Sofas · Tables
              </span>
              <div className="mt-4 flex items-end justify-between gap-4">
                <div>
                  <h3 className="font-display text-3xl font-semibold text-white sm:text-4xl">Furniture</h3>
                  <p className="mt-1.5 max-w-sm text-sm text-white/80">Make every room feel like yours, without buying it.</p>
                </div>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-coral transition-transform duration-300 group-hover:translate-x-1">
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
            </div>
          </Link>

          <Link
            to="/products?category=appliances"
            className="group relative flex min-h-[320px] flex-col justify-end overflow-hidden rounded-[2rem] border-[5px] border-white shadow-soft transition-all duration-500 hover:-translate-y-1 hover:shadow-lift sm:min-h-[390px]"
          >
            <img
              src="/images/category-appliances.jpg"
              alt="A bright modern kitchen with a stainless steel refrigerator and light wood cabinets"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/30 to-transparent" aria-hidden="true" />
            <div className="relative p-6 text-white sm:p-8">
              <span className="inline-flex rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] backdrop-blur">
                Fridges · Washers · TVs
              </span>
              <div className="mt-4 flex items-end justify-between gap-4">
                <div>
                  <h3 className="font-display text-3xl font-semibold text-white sm:text-4xl">Appliances</h3>
                  <p className="mt-1.5 max-w-sm text-sm text-white/80">Trusted essentials, serviced and ready to plug in.</p>
                </div>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-coral transition-transform duration-300 group-hover:translate-x-1">
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
            </div>
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {TYPE_LINKS.map((item) => (
            <Link
              key={item.type}
              to={`/products?type=${item.type}`}
              className="group flex items-center gap-3 rounded-2xl border border-white bg-white/80 px-4 py-3.5 text-sm font-medium text-ink shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:border-peach hover:text-coral"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0E7] text-coral transition-colors group-hover:bg-coral group-hover:text-white">
                <item.icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              {item.label}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured products */}
      <section className="bg-white/55 py-16 sm:py-20">
        <div className="container-x">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="eyebrow">Most loved pieces</span>
              <h2 className="section-title mt-3 text-balance">Good design, ready to move in.</h2>
            </div>
            <Link to="/products" className="btn-secondary btn-sm w-fit">
              View all pieces
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8">
            {loading ? (
              <ProductCardSkeleton count={8} />
            ) : error ? (
              <ErrorState message={error} onRetry={load} />
            ) : featured.length === 0 ? (
              <EmptyState
                icon={Sofa}
                title="New pieces are on the way"
                description="Our catalog is being refreshed. Check back shortly or browse all products."
                action={<Link to="/products" className="btn-primary">Browse catalog</Link>}
              />
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {featured.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="container-x scroll-mt-24 py-16 sm:py-20">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-[#FFE9DB] via-[#FFF3EA] to-[#FBE3E7] px-5 py-10 sm:px-10 sm:py-14 lg:px-14">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/40 blur-2xl" aria-hidden="true" />
          <div className="relative max-w-2xl">
            <span className="eyebrow">How RentEase works</span>
            <h2 className="section-title mt-3 text-balance">Three simple steps to a home you love.</h2>
            <p className="mt-4 text-sm leading-relaxed text-ink-soft sm:text-base">
              No large down payment. No moving-day furniture stress. Just pick, schedule and settle in.
            </p>
          </div>

          <div className="relative mt-9 grid gap-5 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <div key={step.title} className="rounded-3xl border border-white/80 bg-white/75 p-6 shadow-card backdrop-blur-sm transition-transform duration-300 hover:-translate-y-1">
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-coral text-white shadow-card">
                    <step.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-display text-4xl font-semibold text-coral/20">0{index + 1}</span>
                </div>
                <h3 className="mt-5 font-display text-xl font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing banner */}
      <section className="container-x pb-4">
        <div className="grid overflow-hidden rounded-[2.5rem] border-[5px] border-white bg-white shadow-soft lg:grid-cols-[1.05fr_0.95fr]">
          <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-12">
            <span className="eyebrow">Rent smart. Live light.</span>
            <h2 className="section-title mt-3 text-balance">Your next place deserves a soft landing.</h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink-soft sm:text-base">
              Furnish a whole room or just fill the gaps. Flexible plans, caring service and a team that shows up when it says it will.
            </p>
            {cities.length > 0 && (
              <div className="mt-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-light">Currently serving</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {cities.map((city) => (
                    <span key={city._id} className="rounded-full border border-[#F2DED2] bg-[#FFF7F2] px-3 py-1.5 text-xs font-medium text-ink-soft">
                      {city.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/products" className="btn-primary">
                Start renting
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/register" className="btn-secondary">
                Create an account
              </Link>
            </div>
          </div>
          <div className="relative min-h-[260px] lg:min-h-[420px]">
            <img
              src="/images/category-furniture.jpg"
              alt="A cosy, sunlit living room furnished with a sofa and coffee table"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent" aria-hidden="true" />
          </div>
        </div>
      </section>
    </div>
  );
}
