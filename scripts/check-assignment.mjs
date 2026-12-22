// Checks the Wishlist assignment: pnpm check:assignment
//
// It builds the shell, Products, Cart and Wishlist into .check/, serves them on free ports,
// and uses the shop in a real browser (Chrome or Edge, headless). Nothing else has to run, and
// it can run while `pnpm dev` is up. It looks at behaviour, not at how you wrote the code.
//
//   pnpm check:assignment --show     watch the browser
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = join(ROOT, '.check');
const APP = join(ROOT, 'apps/wishlist');
const SHOW = process.argv.includes('--show');
const require = createRequire(import.meta.url);
const read = (path) => (existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), 'utf8') : '');

// ---------- reporting ----------
const results = [];
const section = (title) => console.log(`\n${title}`);
/** Run one check. `fn` throws (or returns a string) when something is wrong. */
async function check(name, hint, fn) {
  let problem = '';
  try {
    problem = (await fn()) || '';
  } catch (err) {
    problem = err.message.split('\n')[0];
  }
  results.push({ name, ok: !problem });
  console.log(problem ? `  ✗ ${name}\n      found: ${problem}\n      fix:   ${hint}` : `  ✓ ${name}`);
  return !problem;
}
function skip(name, why) {
  results.push({ name, ok: false, skipped: true });
  console.log(`  - ${name} (not checked: ${why})`);
}

// ---------- helpers ----------
function run(args, { cwd = ROOT, env = {} } = {}) {
  return new Promise((done) => {
    const child = spawn(process.execPath, args, { cwd, env: { ...process.env, NX_DAEMON: 'false', NX_TUI: 'false', NO_COLOR: '1', FORCE_COLOR: '0', ...env } });
    let output = '';
    child.stdout.on('data', (d) => (output += d));
    child.stderr.on('data', (d) => (output += d));
    child.on('close', (code) => done({ code, output }));
  });
}
const NX = join(dirname(require.resolve('nx/package.json')), require('nx/package.json').bin.nx);
const nx = (...args) => run([NX, ...args]);
const affected = async (file) => {
  const { output } = await nx('show', 'projects', '--affected', `--files=${file}`, '--json');
  return JSON.parse(output.slice(output.indexOf('['), output.lastIndexOf(']') + 1));
};

function sources(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name === 'node_modules' || e.name === 'dist' || e.name === '.next') return [];
    const path = join(dir, e.name);
    return e.isDirectory() ? sources(path) : /\.(js|jsx|mjs|ts|tsx)$/.test(e.name) ? [path] : [];
  });
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
/** A static server for one built app. It takes a free port first; the files arrive later. */
async function serve(name) {
  const dir = join(OUT, name);
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = resolve(dir, `.${path === '/' ? '/index.html' : path}`);
    try {
      if (!file.startsWith(dir + sep)) throw new Error('outside');
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Access-Control-Allow-Origin': '*' });
      res.end(body);
    } catch {
      res.writeHead(404, { 'Access-Control-Allow-Origin': '*' }).end();
    }
  });
  await new Promise((ok) => server.listen(0, 'localhost', ok));
  const stop = () => new Promise((ok) => (server.close(ok), server.closeAllConnections()));
  return { url: `http://localhost:${server.address().port}`, stop };
}

async function build(name, env) {
  const cwd = join(ROOT, 'apps', name);
  const cli = createRequire(join(cwd, 'package.json')).resolve('webpack-cli/package.json');
  const { code, output } = await run([join(dirname(cli), 'bin/cli.js'), '--mode', 'production', '--output-path', join(OUT, name)], { cwd, env });
  if (code) throw new Error(output.split('\n').find((l) => /error/i.test(l)) || `webpack exited with ${code}`);
}

async function launch() {
  const { chromium } = await import('playwright-core');
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      return await chromium.launch({ channel, headless: !SHOW, slowMo: SHOW ? 400 : 0 });
    } catch {
      // try the next browser
    }
  }
  return null;
}

