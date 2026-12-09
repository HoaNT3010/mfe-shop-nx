import { useCart, removeItem } from './store';

const money = (n) => `$${n.toFixed(2)}`;

// Rendered inside the shell's off-canvas panel, owned by the Cart team.
export default function CartDrawer() {
  const items = useCart();
  const count = items.reduce((n, i) => n + i.qty, 0);
  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  return (
    <div className="order-md-last">
      <h4 className="d-flex justify-content-between align-items-center mb-3">
        <span className="text-primary">Your cart</span>
        <span className="badge bg-primary rounded-pill">{count}</span>
      </h4>
      <ul className="list-group mb-3">
        {items.length === 0 && (
          <li className="list-group-item text-body-secondary">Your cart is empty. Add something tasty!</li>
        )}
        {items.map((i) => (
          <li key={i.sku} className="list-group-item d-flex justify-content-between align-items-center lh-sm gap-2">
            <img src={i.image} alt="" width="40" height="40" style={{ objectFit: 'contain' }} />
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
      <button className="w-100 btn btn-primary btn-lg" type="button" disabled={!items.length}>
        Continue to checkout
      </button>
      <p className="small text-body-secondary mt-3 mb-0">Cart MFE, served by the Checkout team from :3002</p>
    </div>
  );
}
