import { useState, useSyncExternalStore, useEffect } from "react";
import { CATALOG, LISTS } from "./catalog";
import {
  CATEGORIES,
  SORTS,
  apiFetch,
  can,
  onUrlStateChange,
  publishCartItemAdded,
  readUrlState,
  writeUrlState,
} from "@shop/contracts";
import { Badge, Button, Price, money } from "@shop/ui"; // shared UI, a Module Federation singleton
import {
  FORCE_STAFF_UI,
  refreshPrices,
  usePricing,
  useSession,
} from "./access";
import {
  onWishlistStateChanged,
  publishWishlistStateRequest,
  publishWishlistToggleRequest,
} from "@shop/contracts";

// Demo step 2: change this badge text, save, and refresh the shop.
// Only the Products MFE rebuilds; the shell is never touched.
const BADGE = "10% OFF";

function Stars() {
  return (
    <span className="rating">
      {[0, 1, 2, 3].map((i) => (
        <svg key={i} width="18" height="18" className="text-warning">
          <use xlinkHref="#star-full" />
        </svg>
      ))}
      <svg width="18" height="18" className="text-warning">
        <use xlinkHref="#star-half" />
      </svg>
    </span>
  );
}

// Staff only: change a price through the shop API. The button is shown when the session
// can('prices:write'), but that is only UX: the API checks the permission itself.
function PriceEditor({ sku, price }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(price));
  const [error, setError] = useState("");

  const save = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await apiFetch(`/api/prices/${sku}`, {
        method: "PUT",
        body: { price: Number(value) },
      });
      await refreshPrices();
      setEditing(false);
    } catch (err) {
      setError(`${err.status ?? ""} ${err.message}`.trim()); // e.g. "403 missing permission prices:write"
    }
  };

  if (!editing) {
    return (
      <button
        type="button"
        className="ui-btn ui-btn--outline mt-2 mx-auto"
        style={{ padding: "2px 10px", fontSize: 12 }}
        onClick={() => setEditing(true)}
      >
        Edit price · staff
      </button>
    );
  }
  return (
    <form
      className="d-flex flex-wrap justify-content-center align-items-center gap-1 mt-2"
      onSubmit={save}
    >
      <input
        className="form-control form-control-sm"
        style={{ width: 80 }}
        type="number"
        step="0.01"
        min="0.5"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label="New price"
      />
      <button
        type="submit"
        className="ui-btn"
        style={{ padding: "2px 10px", fontSize: 12 }}
      >
        Save
      </button>
      <button
        type="button"
        className="ui-btn ui-btn--outline"
        style={{ padding: "2px 10px", fontSize: 12 }}
        onClick={() => setEditing(false)}
      >
        Cancel
      </button>
      {error && (
        <span
          className="w-100 small text-danger"
          role="alert"
          data-testid="price-error"
        >
          {error}
        </span>
      )}
    </form>
  );
}

