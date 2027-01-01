import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Armchair,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  ShoppingBag,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { initials } from '../lib/format.js';

const MAIN_LINKS = [
  { label: 'Furniture', to: '/products?category=furniture' },
  { label: 'Appliances', to: '/products?category=appliances' },
  { label: 'How it works', to: '/#how-it-works' },
];

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount } = useCart();
  const { toast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [menuOpen]);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    setMobileOpen(false);
    toast('You have been signed out.', 'info');
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/70 bg-cream/90 backdrop-blur-xl">
      <div className="container-x flex h-20 items-center justify-between gap-3">
        <Link to="/" className="group flex items-center gap-2.5" aria-label="RentEase home">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-coral text-white shadow-card transition-transform duration-300 group-hover:-rotate-3">
            <Armchair className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-display text-2xl font-bold leading-none tracking-tight text-ink">
            Rent<span className="text-coral">Ease</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {MAIN_LINKS.map((link) => (
            <Link key={link.label} to={link.to} className="rounded-full px-4 py-2 text-sm font-medium text-ink-soft transition-colors hover:bg-white hover:text-coral">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <Link
            to="/cart"
            className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#EBDAD0] bg-white text-ink transition-all hover:border-coral/40 hover:text-coral"
            aria-label={`Cart with ${itemCount} item${itemCount === 1 ? '' : 's'}`}
          >
            <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
            {itemCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-coral px-1 text-[10px] font-bold text-white shadow">
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            )}
          </Link>

          {isAuthenticated ? (
            <div className="relative hidden lg:block" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((value) => !value)}
                className="flex items-center gap-2 rounded-full border border-[#EBDAD0] bg-white py-1.5 pl-1.5 pr-3 text-sm font-medium text-ink transition-colors hover:border-coral/40"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-peach/70 text-xs font-bold text-ink">
                  {initials(user?.name)}
                </span>
                <span className="max-w-[110px] truncate">{user?.name?.split(' ')[0] || 'Account'}</span>
                <ChevronDown className={`h-4 w-4 text-ink-light transition-transform ${menuOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-[calc(100%+10px)] w-64 animate-fade-up overflow-hidden rounded-3xl border border-white bg-white p-2 shadow-lift" role="menu">
                  <div className="px-3 py-2">
                    <p className="truncate text-sm font-semibold text-ink">{user?.name}</p>
                    <p className="truncate text-xs text-ink-soft">{user?.email}</p>
                  </div>
                  <div className="my-1 h-px bg-[#F5E7DE]" />
                  {isAdmin && (
                    <Link to="/admin" className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-sm font-medium text-coral hover:bg-[#FFF4EF]" role="menuitem">
                      <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> Admin dashboard
                    </Link>
                  )}
                  <Link to="/account/rentals" className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-sm text-ink-soft hover:bg-[#FFF7F2] hover:text-coral" role="menuitem">
                    <ClipboardList className="h-4 w-4" aria-hidden="true" /> My rentals
                  </Link>
                  <Link to="/account/maintenance" className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-sm text-ink-soft hover:bg-[#FFF7F2] hover:text-coral" role="menuitem">
                    <Wrench className="h-4 w-4" aria-hidden="true" /> Maintenance
                  </Link>
                  <Link to="/account/support" className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-sm text-ink-soft hover:bg-[#FFF7F2] hover:text-coral" role="menuitem">
                    <User className="h-4 w-4" aria-hidden="true" /> Help & disputes
                  </Link>
                  <div className="my-1 h-px bg-[#F5E7DE]" />
                  <button type="button" onClick={handleLogout} className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left text-sm text-ink-soft hover:bg-red-50 hover:text-red-700" role="menuitem">
                    <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2 lg:flex">
              <Link to="/login" className="btn-ghost">
                Sign in
              </Link>
              <Link to="/register" className="btn-primary btn-sm px-5">
                Get started
              </Link>
            </div>
          )}

          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#EBDAD0] bg-white text-ink lg:hidden"
            onClick={() => setMobileOpen((value) => !value)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="fixed inset-x-0 bottom-0 top-20 z-40 overflow-y-auto border-t border-white/80 bg-cream/98 px-4 pb-8 pt-5 backdrop-blur-xl lg:hidden">
          <div className="mx-auto max-w-lg space-y-5">
            {isAuthenticated && (
              <div className="flex items-center gap-3 rounded-3xl border border-white bg-white p-4 shadow-card">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-peach/70 text-sm font-bold text-ink">
                  {initials(user?.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">Hi, {user?.name?.split(' ')[0]}</p>
                  <p className="truncate text-xs text-ink-soft">{user?.email}</p>
                </div>
              </div>
            )}

            <nav className="card overflow-hidden p-2" aria-label="Mobile navigation">
              {MAIN_LINKS.map((link) => (
                <Link key={link.label} to={link.to} className="flex items-center justify-between rounded-2xl px-4 py-3.5 text-sm font-medium text-ink transition-colors hover:bg-[#FFF4EF] hover:text-coral">
                  {link.label}
                </Link>
              ))}
            </nav>

            {isAuthenticated ? (
              <nav className="card overflow-hidden p-2" aria-label="Account navigation">
                {isAdmin && (
                  <Link to="/admin" className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-medium text-coral hover:bg-[#FFF4EF]">
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> Admin dashboard
                  </Link>
                )}
                <Link to="/account/rentals" className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm text-ink hover:bg-[#FFF4EF] hover:text-coral">
                  <ClipboardList className="h-4 w-4" aria-hidden="true" /> My rentals
                </Link>
                <Link to="/account/maintenance" className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm text-ink hover:bg-[#FFF4EF] hover:text-coral">
                  <Wrench className="h-4 w-4" aria-hidden="true" /> Maintenance
                </Link>
                <Link to="/account/support" className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm text-ink hover:bg-[#FFF4EF] hover:text-coral">
                  <User className="h-4 w-4" aria-hidden="true" /> Help & disputes
                </Link>
              </nav>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link to="/login" className="btn-secondary w-full">
                  Sign in
                </Link>
                <Link to="/register" className="btn-primary w-full">
                  Get started
                </Link>
              </div>
            )}

            <Link to="/cart" className="btn-secondary w-full">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              View cart {itemCount > 0 ? `(${itemCount})` : ''}
            </Link>

            {isAuthenticated && (
              <button type="button" onClick={handleLogout} className="btn-danger w-full">
                <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
