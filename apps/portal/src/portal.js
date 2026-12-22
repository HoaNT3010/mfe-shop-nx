// The demo portal page: pick an app, see it in the stage frame, watch its status,
// stop and start it. The DOM is built with createElement/textContent only.

const ENTRIES = [
  { section: 'The shop', key: '1', name: 'Shop', caption: 'web zone :4000 + all MFEs', url: 'http://localhost:4000', app: 'web', boundaries: true },
  { section: 'The shop', key: '2', name: 'Blog zone', caption: 'Next.js zone :4001, via /blog', url: 'http://localhost:4000/blog', app: 'blog' },
  { section: 'Micro frontends standalone', key: '3', name: 'Products MFE', caption: 'Products team · MF remote :3001', url: 'http://localhost:3001', app: 'products' },
  { section: 'Micro frontends standalone', key: '4', name: 'Cart MFE', caption: 'Checkout team · MF remote :3002', url: 'http://localhost:3002', app: 'cart' },
  { section: 'Micro frontends standalone', key: '5', name: 'Deals iframe', caption: 'Promotions team · plain HTML :3003', url: 'http://localhost:3003', app: 'deals' },
  { section: 'Micro frontends standalone', key: '6', name: 'Shell only', caption: 'Explore team · MF host :3000', url: 'http://localhost:3000', app: 'shell', boundaries: true },
  { section: 'Server-side includes', key: '9', name: 'Our stores (SSI)', caption: 'SSI gateway :3005, via /stores', url: 'http://localhost:4000/stores', app: 'ssi', boundaries: true },
  { section: 'Server-side includes', key: '0', name: 'Fragment server', caption: 'Marketing/Products/Stores · :3004', url: 'http://localhost:3004/fragments/bestsellers', app: 'fragments' },
  { section: 'Shared state', key: 'L', name: 'Deep link: fruits + "apple"', caption: 'URL state · /?category=fruits&q=apple', url: 'http://localhost:4000/?category=fruits&q=apple#filter-bar', app: 'web', boundaries: true },
  { section: 'Authorization', key: 'S', name: 'Sign-in page', caption: 'auth service :3007, via /auth/login', url: 'http://localhost:4000/auth/login?returnTo=%2F', app: 'auth' },
  { section: 'Authorization', key: 'O', name: 'My orders API (JSON)', caption: 'shop API :3008 · 401 as a guest', url: 'http://localhost:4000/api/orders', app: 'shop-api' },
  { section: 'Shared UI', key: 'U', name: 'UI gallery (@shop/ui)', caption: 'tokens + shared components · shell /ui.html', url: 'http://localhost:3000/ui.html', app: 'shell' },
  { section: 'Tools', key: '7', name: 'Nx project graph', caption: 'run `npx nx graph --port 4211` first · new tab', url: 'http://localhost:4211', external: true },
  { section: 'Tools', key: '8', name: 'Remote manifests', caption: 'Products mf-manifest.json', url: 'http://localhost:3001/mf-manifest.json' },
  { section: 'Wishlist', key: 'W', name: 'Wishlist', caption: 'Wishlist MFE :3010', url: 'http://localhost:3010', app: 'wishlist' }
];

const RUNBOOK = [
  'Shop (1): Show MFE boundaries (B), Add to Cart: Products → event → Cart.',
  'Edit BADGE in apps/products/src/ProductSection.jsx: only Products rebuilds, the shop reloads with SALE.',
  'Stop Products: the shop shows its fallback, the rest works. Start it again.',
  'DevTools → Network: React downloaded once (shared singleton).',
  'Blog (2): /blog is another Next.js app behind the same domain.',
  'Weekly deals: the iframe MFE, postMessage, spoof test, stop Deals for its fallback.',
  'Deep link (L): the URL is the shared state. Filter bar → Products + Deals follow; Back/Forward; Copy link; blog "Shop this post"; Pick up in store → /stores?store=.',
  'Authorization: A cycles guest → Luke (customer) → Sam (staff). Staff see Edit price; ?forceStaffUi=1 shows it to Luke too, and the API answers 403.',
  'Shared UI (U): one library, three ways to share it. Press T: the theme changes in every MFE, nothing rebuilds.',
  'Our stores (9): SSI. View source: one finished page, no JS. Try ?slow=1, then stop the fragment server (0).',
];

// The theme cookie must be set on "localhost" to reach the apps (cookies ignore ports, not hosts).
if (location.hostname === '127.0.0.1') location.replace(location.href.replace('127.0.0.1', 'localhost'));

const stage = document.getElementById('stage');
const boundariesBox = document.getElementById('boundaries');
const nav = document.getElementById('nav');
const rows = new Map(); // key -> { entry, row, dot, button }
let current = null;
let status = {};
const pending = new Map(); // app -> the status we are waiting for (true = up)

function el(tag, props = {}, children = []) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function urlFor(entry) {
  if (!entry.boundaries || !boundariesBox.checked) return entry.url;
  const url = new URL(entry.url);
  url.searchParams.set('boundaries', '1');
  return url.href;
}

function select(key) {
  const item = rows.get(key);
  if (!item) return;
  const { entry } = item;
  if (entry.external) {
    window.open(entry.url, '_blank', 'noopener');
    return;
  }
  current = key;
  for (const [k, r] of rows) r.row.classList.toggle('active', k === key);
  const url = urlFor(entry);
  stage.src = url;
  document.getElementById('current-name').textContent = entry.name;
  document.getElementById('current-url').textContent = url;
  document.getElementById('open-tab').href = url;
  history.replaceState(null, '', `#${key}`);
}

function reload() {
  if (current) select(current);
}

