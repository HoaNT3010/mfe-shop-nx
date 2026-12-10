# mfe-shop-nx

The same shop demo as `../mfe-shop-demo`, run as an **Nx** monorepo (Nx 24, on top of the pnpm workspace).
The apps are unchanged; Nx adds one-command startup, a project graph, build caching and `nx affected`.

A grocery shop split into micro frontends, built on the free **Organic** HTML template
(by [TemplatesJungle](https://templatesjungle.com/), distributed by [ThemeWagon](https://themewagon.com)).
The template's credit link in the footer must stay; see `apps/shell/public/TEMPLATE-LICENSE.txt`.

| App | Team | Approach | Port | Owns |
|---|---|---|---|---|
| `apps/shell` | Explore | Module Federation host | 3000 | Header, hero, categories, blog teaser, footer |
| `apps/products` | Products | Module Federation remote | 3001 | Product sections (`./ProductSection`) |
| `apps/cart` | Checkout | Module Federation remote | 3002 | Cart badge in the header, cart drawer (`./CartBadge`, `./CartDrawer`) |
| `apps/web` | Platform | Next.js main zone (router) | 4000 | The public domain: `/blog` goes to the blog zone, everything else to the shop |
| `apps/blog` | Content | Next.js zone | 4001 | `/blog` pages (`assetPrefix: '/blog-static'`) |
| `apps/deals` | Promotions | **iframe** (plain HTML/JS, no framework) | 3003 | The "Weekly deals" block under Best selling products |
| `apps/fragments` | Marketing, Products, Stores | **SSI** fragment server (plain Node) | 3004 | HTML fragments: promo bar, best sellers, store hours, footer links |
| `apps/ssi` | Platform | **SSI** gateway (plain Node, nginx-compatible) | 3005 | The "Our stores" page at `/stores`, composed on the server |
| `apps/portal` | (presenter) | Demo tool, not part of the shop | 4400 | Switch between the apps, see which are up, stop/start them |

Bootstrap and Swiper are bundled locally, so the demo works offline.

## Run it

Requires Node 20+ and pnpm (`npm i -g pnpm` or `corepack enable`).

```bash
pnpm install
pnpm dev        # = nx run-many -t dev: starts all eight apps and the demo portal
```

Run one app on its own: `npx nx dev products` (any project name works).

Open **http://localhost:4000**. That's the one domain users see.

## Demo runbook

### Demo portal

**Open http://localhost:4400 first.** The left sidebar lists every app with a live status dot; the selected app fills the rest of the screen.

- Press **0–9** to switch: 1 Shop, 2 Blog zone, 3 Products, 4 Cart, 5 Deals, 6 Shell only, 7 Nx graph (opens a new tab; run
  `npx nx graph --port 4211` first), 8 the Products `mf-manifest.json`, 9 Our stores (SSI), 0 the SSI fragment server. **R** reloads the frame, **B** toggles MFE boundaries
  (the shop and shell load with `?boundaries=1`). After clicking inside the page, click the sidebar first: keys go to whichever has focus.
- **Stop / Start** next to each app: for the outage step, press **Stop** on Products (its dot turns red in about a second), press **R**
  on the Shop to see the fallback, then **Start** (back in about 6 seconds) and **R** again.
- The portal's server listens on 127.0.0.1 only, accepts Stop/Start only for the six known apps, and rejects requests from other
  web pages (Origin check). Apps it starts log to `.logs/<app>.log`.

### Steps


1. **Open http://localhost:4000** and click **Show MFE boundaries** (bottom right). Red outlines are other teams' micro frontends, and purple is the shell.
   Click **Add to Cart**: the badge on the bag icon and the cart drawer update. Products publishes a `cart:item-added` event,
   Cart listens to it, and neither imports the other. Both use the event contract in `libs/contracts` (`@shop/contracts`).
2. **Change and redeploy only Products.** In `apps/products/src/ProductSection.jsx`, change `BADGE = '10% OFF'` to `'SALE'` and save.
   The shop reloads by itself (live reload from the Products dev server) and every product shows SALE. The shell was never rebuilt.
   (Hot module replacement is off for the remotes: their hot updates would run inside the host page and fail there.)
3. **Stop the Products app** (kill whatever listens on :3001, or run without it: `npx nx run-many -t dev -p shell cart blog web --exclude-task-dependencies`).
   Refresh: the product sections show a fallback message, and the header, cart and blog keep working. Nx keeps the other four running.
   Bring it back with `npx nx dev products`.
4. **DevTools → Network.** React is downloaded once, even though three apps use it (shared singleton).
5. **Click a post in "Our Recent Blog".** `/blog/...` is served by a different Next.js app through the main zone's rewrites, so it's a full page load.
   Inside the blog, links are soft navigations (`next/link`). The **Shop** link is a plain `<a>`, so going back is a full page load.
6. **The iframe: Weekly deals.** Click **Show MFE boundaries**: the block under Best selling products is labelled *Deals · iframe · :3003*.
   It is a separate page on another origin, with its own CSS (no Bootstrap, no React).
   - Click **Add to cart** inside it: the header badge and the cart drawer update, with the deal's image served from :3003.
     The iframe can't touch the page, so it calls `parent.postMessage(...)` with the shop's exact origin. The shell accepts messages
     only from `http://localhost:3003`, checks their shape and re-publishes them on `@shop/contracts`, so Cart reacts as usual.
   - **Spoof test.** In DevTools on the shop page, run
     `window.postMessage({type:'cart:item-added',item:{sku:'X',name:'Hack',price:1,image:'',qty:1}}, '*')`.
     Nothing happens: the message comes from :4000, not :3003, and the shell drops it.
   - **Stop Deals** (kill whatever listens on :3003) and reload. After about 4 seconds the block becomes
     "Weekly deals are temporarily unavailable" and the rest of the shop works. An iframe gives no reliable load error, so the shell
     waits for a `deals:ready` message and falls back on a timeout. Bring it back with `npx nx dev deals`.
   - Open http://localhost:3003 on its own: it explains that there is no shop around it. The page also sends
     `Content-Security-Policy: frame-ancestors http://localhost:3000 http://localhost:4000`, so no other site can frame it.

### iframe vs Module Federation

| | iframe (Deals) | Module Federation (Products, Cart) |
|---|---|---|
| Isolation | Total: CSS, JS, globals, framework, and a separate origin for security | Shared page: CSS and globals can clash (see the `cart` gotcha below) |
| Tech | Anything that serves HTML | Must agree on the module system and shared libs (React) |
| Setup | Simple: a URL | Bundler config, shared singletons, manifests |
| Communication | `postMessage` plumbing, with origin checks both ways | Plain function calls, events and shared state |
| Layout | The iframe can't size itself: it reports its height | Normal page flow |
| Cost | No shared React or state, a heavier page, weaker SEO and accessibility | One React, one page |

Use an iframe for content you want sealed off (third-party widgets, legacy apps, payment forms); use Module Federation for parts of one product.

7. **SSI: Our stores.** Click **Stores** in the shop header (or press **9** in the portal). http://localhost:4000/stores is composed
   **on the server** from four fragments owned by different teams, then sent to the browser as one finished page.
   - **View source** (Cmd+Option+U): plain HTML, no `<!--# include -->` left and no `<script>` at all. Reload: the
     "Rendered on the server at …" time changes, so every request is composed fresh.
   - `?boundaries=1` outlines each fragment and its team; the gateway applies it on the server (`<!--# if expr="$arg_boundaries" -->`).
   - DevTools → Network → the `stores` document → Response headers: `X-SSI-Includes` lists each include with its status and time.
   - **Slow fragment:** open `/stores?slow=1`. It adds a "Live stock" fragment that takes 3 seconds; the gateway gives each
     include 1 second, so the page still arrives in about 1 second, with that box replaced by its fallback.
   - **Stop the fragment server** (press **0** in the portal, then **Stop**) and reload: the page still renders, and each
     fragment shows its own fallback text (the `stub` blocks in the template). Start it again.

### Server-Side Includes (SSI)

SSI is the oldest way to compose a page from parts: the page template contains directives like
`<!--# include virtual="/fragments/store-hours" stub="hours_down" -->`, and the web server replaces each one with the
response of that URL before sending the page. Each team owns a fragment endpoint; the Platform team owns the template.

- `apps/ssi/src/stores.html`: the template, in **nginx's SSI syntax** (`include virtual`, `stub` + `block` for fallbacks, `if expr="$arg_…"`)
- `apps/ssi/src/ssi.js` + `server.mjs`: a ~60-line gateway that does what nginx (`ssi on;`) or a CDN edge (ESI on Akamai,
  Fastly, Varnish) does: fetch all includes **in parallel**, each with a **1 second timeout**, and paste them in
- `apps/fragments`: the teams' fragment endpoints. They return HTML pieces, not pages, and are not meant to be public
- `apps/ssi/nginx.conf.example`: the same setup with real nginx (`ssi on`, `ssi_silent_errors`, `proxy_read_timeout 1s`,
  `internal` fragments). It works with the same template unchanged:
  `nginx -p "$PWD/apps/ssi" -c nginx.conf.example`, then http://localhost:3006/stores. nginx is not needed for the demo.

**Pros:** no JavaScript needed, so the first paint is fast and complete; great for SEO; each fragment can be cached on its own
(store hours for a minute, best sellers not at all); any backend tech can produce a fragment; simple to reason about.
**Cons:** composition needs a server or edge in front of the page; no interactivity unless you add client JS (and hydration) on top;
the slowest fragment delays the whole page unless every include has a timeout and a fallback; fragments share one page,
so CSS can still clash.

### Four ways to compose, side by side

| | SSI (Our stores) | Module Federation (Products, Cart) | Multi-Zones (Blog) | iframe (Deals) |
|---|---|---|---|---|
| Where parts are joined | On the server/edge, per request | In the browser, at runtime | Per URL, by routing | In the browser, as separate documents |
| Unit | HTML fragment | JS module (React component) | Whole page / app | Whole page |
| JS in the browser | None needed | Required | Each zone's own | Each frame's own |
| Isolation | Low (one page, shared CSS) | Low (shared page and globals) | High (separate apps) | Total |
| Interactivity between parts | Only with extra client JS | Events, shared state | Full page loads | `postMessage` |
| SEO / first paint | Best | Needs SSR to match | Good | Weak for framed content |
| Failure handling | Timeout + stub per include | Error boundary per slot | The zone's own 404/500 | Ready timeout + fallback |

You can also open each remote on its own (http://localhost:3001, http://localhost:3002). Teams develop without the shell.

## The Nx part of the demo

1. **`npx nx graph`** opens the project graph: six apps and one library.
   ```
   products ──▶ @shop/contracts ◀── cart
                      ▲
                    shell                     deals   web   blog   (no edges)
   ```
   The **only** edges go to `@shop/contracts` (`libs/contracts`), the event contract: Products and Cart use it, and the shell
   uses it to forward the Deals iframe's messages. The shell loads Products and Cart at runtime from their `mf-manifest.json`,
   so there is no build-time edge from shell to either remote; Deals is joined only by a URL in an iframe, and the two zones
   only by URL rewrites. That is the micro frontend point, drawn.
   Filter by tag in the graph (`type:app`, `type:lib`, `team:*`, `role:host|remote|zone`).
2. **`npx nx run-many -t build`** builds everything in parallel (about 10s). Run it again: all from cache in well under a second.
3. **`nx affected`, one team.** Make the runbook's SALE change in `apps/products/src/ProductSection.jsx`, then
   `npx nx show projects --affected` prints only `products`, and `npx nx affected -t build` rebuilds only Products.
   In CI, only the Products team's pipeline would run and deploy.
4. **`nx affected`, the shared contract.** Change `libs/contracts/index.js` (even just a comment), then
   `npx nx show projects --affected` prints `@shop/contracts`, `products`, `cart` and `shell`, and nothing else: deals, web and
   blog are untouched. Changing a contract needs every team that uses it; changing an app needs one.
   Revert with `git checkout -- .` when done. (`affected` compares with git `main`; this folder has its own git repo.)
5. **Module boundaries.** Add this as line 1 of `apps/cart/src/CartBadge.jsx`, reaching into another team's code:
   ```js
   import { CATALOG } from '../../products/src/catalog';
   ```
   Run `npx nx run cart:lint --skip-nx-cache`. It fails:
   `Projects cannot be imported by a relative or absolute path, and must begin with a npm scope  @nx/enforce-module-boundaries`.
   Apps (`type:app`) may only depend on libraries (`type:lib`), so the only legal route between teams is `@shop/contracts`.
   Revert with `git checkout -- apps/cart/src/CartBadge.jsx`. `pnpm lint` (`nx run-many -t lint`) lints all six projects.

What Nx adds, in files:
- `nx.json`: `build` and `lint` are cached, `dev`/`start` are `continuous` (long-running servers)
- `apps/*/package.json` → `"nx"`: tags (`type:app`, `team:*`, `role:*`), build outputs, and on `web` a `dev` that `dependsOn` the four apps it routes to (so `npx nx dev web` alone also works)
- `libs/contracts`: `@shop/contracts`, the `cart:item-added` event (`publishCartItemAdded`, `onCartItemAdded`), tagged `type:lib`
- `eslint.config.mjs`: the `@nx/enforce-module-boundaries` rule and its tag constraints
- `package.json`: `nx`, `@nx/eslint-plugin`, `eslint`, and `typescript` pinned to 5.9 through `pnpm.overrides`
  (Next would otherwise pull TypeScript 7, which crashes the Nx ESLint plugin). Nx infers targets from each project's
  `package.json` scripts, so no `project.json` files are needed.

## Where to look in the code

- `apps/shell/src/bootstrap.js`: `registerRemotes` + `loadRemote`, plus an error boundary per slot
- `apps/shell/public/index.html`: the template page, with `data-mfe` slots where remotes mount
- `apps/*/src/index.js`: the async boundary (`import('./bootstrap')`)
- `apps/*/webpack.config.js`: `ModuleFederationPlugin`, with React shared as a singleton
- `apps/cart/src/store.js`: the Cart team's state, fed only by events
- `apps/web/next.config.mjs`: zone routing with `rewrites` (+ `fallback` to the shop)
- `apps/blog/next.config.mjs`: `assetPrefix`

## Gotcha we hit (good story for the talk)

The Cart remote was first called `cart`. The template has an SVG symbol with `id="cart"`, and browsers expose element ids
as globals (`window.cart`), so Module Federation found the SVG instead of the remote container:
`The remote entry interface does not contain "init"`. The fix was renaming the remote to `cart_mfe`. Pick remote names that can't clash with globals.

## Config

- `PRODUCTS_URL`, `CART_URL` (shell): where the remotes' `mf-manifest.json` live (defaults: localhost:3001 / 3002)
- `BLOG_URL`, `SHOP_URL` (web): where the blog zone and the shop run (defaults: localhost:4001 / 3000)
- `SSI_URL` (web): where the SSI gateway runs (default: localhost:3005). `FRAGMENTS_URL`, `SHOP_URL` (ssi): where it fetches fragments and proxies assets from (defaults: 127.0.0.1:3004 / 3000). `FRAGMENTS_PUBLIC_URL` (fragments): the URL the browser uses for fragment images (default: localhost:3004).
- `DEALS_URL` (shell): where the Deals iframe page lives (default: localhost:3003). Its allowed parents are listed in `apps/deals/server.mjs` (CSP) and `apps/deals/src/deals.js`.

Tested with React 19.3, Next.js 16.5, webpack 5.113 and @module-federation/enhanced 2.9.

To stop all eight apps and the portal: `lsof -ti tcp:3000,3001,3002,3003,3004,3005,4000,4001,4400 | xargs kill`
