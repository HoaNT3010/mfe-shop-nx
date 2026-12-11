// The contracts between MFEs: the ONLY domain code the teams share (Products and Cart,
// plus the shell, which forwards the Deals iframe's messages onto it).
// Changing this file affects all of them, and `nx affected` shows exactly that.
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

// The URL contract: shared query params (category, q, sort, store), see url-state.js.
export * from './url-state.js';

// The auth contract: session, permissions and auth:changed, see auth.js. No tokens.
export * from './auth.js';
