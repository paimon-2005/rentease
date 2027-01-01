import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const CART_KEY = 'rentease_cart_v1';
const ALL_TENURES = [3, 6, 12];

function readCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_KEY) || 'null');
    if (!parsed || !Array.isArray(parsed.items)) return { items: [], tenureMonths: 3 };
    const items = parsed.items
      .filter((item) => item && item._id && Number(item.monthlyRent) >= 0)
      .map((item) => ({
        ...item,
        qty: Math.max(1, Math.min(10, Number(item.qty) || 1, Number(item.stock) || 1)),
        tenureOptions: Array.isArray(item.tenureOptions) && item.tenureOptions.length ? item.tenureOptions.map(Number) : ALL_TENURES,
      }));
    return { items, tenureMonths: ALL_TENURES.includes(Number(parsed.tenureMonths)) ? Number(parsed.tenureMonths) : 3 };
  } catch {
    return { items: [], tenureMonths: 3 };
  }
}

function sharedTenures(items) {
  if (!items.length) return ALL_TENURES;
  return ALL_TENURES.filter((months) => items.every((item) => item.tenureOptions.includes(months)));
}

function snapshot(product) {
  return {
    _id: product._id,
    name: product.name,
    slug: product.slug,
    image: product.image,
    monthlyRent: Number(product.monthlyRent),
    securityDeposit: Number(product.securityDeposit),
    stock: Number(product.stock) || 0,
    category: product.category,
    type: product.type,
    tenureOptions: Array.isArray(product.tenureOptions) && product.tenureOptions.length ? product.tenureOptions.map(Number) : ALL_TENURES,
  };
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(readCart);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  const tenureOptions = useMemo(() => sharedTenures(cart.items), [cart.items]);

  // Keep the global tenure valid if an item's options change after a refresh.
  useEffect(() => {
    if (cart.items.length && !tenureOptions.includes(cart.tenureMonths)) {
      setCart((prev) => ({ ...prev, tenureMonths: tenureOptions[0] || 3 }));
    }
  }, [cart.items.length, cart.tenureMonths, tenureOptions]);

  const addItem = useCallback((product, qty = 1, preferredTenure) => {
    let actualTenure = Number(preferredTenure) || 3;
    setCart((prev) => {
      const stock = Number(product.stock) || 0;
      if (stock <= 0) return prev;
      const existing = prev.items.find((item) => item._id === product._id);
      const nextQty = Math.min(10, stock, (existing?.qty || 0) + (Number(qty) || 1));
      const nextItem = { ...snapshot(product), qty: nextQty };
      const items = existing
        ? prev.items.map((item) => (item._id === product._id ? nextItem : item))
        : [...prev.items, nextItem];

      const options = sharedTenures(items);
      const wanted = Number(preferredTenure) || prev.tenureMonths;
      let tenure = prev.tenureMonths;
      if (options.includes(wanted)) tenure = wanted;
      else if (!options.includes(tenure)) tenure = options[0] || 3;
      actualTenure = tenure;
      return { items, tenureMonths: tenure };
    });
    return actualTenure;
  }, []);

  const updateQty = useCallback((id, qty) => {
    setCart((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item._id === id
          ? { ...item, qty: Math.max(1, Math.min(10, Math.max(1, Number(item.stock) || 1), Number(qty) || 1)) }
          : item
      ),
    }));
  }, []);

  const removeItem = useCallback((id) => {
    setCart((prev) => {
      const items = prev.items.filter((item) => item._id !== id);
      const options = sharedTenures(items);
      return { items, tenureMonths: options.includes(prev.tenureMonths) ? prev.tenureMonths : options[0] || 3 };
    });
  }, []);

  const updateTenure = useCallback((months) => {
    setCart((prev) => {
      const options = sharedTenures(prev.items);
      return options.includes(Number(months)) ? { ...prev, tenureMonths: Number(months) } : prev;
    });
  }, []);

  const clearCart = useCallback(() => setCart({ items: [], tenureMonths: 3 }), []);

  const summary = useMemo(() => {
    const itemCount = cart.items.reduce((sum, item) => sum + item.qty, 0);
    const monthlyTotal = cart.items.reduce((sum, item) => sum + item.monthlyRent * item.qty, 0);
    const depositTotal = cart.items.reduce((sum, item) => sum + item.securityDeposit * item.qty, 0);
    const tenureMonths = cart.tenureMonths;
    const contractTotal = monthlyTotal * tenureMonths + depositTotal;
    return { itemCount, monthlyTotal, depositTotal, tenureMonths, contractTotal, dueToday: monthlyTotal + depositTotal };
  }, [cart]);

  const value = useMemo(
    () => ({
      items: cart.items,
      tenureMonths: cart.tenureMonths,
      tenureOptions,
      ...summary,
      addItem,
      updateQty,
      removeItem,
      updateTenure,
      clearCart,
    }),
    [cart, tenureOptions, summary, addItem, updateQty, removeItem, updateTenure, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside CartProvider');
  return context;
}
