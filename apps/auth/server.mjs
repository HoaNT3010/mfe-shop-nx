// Auth service and BFF session, owned by the Platform team. A mock identity provider with
// demo users, standing in for a real one (OIDC: Keycloak, Auth0, Entra ID...): the shape
// of the flow is the same, only the "who are you" step is a button instead of a password.
//
// - Sign-in happens HERE, once, for every MFE (the central login page).
// - The session is an opaque random id in an HttpOnly cookie; the session itself stays on
//   the server. No token ever reaches the browser's JavaScript.
// - Roles are mapped to permissions here, and only here.
// - /auth/me tells MFEs (and other backends, which forward the cookie) who is signed in
//   and what they may do. It returns a name, an id and permissions: never a token.
//
// Served on the shop's own origin by the web zone: http://localhost:4000/auth/*
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { PERMISSIONS } from '@shop/contracts';

const PORT = 3007;
const HOST = '127.0.0.1';
const SITE = process.env.SITE_ORIGIN || 'http://localhost:4000';
// Pages allowed to POST sign-in and sign-out: the shop, plus the presenter portal (demo tool:
// its A key signs in inside its frame). In production: the shop's origin only.
const ALLOWED_ORIGINS = new Set([SITE, ...(process.env.AUTH_EXTRA_ORIGINS ?? 'http://localhost:4400').split(',').filter(Boolean)]);
const SESSION_TTL_S = 8 * 60 * 60;
const COOKIE = 'sid';

const USERS = {
  customer: { id: 'u-luke', name: 'Luke', roles: ['customer'], title: 'Customer' },
  staff: { id: 'u-sam', name: 'Sam', roles: ['customer', 'staff'], title: 'Staff (Promotions)' },
};

// The ONLY place that knows what a role means. MFEs and APIs only see permissions.
const ROLE_PERMISSIONS = {
  customer: ['orders:read', 'orders:create', 'prices:member'],
  staff: ['prices:write', 'reports:read'],
};
for (const p of Object.values(ROLE_PERMISSIONS).flat()) {
  if (!Object.hasOwn(PERMISSIONS, p)) throw new Error(`Permission "${p}" is not registered in @shop/contracts`);
}
const permissionsOf = (user) => [...new Set(user.roles.flatMap((r) => ROLE_PERMISSIONS[r] ?? []))];

/** sid -> { userKey, expires } : the server-side session store (in memory for the demo). */
const sessions = new Map();

function readCookie(req, name) {
  for (const part of (req.headers.cookie || '').split(/;\s*/)) {
    const at = part.indexOf('=');
    if (at > 0 && part.slice(0, at) === name) return part.slice(at + 1);
  }
  return null;
}

function currentSession(req) {
  const sid = readCookie(req, COOKIE);
  const session = sid && sessions.get(sid);
  if (!session) return null;
  if (session.expires < Date.now()) {
    sessions.delete(sid);
    return null;
  }
  return { sid, ...session };
}

const sessionCookie = (sid, maxAge) =>
  // HttpOnly: no JavaScript can read it. SameSite=Lax: not sent on cross-site POSTs.
  // Add "Secure" in production (HTTPS only).
  `${COOKIE}=${sid}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}`;

