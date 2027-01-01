import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Armchair,
  CalendarClock,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessagesSquare,
  Package,
  ShieldAlert,
  Store,
  Undo2,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { ROLE_LABELS, initials } from '../../lib/format.js';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Catalog',
    items: [
      { to: '/admin/products', label: 'Products', icon: Package },
      { to: '/admin/cities', label: 'Service cities', icon: MapPin },
    ],
  },
  {
    label: 'Rentals',
    items: [
      { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
      { to: '/admin/schedules', label: 'Schedules', icon: CalendarClock },
      { to: '/admin/returns', label: 'Returns', icon: Undo2 },
      { to: '/admin/payments', label: 'Payments', icon: Wallet },
    ],
  },
  {
    label: 'Customers',
    items: [
      { to: '/admin/users', label: 'Users', icon: Users },
      { to: '/admin/maintenance', label: 'Maintenance', icon: Wrench },
      { to: '/admin/claims', label: 'Damage claims', icon: ShieldAlert },
      { to: '/admin/disputes', label: 'Disputes', icon: MessagesSquare },
    ],
  },
];

const PAGE_TITLES = Object.fromEntries(
  NAV_GROUPS.flatMap((group) => group.items.map((item) => [item.to, item.label]))
);

function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast('Signed out of the admin console.', 'info');
    navigate('/');
  };

  return (
    <div className="flex h-full flex-col">
      <Link to="/admin" onClick={onNavigate} className="flex items-center gap-2.5 px-5 py-5">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-coral text-white shadow-card">
          <Armchair className="h-5 w-5" aria-hidden="true" />
        </span>
        <span>
          <span className="block font-display text-2xl font-bold leading-none text-ink">
            Rent<span className="text-coral">Ease</span>
          </span>
          <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-light">Admin / Vendor</span>
        </span>
      </Link>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4" aria-label="Admin navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-light">{group.label}</p>
            <div className="space-y-1">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                      isActive ? 'bg-coral text-white shadow-card' : 'text-ink-soft hover:bg-[#FFF3EC] hover:text-coral'
                    }`
                  }
                >
                  <item.icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                  {item.label}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-[#F3E3D9] p-4">
        <div className="flex items-center gap-3 rounded-2xl bg-[#FFF7F2] p-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-peach/70 text-xs font-bold text-ink">
            {initials(user?.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-ink">{user?.name}</p>
            <p className="truncate text-[10px] text-ink-soft">{ROLE_LABELS[user?.role] || user?.role}</p>
          </div>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <Link to="/" className="btn-secondary btn-sm w-full px-2">
            <Store className="h-3.5 w-3.5" aria-hidden="true" /> Store
          </Link>
          <button type="button" onClick={handleLogout} className="btn-danger btn-sm w-full px-2">
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  const title = PAGE_TITLES[location.pathname] || 'Admin console';

  return (
    <div className="min-h-screen bg-cream">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-[#F3E3D9] bg-white/90 backdrop-blur-xl lg:block">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close admin menu" className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[290px] max-w-[86vw] bg-white shadow-lift animate-fade-in">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-5 rounded-full border border-[#EBDAD0] p-2 text-ink-soft"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-white/70 bg-cream/90 backdrop-blur-xl">
          <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#EBDAD0] bg-white text-ink lg:hidden"
                aria-label="Open admin menu"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-coral">RentEase console</p>
                <h1 className="truncate font-display text-2xl font-semibold leading-tight text-ink">{title}</h1>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <Link to="/" className="btn-secondary btn-sm hidden sm:inline-flex">
                <Store className="h-3.5 w-3.5" aria-hidden="true" /> View store
              </Link>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-peach/70 text-xs font-bold text-ink" title={user?.name}>
                {initials(user?.name)}
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
