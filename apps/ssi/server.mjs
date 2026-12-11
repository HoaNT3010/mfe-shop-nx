// SSI gateway: composes the "Our stores" page on the server from fragments owned
// by different teams. It does what nginx (ssi on) or a CDN edge does; see
// nginx.conf.example for the real-nginx version. Dependency-free; bound to 127.0.0.1.
//
//   GET /stores            the composed page (also served at http://localhost:4000/stores via the web zone)
//   GET /stores?slow=1     adds a fragment that takes 3s: it times out after 1s and gets its fallback
//   GET /stores?boundaries=1  outlines each fragment and its team
//   anything else          proxied to the shop, for its CSS and images
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { processSsi } from './src/ssi.js';

const PORT = 3005;
const HOST = '127.0.0.1';
const FRAGMENTS_URL = process.env.FRAGMENTS_URL || 'http://127.0.0.1:3004';
const SHOP_URL = process.env.SHOP_URL || 'http://127.0.0.1:3000';
const INCLUDE_TIMEOUT_MS = 1000;
const TEMPLATE = fileURLToPath(new URL('./src/stores.html', import.meta.url));

// Only these fragments get the visitor's Cookie header. Every other include is fetched
// anonymously, so it is the same for everyone and can be cached and shared.
// (nginx: proxy_set_header Cookie "" for /fragments/, $http_cookie for the greeting.)
const COOKIE_FRAGMENTS = new Set(['/fragments/greeting']);

async function fetchFragment(path, cookie) {
  if (!path.startsWith('/fragments/')) throw new Error('not a fragment path');
  const pathname = new URL(path, 'http://x').pathname;
  const headers = cookie && COOKIE_FRAGMENTS.has(pathname) ? { cookie } : {};
  const res = await fetch(FRAGMENTS_URL + path, { headers, signal: AbortSignal.timeout(INCLUDE_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

async function proxyToShop(req, res, url) {
  try {
    const upstream = await fetch(SHOP_URL + url.pathname + url.search, { signal: AbortSignal.timeout(5000) });
    const type = upstream.headers.get('content-type');
    res.writeHead(upstream.status, type ? { 'Content-Type': type } : {});
    res.end(Buffer.from(await upstream.arrayBuffer()));
  } catch {
    res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Shop unavailable');
  }
}

createServer(async (req, res) => {
  let url;
  try {
    url = new URL(req.url, 'http://localhost');
    decodeURIComponent(url.pathname); // reject malformed encodings such as "/%"
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Bad request');
    return;
  }
  if (req.method !== 'GET') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Method not allowed');
    return;
  }

  if (url.pathname === '/stores' || url.pathname === '/') {
    const started = performance.now();
    const template = await readFile(TEMPLATE, 'utf8');
    const cookies = Object.fromEntries(
      (req.headers.cookie || '').split(/;\s*/).filter(Boolean).map((c) => {
        const at = c.indexOf('=');
        return at < 0 ? [c, ''] : [c.slice(0, at), c.slice(at + 1)];
      })
    );
    const { html, includes } = await processSsi(template, {
      query: url.searchParams,
      cookies,
      fetchFragment: (path) => fetchFragment(path, req.headers.cookie),
    });
    const total = Math.round(performance.now() - started);

    for (const i of includes) console.log(`[ssi] ${i.ok ? 'ok  ' : 'FAIL'} ${i.path} ${i.ms}ms${i.error ? ` (${i.error})` : ''}`);
    console.log(`[ssi] /stores composed from ${includes.length} includes in ${total}ms`);

    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      // e.g. "4; /fragments/header=200 3ms, /fragments/slow=timeout 1001ms"
      'X-SSI-Includes': `${includes.length}; ` + includes.map((i) => `${i.path}=${i.ok ? 200 : i.error} ${i.ms}ms`).join(', '),
      'Server-Timing': `ssi;dur=${total}`,
    });
    res.end(html);
    return;
  }

  await proxyToShop(req, res, url);
}).listen(PORT, HOST, () => console.log(`SSI gateway ready on http://localhost:${PORT}/stores`));
