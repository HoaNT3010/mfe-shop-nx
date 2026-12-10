// Fragment server for the SSI example. It stands in for several teams' services:
// each returns a piece of HTML that the SSI gateway (apps/ssi, or nginx) includes
// into a page on the server. Dependency-free; bound to 127.0.0.1.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bestsellers, footer, header, slow, storeHours } from './src/fragments.js';

const PORT = 3004;
const HOST = '127.0.0.1';
// Images are loaded by the browser, so they need a URL the browser can reach.
const PUBLIC_URL = process.env.FRAGMENTS_PUBLIC_URL || `http://localhost:${PORT}`;
const ASSETS = fileURLToPath(new URL('./src/assets/', import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const FRAGMENTS = {
  '/fragments/header': () => header(),
  '/fragments/bestsellers': () => bestsellers({ assetsUrl: `${PUBLIC_URL}/assets` }),
  '/fragments/store-hours': (query) => storeHours({ query }),
  '/fragments/footer': () => footer(),
  '/fragments/slow': async () => {
    await sleep(3000); // demo: slower than the gateway's 1s include timeout
    return slow();
  },
};

createServer(async (req, res) => {
  let pathname;
  let query = new URLSearchParams();
  try {
    const url = new URL(req.url, 'http://localhost');
    query = url.searchParams;
    pathname = decodeURIComponent(url.pathname);
  } catch {
    pathname = null; // malformed URL such as "/%": answer 404, never crash
  }

  if (req.method === 'GET' && pathname && Object.hasOwn(FRAGMENTS, pathname)) {
    const html = await FRAGMENTS[pathname](query);
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(html);
    return;
  }

  if (req.method === 'GET' && pathname?.startsWith('/assets/')) {
    const file = resolve(ASSETS, '.' + pathname.slice('/assets'.length));
    if (file.startsWith(ASSETS.endsWith(sep) ? ASSETS : ASSETS + sep) && extname(file) === '.png') {
      try {
        const body = await readFile(file);
        res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'max-age=3600' });
        res.end(body);
        return;
      } catch {
        // fall through to 404
      }
    }
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
}).listen(PORT, HOST, () => console.log(`SSI fragments ready on http://localhost:${PORT}`));
