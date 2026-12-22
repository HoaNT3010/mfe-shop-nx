import { useSyncExternalStore } from "react";
import {
  onWishlistToggleRequest,
  onWishlistStateRequest,
  publishWishlistStateChanged,
} from "@shop/contracts";

const KEY = "wishlist:items";

function isWishlistProduct(item) {
  return (
    item &&
    typeof item?.sku === "string" &&
    typeof item?.name === "string" &&
    Number.isFinite(item?.price) &&
    typeof item?.image === "string"
  );
}

let items = [];
try {
  const saved = localStorage.getItem(KEY);
  if (saved) {
    const parsed = JSON.parse(saved);
    if (Array.isArray(parsed)) {
      items = parsed.filter(isWishlistProduct);
    }
  }
} catch (error) {
  console.warn("Could not load the saved wishlist.", error);
}

const listeners = new Set();

function publishCurrentState() {
  publishWishlistStateChanged(items.map((i) => i.sku));
}

const emit = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch (error) {
    console.warn("Could not save the wishlist.", error);
  }

  listeners.forEach((l) => l());
  publishCurrentState();
};

function toggleWishlistItem(product) {
  if (!isWishlistProduct(product)) {
    console.error("Received an invalid product for the wishlist.", product);
    return;
  }
  items = items.some((i) => i.sku === product.sku)
    ? items.filter((i) => i.sku !== product.sku)
    : [...items, product];
  emit();
}

onWishlistToggleRequest(toggleWishlistItem);
onWishlistStateRequest(publishCurrentState);

publishCurrentState();

export function clearWishlist() {
  items = [];
  emit();
}

export function removeWishlistItem(sku) {
  items = items.filter((i) => i?.sku !== sku);
  emit();
}

export function useWishlist() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => items,
  );
}
