import assert from 'node:assert/strict';
import test from 'node:test';

class MemoryStorage {
  values = new Map();

  getItem(key) {
    return this.values.get(key) ?? null;
  }

  setItem(key, value) {
    this.values.set(key, String(value));
  }
}

const KEY = 'wishlist:items';
const savedProduct = {
  sku: 'P1',
  name: 'Whole Wheat Bread',
  price: 18,
  image: '/bread.png',
};

Object.defineProperty(globalThis, 'window', {
  configurable: true,
  value: new EventTarget(),
});
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: new MemoryStorage(),
});

localStorage.setItem(
  KEY,
  JSON.stringify([
    savedProduct,
    { sku: 42, name: 'Invalid product', price: 10, image: '/invalid.png' },
  ]),
);

const stateChanges = [];
window.addEventListener('wishlist:state-changed', (event) => {
  stateChanges.push(event.detail);
});

const contracts = await import('@shop/contracts');
const store = await import('./store.js');

test('loads valid saved products and publishes their SKUs', () => {
  assert.deepEqual(stateChanges.at(-1), ['P1']);
});

test('toggle adds a product, persists it, and publishes its SKU', () => {
  store.clearWishlist();

  const product = { ...savedProduct, sku: 'P2', name: 'Sharp Cheddar' };
  contracts.publishWishlistToggleRequest(product);

  assert.deepEqual(JSON.parse(localStorage.getItem(KEY)), [product]);
  assert.deepEqual(stateChanges.at(-1), ['P2']);
});

test('toggling an existing product removes and persists the removal', () => {
  store.clearWishlist();
  contracts.publishWishlistToggleRequest(savedProduct);
  contracts.publishWishlistToggleRequest(savedProduct);

  assert.deepEqual(JSON.parse(localStorage.getItem(KEY)), []);
  assert.deepEqual(stateChanges.at(-1), []);
});

test('answers state requests with the current SKU list', () => {
  store.clearWishlist();
  contracts.publishWishlistToggleRequest(savedProduct);
  const previousEventCount = stateChanges.length;

  contracts.publishWishlistStateRequest();

  assert.deepEqual(stateChanges.slice(previousEventCount), [['P1']]);
});

test('removeWishlistItem persists and publishes the removal', () => {
  store.clearWishlist();
  contracts.publishWishlistToggleRequest(savedProduct);

  store.removeWishlistItem('P1');

  assert.deepEqual(JSON.parse(localStorage.getItem(KEY)), []);
  assert.deepEqual(stateChanges.at(-1), []);
});