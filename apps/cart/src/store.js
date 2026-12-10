// The Cart team's state. CartBadge and CartDrawer come from the same remote,
// so they share this module, while no other team can touch it directly.
// Other MFEs talk to the cart only through the 'cart:item-added' event,
// defined once in the shared contract (libs/contracts).
import { useSyncExternalStore } from 'react';
import { onCartItemAdded } from '@shop/contracts';

let items = [];
const listeners = new Set();

const emit = () => listeners.forEach((l) => l());

onCartItemAdded(({ sku, name, price, image, qty = 1 }) => {
  const existing = items.find((i) => i.sku === sku);
  items = existing
    ? items.map((i) => (i.sku === sku ? { ...i, qty: i.qty + qty } : i))
    : [...items, { sku, name, price, image, qty }];
  emit();
});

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
