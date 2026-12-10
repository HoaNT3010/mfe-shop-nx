import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { registerRemotes, loadRemote } from '@module-federation/enhanced/runtime';
import { publishCartItemAdded } from '@shop/contracts';
import ErrorBoundary from './ErrorBoundary';

// The shell (Explore team) owns the page: header, hero, categories, blog teaser
// and footer are plain HTML in public/index.html. The slots marked data-mfe are
// filled at runtime by other teams' micro frontends.

// Remote URLs come from config, not from the build:
// the same shell build works in every environment.
registerRemotes([
  { name: 'products', entry: `${process.env.PRODUCTS_URL}/mf-manifest.json` },
  { name: 'cart_mfe', entry: `${process.env.CART_URL}/mf-manifest.json` },
]);

const ProductSection = lazy(() => loadRemote('products/ProductSection'));
const CartBadge = lazy(() => loadRemote('cart_mfe/CartBadge'));
const CartDrawer = lazy(() => loadRemote('cart_mfe/CartDrawer'));

function Unavailable({ what }) {
  return (
    <div className="container-lg my-4">
      <div className="alert alert-light border text-center mb-0">
        {what} are temporarily unavailable. The rest of the shop still works.
      </div>
    </div>
  );
}

function mount(id, name, element, fallback) {
  const el = document.getElementById(id);
  if (!el) return;
  createRoot(el).render(
    <ErrorBoundary name={name} fallback={fallback}>
      <Suspense fallback={null}>{element}</Suspense>
    </ErrorBoundary>
  );
}

mount('products-best', 'products', <ProductSection title="Best selling products" list="best" />, <Unavailable what="Products" />);
mount('products-featured', 'products', <ProductSection title="Featured products" list="featured" />, <Unavailable what="Products" />);
mount('products-latest', 'products', <ProductSection title="Just arrived" list="latest" />, <Unavailable what="Products" />);
mount('cart-badge', 'cart', <CartBadge />, null);
mount('cart-drawer', 'cart', <CartDrawer />, <p className="text-body-secondary">The cart is temporarily unavailable.</p>);

// iframe integration: the Deals page is another app on another origin.
// Accept messages only from that exact origin, check their shape, then
// re-publish on the shared contract so the Cart MFE reacts.
const DEALS_URL = process.env.DEALS_URL;
const dealsOrigin = new URL(DEALS_URL).origin;
const dealsFrame = document.getElementById('deals-frame');

if (dealsFrame) {
  let ready = false;
  window.addEventListener('message', (e) => {
    if (e.origin !== dealsOrigin) return; // never trust other origins
    const msg = e.data || {};
    if (msg.type === 'deals:ready') ready = true;
    if (msg.type === 'deals:resize' && Number.isFinite(msg.height)) dealsFrame.style.height = `${msg.height}px`;
    if (msg.type === 'cart:item-added' && typeof msg.item?.sku === 'string' && Number.isFinite(msg.item?.price)) {
      publishCartItemAdded(msg.item);
    }
  });
  dealsFrame.src = DEALS_URL;
  // An iframe gives no reliable load error, so a timeout is the fallback signal.
  setTimeout(() => {
    if (!ready) {
      dealsFrame.classList.add('d-none');
      document.getElementById('deals-fallback').classList.remove('d-none');
    }
  }, 4000);
}

// Demo aid: outline every micro frontend and the team that owns it.
const mfeToggle = document.getElementById('mfe-toggle');
const setBoundaries = (on) => {
  document.body.classList.toggle('show-mfe', on);
  mfeToggle.textContent = on ? 'Hide MFE boundaries' : 'Show MFE boundaries';
};
mfeToggle.addEventListener('click', () => setBoundaries(!document.body.classList.contains('show-mfe')));
// ?boundaries=1 turns them on at load (the demo portal uses this).
if (new URLSearchParams(location.search).has('boundaries')) setBoundaries(true);
