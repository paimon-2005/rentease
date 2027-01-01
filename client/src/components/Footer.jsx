import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Armchair, Mail, MapPin, Phone } from 'lucide-react';
import api from '../lib/api.js';

export default function Footer() {
  const [cities, setCities] = useState([]);

  useEffect(() => {
    let active = true;
    api
      .get('/cities')
      .then(({ data }) => {
        if (active) setCities(data.items || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <footer className="mt-20 border-t border-[#F5E5DB] bg-white/65">
      <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-coral text-white">
              <Armchair className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-2xl font-bold text-ink">
              Rent<span className="text-coral">Ease</span>
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-soft">
            Beautiful furniture and trusted appliances on flexible monthly plans. Move in light, live well, and change things up whenever life does.
          </p>
          <div className="mt-5 flex items-center gap-2 text-xs font-medium text-ink-soft">
            <MapPin className="h-4 w-4 text-coral" aria-hidden="true" />
            Serving {cities.length ? cities.map((city) => city.name).join(' · ') : 'Pune · Mumbai · Bengaluru · Hyderabad · Delhi · Chennai'}
          </div>
        </div>

        <div className="lg:col-span-2">
          <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-ink">Explore</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-soft">
            <li><Link to="/" className="hover:text-coral">Home</Link></li>
            <li><Link to="/products?category=furniture" className="hover:text-coral">Rent furniture</Link></li>
            <li><Link to="/products?category=appliances" className="hover:text-coral">Rent appliances</Link></li>
            <li><Link to="/cart" className="hover:text-coral">Your cart</Link></li>
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-ink">Your account</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-soft">
            <li><Link to="/account/rentals" className="hover:text-coral">My rentals</Link></li>
            <li><Link to="/account/maintenance" className="hover:text-coral">Maintenance requests</Link></li>
            <li><Link to="/account/support" className="hover:text-coral">Help & disputes</Link></li>
            <li><Link to="/login" className="hover:text-coral">Sign in</Link></li>
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-ink">Talk to us</h3>
          <ul className="mt-4 space-y-3 text-sm text-ink-soft">
            <li className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
              <span>+91 90000 00000<br /><span className="text-xs text-ink-light">Mon–Sat, 9 AM – 8 PM</span></span>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
              <a href="mailto:hello@rentease.in" className="hover:text-coral">hello@rentease.in</a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#F5E5DB]">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-5 text-center text-xs text-ink-light sm:flex-row sm:text-left">
          <p>© {new Date().getFullYear()} RentEase. Made for flexible living.</p>
          <p>Cash & UPI on delivery. Secure deposits, refundable after pickup.</p>
        </div>
      </div>
    </footer>
  );
}