/** returnTo must be a path on this site: "/x?y". Anything else (https://evil.example, //evil, /\evil) becomes "/". */
export function safeReturnTo(raw) {
  if (typeof raw !== 'string' || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\') || raw.length > 500) return '/';
  try {
    const url = new URL(raw, SITE);
    return url.origin === new URL(SITE).origin ? url.pathname + url.search + url.hash : '/';
  } catch {
    return '/';
  }
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function json(res, status, body, extra = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 10_000) throw new Error('body too large');
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  const type = req.headers['content-type'] || '';
  if (type.startsWith('application/json')) return JSON.parse(text || '{}');
  if (type.startsWith('application/x-www-form-urlencoded')) return Object.fromEntries(new URLSearchParams(text));
  return {};
}

function loginPage(returnTo, who) {
  const button = (key) => `
    <form method="post" action="/auth/login">
      <input type="hidden" name="user" value="${key}">
      <input type="hidden" name="returnTo" value="${esc(returnTo)}">
      <button type="submit">Continue as <strong>${esc(USERS[key].name)}</strong> <small>${esc(USERS[key].title)} · ${esc(permissionsOf(USERS[key]).join(', '))}</small></button>
    </form>`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sign in - Organic</title>
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #f6f7f2; font: 16px/1.5 Arial, sans-serif; color: #222; }
  main { width: min(460px, 92vw); background: #fff; border: 1px solid #e5e5e5; border-radius: 14px; padding: 28px; box-shadow: 0 10px 30px rgba(0,0,0,.06); }
  h1 { margin: 0 0 4px; font-size: 24px; } p { margin: 0 0 18px; color: #666; font-size: 14px; }
  form { margin: 0 0 10px; } button { width: 100%; text-align: left; padding: 12px 14px; border: 1px solid #6BB252; border-radius: 10px; background: #fff; cursor: pointer; font: inherit; }
  button:hover { background: #f1f8ee; } small { display: block; color: #777; font-size: 12px; }
  .who { padding: 10px 14px; background: #f1f8ee; border-radius: 10px; margin-bottom: 14px; font-size: 14px; }
  a { color: #4e8f39; } footer { margin-top: 16px; font-size: 12px; color: #888; }
</style></head><body><main>
  <h1>Sign in to Organic</h1>
  <p>One sign-in for the whole shop: every micro frontend shares this session. Demo identity provider: pick a user.</p>
  ${who ? `<div class="who">Signed in as <strong>${esc(who.name)}</strong>. Pick another user to switch.</div>` : ''}
  ${button('customer')}
  ${button('staff')}
  <a href="${esc(returnTo)}">Continue as a guest</a>
  <footer>Platform team · auth service :3007, served at /auth on the shop's domain. The session is an HttpOnly cookie: no token reaches the page.</footer>
</main></body></html>`;
}

createServer(async (req, res) => {
  let url;
  try {
    url = new URL(req.url, SITE);
  } catch {
    return json(res, 400, { error: 'bad request' });
  }
  const me = currentSession(req);
  const user = me && USERS[me.userKey];

  // Who am I? For MFEs (through the shop's origin) and for other backends (they forward the cookie).
  if (req.method === 'GET' && url.pathname === '/auth/me') {
    return json(res, 200, user ? { user: { id: user.id, name: user.name }, permissions: permissionsOf(user) } : { user: null, permissions: [] });
  }

  if (req.method === 'GET' && url.pathname === '/auth/login') {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors http://localhost:4000 http://localhost:4400",
    });
    return res.end(loginPage(safeReturnTo(url.searchParams.get('returnTo')), user));
  }

  if (req.method === 'POST' && (url.pathname === '/auth/login' || url.pathname === '/auth/logout')) {
    // CSRF: these change who you are, so only our own pages may call them. Browsers always
    // send Origin on a POST; a missing or foreign one is refused. (SameSite=Lax helps too.)
    if (!ALLOWED_ORIGINS.has(req.headers.origin)) return json(res, 403, { error: 'origin not allowed' });
    let body;
    try {
      body = await readBody(req);
    } catch {
      return json(res, 400, { error: 'bad body' });
    }
    const isForm = (req.headers['content-type'] || '').startsWith('application/x-www-form-urlencoded');
    const returnTo = safeReturnTo(body.returnTo);
    const done = (cookie) =>
      isForm
        ? (res.writeHead(303, { Location: returnTo, 'Set-Cookie': cookie, 'Cache-Control': 'no-store' }), res.end())
        : json(res, 200, { ok: true }, { 'Set-Cookie': cookie });

    if (me) sessions.delete(me.sid); // a new session id on every sign-in/out (no session fixation)

    if (url.pathname === '/auth/logout') {
      console.log(`[auth] sign-out ${user?.name ?? '(no session)'}`);
      return done(sessionCookie('', 0));
    }
    if (!Object.hasOwn(USERS, body.user)) return json(res, 400, { error: 'unknown user' });
    const sid = randomBytes(32).toString('base64url');
    sessions.set(sid, { userKey: body.user, expires: Date.now() + SESSION_TTL_S * 1000 });
    console.log(`[auth] sign-in ${USERS[body.user].name}`);
    return done(sessionCookie(sid, SESSION_TTL_S));
  }

  json(res, 404, { error: 'not found' });
}).listen(PORT, HOST, () => console.log(`Auth service ready on http://localhost:${PORT} (use it through http://localhost:4000/auth/login)`));
