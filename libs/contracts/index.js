// The contracts between MFEs: the ONLY domain code the teams share (Products and Cart,
// plus the shell, which forwards the Deals iframe's messages onto it).
// Changing this file affects all of them, and `nx affected` shows exactly that.
export const CART_ITEM_ADDED = "cart:item-added";
export const WISHLIST_TOGGLE_REQUEST = "wishlist:toggle-request";
export const WISHLIST_STATE_REQUEST = "wishlist:state-request";
export const WISHLIST_STATE_CHANGED = "wishlist:state-changed";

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

/**
 * @typedef {{sku: string, name: string, price: number, image: string}} WishlistProduct
 */

/**
 * @param {WishlistProduct} product
 */
export function publishWishlistToggleRequest(product) {
  window.dispatchEvent(
    new CustomEvent(WISHLIST_TOGGLE_REQUEST, { detail: product }),
  );
}

/** @param {(product: WishlistProduct) => void} handler */
export function onWishlistToggleRequest(handler) {
  const listener = (e) => handler(e.detail);
  window.addEventListener(WISHLIST_TOGGLE_REQUEST, listener);
  return () => window.removeEventListener(WISHLIST_TOGGLE_REQUEST, listener);
}

export function publishWishlistStateRequest() {
  window.dispatchEvent(new CustomEvent(WISHLIST_STATE_REQUEST));
}

/**@param {() => void} handler */
export function onWishlistStateRequest(handler) {
  const listener = () => handler();
  window.addEventListener(WISHLIST_STATE_REQUEST, listener);
  return () => window.removeEventListener(WISHLIST_STATE_REQUEST, listener);
}

/** @param {string[]} skus */
export function publishWishlistStateChanged(skus) {
  window.dispatchEvent(
    new CustomEvent(WISHLIST_STATE_CHANGED, { detail: skus }),
  );
}

/** @param {(state: { skus: string[] }) => void} handler */
export function onWishlistStateChanged(handler) {
  const listener = (e) => handler({ skus: e.detail });
  window.addEventListener(WISHLIST_STATE_CHANGED, listener);
  return () => window.removeEventListener(WISHLIST_STATE_CHANGED, listener);
}

// The URL contract: shared query params (category, q, sort, store), see url-state.js.
export * from "./url-state.js";

// The auth contract: session, permissions and auth:changed, see auth.js. No tokens.
export * from "./auth.js";
