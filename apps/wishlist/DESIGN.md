# Wishlist design

## Decisions

Wishlist owns its state in `apps/wishlist/src/store.js`. It keeps product snapshots
(`sku`, `name`, `price`, and `image`) under the `wishlist:items` key in
`localStorage`, so the list survives a page reload without depending on the Cart or
Products apps. The store replaces its items array on changes, notifies its React
subscribers, and publishes the current SKUs through `@shop/contracts`.

Products and Wishlist communicate only through contract events. Product cards
subscribe to state changes before requesting the current SKU list. Wishlist also
broadcasts its state when it starts and answers state requests. This handles either
remote loading first: a request sent before Wishlist listens is covered by its
startup broadcast, and a request sent after it listens receives a response.

The shell owns the header heart and offcanvas. It loads the Wishlist badge and panel
as a runtime remote using `WISHLIST_URL`, defaulting to `http://localhost:3010`.
Keeping the heart in the shell means it remains visible if Wishlist is unavailable;
the shell provides a panel fallback. The remote shares React, React DOM, and
`@shop/ui` as singletons, and uses the shared UI components and theme tokens.

Moving an item to Cart publishes the existing `cart:item-added` contract event and
then removes that SKU from Wishlist. The Cart remains the owner of cart state.

## Trade-offs

Browser storage is simple and keeps this demo independent of a backend, but it is
limited to one browser profile and origin. It does not synchronize across devices
or signed-in users, and stored product details can become stale. If browser storage
is blocked or full, the store logs the failure and continues to work for the current
page, but those changes will not survive a reload. The event protocol is for apps in
the same page; it is not a cross-tab messaging mechanism.

## Production changes

For a signed-in shop, I would persist SKU membership through a Wishlist API tied to
the authenticated user, with server-side validation and conflict handling. The
client could fetch current product details from the catalog rather than treating a
saved name, image, or price as authoritative. I would also define explicit loading
and retry states and test remote failure and recovery in the shell. If cross-tab
updates were required, I would add a `storage` listener or `BroadcastChannel` and
specify how updates are reconciled.
