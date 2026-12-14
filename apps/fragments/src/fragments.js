// HTML fragments, one per owning team. A fragment is a piece of HTML with no
// <html>/<body> wrapper: the SSI gateway (or nginx) pastes it into a page.
// Rendered on the server for every request; the browser needs no JavaScript to show them.

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
import { money } from '@shop/ui/web/format.js'; // the same formatting as every other MFE
import { readUrlState } from '@shop/contracts'; // the same URL contract (and validation) as the browser MFEs
const time = (d) => d.toLocaleTimeString('en-GB', { hour12: false }) + '.' + String(d.getMilliseconds()).padStart(3, '0');

// A small team label, so the presenter (and ?boundaries=1) can see who owns what.
const label = (team) =>
  `<span class="badge rounded-pill text-bg-light border fw-normal text-body-secondary">${esc(team)} · SSI fragment</span>`;

function wrap(name, team, inner) {
  return `<section data-mfe="${esc(name)} · SSI :3004" data-team="${esc(team)}">${inner}</section>\n`;
}

export function header() {
  return wrap(
    'Promo bar',
    'Marketing team',
    `<div class="bg-success-subtle py-2">
  <div class="container-lg d-flex flex-wrap justify-content-center align-items-center gap-3 small">
    <strong>Free delivery on orders over $50</strong>
    <span>Use code <code>ORGANIC10</code> for 10% off your first order</span>
    ${label('Marketing team')}
  </div>
</div>`
  );
}

const BESTSELLERS = [
  { sku: 'P1', name: 'Whole Wheat Sandwich Bread', price: 18, was: 24, image: 'product-thumb-1.png' },
  { sku: 'P2', name: 'Whole Grain Oatmeal', price: 50, was: 54, image: 'product-thumb-2.png' },
  { sku: 'P3', name: 'Sharp Cheddar Cheese Block', price: 12, was: 14, image: 'product-thumb-3.png' },
  { sku: 'P4', name: 'Organic Baby Spinach', price: 18, was: 24, image: 'product-thumb-4.png' },
];

export function bestsellers({ assetsUrl }) {
  const cards = BESTSELLERS.map(
    (p) => `<div class="col">
      <div class="product-item h-100 d-flex flex-column">
        <figure class="mb-2"><img src="${esc(`${assetsUrl}/${p.image}`)}" alt="${esc(p.name)}" class="tab-image" style="height:140px;object-fit:contain"></figure>
        <div class="d-flex flex-column flex-grow-1 text-center">
          <h3 class="fs-6 fw-normal">${esc(p.name)}</h3>
          <div class="d-flex justify-content-center mb-3">
            <!-- @shop/ui web component; the text inside shows until its JS has run -->
            <shop-price value="${p.price}" was="${p.was}">${money(p.price)}</shop-price>
          </div>
          <a href="/" class="ui-btn ui-btn--outline ui-btn--block mt-auto">View in the shop</a>
        </div>
      </div>
    </div>`
  ).join('\n');
  return wrap(
    'Best sellers',
    'Products team',
    `<div class="container-lg py-4">
  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
    <h2 class="section-title mb-0">This week's best sellers</h2>
    ${label('Products team')}
  </div>
  <div class="row row-cols-2 row-cols-md-4 g-3">
${cards}
  </div>
  <p class="small text-body-secondary mt-3 mb-0">Rendered on the server at <strong data-rendered-at>${time(new Date())}</strong>. Reload the page: this time changes. The page needs no JavaScript to show it.</p>
</div>`
  );
}

const STORES = [
  { id: 'hcmc', city: 'Ho Chi Minh City', address: '12 Nguyen Hue, District 1', open: 7, close: 22 },
  { id: 'hanoi', city: 'Hanoi', address: '45 Hang Bai, Hoan Kiem', open: 8, close: 21 },
  { id: 'danang', city: 'Da Nang', address: '88 Bach Dang, Hai Chau', open: 8, close: 20 },
];

// ?store=hanoi (from the shop's "Pick up in store" links) highlights that store, on the server.
export function storeHours({ now = new Date(), query = new URLSearchParams() } = {}) {
  const hour = now.getHours() + now.getMinutes() / 60;
  const { store } = readUrlState(query); // invalid or unknown values come back as undefined
  const rows = STORES.map((s) => {
    const isOpen = hour >= s.open && hour < s.close;
    const picked = s.id === store;
    return `<li class="list-group-item d-flex justify-content-between align-items-center gap-3${picked ? ' list-group-item-success' : ''}"${picked ? ' data-selected-store aria-current="true"' : ''}>
      <div><strong>${esc(s.city)}</strong>${picked ? ' <span class="ui-badge ui-badge--brand">Your pickup store</span>' : ''}<div class="small text-body-secondary">${esc(s.address)}</div></div>
      <div class="text-end"><div>${String(s.open).padStart(2, '0')}:00–${s.close}:00</div>
        <span class="badge ${isOpen ? 'text-bg-success' : 'text-bg-secondary'}">${isOpen ? 'Open now' : 'Closed'}</span></div>
    </li>`;
  }).join('\n');
  return wrap(
    'Store hours',
    'Stores team',
    `<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
  <h2 class="section-title mb-0">Our stores</h2>
  ${label('Stores team')}
</div>
<ul class="list-group">
${rows}
</ul>
<p class="small text-body-secondary mt-2 mb-0">Open/closed is worked out on the server, from the server's clock (${time(now)}).</p>`
  );
}

export function footer() {
  return wrap(
    'Footer links',
    'Explore team',
    `<div class="border-top py-4 mt-4">
  <div class="container-lg d-flex flex-wrap justify-content-between align-items-center gap-3 small">
    <nav class="d-flex flex-wrap gap-3">
      <a href="/" class="text-body">Shop</a>
      <a href="/blog" class="text-body">Blog</a>
      <a href="/stores" class="text-body">Our stores</a>
    </nav>
    ${label('Explore team')}
  </div>
</div>`
  );
}

export function slow() {
  return wrap(
    'Live stock',
    'Inventory team',
    `<div class="alert alert-info mb-0">Live stock levels (this fragment takes 3 seconds to render).</div>`
  );
}

// Personalised: depends on who is signed in, so it is NEVER cached (Cache-Control: private,
// no-store), and it is the only fragment the gateway sends the session cookie to.
export function greeting({ user }) {
  return wrap(
    'Greeting',
    'Accounts team · personalised, never cached',
    `<div class="container-lg pt-3"><div class="d-flex flex-wrap align-items-center gap-2 p-3 rounded-3 bg-success-subtle" data-greeting>
  ${user
    ? `<strong>Hello, ${esc(user.name)}!</strong> <span>Your member prices apply in every store.</span>`
    : `<strong>Hello!</strong> <span><a href="/auth/login?returnTo=%2Fstores">Sign in</a> to see your member prices.</span>`}
  ${label('Accounts team · personalised')}
</div></div>`
  );
}
