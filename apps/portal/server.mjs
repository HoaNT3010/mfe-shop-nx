// Demo portal: the presenter's cockpit for switching between the micro frontends.
// Not part of the shop. Plain HTML/CSS/JS plus this dependency-free server, which
// serves src/ and a small control API: which apps are up, and Stop/Start per app
// (for the fault-isolation demo).
//
// Security choices, because this API runs commands on the machine:
// - it listens on 127.0.0.1 only, so nothing on the network can reach it;
// - it only knows the apps in APPS, and only their fixed ports;
// - commands run with execFile/spawn and argument arrays, never a shell string;
// - a request with an Origin header must come from the portal itself, so another
//   web page open in the same browser cannot drive the API;
// - the portal never stops itself (it is not in APPS).
import { createServer } from 'node:http';
import { connect } from 'node:net';
import { readFile } from 'node:fs/promises';
import { mkdirSync, openSync } from 'node:fs';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const PORT = 4400;
const HOST = '127.0.0.1';
const ALLOWED_ORIGINS = ['http://localhost:4400', 'http://127.0.0.1:4400'];
const SRC = fileURLToPath(new URL('./src/', import.meta.url));
const WORKSPACE = fileURLToPath(new URL('../../', import.meta.url));
const LOGS = resolve(WORKSPACE, '.logs');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

const APPS = { shell: 3000, products: 3001, cart: 3002, deals: 3003, fragments: 3004, ssi: 3005, auth: 3007, 'shop-api': 3008, web: 4000, blog: 4001, wishlist: 3010 };

// Up = something accepts a TCP connection on the port.
function isOpen(port) {
  return new Promise((done) => {
    const socket = connect({ host: '127.0.0.1', port });
    const finish = (up) => {
      socket.destroy();
      done(up);
    };
    socket.setTimeout(500, () => finish(false));
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
  });
}

async function listeningPids(port) {
  try {
    const { stdout } = await run('lsof', ['-ti', `tcp:${port}`, '-sTCP:LISTEN']);
    return stdout.split('\n').filter(Boolean).map(Number);
  } catch {
    return []; // lsof exits with 1 when nothing listens
  }
}

async function processInfo(pid) {
  try {
    const { stdout } = await run('ps', ['-o', 'ppid=,command=', '-p', String(pid)]);
    const match = stdout.trim().match(/^(\d+)\s+(.*)$/);
    return match ? { ppid: Number(match[1]), command: match[2] } : null;
  } catch {
    return null;
  }
}

async function stopApp(name) {
  const pids = await listeningPids(APPS[name]);
  for (const pid of pids) {
    // `next dev` serves from a child process and would start a new one: stop that parent too.
    const ppid = (await processInfo(pid))?.ppid;
    const parent = ppid ? await processInfo(ppid) : null;
    if (parent && /next(\/dist\/bin\/next)? dev/.test(parent.command)) process.kill(ppid, 'SIGTERM');
    process.kill(pid, 'SIGTERM');
  }
  return pids.length;
}

function startApp(name) {
  mkdirSync(LOGS, { recursive: true });
  const log = openSync(resolve(LOGS, `${name}.log`), 'a');
  // --exclude-task-dependencies: `web` depends on the other apps' dev servers, which already run.
  const child = spawn('npx', ['nx', 'dev', name, '--exclude-task-dependencies', '--outputStyle=stream'], {
    cwd: WORKSPACE,
    detached: true, // keeps running if the portal stops
    stdio: ['ignore', log, log],
    env: { ...process.env, NX_TUI: 'false', NX_DAEMON: 'false' },
  });
  child.unref();
}

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin && !ALLOWED_ORIGINS.includes(origin)) return send(res, 403, { error: 'origin not allowed' });

  const { pathname } = new URL(req.url, 'http://localhost');

  if (pathname === '/api/status') {
    if (req.method !== 'GET') return send(res, 404, { error: 'not found' });
    const names = Object.keys(APPS);
    const up = await Promise.all(names.map((n) => isOpen(APPS[n])));
    return send(res, 200, Object.fromEntries(names.map((n, i) => [n, up[i]])));
  }

  const action = pathname.match(/^\/api\/apps\/([^/]+)\/(start|stop)$/);
  if (action) {
    const [, name, verb] = action;
    if (req.method !== 'POST' || !Object.hasOwn(APPS, name)) return send(res, 404, { error: 'not found' });
    if (verb === 'stop') return send(res, 200, { name, stopped: await stopApp(name) });
    if (await isOpen(APPS[name])) return send(res, 200, { name, started: false, reason: 'already running' });
    startApp(name);
    return send(res, 202, { name, started: true });
  }

  if (pathname.startsWith('/api/') || req.method !== 'GET') return send(res, 404, { error: 'not found' });

  // Static files, with path-traversal protection: the file must stay inside src/.
  let file;
  try {
    file = resolve(SRC, '.' + decodeURIComponent(pathname === '/' ? '/index.html' : pathname));
  } catch {
    return send(res, 404, { error: 'not found' });
  }
  if (!file.startsWith(SRC.endsWith(sep) ? SRC : SRC + sep)) return send(res, 404, { error: 'not found' });
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    send(res, 404, { error: 'not found' });
  }
}).listen(PORT, HOST, () => console.log(`Demo portal ready on http://localhost:${PORT}`));
