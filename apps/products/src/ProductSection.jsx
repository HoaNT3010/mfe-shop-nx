import { useState } from 'react';
import { CATALOG, LISTS } from './catalog';
import { publishCartItemAdded } from '@shop/contracts';

// Demo step 2: change this badge text, save, and refresh the shop.
// Only the Products MFE rebuilds; the shell is never touched.
const BADGE = '10% OFF';

const money = (n) => `$${n.toFixed(2)}`;

function Stars() {
  return (
    <span className="rating">
      {[0, 1, 2, 3].map((i) => (
        <svg key={i} width="18" height="18" className="text-warning"><use xlinkHref="#star-full" /></svg>
      ))}
      <svg width="18" height="18" className="text-warning"><use xlinkHref="#star-half" /></svg>
    </span>
  );
}

function ProductCard({ product }) {
  const [qty, setQty] = useState(1);

  const addToCart = (e) => {
    e.preventDefault();
    // Publish a domain event through the shared contract in libs/contracts.
    // The Cart MFE listens for it; Products never imports anything from Cart.
    publishCartItemAdded({ sku: product.sku, name: product.name, price: product.price, image: product.image, qty });
  };

  return (
    <div className="col">
      <div className="product-item">
        <figure>
          <a href="#" title={product.name}>
            <img src={product.image} alt={product.name} className="tab-image" />
          </a>
        </figure>
        <div className="d-flex flex-column text-center">
          <h3 className="fs-6 fw-normal">{product.name}</h3>
          <div>
            <Stars />
            <span>({product.reviews})</span>
          </div>
          <div className="d-flex justify-content-center align-items-center gap-2">
            {product.oldPrice && <del>{money(product.oldPrice)}</del>}
            <span className="text-dark fw-semibold">{money(product.price)}</span>
            <span className="badge border border-dark-subtle rounded-0 fw-normal px-1 fs-7 lh-1 text-body-tertiary">{BADGE}</span>
          </div>
          <div className="button-area p-3 pt-0">
            <div className="row g-1 mt-2">
              <div className="col-3">
                <input
                  type="number"
                  min="1"
                  className="form-control border-dark-subtle input-number quantity"
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                />
              </div>
              <div className="col-7">
                <a href="#" className="btn btn-primary rounded-1 p-2 fs-7 btn-cart" onClick={addToCart}>
                  <svg width="18" height="18"><use xlinkHref="#cart" /></svg> Add to Cart
                </a>
              </div>
              <div className="col-2">
                <a href="#" className="btn btn-outline-dark rounded-1 p-2 fs-6" onClick={(e) => e.preventDefault()}>
                  <svg width="18" height="18"><use xlinkHref="#heart" /></svg>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Exposed module: the shell decides where a section goes and which list it shows.
export default function ProductSection({ title, list = 'best' }) {
  const items = LISTS[list].map((sku) => CATALOG.find((p) => p.sku === sku)).filter(Boolean);
  return (
    <section className="pb-5">
      <div className="container-lg">
        <div className="section-header d-flex flex-wrap justify-content-between my-4">
          <h2 className="section-title">{title}</h2>
          <div className="d-flex align-items-center">
            <a href="#" className="btn btn-primary rounded-1">View All</a>
          </div>
        </div>
        <div className="product-grid row row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-3 row-cols-xl-4 row-cols-xxl-5">
          {items.map((p) => <ProductCard key={p.sku} product={p} />)}
        </div>
      </div>
    </section>
  );
}
