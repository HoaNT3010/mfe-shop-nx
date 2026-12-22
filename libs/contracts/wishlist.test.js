import test from "node:test";
import assert from "node:assert/strict";
import {
  onWishlistToggleRequest,
  publishWishlistToggleRequest,
  onWishlistStateRequest,
  publishWishlistStateRequest,
  onWishlistStateChanged,
  publishWishlistStateChanged,
} from "./index.js";

globalThis.window = new EventTarget();

test("toggle request delivers the product to subscribers", () => {
  const product = {
    sku: "P1",
    name: "Bread",
    price: 18,
    image: "/bread.png",
  };
  let received;

  const unsubscribe = onWishlistToggleRequest((value) => {
    received = value;
  });

  publishWishlistToggleRequest(product);
  unsubscribe();

  assert.deepEqual(received, product);
});

test("state request notifies subscribers", () => {
  let requestCount = 0;
  const unsubscribe = onWishlistStateRequest(() => {
    requestCount += 1;
  });

  publishWishlistStateRequest();
  unsubscribe();

  assert.equal(requestCount, 1);
});

test('state change delivers the SKU list', () => {
  let received;

  const unsubscribe = onWishlistStateChanged((value) => {
    received = value;
  });

  publishWishlistStateChanged(['P1', 'P2']);
  unsubscribe();

  assert.deepEqual(received, { skus: ['P1', 'P2'] });
});
