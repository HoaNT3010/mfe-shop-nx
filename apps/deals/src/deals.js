// Runs inside an iframe, fully isolated from the shop's CSS, JS and React.
// The only way to talk to the page around it is postMessage.

const ALLOWED_PARENTS = ['http://localhost:3000', 'http://localhost:4000'];
const parentOrigin = ALLOWED_PARENTS.find((o) => document.referrer.startsWith(o));

const DEALS = [
  { sku: 'P6', category: 'meat-fish', name: 'Fresh Salmon', price: 15, was: 24, image: 'images/product-thumb-6.png' },
  { sku: 'P11', category: 'drinks', name: 'Pure Squeezed No Pulp Orange Juice', price: 12, was: 24, image: 'images/product-thumb-11.png' },
  { sku: 'P14', category: 'fruits', name: 'Fresh Green Celery', price: 9, was: 24, image: 'images/product-thumb-14.png' },
  { sku: 'P19', category: 'drinks', name: 'Sunstar Fresh Melon Juice', price: 14, was: 24, image: 'images/product-thumb-19.png' },
];

// URL state: the shop puts the shared category in this page's own query string
// (src="http://localhost:3003/?category=drinks"), and the same link works standalone.
// No bundler here, so the allowlist is copied from CATEGORIES in libs/contracts/url-state.js.
// The URL is user input: anything not on the list is ignored.
const CATEGORY_IDS = ['fruits', 'bakery', 'dairy', 'drinks', 'pantry', 'meat-fish'];
const askedCategory = new URLSearchParams(location.search).get('category');
const category = CATEGORY_IDS.includes(askedCategory) ? askedCategory : null;
const shown = category ? DEALS.filter((d) => d.category === category) : DEALS;

function send(msg) {
  // Always name the exact target origin, never '*'.
  if (parentOrigin) window.parent.postMessage(msg, parentOrigin);
}

function el(tag, props = {}, children = []) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// <shop-price> is the shared @shop/ui web component (loaded from the shell's /ui/ URL in
// index.html). This app has no React and no bundler, and it still uses the shared UI.
function priceTag(price, was) {
  const tag = el('shop-price', { textContent: `$${price.toFixed(2)}` }); // shown until the component loads
  tag.setAttribute('value', price);
  tag.setAttribute('was', was);
  return tag;
}
const list = document.getElementById('deals');

const cards = new Map(); // sku -> { deal, priceTag, editor }

for (const deal of shown) {
  const { sku, name, price, was, image } = deal;
  const button = el('button', { type: 'button', className: 'ui-btn ui-btn--block', textContent: 'Add to cart' });
  button.addEventListener('click', () => {
    send({ type: 'cart:item-added', item: { sku, name, price, image: new URL(image, location.href).href, qty: 1 } });
    button.textContent = 'Added ✓';
    button.classList.add('added');
    setTimeout(() => {
      button.textContent = 'Add to cart';
      button.classList.remove('added');
    }, 1200);
  });

  list.append(
    el('li', {}, [
      el('img', { src: image, alt: name }),
      el('h3', { textContent: name }),
      cards.set(sku, { deal, priceTag: priceTag(price, was), editor: el('div', { className: 'editor' }) }).get(sku).priceTag,
      button,
      cards.get(sku).editor,
    ])
  );
}

// --- Sign-in, the Deals way: ask OUR backend. The browser sends the shop's session cookie to
// it by itself; no token comes through postMessage or the URL. Staff get an edit control,
// and the backend checks the permission again on every change.
async function api(path, options = {}) {
  const res = await fetch(path, { credentials: 'same-origin', ...options });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${data.error || ''}`.trim());
  return data;
}

function showPrices(prices) {
  for (const [sku, { deal, priceTag: tag }] of cards) {
    if (Number.isFinite(prices[sku])) {
      deal.price = prices[sku];
      tag.setAttribute('value', prices[sku]);
      tag.textContent = `$${prices[sku].toFixed(2)}`;
    }
  }
}

function addEditor(sku, { deal, editor }) {
  const input = el('input', { type: 'number', step: '0.01', min: '0.5', value: deal.price, ariaLabel: 'Deal price' });
  const save = el('button', { type: 'button', className: 'ui-btn ui-btn--outline', textContent: 'Save price · staff' });
  const status = el('small', { className: 'status' });
  save.addEventListener('click', async () => {
    status.textContent = '';
    try {
      const r = await api(`/api/deals/${sku}/price`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json', 'x-shop-csrf': '1' },
        body: JSON.stringify({ price: Number(input.value) }),
      });
      showPrices({ [sku]: r.price });
      status.textContent = 'Saved ✓';
    } catch (err) {
      status.textContent = err.message;
    }
  });
  editor.replaceChildren(input, save, status);
}

Promise.all([api('/api/me'), api('/api/prices')])
  .then(([me, prices]) => {
    showPrices(prices);
    document.getElementById('who').textContent = me.name ? `signed in: ${me.name}` : 'guest';
    if (me.canEditPrices) for (const [sku, card] of cards) addEditor(sku, card);
    sendHeight();
  })
  .catch(() => {}); // backend unreachable: the static deals still show

document.getElementById('standalone').hidden = Boolean(parentOrigin);
document.getElementById('none').hidden = shown.length > 0;
if (category) document.getElementById('filter').textContent = `category: ${category}`;

// An iframe cannot size itself in the parent page.
// Measure the body, not documentElement.scrollHeight: that is never smaller than
// the iframe itself, so the frame could grow but never shrink back.
// Send once now as well: Chrome pauses rendering (and ResizeObserver) in an
// off-screen cross-origin iframe, and the deals start below the fold.
const sendHeight = () => send({ type: 'deals:resize', height: Math.ceil(document.body.getBoundingClientRect().height) });
new ResizeObserver(sendHeight).observe(document.body);
sendHeight();

send({ type: 'deals:ready' });
