import { useEffect, useState, useSyncExternalStore } from 'react';
import { apiFetch, can, currentSession, getSession, loginUrl, onAuthChange } from '@shop/contracts';
import { Badge, Button, money } from '@shop/ui'; // shared UI, a Module Federation singleton
import { useCart, removeItem, clearCart } from './store';

function useSession() {
  useEffect(() => void getSession(), []);
  return useSyncExternalStore(onAuthChange, currentSession);
}

// "My orders": only for a session with orders:read, and the API returns only this user's orders.
function MyOrders({ session, reloadKey }) {
  const [orders, setOrders] = useState(null);
  const signedIn = Boolean(session.user);
  useEffect(() => {
    if (!signedIn || !can('orders:read', session)) return setOrders(null);
    apiFetch('/api/orders')
      .then((d) => setOrders(d.orders))
      .catch(() => setOrders(null));
  }, [signedIn, session, reloadKey]);
  if (!orders) return null;
  return (
    <div className="mt-4" data-testid="my-orders">
      <h5 className="mb-2">My orders</h5>
      <ul className="list-group small">
        {orders.length === 0 && <li className="list-group-item text-body-secondary">No orders yet.</li>}
        {orders.map((o) => (
          <li key={o.id} className="list-group-item d-flex justify-content-between">
            <span>
              <strong>{o.id}</strong> · {o.date} · {o.items.reduce((n, i) => n + i.qty, 0)} item(s)
            </span>
            <span>{money(o.total)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Rendered inside the shell's off-canvas panel, owned by the Cart team.
export default function CartDrawer() {
  const items = useCart();
  const session = useSession();
  const [placed, setPlaced] = useState(null);
  const [error, setError] = useState('');

  // Checkout needs a signed-in user. A guest goes to the central sign-in page and comes back here.
  const checkout = async () => {
    setError('');
    if (!session.user) {
      location.assign(loginUrl(location.pathname + location.search + '#cart'));
      return;
    }
    try {
      // Only SKUs and quantities: the API prices the order itself (member discount included).
      const order = await apiFetch('/api/orders', { method: 'POST', body: { items: items.map(({ sku, name, qty }) => ({ sku, name, qty })) } });
      setPlaced(order);
      clearCart();
    } catch (err) {
      setError(err.status === 401 ? 'Your session has ended. Sign in again.' : `Checkout failed: ${err.message}`);
    }
  };

  const count = items.reduce((n, i) => n + i.qty, 0);
  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  return (
    <div className="order-md-last">
      <h4 className="d-flex justify-content-between align-items-center mb-3">
        <span className="text-primary">Your cart</span>
        <Badge tone="count">{count}</Badge>
      </h4>
      <ul className="list-group mb-3">
        {items.length === 0 && (
          <li className="list-group-item text-body-secondary">Your cart is empty. Add something tasty!</li>
        )}
        {items.map((i) => (
          <li key={i.sku} className="list-group-item d-flex justify-content-between align-items-center lh-sm gap-2">
            {i.image && <img src={i.image} alt="" width="40" height="40" style={{ objectFit: 'contain' }} />}
            <div className="flex-grow-1">
              <h6 className="my-0">{i.name}</h6>
              <small className="text-body-secondary">Qty {i.qty}</small>
            </div>
            <span className="text-body-secondary">{money(i.price * i.qty)}</span>
            <button type="button" className="btn-close" aria-label="Remove" onClick={() => removeItem(i.sku)} />
          </li>
        ))}
        <li className="list-group-item d-flex justify-content-between">
          <span>Total (USD)</span>
          <strong>{money(total)}</strong>
        </li>
      </ul>
      <Button block size="lg" disabled={!items.length} onClick={checkout}>
        {session.user ? 'Continue to checkout' : 'Sign in to check out'}
      </Button>
      {placed && (
        <div className="alert alert-success small mt-3 mb-0" data-testid="order-placed">
          Order <strong>{placed.id}</strong> placed: {money(placed.total)}, priced by the server.
        </div>
      )}
      {error && <div className="alert alert-danger small mt-3 mb-0">{error}</div>}
      <MyOrders session={session} reloadKey={placed?.id} />
      <p className="small text-body-secondary mt-3 mb-0">Cart MFE, served by the Checkout team from :3002</p>
    </div>
  );
}
