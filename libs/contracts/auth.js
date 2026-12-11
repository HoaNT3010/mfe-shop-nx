// The auth contract: what an MFE may know about the signed-in user, and how it hears
// about sign-in and sign-out. It never sees a token: the session lives in an HttpOnly
// cookie that only the servers can read (apps/auth issues it, the APIs check it).
//
// MFEs ask "may this user do X?" with can('prices:write'), never "is this user staff?".
// Roles are mapped to permissions in ONE place, on the server (apps/auth). And whatever
// an MFE shows or hides is only UX: every API checks the permission again.

export const AUTH_CHANGED = 'auth:changed';

/** Every permission, registered here before any server or MFE uses it. */
export const PERMISSIONS = {
  'orders:read': 'See your own orders',
  'orders:create': 'Check out',
  'prices:member': 'See and pay member prices',
  'prices:write': 'Change product and deal prices (staff)',
  'reports:read': 'Read the sales report (staff)',
};

/** State-changing API calls send this header: a cross-site form or a simple request can't. */
export const CSRF_HEADER = 'x-shop-csrf';

export const GUEST = Object.freeze({ user: null, permissions: [] });

let session = GUEST;
let pending = null;

function setSession(next) {
  const changed = JSON.stringify(next) !== JSON.stringify(session);
  session = next;
  if (changed) window.dispatchEvent(new CustomEvent(AUTH_CHANGED, { detail: next }));
}

/** The last known session (GUEST until getSession() has answered). */
export const currentSession = () => session;

/**
 * Who is signed in, from /auth/me on the shop's own origin (the cookie goes along by itself).
 * Cached: call with { refresh: true } after a sign-in or sign-out.
 */
export function getSession({ refresh = false } = {}) {
  if (!pending || refresh) {
    pending = fetch('/auth/me', { credentials: 'same-origin', headers: { accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : GUEST))
      .then((me) => ({
        user: me.user ? { id: String(me.user.id), name: String(me.user.name) } : null,
        // Only registered permissions count: an unknown string from anywhere is ignored.
        permissions: (me.permissions || []).filter((p) => Object.hasOwn(PERMISSIONS, p)),
      }))
      .catch(() => GUEST) // no auth service (e.g. a remote running standalone): a guest
      .then((s) => (setSession(s), s));
  }
  return pending;
}

/** May the user do this? For showing or hiding UI only: the API decides for real. */
export function can(permission, s = session) {
  if (!Object.hasOwn(PERMISSIONS, permission)) throw new Error(`Unknown permission "${permission}"`);
  return s.permissions.includes(permission);
}

/** Called with the new session after a sign-in or sign-out anywhere on the page. Returns an unsubscribe function. */
export function onAuthChange(handler) {
  const listener = (e) => {
    session = e.detail; // keep every copy of this module (one per MFE bundle) in step
    pending = Promise.resolve(e.detail);
    handler(e.detail);
  };
  window.addEventListener(AUTH_CHANGED, listener);
  return () => window.removeEventListener(AUTH_CHANGED, listener);
}

/** The central sign-in page, coming back to `returnTo` (a path on this site) afterwards. */
export function loginUrl(returnTo = location.pathname + location.search + location.hash) {
  return `/auth/login?returnTo=${encodeURIComponent(returnTo)}`;
}

async function post(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json', [CSRF_HEADER]: '1' },
    body: JSON.stringify(body ?? {}),
  });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
}

/** Demo identity provider: sign in as one of its demo users ('customer' or 'staff'). */
export async function signInAs(demoUser) {
  await post('/auth/login', { user: demoUser });
  return getSession({ refresh: true });
}

export async function signOut() {
  await post('/auth/logout');
  return getSession({ refresh: true });
}

/** fetch() for the shop's APIs: same origin, cookie included, CSRF header on writes, JSON in and out. */
export async function apiFetch(path, { method = 'GET', body } = {}) {
  const headers = { accept: 'application/json' };
  if (method !== 'GET') Object.assign(headers, { 'content-type': 'application/json', [CSRF_HEADER]: '1' });
  const res = await fetch(path, { method, credentials: 'same-origin', headers, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `HTTP ${res.status}`), { status: res.status });
  return data;
}
