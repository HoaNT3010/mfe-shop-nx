// The Promotions team's Deals app. No framework on purpose: an iframe app can
// use any tech at all (plain HTML here, but it could be Angular, Vue, PHP...).
// A tiny dependency-free static server for src/.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = 3003;
const ROOT = fileURLToPath(new URL('./src/', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
};
// Only the shop may embed this page (clickjacking protection, enforced by the browser).
// frame-ancestors checks EVERY ancestor, and the demo portal (:4400) frames the shop
// and Deals itself, so it is allowed too.
const CSP = 'frame-ancestors http://localhost:3000 http://localhost:4000 http://localhost:4400';

// --- The Deals backend: its own small API, with its own authorization ---------------------
// The iframe never gets a token: not through postMessage, not in its URL. The browser sends
// the shop's HttpOnly session cookie to this origin by itself (same site: localhost; in
// production, a cookie on the parent domain .shop.example with deals.shop.example), and this
// server asks the auth service who it belongs to, exactly like the shop API does.
const AUTH_URL = process.env.AUTH_URL || 'http://127.0.0.1:3007';
const SELF_ORIGIN = `http://localhost:${PORT}`;
const dealPrices = { P6: 15, P11: 12, P14: 9, P19: 14 }; // the Promotions team owns deal prices

async function whoIs(req) {
  if (!req.headers.cookie) return { user: null, permissions: [] };
  try {
    const r = await fetch(`${AUTH_URL}/auth/me`, { headers: { cookie: req.headers.cookie }, signal: AbortSignal.timeout(1000) });
    return r.ok ? await r.json() : { user: null, permissions: [] };
  } catch {
    return { user: null, permissions: [], unavailable: true };
  }
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': CSP });
  res.end(JSON.stringify(body));
}

async function api(req, res, pathname) {
  if (req.method === 'GET' && pathname === '/api/me') {
    const s = await whoIs(req);
    return sendJson(res, 200, { name: s.user?.name ?? null, canEditPrices: s.permissions.includes('prices:write') });
  }
  if (req.method === 'GET' && pathname === '/api/prices') return sendJson(res, 200, dealPrices);
  const m = pathname.match(/^\/api\/deals\/(P\d{1,2})\/price$/);
  if (req.method === 'PUT' && m) {
    // CSRF: only this app's own page, with the custom header.
    if (req.headers.origin !== SELF_ORIGIN || req.headers['x-shop-csrf'] !== '1') return sendJson(res, 403, { error: 'csrf check failed' });
    const s = await whoIs(req);
    if (s.unavailable) return sendJson(res, 503, { error: 'auth service unavailable' });
    if (!s.user) return sendJson(res, 401, { error: 'sign in required' });
    if (!s.permissions.includes('prices:write')) return sendJson(res, 403, { error: 'missing permission prices:write' });
    if (!Object.hasOwn(dealPrices, m[1])) return sendJson(res, 404, { error: 'not a deal' });
    let body = '';
    for await (const chunk of req) if ((body += chunk).length > 1000) return sendJson(res, 400, { error: 'bad body' });
    let price;
    try {
      price = Number(JSON.parse(body).price);
    } catch {
      return sendJson(res, 400, { error: 'bad body' });
    }
    if (!Number.isFinite(price) || price < 0.5 || price > 999) return sendJson(res, 400, { error: 'price must be 0.50–999' });
    dealPrices[m[1]] = Math.round(price * 100) / 100;
    console.log(`[deals] ${s.user.name} set ${m[1]} to ${dealPrices[m[1]]}`);
    return sendJson(res, 200, { sku: m[1], price: dealPrices[m[1]] });
  }
  return sendJson(res, 404, { error: 'not found' });
}

createServer(async (req, res) => {
  let pathname;
  try {
    pathname = new URL(req.url, 'http://localhost').pathname;
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }
  if (pathname.startsWith('/api/')) return api(req, res, pathname);
  const headers = { 'Content-Security-Policy': CSP };
  let file = '';
  try {
    file = resolve(ROOT, '.' + decodeURIComponent(pathname === '/' ? '/index.html' : pathname));
  } catch {
    // malformed URL encoding such as "/%": fall through to 404
  }

  // Path-traversal protection: the resolved file must stay inside src/.
  if (!file.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep)) {
    res.writeHead(404, headers).end('Not found');
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { ...headers, 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404, headers).end('Not found');
  }
}).listen(PORT, () => console.log(`Deals (iframe MFE) ready on http://localhost:${PORT}`));
