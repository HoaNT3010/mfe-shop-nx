// The Cart team's state. CartBadge and CartDrawer come from the same remote,
// so they share this module, while no other team can touch it directly.
// Other MFEs talk to the cart only through the 'cart:item-added' event,
// defined once in the shared contract (libs/contracts).
import { useSyncExternalStore } from 'react';
import { onCartItemAdded } from '@shop/contracts';

// Kept in sessionStorage so the cart survives the trip to the sign-in page and back.
// (A cart is not a secret. Tokens never go in web storage: the session is an HttpOnly cookie.)
const KEY = 'cart:items';
let items = [];
try {
  const saved = JSON.parse(sessionStorage.getItem(KEY) || '[]');
  if (Array.isArray(saved)) items = saved.filter((i) => typeof i?.sku === 'string' && Number.isFinite(i?.price) && Number.isInteger(i?.qty));
} catch {
  // ignore a broken entry
}
const listeners = new Set();

const emit = () => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // storage full or blocked: the cart still works for this page
  }
  listeners.forEach((l) => l());
};

onCartItemAdded(({ sku, name, price, image, qty = 1 }) => {
  const existing = items.find((i) => i.sku === sku);
  items = existing
    ? items.map((i) => (i.sku === sku ? { ...i, qty: i.qty + qty } : i))
    : [...items, { sku, name, price, image, qty }];
  emit();
});

export function clearCart() {
  items = [];
  emit();
}

export function removeItem(sku) {
  items = items.filter((i) => i.sku !== sku);
  emit();
}

export function useCart() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => items
  );
}
