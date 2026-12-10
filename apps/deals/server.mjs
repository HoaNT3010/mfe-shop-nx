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

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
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
