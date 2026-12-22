import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { registerRemotes, loadRemote } from '@module-federation/enhanced/runtime';
import { getSession, onAuthChange, onUrlStateChange, publishCartItemAdded, readUrlState, urlWithState, writeUrlState } from '@shop/contracts';
import ErrorBoundary from './ErrorBoundary';
import FilterBar from './FilterBar';
import AccountMenu from './AccountMenu';

// The shell (Explore team) owns the page: header, hero, categories, blog teaser
// and footer are plain HTML in public/index.html. The slots marked data-mfe are
// filled at runtime by other teams' micro frontends.

// Remote URLs come from config, not from the build:
// the same shell build works in every environment.
registerRemotes([
  { name: 'products', entry: `${process.env.PRODUCTS_URL}/mf-manifest.json` },
  { name: 'cart_mfe', entry: `${process.env.CART_URL}/mf-manifest.json` },
  { name: 'wishlist_mfe', entry: `${process.env.WISHLIST_URL}/mf-manifest.json` },
]);

const ProductSection = lazy(() => loadRemote('products/ProductSection'));
const CartBadge = lazy(() => loadRemote('cart_mfe/CartBadge'));
const CartDrawer = lazy(() => loadRemote('cart_mfe/CartDrawer'));
const WishlistBadge = lazy(() => loadRemote('wishlist_mfe/WishlistBadge'));
const WishlistPanel = lazy(() => loadRemote('wishlist_mfe/WishlistPanel'));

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

mount('account-menu', 'account', <AccountMenu />, null);
mount('filter-bar', 'filter bar', <FilterBar />, null);
getSession(); // ask once who is signed in; every MFE then hears auth:changed

// Back from the sign-in page with #cart (the Cart's checkout sends guests there): reopen the cart.
if (location.hash === '#cart') {
  const openCart = () => window.bootstrap?.Offcanvas.getOrCreateInstance('#offcanvasCart').show();
  if (document.readyState === 'complete') openCart();
  else window.addEventListener('load', openCart);
}
mount('products-best', 'products', <ProductSection title="Best selling products" list="best" filterable />, <Unavailable what="Products" />);
mount('products-featured', 'products', <ProductSection title="Featured products" list="featured" />, <Unavailable what="Products" />);
mount('products-latest', 'products', <ProductSection title="Just arrived" list="latest" />, <Unavailable what="Products" />);
mount('cart-badge', 'cart', <CartBadge />, null);
mount('cart-drawer', 'cart', <CartDrawer />, <p className="text-body-secondary">The cart is temporarily unavailable.</p>);
mount('wishlist-badge', 'wishlist', <WishlistBadge />, null);
mount('wishlist-panel', 'wishlist', <WishlistPanel />, <Unavailable what="Wishlist" />);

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
  // URL state into the iframe: the category goes in the iframe's own query string, so the
  // Deals page works exactly as when opened on its own with ?category=..., and needs no
  // extra message type. Only the category is passed on.
  // Navigate it with location.replace(), not by setting src: a new src adds an entry to the
  // TAB's history, and Back would then step through the iframe instead of the shop's filters.
  const dealsSrc = ({ category }) => urlWithState(DEALS_URL, { category: category ?? null }).href;
  let currentDealsSrc = dealsSrc(readUrlState());
  dealsFrame.src = currentDealsSrc;
  onUrlStateChange((state) => {
    const next = dealsSrc(state);
    if (next === currentDealsSrc) return;
    currentDealsSrc = next;
    dealsFrame.contentWindow.location.replace(next); // allowed cross-origin: a parent may navigate its frame
  });
  // Sign-in or sign-out: reload the Deals page so it asks ITS backend again. Nothing about
  // the user is sent to it: its server reads the same session cookie (see apps/deals/server.mjs).
  onAuthChange(() => dealsFrame.contentWindow.location.replace(currentDealsSrc));
  // An iframe gives no reliable load error, so a timeout is the fallback signal.
  setTimeout(() => {
    if (!ready) {
      dealsFrame.classList.add('d-none');
      document.getElementById('deals-fallback').classList.remove('d-none');
    }
  }, 4000);
}

// The template's header search and category carousel write the same URL state.
const searchForm = document.getElementById('search-form');
if (searchForm) {
  const input = searchForm.querySelector('input');
  input.value = readUrlState().q ?? '';
  onUrlStateChange((state) => (input.value = state.q ?? ''));
  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    writeUrlState({ q: input.value });
    document.getElementById('filter-bar')?.scrollIntoView({ behavior: 'smooth' });
  });
}
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[data-category]');
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return; // let "open in new tab" use the real href
  e.preventDefault();
  writeUrlState({ category: link.dataset.category });
  document.getElementById('filter-bar')?.scrollIntoView({ behavior: 'smooth' });
});

// Demo aid: outline every micro frontend and the team that owns it.
const mfeToggle = document.getElementById('mfe-toggle');
const setBoundaries = (on) => {
  document.body.classList.toggle('show-mfe', on);
  mfeToggle.textContent = on ? 'Hide MFE boundaries' : 'Show MFE boundaries';
};
mfeToggle.addEventListener('click', () => setBoundaries(!document.body.classList.contains('show-mfe')));
// ?boundaries=1 turns them on at load (the demo portal uses this).
if (new URLSearchParams(location.search).has('boundaries')) setBoundaries(true);