// ---------- 1. Workspace ----------
const hasApp = existsSync(join(APP, 'package.json'));
section('1. Workspace');
await check('apps/wishlist is an Nx project with the right tags', 'copy the shape of apps/cart/package.json: name "wishlist", tags type:app, team:wishlist, role:remote', async () => {
  if (!hasApp) return 'apps/wishlist/package.json does not exist';
  const pkg = JSON.parse(read('apps/wishlist/package.json'));
  if (pkg.name !== 'wishlist') return `the name is "${pkg.name}"`;
  const missing = ['type:app', 'team:wishlist', 'role:remote'].filter((t) => !pkg.nx?.tags?.includes(t));
  if (missing.length) return `missing tags: ${missing.join(', ')}`;
  const noScript = ['dev', 'build', 'lint', 'test'].filter((s) => !pkg.scripts?.[s]);
  if (noScript.length) return `missing scripts: ${noScript.join(', ')} (pnpm dev starts every project that has a dev script)`;
});
await check('Lint passes in every project', 'run: npx nx run-many -t lint --outputStyle=static', async () => {
  const { code, output } = await nx('run-many', '-t', 'lint', '--outputStyle=static', '--skip-nx-cache');
  if (code) return (output.split('\n').find((l) => /^\s+\d+:\d+\s+error\b/.test(l)) || 'lint failed').trim().replace(/\s+/g, ' ');
});
await check('No app reaches into another app', 'talk through @shop/contracts. Only the shell may call loadRemote', async () => {
  const apps = readdirSync(join(ROOT, 'apps'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  for (const file of apps.flatMap((a) => sources(join(ROOT, 'apps', a)))) {
    const where = relative(ROOT, file);
    const own = where.split(sep)[1];
    const code = readFileSync(file, 'utf8');
    for (const [, spec] of code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"]([^'"]+)['"]/g)) {
      const target = spec.startsWith('.') ? relative(join(ROOT, 'apps'), resolve(dirname(file), spec)).split(sep)[0] : spec.split('/')[0];
      if (target !== own && apps.includes(target)) return `${where} imports "${spec}"`;
    }
    if (own !== 'shell' && /\bloadRemote\s*\(/.test(code)) return `${where} calls loadRemote`;
    if (/eslint-disable[^\n]*(enforce-module-boundaries|\*\/\s*$)/m.test(code)) return `${where} switches the boundary rule off`;
  }
  if (!/'@nx\/enforce-module-boundaries':\s*\[\s*'error'/.test(read('eslint.config.mjs'))) return 'the boundary rule is no longer an error in eslint.config.mjs';
});
await check('The shell gets the wishlist URL from config', 'add WISHLIST_URL to apps/shell/webpack.config.js and register the remote in src/bootstrap.js, like CART_URL', async () => {
  if (!read('apps/shell/webpack.config.js').includes('WISHLIST_URL')) return 'no WISHLIST_URL in apps/shell/webpack.config.js';
  if (!read('apps/shell/src/bootstrap.js').includes('process.env.WISHLIST_URL')) return 'no process.env.WISHLIST_URL in apps/shell/src/bootstrap.js';
  const hard = [...sources(join(APP, 'src')), join(ROOT, 'apps/shell/src/bootstrap.js')].find((f) => /https?:\/\/(localhost|127\.0\.0\.1)/.test(readFileSync(f, 'utf8')));
  if (hard) return `a fixed URL in ${relative(ROOT, hard)}`;
});
await check('Nx knows who is affected', 'wishlist must list @shop/contracts in its package.json dependencies, and nothing may depend on wishlist', async () => {
  if (!hasApp) return 'there is no wishlist project yet';
  const byContract = await affected('libs/contracts/index.js');
  const missing = ['wishlist', 'products', 'cart', 'shell'].filter((p) => !byContract.includes(p));
  if (missing.length) return `a change to the contract does not affect: ${missing.join(', ')}`;
  const byWishlist = await affected('apps/wishlist/src/index.js');
  if (byWishlist.join() !== 'wishlist') return `a change in wishlist affects: ${byWishlist.join(', ') || 'nothing'}`;
});
await check('The demo portal knows the wishlist app', 'add wishlist: 3010 to APPS in apps/portal/server.mjs and an entry with a free key to ENTRIES in src/portal.js', async () => {
  if (!/\bAPPS\s*=\s*{[^}]*\bwishlist['"]?\s*:\s*3010\b/.test(read('apps/portal/server.mjs'))) return 'no wishlist: 3010 in APPS';
  const entries = read('apps/portal/src/portal.js').split('const RUNBOOK')[0];
  const line = entries.split('\n').find((l) => /app:\s*'wishlist'/.test(l));
  if (!line) return "no entry with app: 'wishlist' in ENTRIES";
  const key = line.match(/key:\s*'(.)'/)?.[1];
  if (!key) return 'the portal entry has no key';
  if ('TARB'.includes(key.toUpperCase()) || entries.split(`key: '${key}'`).length > 2) return `the key ${key} is already taken`;
});

// ---------- 2. Tests and document ----------
section('2. Tests and DESIGN.md');
await check('Your unit tests and the contract tests pass', 'add store tests in apps/wishlist and a wishlist test next to libs/contracts/cart.test.js, then run: pnpm test', async () => {
  if (!hasApp) return 'there is no wishlist project yet';
  const isTest = (f) => /\.test\.m?jsx?$/.test(f);
  if (!sources(APP).some(isTest)) return 'no *.test.js or *.test.mjs file in apps/wishlist';
  if (!sources(join(ROOT, 'libs/contracts')).some((f) => isTest(f) && /wishlist/i.test(readFileSync(f, 'utf8')))) return 'no test for a wishlist event in libs/contracts';
  const { code, output } = await nx('run-many', '-t', 'test', '--outputStyle=static', '--skip-nx-cache');
  if (code) return (output.split('\n').find((l) => /not ok|✖|FAIL|Error/.test(l)) || 'the tests failed').trim();
});
await check('apps/wishlist/DESIGN.md is there', 'see "DESIGN.md" in ASSIGNMENT.md', async () => {
  const words = read('apps/wishlist/DESIGN.md').split(/\s+/).filter(Boolean).length;
  if (words < 150) return words ? `only ${words} words` : 'no file';
});

// ---------- 3. Build ----------
section('3. Build');
rmSync(OUT, { recursive: true, force: true });
const servers = {};
for (const name of ['shell', 'products', 'cart', 'wishlist']) servers[name] = await serve(name);
const env = {
  PRODUCTS_URL: servers.products.url,
  CART_URL: servers.cart.url,
  WISHLIST_URL: servers.wishlist.url,
  DEALS_URL: 'http://localhost:9', // not part of this check: the shop shows its fallback
};
const shopBuilt = await check('Shell, Products and Cart build', 'run: pnpm build', async () => {
  await Promise.all(['shell', 'products', 'cart'].map((name) => build(name, env)));
});
const wishlistBuilt = await check('Wishlist builds, with the right exposes and shared singletons', 'start from apps/cart/webpack.config.js', async () => {
  if (!hasApp) return 'there is no wishlist project yet';
  await build('wishlist', env);
  const res = await fetch(`${servers.wishlist.url}/mf-manifest.json`);
  if (!res.ok) return 'no mf-manifest.json in the build';
  const manifest = await res.json();
  const exposed = manifest.exposes.map((e) => e.name);
  const missing = ['WishlistBadge', 'WishlistPanel'].filter((e) => !exposed.includes(e));
  if (missing.length) return `not exposed: ${missing.join(', ')}`;
  const loose = ['react', 'react-dom', '@shop/ui'].filter((s) => !manifest.shared.find((m) => m.name === s)?.singleton);
  if (loose.length) return `not a shared singleton: ${loose.join(', ')}`;
});

// ---------- 4 and 5. Browser ----------
const browser = shopBuilt ? await launch() : null;
if (!browser) {
  section('4. In the browser');
  skip('Everything in the browser', shopBuilt ? 'no Chrome or Edge found. Install one, or run: npx playwright-core install chromium' : 'the shop does not build');
} else {
  /** Open the shop with empty storage. Returns the page and the errors it saw. */
  const shop = async (path = '/', { harvest = false } = {}) => {
    const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
    if (harvest) await context.addCookies([{ name: 'ui_theme', value: 'harvest', url: servers.shell.url }]);
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const crashes = [];
    const logs = [];
    page.on('pageerror', (e) => crashes.push(e.message));
    page.on('console', (m) => m.type() === 'error' && logs.push(m.text()));
    await page.goto(servers.shell.url + path, { waitUntil: 'domcontentloaded' });
    await page.locator('#products-best .product-item').first().waitFor({ timeout: 15000 });
    return { page, crashes, logs, close: () => context.close() };
  };
  const id = (name) => `[data-testid="${name}"]`;
  const eventually = async (read, want, what) => {
    let value;
    for (let i = 0; i < 25; i++) {
      value = await read();
      if (value === want) return;
      await new Promise((ok) => setTimeout(ok, 200));
    }
    throw new Error(`${what}: expected ${JSON.stringify(want)}, got ${JSON.stringify(value)}`);
  };
  const text = (page, selector) => async () => ((await page.locator(selector).count()) ? (await page.locator(selector).first().innerText()).trim() : '');
  const count = (page, selector) => () => page.locator(selector).count();
  const card = (page, n = 0) => page.locator('#products-best .product-item').nth(n);
  /** The template shows a card's buttons only while the mouse is over the card. */
  const clickOn = async (page, n, selector) => {
    await card(page, n).hover();
    await card(page, n).locator(selector).click();
  };
  const openPanel = async (page) => {
    await page.locator(id('wishlist-open')).click();
    await page.locator('#offcanvasWishlist.show').waitFor();
  };

  section('4. In the browser: the shop you were given');
  await check('Add to Cart still updates the cart badge', 'this worked before your change: compare with git diff', async () => {
    const { page, close } = await shop();
    await clickOn(page, 0, '.btn-cart');
    await eventually(text(page, '#cart-badge'), '1', 'cart badge');
    await close();
  });
  await check('A deep link still filters the products', 'this worked before your change: compare with git diff', async () => {
    const { page, close } = await shop('/?category=fruits&q=apple');
    await eventually(count(page, '#products-best .product-item'), 3, 'products for "apple"');
    await close();
  });

  section('5. In the browser: the wishlist');
  const names = {
    toggle: 'The heart on a card adds the product, and every card shows it',
    untoggle: 'Clicking the heart again removes it',
    reload: 'The wishlist survives a reload',
    move: 'Move to cart puts it in the cart and takes it off the wishlist',
    remove: 'Remove takes it off the wishlist',
    storage: 'The state is under its own storage key, with nothing secret',
    theme: 'The theme switch recolours the wishlist',
    single: 'React and @shop/ui are loaded once',
  };
  if (!wishlistBuilt) {
    for (const name of Object.values(names)) skip(name, 'the wishlist does not build yet');
  } else {
    const add = async (page, n = 0) => {
      await clickOn(page, n, id('wishlist-toggle'));
      await eventually(() => card(page, n).locator(id('wishlist-toggle')).getAttribute('aria-pressed'), 'true', 'aria-pressed on the heart');
    };
    let loads = true;
    loads = await check(names.toggle, 'the heart needs data-testid="wishlist-toggle" and aria-pressed; the badge needs data-testid="wishlist-badge"', async () => {
      const { page, logs, close } = await shop();
      try {
        await add(page);
        await eventually(text(page, id('wishlist-badge')), '1', 'wishlist badge');
        // Product P1 is in "Best selling" and in "Just arrived".
        await eventually(count(page, `${id('wishlist-toggle')}[aria-pressed="true"]`), 2, 'pressed hearts for a product shown twice');
      } catch (err) {
        const remote = logs.find((l) => /\[shell\] remote/.test(l));
        throw new Error(remote ? `${err.message}. Console: ${remote.slice(0, 240).replace(/\s+/g, ' ')}` : err.message);
      } finally {
        await close();
      }
    });
    if (!loads) for (const key of Object.keys(names).slice(1)) skip(names[key], 'fix the heart and the badge first');
    else {
      await check(names.untoggle, 'the heart is a toggle', async () => {
        const { page, close } = await shop();
        await add(page);
        await clickOn(page, 0, id('wishlist-toggle'));
        await eventually(() => card(page).locator(id('wishlist-toggle')).getAttribute('aria-pressed'), 'false', 'aria-pressed on the heart');
        await eventually(async () => ['', '0'].includes(await text(page, id('wishlist-badge'))()), true, 'badge empty or 0');
        await close();
      });
      await check(names.reload, 'save the state, and find a way for Products to know it when it starts (either app can load first)', async () => {
        const { page, close } = await shop();
        const product = (await card(page).locator('h3').innerText()).trim();
        await add(page);
        for (let i = 0; i < 3; i++) {
          await page.reload({ waitUntil: 'domcontentloaded' });
          await eventually(text(page, id('wishlist-badge')), '1', 'wishlist badge after a reload');
          await eventually(() => card(page).locator(id('wishlist-toggle')).getAttribute('aria-pressed'), 'true', 'the heart after a reload');
        }
        await openPanel(page);
        await eventually(count(page, id('wishlist-item')), 1, 'items in the panel');
        if (!(await page.locator(id('wishlist-item')).innerText()).includes(product)) throw new Error(`the panel does not show "${product}"`);
        await close();
      });
      await check(names.move, 'publish the existing cart:item-added event. The button needs data-testid="wishlist-move"', async () => {
        const { page, close } = await shop();
        const product = (await card(page, 1).locator('h3').innerText()).trim();
        await add(page, 1);
        await openPanel(page);
        await page.locator(id('wishlist-move')).first().click();
        await eventually(text(page, '#cart-badge'), '1', 'cart badge');
        await eventually(count(page, id('wishlist-item')), 0, 'items left in the panel');
        await eventually(() => card(page, 1).locator(id('wishlist-toggle')).getAttribute('aria-pressed'), 'false', 'the heart after the move');
        if (!(await page.locator('#cart-drawer').textContent()).includes(product)) throw new Error(`the cart does not show "${product}"`);
        await close();
      });
      await check(names.remove, 'the button needs data-testid="wishlist-remove"', async () => {
        const { page, close } = await shop();
        await add(page, 0);
        await add(page, 1);
        await openPanel(page);
        await page.locator(id('wishlist-remove')).first().click();
        await eventually(count(page, id('wishlist-item')), 1, 'items left in the panel');
        await eventually(text(page, id('wishlist-badge')), '1', 'wishlist badge');
        await eventually(text(page, '#cart-badge'), '', 'cart badge');
        await close();
      });
      await check(names.storage, 'use a key that starts with "wishlist:" and leave other keys alone', async () => {
        const { page, close } = await shop();
        const keys = () => page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)]);
        const before = await keys();
        await add(page);
        const added = (await keys()).filter((k) => !before.includes(k));
        const all = await keys();
        await close();
        if (!all.some((k) => k.startsWith('wishlist:'))) return `no key starts with "wishlist:" (new keys: ${added.join(', ') || 'none'})`;
        const bad = all.find((k) => /token|secret|password|\bsid\b/i.test(k));
        if (bad) return `the key "${bad}" looks like a secret`;
      });
      await check(names.theme, 'use the components and --ui-* tokens of @shop/ui, not your own colours', async () => {
        const colours = async (harvest) => {
          const { page, close } = await shop('/', { harvest });
          await add(page);
          await openPanel(page);
          await page.mouse.move(5, 5);
          await page.waitForTimeout(400);
          const look = (name) =>
            page.locator(id(name)).first().evaluate((el) => {
              return [el, ...el.querySelectorAll('*')].map((e) => getComputedStyle(e)).map((c) => `${c.color}|${c.backgroundColor}|${c.borderTopColor}`).join();
            });
          const seen = { 'wishlist-badge': await look('wishlist-badge'), 'wishlist-move': await look('wishlist-move') };
          await close();
          return seen;
        };
        const [organic, harvest] = [await colours(false), await colours(true)];
        const same = Object.keys(organic).filter((k) => organic[k] === harvest[k]);
        if (same.length) return `the same colours in both themes: ${same.join(', ')}`;
      });
      await check(names.single, 'share react, react-dom and @shop/ui as singletons, and import them only from your own code', async () => {
        const { page, close } = await shop();
        await add(page);
        const copies = await page.evaluate(() => globalThis.__SHOP_UI__?.copies);
        await close();
        if (copies !== 1) return `@shop/ui was loaded ${copies} times`;
      });
    }
  }

  section('6. In the browser: the wishlist server is down');
  if (!wishlistBuilt) skip('The shop works without the wishlist', 'the wishlist does not build yet');
  else {
    await servers.wishlist.stop();
    await check('The header heart stays, the panel shows a fallback, the cart still works', 'mount both parts through mount() in apps/shell/src/bootstrap.js, with a fallback for the panel', async () => {
      const { page, crashes, close } = await shop();
      if (!(await page.locator(`${id('wishlist-open')} svg`).isVisible())) throw new Error('the header heart is gone');
      await clickOn(page, 0, '.btn-cart');
      await eventually(text(page, '#cart-badge'), '1', 'cart badge');
      if (await card(page).locator(id('wishlist-toggle')).count()) await clickOn(page, 0, id('wishlist-toggle'));
      await openPanel(page);
      await eventually(async () => (await text(page, '#wishlist-panel')()).length > 5, true, 'a fallback text in the panel');
      await close();
      if (crashes.length) throw new Error(`uncaught error: ${crashes[0].slice(0, 160)}`);
    });
  }
  await browser.close();
}

for (const s of Object.values(servers)) await s.stop().catch(() => {});
rmSync(OUT, { recursive: true, force: true });

const passed = results.filter((r) => r.ok).length;
const skipped = results.filter((r) => r.skipped).length;
console.log(`\n${passed} of ${results.length} checks passed${skipped ? `, ${skipped} not checked yet` : ''}.`);
console.log(passed === results.length ? 'Ready to submit. Read the self-check list in ASSIGNMENT.md once more.' : 'Fix the first ✗ and run it again.');
process.exit(passed === results.length ? 0 : 1);
