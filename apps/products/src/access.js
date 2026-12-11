// The Products team's view of the session and of current prices, as React hooks.
// The session comes from the auth contract (permissions only, never a token);
// prices come from the shop API, which is the source of truth.
import { useEffect, useSyncExternalStore } from 'react';
import { apiFetch, currentSession, getSession, onAuthChange } from '@shop/contracts';

export function useSession() {
  useEffect(() => void getSession(), []);
  return useSyncExternalStore(onAuthChange, currentSession);
}

let pricing = { prices: {}, memberDiscount: 0 };
const listeners = new Set();
let loading = null;

export function refreshPrices() {
  loading = apiFetch('/api/prices')
    .then((data) => {
      pricing = { prices: data.prices || {}, memberDiscount: Number(data.memberDiscount) || 0 };
      listeners.forEach((l) => l());
    })
    .catch(() => {}); // standalone (no API on :3001): keep the catalog's own prices
  return loading;
}

export function usePricing() {
  useEffect(() => {
    if (!loading) refreshPrices();
  }, []);
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => pricing
  );
}

// Demo only: ?forceStaffUi=1 shows the staff controls to anyone, exactly as if someone had
// un-hidden them in DevTools. The API still refuses: hiding a button is UX, not security.
export const FORCE_STAFF_UI = new URLSearchParams(location.search).has('forceStaffUi');
