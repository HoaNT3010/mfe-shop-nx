// The URL contract: query parameters that several MFEs read, registered in ONE place.
// The URL is state that no MFE owns privately: it survives a reload, can be copied and
// shared, works with back/forward, and is readable on the server (SSI, SSR) as well as
// in the browser. Each param has one owner (the team that writes it); anyone may read it.
//
// The URL is user input: every value is checked against an allowlist or a length limit,
// and anything unknown or invalid is ignored, never rendered.

export const URL_STATE_CHANGED = 'url-state:changed';

export const CATEGORIES = {
  fruits: 'Fruits & veg',
  bakery: 'Bakery',
  dairy: 'Dairy',
  drinks: 'Drinks',
  pantry: 'Pantry',
  'meat-fish': 'Meat & fish',
};

export const SORTS = { 'price-asc': 'Price: low to high', 'price-desc': 'Price: high to low', name: 'Name A–Z' };

export const STORES = { hcmc: 'Ho Chi Minh City', hanoi: 'Hanoi', danang: 'Da Nang' };

/** Every shared param, who writes it, and what is allowed. Add a param here before using it. */
export const URL_PARAMS = {
  category: { owner: 'Explore team (shell filter bar)', values: Object.keys(CATEGORIES) },
  q: { owner: 'Explore team (shell search)', maxLength: 40 },
  sort: { owner: 'Explore team (shell filter bar)', values: Object.keys(SORTS) },
  store: { owner: 'Stores team (SSI stores page)', values: Object.keys(STORES) },
};

/** The valid value of one param, or undefined. */
export function cleanParam(name, raw) {
  const spec = URL_PARAMS[name];
  if (!spec || typeof raw !== 'string') return undefined;
  if (spec.values) return spec.values.includes(raw) ? raw : undefined;
  // Free text: trim, drop control characters and angle brackets, cap the length.
  // eslint-disable-next-line no-control-regex
  const text = raw.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, spec.maxLength);
  return text || undefined;
}

/**
 * The shared state in a URL, as { category?, q?, sort?, store? }: valid values only.
 * Works in the browser (no argument) and on the server (pass URLSearchParams or a query string).
 */
export function readUrlState(search = globalThis.location?.search ?? '') {
  const params = search instanceof URLSearchParams ? search : new URLSearchParams(search);
  const state = {};
  for (const name of Object.keys(URL_PARAMS)) {
    const value = cleanParam(name, params.get(name) ?? undefined);
    if (value !== undefined) state[name] = value;
  }
  return state;
}

/** A URL with the given state merged in (null, '' or invalid values remove the param). */
export function urlWithState(href, patch) {
  const url = new URL(href, globalThis.location?.href ?? 'http://localhost/');
  for (const [name, raw] of Object.entries(patch)) {
    if (!(name in URL_PARAMS)) throw new Error(`Unknown URL param "${name}": register it in URL_PARAMS first`);
    const value = cleanParam(name, raw == null ? undefined : String(raw));
    if (value === undefined) url.searchParams.delete(name);
    else url.searchParams.set(name, value); // URLSearchParams does the encoding
  }
  return url;
}

/**
 * Merge a patch into the current URL without a page load, then tell the other MFEs.
 * Use { replace: true } for state that changes as you type (no history entry per key);
 * the default pushState makes a back-button step.
 */
export function writeUrlState(patch, { replace = false } = {}) {
  const url = urlWithState(location.href, patch);
  if (url.href === location.href) return;
  history[replace ? 'replaceState' : 'pushState'](null, '', url);
  window.dispatchEvent(new CustomEvent(URL_STATE_CHANGED, { detail: readUrlState() }));
}

/** Called with the new state after writeUrlState (any MFE) and after back/forward. Returns an unsubscribe function. */
export function onUrlStateChange(handler) {
  const listener = () => handler(readUrlState());
  window.addEventListener(URL_STATE_CHANGED, listener);
  window.addEventListener('popstate', listener);
  return () => {
    window.removeEventListener(URL_STATE_CHANGED, listener);
    window.removeEventListener('popstate', listener);
  };
}
