// The event contract between MFEs: the ONLY code Products and Cart share.
// Changing this file affects both teams, and `nx affected` shows exactly that.
export const CART_ITEM_ADDED = 'cart:item-added';

/** @param {{ sku: string, name: string, price: number, image: string, qty: number }} item */
export function publishCartItemAdded(item) {
  window.dispatchEvent(new CustomEvent(CART_ITEM_ADDED, { detail: item }));
}

/** Subscribe to added items. Returns an unsubscribe function. */
export function onCartItemAdded(handler) {
  const listener = (e) => handler(e.detail);
  window.addEventListener(CART_ITEM_ADDED, listener);
  return () => window.removeEventListener(CART_ITEM_ADDED, listener);
}