async function control(app, verb) {
  pending.set(app, verb === 'start');
  render();
  try {
    await fetch(`/api/apps/${app}/${verb}`, { method: 'POST' });
  } catch {
    pending.delete(app);
  }
  refresh();
}

function buildNav() {
  let section = null;
  for (const entry of ENTRIES) {
    if (entry.section !== section) {
      section = entry.section;
      nav.append(el('h4', { textContent: section }));
    }
    const dot = el('span', { className: 'dot' });
    const button = entry.app ? el('button', { type: 'button' }) : null;
    if (button) {
      button.addEventListener('click', (e) => {
        e.stopPropagation();
        control(entry.app, status[entry.app] ? 'stop' : 'start');
      });
    }
    const row = el('div', { className: 'entry', role: 'button', tabIndex: 0, title: entry.url }, [
      el('kbd', { textContent: entry.key }),
      el('div', {}, [
        el('span', { className: 'name' }, [entry.app ? dot : '', el('span', { textContent: entry.name + (entry.external ? ' ↗' : '') })]),
        el('span', { className: 'caption', textContent: entry.caption }),
      ]),
      button || '',
    ]);
    row.addEventListener('click', () => select(entry.key));
    row.addEventListener('keydown', (e) => e.key === 'Enter' && select(entry.key));
    nav.append(row);
    rows.set(entry.key, { entry, row, dot, button });
  }
  const runbook = document.getElementById('runbook');
  for (const step of RUNBOOK) runbook.append(el('li', { textContent: step }));
}

function render() {
  for (const { entry, dot, button } of rows.values()) {
    if (!entry.app) continue;
    const up = status[entry.app];
    dot.className = `dot ${up === undefined ? '' : up ? 'up' : 'down'}`;
    dot.title = up ? 'running' : 'stopped';
    if (pending.has(entry.app)) {
      button.disabled = true;
      button.className = '';
      button.replaceChildren(el('span', { className: 'spinner' }));
    } else {
      button.disabled = false;
      button.className = up ? 'stop' : 'start';
      button.textContent = up ? 'Stop' : 'Start';
    }
  }
}

async function refresh() {
  try {
    status = await (await fetch('/api/status')).json();
  } catch {
    return; // portal server itself is down
  }
  for (const [app, wanted] of pending) if (status[app] === wanted) pending.delete(app);
  render();
}

boundariesBox.addEventListener('change', reload);

// Theme switch: @shop/ui reads the ui_theme cookie (localhost cookies are shared by every
// port), so one cookie re-themes the shell, Products, Cart, the Deals iframe and the SSI page.
const THEMES = ['organic', 'harvest'];
const themeButton = document.getElementById('theme');
const currentTheme = () => (document.cookie.match(/(?:^|;\s*)ui_theme=([a-z-]+)/) || [])[1] || 'organic';
function showTheme() {
  themeButton.textContent = currentTheme();
  themeButton.dataset.theme = currentTheme();
}
function toggleTheme() {
  const next = THEMES[(THEMES.indexOf(currentTheme()) + 1) % THEMES.length];
  document.cookie = `ui_theme=${next}; path=/; max-age=31536000; samesite=lax`;
  showTheme();
  reload();
}
themeButton.addEventListener('click', toggleTheme);
showTheme();

// Identity switch for the demo: posts the auth service's own sign-in (or sign-out) form
// into the stage frame, exactly as its login page would. The portal never sees the session:
// the cookie is HttpOnly, so it only remembers which identity it picked last.
const SHOP = 'http://localhost:4000';
const IDENTITIES = [
  { key: 'guest', label: 'guest' },
  { key: 'customer', label: 'Luke · customer' },
  { key: 'staff', label: 'Sam · staff' },
];
const identityButton = document.getElementById('identity');
const identity = () => localStorage.getItem('portal:identity') || 'guest';
function showIdentity() {
  identityButton.textContent = IDENTITIES.find((i) => i.key === identity())?.label ?? 'guest';
  identityButton.dataset.identity = identity();
}
function stagePath() {
  try {
    const url = new URL(stage.src);
    if (url.origin === SHOP && !url.pathname.startsWith('/auth/')) return url.pathname + url.search + url.hash;
  } catch {
    // no page yet
  }
  return '/';
}
function cycleIdentity() {
  const next = IDENTITIES[(IDENTITIES.findIndex((i) => i.key === identity()) + 1) % IDENTITIES.length].key;
  const form = el('form', { method: 'post', action: `${SHOP}/auth/${next === 'guest' ? 'logout' : 'login'}`, target: 'stage' }, [
    el('input', { type: 'hidden', name: 'user', value: next }),
    el('input', { type: 'hidden', name: 'returnTo', value: stagePath() }),
  ]);
  if (!stage.src.startsWith(SHOP)) select('1');
  document.body.append(form);
  form.submit();
  form.remove();
  localStorage.setItem('portal:identity', next);
  showIdentity();
}
identityButton.addEventListener('click', cycleIdentity);
showIdentity();

document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.matches('input[type=text], textarea')) return;
  const key = e.key.length === 1 ? e.key.toUpperCase() : e.key;
  if (rows.has(key)) select(key);
  else if (key === 'T') toggleTheme();
  else if (key === 'A') cycleIdentity();
  else if (e.key === 'r' || e.key === 'R') reload();
  else if (e.key === 'b' || e.key === 'B') {
    boundariesBox.checked = !boundariesBox.checked;
    reload();
  }
});
document.getElementById('reload').addEventListener('click', reload);

buildNav();
select(rows.has(location.hash.slice(1)) ? location.hash.slice(1) : '1');
refresh();
setInterval(refresh, 2000);
