import { Link } from 'react-router-dom';
import { Armchair, Check } from 'lucide-react';

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="container-x py-8 sm:py-12">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2.5rem] border-[5px] border-white bg-white shadow-soft lg:grid-cols-[0.92fr_1.08fr]">
        <div className="relative hidden min-h-[620px] overflow-hidden bg-ink lg:block">
          <img
            src="/images/hero-living.jpg"
            alt="A warm, calm bedroom styled with RentEase furniture"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/40 to-ink/10" aria-hidden="true" />
          <div className="relative flex h-full flex-col justify-between p-8 text-white">
            <Link to="/" className="inline-flex w-fit items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-coral text-white">
                <Armchair className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-display text-2xl font-bold">
                Rent<span className="text-peach">Ease</span>
              </span>
            </Link>
            <div>
              <p className="font-display text-4xl font-semibold leading-tight text-white">
                A softer way to <span className="italic text-peach">settle in.</span>
              </p>
              <ul className="mt-6 space-y-3 text-sm text-white/85">
                {['Free delivery and setup', 'Refundable security deposit', 'Extend or return with ease'].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-peach text-ink">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-center p-6 sm:p-10">
          <h1 className="font-display text-4xl font-semibold leading-tight text-ink">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">{subtitle}</p>
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-6 border-t border-[#F5E7DE] pt-5 text-center text-sm text-ink-soft">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
