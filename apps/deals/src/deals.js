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
      priceTag(price, was),
      button,
    ])
  );
}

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
