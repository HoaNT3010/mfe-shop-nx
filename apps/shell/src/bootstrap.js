import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { registerRemotes, loadRemote } from '@module-federation/enhanced/runtime';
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

// Demo aid: outline every micro frontend and the team that owns it.
document.getElementById('mfe-toggle').addEventListener('click', (e) => {
  const on = document.body.classList.toggle('show-mfe');
  e.currentTarget.textContent = on ? 'Hide MFE boundaries' : 'Show MFE boundaries';
});
