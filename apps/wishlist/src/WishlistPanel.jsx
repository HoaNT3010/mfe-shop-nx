import { useWishlist, removeWishlistItem } from "./store";
import { Button, money, Badge } from "@shop/ui";
import { publishCartItemAdded } from "@shop/contracts";

const WishlistPanel = () => {
  const items = useWishlist();
  const moveToCart = (item) => {
    publishCartItemAdded({
      sku: item.sku,
      name: item.name,
      price: item.price,
      image: item.image,
      qty: 1,
    });
    removeWishlistItem(item.sku);
  };

  return (
    <>
      <h2 className="d-flex justify-content-between align-items-center text-primary fw-bold mb-3">
        Your wishlist
        <Badge tone="count">{items.length}</Badge>
      </h2>
      <section className="card p-3">
        {items.length === 0 ? (
          <p className="mb-0">Your wishlist is empty.</p>
        ) : (
          <ul className="list-group">
            {items.map((item) => (
              <li
                key={item.sku}
                className="list-group-item d-flex align-items-center"
                data-testid="wishlist-item"
                style={{
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                <div
                  aria-hidden="true"
                  style={{
                    width: "56px",
                    height: "72px",
                    display: "grid",
                    placeItems: "center",
                    flex: "0 0 56px",
                  }}
                >
                  <img
                    src={item.image}
                    alt=""
                    style={{
                      maxWidth: "100%",
                      maxHeight: "100%",
                      width: "auto",
                      height: "auto",
                      objectFit: "contain",
                    }}
                  />
                </div>
                <div style={{ flex: "1 1 180px", minWidth: "160px" }}>
                  <h3 className="fs-5 fw-bold mb-0">{item.name}</h3>
                  <span className="fs-5 fw-bold">{money(item.price)}</span>
                </div>
                <div
                  className="d-flex align-items-center"
                  style={{ gap: "12px", marginLeft: "auto", flex: "0 0 auto" }}
                >
                  <Button
                    type="button"
                    data-testid="wishlist-move"
                    style={{ whiteSpace: "nowrap" }}
                    onClick={() => moveToCart(item)}
                  >
                    Move to cart
                  </Button>
                  <button
                    type="button"
                    className="btn-close"
                    data-testid="wishlist-remove"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => removeWishlistItem(item.sku)}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="small text-body-secondary mt-3 mb-0">Wishlist MFE, served by the Wishlist team from :3010</p>
    </>
  );
};

export default WishlistPanel;