function ProductCard({ product: catalogProduct, wishlistSkus }) {
  const [qty, setQty] = useState(1);
  const session = useSession();
  const { prices, memberDiscount } = usePricing();
  const product = {
    ...catalogProduct,
    price: prices[catalogProduct.sku] ?? catalogProduct.price,
  };
  const memberPrice = can("prices:member", session)
    ? product.price * (1 - memberDiscount)
    : null;
  const isWishlisted = wishlistSkus.includes(product.sku);
  const toggleWishlist = () => {
    publishWishlistToggleRequest({
      sku: product.sku,
      name: product.name,
      price: product.price,
      image: product.image,
    });
  };

  const addToCart = (e) => {
    e.preventDefault();
    // Publish a domain event through the shared contract in libs/contracts.
    // The Cart MFE listens for it; Products never imports anything from Cart.
    publishCartItemAdded({
      sku: product.sku,
      name: product.name,
      price: product.price,
      image: product.image,
      qty,
    });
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
            <Price value={product.price} was={product.oldPrice} />
            <Badge tone="sale">{BADGE}</Badge>
          </div>
          {memberPrice !== null && memberDiscount > 0 && (
            <div className="small" data-testid="member-price">
              <Badge tone="brand">Member {money(memberPrice)}</Badge>
            </div>
          )}
          {(can("prices:write", session) || FORCE_STAFF_UI) && (
            <PriceEditor
              key={product.price}
              sku={product.sku}
              price={product.price}
            />
          )}
          <div className="button-area p-3 pt-0">
            <div className="row g-1 mt-2">
              <div className="col-3">
                <input
                  type="number"
                  min="1"
                  className="form-control border-dark-subtle input-number quantity"
                  value={qty}
                  onChange={(e) =>
                    setQty(Math.max(1, Number(e.target.value) || 1))
                  }
                />
              </div>
              <div className="col-7">
                <Button block className="btn-cart" onClick={addToCart}>
                  <svg width="18" height="18">
                    <use xlinkHref="#cart" />
                  </svg>{" "}
                  Add to Cart
                </Button>
              </div>
              <div className="col-2">
                <button
                  type="button"
                  className="btn btn-outline-dark rounded-1 p-2 fs-6"
                  data-testid="wishlist-toggle"
                  aria-pressed={isWishlisted}
                  aria-label={
                    isWishlisted
                      ? `Remove ${product.name} from wishlist`
                      : `Add ${product.name} to wishlist`
                  }
                  onClick={toggleWishlist}
                >
                  <svg
                    width="18"
                    height="18"
                    aria-hidden="true"
                    className={
                      isWishlisted ? "text-danger" : "text-body-secondary"
                    }
                  >
                    <use xlinkHref="#heart" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// The shared URL state (category, q, sort), read through the contract in @shop/contracts.
// Products never imports the filter bar: whoever writes the URL, this re-renders.
// The snapshot is cached per query string, as useSyncExternalStore needs a stable value.
let cache = { search: null, state: {} };
function urlSnapshot() {
  if (cache.search !== location.search)
    cache = { search: location.search, state: readUrlState() };
  return cache.state;
}
const useUrlState = () => useSyncExternalStore(onUrlStateChange, urlSnapshot);

const SORTERS = {
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
  name: (a, b) => a.name.localeCompare(b.name),
};

function applyUrlState(items, { category, q, sort }) {
  let result = items;
  if (category) result = result.filter((p) => p.category === category);
  if (q)
    result = result.filter((p) =>
      p.name.toLowerCase().includes(q.toLowerCase()),
    );
  if (sort) result = [...result].sort(SORTERS[sort]);
  return result;
}

// Exposed module: the shell decides where a section goes and which list it shows.
// With `filterable`, the section follows the URL state: it searches the whole catalog.
export default function ProductSection({
  title,
  list = "best",
  filterable = false,
}) {
  const urlState = useUrlState();
  const filtering =
    filterable && Boolean(urlState.category || urlState.q || urlState.sort);
  const listed = LISTS[list]
    .map((sku) => CATALOG.find((p) => p.sku === sku))
    .filter(Boolean);
  const items = filtering ? applyUrlState(CATALOG, urlState) : listed;
  const summary = [
    urlState.category && CATEGORIES[urlState.category],
    urlState.q && `“${urlState.q}”`,
    urlState.sort && SORTS[urlState.sort].toLowerCase(),
  ].filter(Boolean);

  const [wishlistSkus, setWishlistSkus] = useState([]);
  useEffect(() => {
    const unsubscribe = onWishlistStateChanged(({ skus }) => {
      setWishlistSkus(skus);
    });

    publishWishlistStateRequest();
    return unsubscribe;
  }, []);

  return (
    <section className="pb-5" data-filtering={filtering ? "true" : undefined}>
      <div className="container-lg">
        <div className="section-header d-flex flex-wrap justify-content-between my-4">
          <h2 className="section-title">
            {filtering
              ? `${items.length} product${items.length === 1 ? "" : "s"}`
              : title}
            {filtering && (
              <small className="fs-6 fw-normal text-body-secondary ms-2">
                {summary.join(" · ")}
              </small>
            )}
          </h2>
          <div className="d-flex align-items-center">
            {filtering ? (
              <Button
                variant="outline"
                onClick={() =>
                  writeUrlState({ category: null, q: null, sort: null })
                }
              >
                Clear filters
              </Button>
            ) : (
              <a href="#" className="btn btn-primary rounded-1">
                View All
              </a>
            )}
          </div>
        </div>
        {items.length === 0 && (
          <p className="text-body-secondary">
            No products match these filters.
          </p>
        )}
        <div className="product-grid row row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-3 row-cols-xl-4 row-cols-xxl-5">
          {items.map((p) => (
            <ProductCard key={p.sku} product={p} wishlistSkus={wishlistSkus} />
          ))}
        </div>
      </div>
    </section>
  );
}
