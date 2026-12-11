// The shop's API, owned by the Checkout and Products teams (in a real system, one service
// per team). It is where authorization really happens: every endpoint checks the session
// and the permission itself, whatever the UI showed or hid.
//
// It never sees a token either: it forwards the caller's session cookie to the auth
// service (/auth/me, like OAuth token introspection) and gets the user and permissions back.
//
// Served on the shop's own origin by the web zone: http://localhost:4000/api/*
//   GET  /api/prices          public: current prices (staff edits included)
//   GET  /api/orders          orders:read    your own orders only
//   GET  /api/orders/:id      orders:read    404 unless it is yours
//   POST /api/orders          orders:create  check out; priced HERE, never from the browser
//   PUT  /api/prices/:sku     prices:write   staff only
//   GET  /api/reports/sales   reports:read   staff only
import { createServer } from 'node:http';
import { randomInt } from 'node:crypto';
import { CSRF_HEADER, PERMISSIONS } from '@shop/contracts';

const PORT = 3008;
const HOST = '127.0.0.1';
const AUTH_URL = process.env.AUTH_URL || 'http://127.0.0.1:3007';
const ALLOWED_ORIGINS = new Set([process.env.SITE_ORIGIN || 'http://localhost:4000']);
const MEMBER_DISCOUNT = 0.1;

// The source of truth for prices: the Products team's catalog data (the MFE only displays it).
const BASE_PRICES = Object.fromEntries(
  Array.from({ length: 23 }, (_, i) => [`P${i + 1}`, { P2: 50, P3: 12 }[`P${i + 1}`] ?? 18])
);
const prices = { ...BASE_PRICES };

const ORDERS = [
  { id: 'o-1001', userId: 'u-luke', date: '2026-11-28', items: [{ sku: 'P1', name: 'Whole Wheat Sandwich Bread', qty: 2 }], total: 32.4 },
  { id: 'o-1002', userId: 'u-luke', date: '2026-12-05', items: [{ sku: 'P8', name: 'Granny Smith Apples', qty: 1 }], total: 16.2 },
  { id: 'o-2001', userId: 'u-sam', date: '2026-12-01', items: [{ sku: 'P6', name: 'Fresh Salmon', qty: 1 }], total: 16.2 },
];

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 10_000) throw new Error('body too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

/** Ask the auth service who sent this request (by forwarding the session cookie). */
async function whoIs(req) {
  if (!req.headers.cookie) return { user: null, permissions: [] };
  try {
    const res = await fetch(`${AUTH_URL}/auth/me`, { headers: { cookie: req.headers.cookie }, signal: AbortSignal.timeout(1000) });
    return res.ok ? await res.json() : { user: null, permissions: [] };
  } catch {
    return { user: null, permissions: [], unavailable: true };
  }
}

/**
 * The guard every protected endpoint goes through. Returns the session, or answers
 * 401/403/503 itself and returns null.
 */
async function guard(req, res, permission) {
  if (!Object.hasOwn(PERMISSIONS, permission)) throw new Error(`Unregistered permission ${permission}`);
  if (req.method !== 'GET') {
    // CSRF: a write must come from our own page (Origin) AND carry a custom header, which
    // a cross-site form can't send and cross-site fetch() can't send without a CORS
    // preflight that this API never approves.
    if (!ALLOWED_ORIGINS.has(req.headers.origin) || req.headers[CSRF_HEADER] !== '1') {
      json(res, 403, { error: 'csrf check failed' });
      return null;
    }
  }
  const session = await whoIs(req);
  if (session.unavailable) {
    json(res, 503, { error: 'auth service unavailable' }); // fail closed
    return null;
  }
  if (!session.user) {
    json(res, 401, { error: 'sign in required' });
    return null;
  }
  if (!session.permissions.includes(permission)) {
    json(res, 403, { error: `missing permission ${permission}` });
    return null;
  }
  return session;
}

const log = (session, msg) => console.log(`[api] ${session.user.name}: ${msg}`);

createServer(async (req, res) => {
  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch {
    return json(res, 400, { error: 'bad request' });
  }
  const path = url.pathname;
  let m;

  if (req.method === 'GET' && path === '/api/prices') return json(res, 200, { prices, memberDiscount: MEMBER_DISCOUNT });

  if (req.method === 'GET' && path === '/api/orders') {
    const s = await guard(req, res, 'orders:read');
    if (s) json(res, 200, { orders: ORDERS.filter((o) => o.userId === s.user.id).map(({ userId, ...o }) => o) });
    return;
  }

  if (req.method === 'GET' && (m = path.match(/^\/api\/orders\/([\w-]{1,20})$/))) {
    const s = await guard(req, res, 'orders:read');
    if (!s) return;
    const order = ORDERS.find((o) => o.id === m[1]);
    // Someone else's order: 404, as if it didn't exist (don't confirm that the id is real).
    if (!order || order.userId !== s.user.id) return json(res, 404, { error: 'not found' });
    const { userId, ...rest } = order;
    return json(res, 200, rest);
  }

  if (req.method === 'POST' && path === '/api/orders') {
    const s = await guard(req, res, 'orders:create');
    if (!s) return;
    let body;
    try {
      body = await readJson(req);
    } catch {
      return json(res, 400, { error: 'bad body' });
    }
    const items = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
    const lines = items
      .filter((i) => Object.hasOwn(prices, i?.sku) && Number.isInteger(i.qty) && i.qty > 0 && i.qty <= 99)
      .map((i) => ({ sku: i.sku, name: String(i.name ?? i.sku).slice(0, 80), qty: i.qty }));
    if (!lines.length) return json(res, 400, { error: 'no valid items' });
    // Priced on the server: the browser's prices are ignored. Member discount only with the permission.
    const factor = s.permissions.includes('prices:member') ? 1 - MEMBER_DISCOUNT : 1;
    const total = Math.round(lines.reduce((sum, l) => sum + prices[l.sku] * factor * l.qty, 0) * 100) / 100;
    const order = { id: `o-${randomInt(3000, 9999)}`, userId: s.user.id, date: new Date().toISOString().slice(0, 10), items: lines, total };
    ORDERS.push(order);
    log(s, `order ${order.id} $${total}`);
    const { userId, ...rest } = order;
    return json(res, 201, rest);
  }

  if (req.method === 'PUT' && (m = path.match(/^\/api\/prices\/(P\d{1,2})$/))) {
    const s = await guard(req, res, 'prices:write');
    if (!s) return;
    if (!Object.hasOwn(prices, m[1])) return json(res, 404, { error: 'unknown product' });
    let body;
    try {
      body = await readJson(req);
    } catch {
      return json(res, 400, { error: 'bad body' });
    }
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0.5 || price > 999) return json(res, 400, { error: 'price must be 0.50–999' });
    prices[m[1]] = Math.round(price * 100) / 100;
    log(s, `price ${m[1]} -> ${prices[m[1]]}`);
    return json(res, 200, { sku: m[1], price: prices[m[1]] });
  }

  if (req.method === 'GET' && path === '/api/reports/sales') {
    const s = await guard(req, res, 'reports:read');
    if (s) json(res, 200, { orders: ORDERS.length, revenue: Math.round(ORDERS.reduce((n, o) => n + o.total, 0) * 100) / 100 });
    return;
  }

  json(res, 404, { error: 'not found' });
}).listen(PORT, HOST, () => console.log(`Shop API ready on http://localhost:${PORT} (use it through http://localhost:4000/api)`));
