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
| `libs/ui` | Design System | **Shared UI library** `@shop/ui` (tokens, React primitives, a web component) | via shell `/ui/*` | The look every MFE shares; see Shared UI below |
| `apps/auth` | Platform | **Auth service + BFF session** (plain Node, mock identity provider) | 3007, at `/auth` | Sign-in page, HttpOnly session cookie, `/auth/me`, role → permission mapping |
| `apps/shop-api` | Checkout, Products | **Protected API** (plain Node) | 3008, at `/api` | Orders, prices, staff report: checks session and permission on every call |
| `apps/portal` | (presenter) | Demo tool, not part of the shop | 4400 | Switch between the apps, see which are up, stop/start them |

Bootstrap and Swiper are bundled locally, so the demo works offline.

## Run it

Requires Node 20+ and pnpm (`npm i -g pnpm` or `corepack enable`).

```bash
pnpm install
pnpm dev        # = nx run-many -t dev: starts all ten apps and the demo portal
```

Run one app on its own: `npx nx dev products` (any project name works).

Open **http://localhost:4000**. That's the one domain users see.

## Architecture

![mfe-shop-nx architecture](docs/architecture.png)

[docs/architecture.svg](docs/architecture.svg) (vector). Users only see **localhost:4000**: the Next.js main zone rewrites `/blog`,
`/stores`, `/auth/*` and `/api/*` to their apps and falls back to the shell for everything else. In the browser the shell
loads the Products and Cart remotes from their `mf-manifest.json` and frames the Deals page; the SSI gateway composes
Our stores from the fragment server on the server. The auth service holds the session (HttpOnly cookie), and every backend
asks it `/auth/me`. Teams share only `@shop/contracts` and `@shop/ui`.

## Demo runbook

### Demo portal

**Open http://localhost:4400 first.** The left sidebar lists every app with a live status dot; the selected app fills the rest of the screen.

- Press **0–9** to switch: 1 Shop, 2 Blog zone, 3 Products, 4 Cart, 5 Deals, 6 Shell only, 7 Nx graph (opens a new tab; run
  `npx nx graph --port 4211` first), 8 the Products `mf-manifest.json`, 9 Our stores (SSI), 0 the SSI fragment server, **U** the `@shop/ui` gallery, **L** a deep link (the shop
  filtered by the URL, `/?category=fruits&q=apple`), **S** the sign-in page, **O** the orders API as JSON. **A** cycles the
  signed-in user: guest → Luke (customer) → Sam (staff), inside the frame. **T** switches the shared theme for every MFE
  (organic green ↔ harvest orange; the button at the top shows which). **R** reloads the frame, **B** toggles MFE boundaries
  (the shop and shell load with `?boundaries=1`). After clicking inside the page, click the sidebar first: keys go to whichever has focus.
- **Stop / Start** next to each app: for the outage step, press **Stop** on Products (its dot turns red in about a second), press **R**
  on the Shop to see the fallback, then **Start** (back in about 6 seconds) and **R** again.
- The portal's server listens on 127.0.0.1 only, accepts Stop/Start only for the known apps, and rejects requests from other
  web pages (Origin check). Apps it starts log to `.logs/<app>.log`.

### Steps

The decks (v2.8 for a 60-minute talk, v2.9 for a 2-hour training) show eight of these ten steps, in two parts: part 1 is steps 1, 2, 3 and 5; part 2 is
steps 6, 7, 9 and 10. Steps 4 (DevTools) and 8 (shared UI) are for when there is time left.

- **Use a separate shop tab** (http://localhost:4000, or **Open in new tab** in the portal) for the spoof test and for View Source.
  Inside the portal, the console and View Source act on the portal's own page, not on the shop.
- **Keep the SALE edit from step 2** until you have shown `nx affected`: it compares with git `main`, so on a clean tree it lists nothing.

1. **Open http://localhost:4000** and click **Show MFE boundaries** (bottom right). Red outlines are other teams' micro frontends, and purple is the shell.
   Click **Add to Cart**: the badge on the bag icon and the cart drawer update. Products publishes a `cart:item-added` event,
   Cart listens to it, and neither imports the other. Both use the event contract in `libs/contracts` (`@shop/contracts`).
2. **Change only Products.** In `apps/products/src/ProductSection.jsx`, change `BADGE = '10% OFF'` to `'SALE'` and save.
   This is a dev-server reload standing in for a deployment. Keep the edit for `nx affected`.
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
   - **Spoof test.** In a separate shop tab (not inside the portal), open the DevTools console and run
     `window.postMessage({type:'cart:item-added',item:{sku:'X',name:'Hack',price:1,image:'',qty:1}}, '*')`.
     Nothing happens: the message comes from :4000, not :3003, and the shell drops it.
   - **Stop Deals** (kill whatever listens on :3003) and reload. After about 4 seconds the block becomes
     "Weekly deals are temporarily unavailable" and the rest of the shop works. An iframe gives no reliable load error, so the shell
     waits for a `deals:ready` message and falls back on a timeout. Bring it back with `npx nx dev deals`.
   - Open http://localhost:3003 on its own: it explains that there is no shop around it. The page also sends
     `Content-Security-Policy: frame-ancestors http://localhost:3000 http://localhost:4000 http://localhost:4400`, so no other site can frame it.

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
   - **View source** (Cmd+Option+U, in a separate tab at http://localhost:4000/stores, not inside the portal): plain HTML, no `<!--# include -->` left. The only script is the shared `<shop-price>` web component, and every price is already in the HTML before it runs. Reload: the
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

8. **Shared UI: one library, every MFE.** Press **U** in the portal: the `@shop/ui` gallery (http://localhost:3000/ui.html) shows
   every token and shared component, and "loaded **1** time(s)".
   - Press **1** (the shop), then **T**: the theme flips to harvest orange. The shell's buttons, the Products cards, the Cart
     badge and drawer, the Deals iframe and the SSI page (press **9**) all change. Nothing was rebuilt or redeployed:
     every MFE reads the same tokens from the same URL. Press **T** again to go back.
   - DevTools → Console on the shop: `__SHOP_UI__` → `{ copies: 1 }`, although the shell, Products and Cart all import `@shop/ui`.
     `__FEDERATION__.__SHARE__` shows which MFE provided it (`from: "products"`, whoever loaded first).
   - Open `libs/ui/web/tokens.css`, change `--ui-radius: 8px` to `24px`, save, reload the shop: every button and card
     rounds off, in React and non-React MFEs alike. Then run `npx nx show projects --affected --files=libs/ui/web/tokens.css`:
     every consumer is listed (shell, products, cart, deals, ssi, fragments).

### Shared resources: one UI library, three ways to share it

`libs/ui` (`@shop/ui`, owned by a Design System team) holds what every team should look the same with:

- **Design tokens**: `web/tokens.css`, CSS custom properties (`--ui-brand`, `--ui-accent`, `--ui-radius`, `--ui-space-*`,
  `--ui-font`), also mapped onto the template's Bootstrap variables, so existing `btn-primary` and links follow them.
  The same values as a JS object in `tokens.js`, for code that needs a value rather than a class.
- **React primitives**: `Button`, `Price`, `Badge`, `DiscountBadge`, `Card` (`react/components.jsx`), styled by
  `web/components.css`. Every class starts with `ui-`, a prefix no team uses, so shared and team CSS never clash.
- **A web component**: `<shop-price value="15" was="24">` (`web/shop-price.js`). Framework-agnostic, with its CSS inside a
  shadow root; the `--ui-*` tokens still reach it, because CSS custom properties cross the shadow boundary.

| Path | Who uses it here | How it works | Use it for |
|---|---|---|---|
| **1. Package + Module Federation shared singleton** | shell, Products, Cart (React) | `import { Button } from '@shop/ui'`; each `webpack.config.js` lists `'@shop/ui': { singleton: true, requiredVersion: '^1.0.0' }` | React components and logic: one copy at runtime, shared with the same React |
| **2. Runtime CSS from one URL** | every page: shell, standalone Products/Cart, Deals iframe, SSI page, gallery | The shell serves `libs/ui/web` at `/ui/*`; pages `<link>` `/ui/tokens.css` and `/ui/components.css` | Tokens and themes: change once, every MFE follows on the next load, no rebuild |
| **3. Web component** | Deals iframe (plain JS), SSI best-sellers fragment, gallery | `<script type="module" src="/ui/shop-price.js">`, then `<shop-price>` in any HTML | Small widgets for MFEs that don't share your framework (or have none) |

**The theme switch** is a cookie, `ui_theme`. Cookies on `localhost` are shared across ports, so the portal (:4400), the
shop (:4000), the shell (:3000) and the Deals iframe (:3003) all see it (in production: a cookie on `.shop.example`).
`/ui/theme.js` (in each page's `<head>`, before paint) sets `<html data-theme="harvest">`, and `tokens.css` holds the harvest
values under `[data-theme="harvest"]`. The SSI page needs no JS for it: its template has
`<html data-theme="<!--# echo var="cookie_ui_theme" default="organic" -->">`, so the gateway (or nginx, which has the same
`echo` and `$cookie_` variables) picks the theme on the server. The portal's **T** sets the cookie and reloads the frame.

**When the versions don't match:** a remote built against `@shop/ui@^2` while the page provides 1.0.0 gets a Module
Federation console warning that the shared singleton's version does not satisfy its requirement,
and still uses the singleton, which may break it. `strictVersion: true` makes it fail and fall back to its own bundled copy
instead. Either way, a breaking change in a shared library means every consumer has to move together: that is the price.

**Pitfalls**
- **Duplicated React / duplicated library**: forget `singleton` (or share React but not `@shop/ui`) and each MFE ships its own
  copy: a bigger page, and hooks or context that don't work across copies. Check with `__SHOP_UI__.copies` or the Network tab.
- **Version drift**: teams upgrade at different times. Keep the shared library small and backward compatible, use semver,
  and let `nx affected` tell you who needs to test a change.
- **Global CSS leaking**: shared CSS must only use its own prefix (`ui-`) and tokens; never style bare `button` or `h2`.
  The Deals iframe and the web component's shadow DOM show the two ways to isolate the rest.
- **Coordinated releases**: a breaking change in `@shop/ui` forces a release of every consumer at once, which is exactly
  what micro frontends try to avoid. Additive changes only, and deprecate before you remove.
- **Lint boundary**: `@shop/ui` is tagged `type:ui` and may depend only on `type:ui`. Importing `@shop/contracts` or an
  app from it fails `nx lint @shop/ui` (try it, then revert).

**Rule of thumb: share tokens and primitives, not business components.** A `Button`, a `Price`, a `Card` layout: yes.
A `ProductCard` that knows about the cart, or a `CheckoutForm`: no. Those belong to the team that owns the domain, and
sharing them couples teams' release cycles. Here, `ProductCard` stays in Products and composes `Price`, `Badge` and `Button`.

9. **Sharing data through the URL.** On the shop, use the **Shop by** bar above Best selling products (or press **L** in the portal).
   - Click **Fruits & veg**, type `apple`, pick **Name A–Z**: the address bar changes (`/?category=fruits&q=apple&sort=name`),
     the Products MFE filters and sorts, and the Deals iframe shows only fruit deals. The filter bar is in the shell and never
     imports Products; both only read and write the URL through `@shop/contracts`.
   - **Back** and **Forward** step through the filters. Typing used `replaceState`, so the search is one step, not one per key.
   - **Copy link**, open it in a new tab (or reload): the same view. The header search and the category carousel write the same state.
   - Go to **Blog** → a post → **Shop this post**: a plain link into another zone, `/?category=fruits&q=apple`, and the shop opens filtered.
   - **Pick up in store: Hanoi** goes to `/stores?store=hanoi`: the SSI page highlights Hanoi, decided on the server.
   - Try `/?category=<script>&sort=evil`: unknown values are ignored, and free text is shown as text.

### Sharing data through the URL

The URL is the one piece of state no MFE owns privately: every MFE can read it, in the browser and on the server, and it
survives a reload, a copied link and the back button. `libs/contracts/url-state.js` is its contract:

- `URL_PARAMS` registers each shared param with its **owner** (the team that writes it) and its allowed values:
  `category` and `sort` (allowlists), `q` (free text, 40 characters, no `<>`), `store` (allowlist). A param must be registered
  before anyone uses it; `urlWithState` throws on an unknown name.
- `readUrlState(search?)` returns only valid values; it works in the browser and in Node (the fragment server uses it).
- `writeUrlState(patch, { replace })` merges the patch, drops empty and invalid values, lets `URLSearchParams` encode,
  calls `pushState` (or `replaceState`), then dispatches `url-state:changed`.
- `onUrlStateChange(handler)` fires on that event and on `popstate` (Back/Forward).

| Integration | Who writes | Who reads | How the value travels |
|---|---|---|---|
| Module Federation (same page) | Shell: filter bar, header search, category carousel | Products (`ProductSection filterable`) | `history.pushState` + the `url-state:changed` event, through `@shop/contracts` |
| iframe | Shell | Deals | The category goes into the iframe's own query string (`:3003/?category=fruits`), so Deals works the same standalone. Changed with `contentWindow.location.replace()`: setting `src` would add entries to the tab's history, and Back would step through the iframe |
| Multi-Zones | Blog zone | Shop | A plain `<a href="/?category=fruits&q=apple">` built with `urlWithState`: a full page load into the other zone |
| SSI | Shop links to `/stores?store=hanoi` | Fragment server, on the server | The template passes the arg on: `<!--# include virtual="/fragments/store-hours?store=$arg_store" -->` (nginx does the same) |

**Use the URL for** navigation state: filters, search, sort, the selected item or tab, pagination, deep links. Anything that should
survive a reload, be shareable or bookmarkable, or be read on the server.
**Don't use it for** secrets or tokens, personal data (URLs end up in logs, history and Referer headers), large data, values that
change many times a second, or the cart (that is user state: the Cart's own store, fed by events).

**Pitfalls**
- **Ownership and name collisions**: two teams using `?type=` for different things. Register every param, with an owner, in the
  contract (or namespace them, `deals.page`). Leave params you don't own alone: the helpers only touch registered names, so
  `?boundaries=1` and `?theme=` pass through.
- **It is user input**: validate against allowlists, cap lengths, render as text. `?category=<script>` here is simply ignored.
- **Encoding**: build URLs with `URL`/`URLSearchParams`, never by string concatenation. On the server, pass values on encoded,
  so `?store=hanoi%26x%3D1` can't add a param to the fragment request.
- **Length limits**: keep it short (a few hundred characters); browsers, proxies and CDNs cut long URLs.
- **History**: `pushState` for deliberate steps (a chip, a sort), `replaceState` while typing; and mind iframe navigations (above).
- **Server and client in sync**: the server (SSI, SSR) and the browser must parse the same params the same way. Here both use
  `readUrlState`, so they cannot disagree.

**The channels in this demo, side by side**

| Channel | Example here | Scope | Survives reload / shareable | Good for |
|---|---|---|---|---|
| URL | filters, search, sort, store | Every MFE, every zone, the server | Yes / yes | Navigation state, deep links |
| Custom events (`@shop/contracts`) | `cart:item-added` | MFEs in one page | No | "Something happened" between MFEs |
| A team's own store | the Cart's items | One MFE | Only if it persists itself | State one team owns |
| `postMessage` | Deals → shell, add to cart | Page ↔ iframe | No | Talking across origins |
| Cookie | `ui_theme` | Every port of the domain, and the server | Yes / no | Preferences the server needs too |

10. **Authorization: sign in once, enforce on the server.** Press **A** in the portal to cycle guest → Luke → Sam, or use the
    user icon in the shop header (no page reload: every MFE hears `auth:changed`).
    - **Guest**: the cart says **Sign in to check out**. Add something, click it: the central sign-in page opens
      (`/auth/login?returnTo=%2F%23cart`), pick Luke, and you land back on the shop with the cart open and still full.
      Check out: the order is priced **by the server**, member discount included, and shows under **My orders**.
    - **Luke (customer)**: member prices on the product cards, his own orders only. No staff controls.
    - **Sam (staff)**: **Edit price** on the product cards and in the Deals iframe. Each change is checked by the backend
      that owns it (shop API, Deals backend).
    - **The bypass attempt.** As Luke, open `/?forceStaffUi=1`: the Edit price buttons appear, exactly as if someone had
      un-hidden them in DevTools. Save a price: **403 missing permission prices:write**. Or in the console:
      `fetch('/api/prices/P1', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-shop-csrf': '1' }, body: '{"price":1}' })` → 403.
      Hiding a button is UX; the server is the security.
    - DevTools → Application → Cookies: `sid` is **HttpOnly** (`document.cookie` doesn't show it). Local/session storage hold no
      token (only the cart). Press **O**: the orders API answers 401 as a guest.
    - **Our stores** (press **9**) greets you by name: the one personalised fragment, never cached.

### Authorization across micro frontends

```
 browser (one site: localhost:4000)                        servers
 ┌───────────────────────────────────────┐
 │ shell · Products · Cart (MF)          │  GET /auth/me     ┌──────────────┐
 │   getSession() / can('prices:write')  │ ───── cookie ───▶ │ auth :3007   │  sign-in page, sessions,
 │   (@shop/contracts, no tokens)        │ ◀── name + perms ─│ (BFF)        │  role → permissions
 │                                       │                   └──────▲───────┘
 │                                       │  PUT /api/prices        │ /auth/me + forwarded cookie
 │                                       │ ───── cookie ───▶ ┌──────┴───────┐
 │                                       │  + Origin check   │ shop-api     │  401 no session
 │                                       │  + x-shop-csrf    │ :3008        │  403 no permission
 │                                       │                   └──────────────┘
 │ Deals iframe (:3003, its own origin)  │  GET /api/me      ┌──────────────┐
 │   asks ITS backend, gets no token     │ ───── cookie ───▶ │ deals :3003  │──▶ /auth/me
 │                                       │                   └──────────────┘
 │ /stores (SSI)                         │  only /fragments/greeting gets the cookie,
 │                                       │  the public fragments are fetched anonymously
 └───────────────────────────────────────┘
```

**The rules this demo follows**
1. **Authenticate once, centrally.** One sign-in page (`apps/auth`, a stand-in for an OIDC provider such as Keycloak,
   Auth0 or Entra ID), one session for every MFE. No MFE has its own login.
2. **The session is an HttpOnly cookie on the shop's site** (`sid`: random, `HttpOnly; SameSite=Lax; Path=/`, plus
   `Secure` in production), and the session itself lives on the server. This is the BFF pattern: if a backend needs an
   OAuth access token, the BFF holds it server-side. **No tokens in `localStorage`, `sessionStorage`, the URL or `postMessage`.**
3. **MFEs ask what the user may do, through the contract**: `getSession()`, `can('prices:write')`, `onAuthChange()`
   in `libs/contracts/auth.js`. Every permission is registered there. MFEs check **permissions, not roles**; the role →
   permission mapping exists once, in the auth service.
4. **Every backend enforces every permission.** The shop API and the Deals backend forward the cookie to `/auth/me`
   (introspection), then answer **401** (no session) or **403** (no permission). Data is scoped on the server too: Luke
   asking for Sam's order gets 404. Orders are priced on the server; prices from the browser are ignored.
5. **The UI only reflects.** Showing or hiding a button is UX. `?forceStaffUi=1` proves it.
6. **CSRF**: sign-in and sign-out check `Origin` against an allowlist. API writes check `Origin` **and** require the
   `x-shop-csrf` header, which a cross-site form can't send and a cross-site `fetch` can't send without a CORS preflight
   (never approved). `SameSite=Lax` is the third layer.
7. **`returnTo` is a same-site path only**: `https://evil.example`, `//evil.example`, `/\evil.example` and `javascript:` all
   become `/` (no open redirect).
8. **Sign-out destroys the session on the server**, so a copied `sid` stops working. Every sign-in issues a new id
   (no session fixation).

**What each MFE does**
| MFE | Reads | Does |
|---|---|---|
| Shell (account menu) | `getSession()` | Signs in and out through the contract, lists the user's permissions; reloads the Deals frame on `auth:changed` |
| Products | `can('prices:member')`, `can('prices:write')` | Member price badge; **Edit price** for staff → `PUT /api/prices/:sku` |
| Cart | `getSession()`, `can('orders:read')` | Guest checkout → central sign-in with `returnTo`; `POST /api/orders` (priced on the server); **My orders** |
| Deals (iframe, own origin) | its own `GET /api/me` | Its backend reads the same cookie and asks `/auth/me`; staff get **Save price**, checked by the Deals backend |
| SSI stores page | (server) | The gateway forwards the cookie **only** to `/fragments/greeting` (`private, no-store`); public fragments get no cookie and are cacheable (`public, max-age=60`). nginx: `proxy_set_header Cookie ""`, with an exception for the greeting |

**In production, across origins**
- Put the shop, its zones and their APIs on **one site**: the same domain behind a router (as here, `/auth` and `/api` on
  :4000), or subdomains with the session cookie on the parent domain (`Domain=.shop.example`). Each zone can also run its
  own BFF that shares the session store.
- The Deals iframe works here because cookies on `localhost` are shared by all ports. On another subdomain it needs the
  parent-domain cookie; for a **third-party** iframe, use a **token exchange**: its backend trades a short-lived, narrowly
  scoped one-time code for its own session, server to server. Never pass the shop's session or tokens into it.
- Replace the demo login with OIDC (authorization code flow + PKCE) at the BFF; keep the browser part identical.

**Pitfalls**
- **Each MFE doing its own login or storing tokens**: several sessions, tokens readable by any script on the page (XSS).
- **Stale permissions**: a role change must reach the session. Here `/auth/me` is computed on every call; with tokens,
  keep them short-lived or check introspection.
- **Caching personalised fragments**: one user's greeting served to the next. Mark them `private, no-store`, send the
  cookie only to them, and keep everything else anonymous and cacheable.
- **Open redirects** through `returnTo`, and **CSRF** on sign-in/out and writes: see rules 6 and 7.
- **Trusting the UI**: a hidden button, a disabled field or a client-side price is never a security check.

You can also open each remote on its own (http://localhost:3001, http://localhost:3002). Teams develop without the shell.

## The Nx part of the demo

1. **`npx nx graph`** opens the project graph: eleven apps (ten plus the portal) and two libraries.

   | Library | Used by |
   |---|---|
   | `@shop/contracts` | products, cart, shell, blog, fragments, auth, shop-api, and (declared as implicit) deals, ssi |
   | `@shop/ui` | products, cart, shell, fragments, and (declared as implicit) deals, ssi |
   | (no edges) | web, portal |

   **Every edge goes to a library**, never from one app to another. The shell loads Products and Cart at runtime from their `mf-manifest.json`,
   so there is no build-time edge from shell to either remote; Deals is joined only by a URL in an iframe, and the two zones
   only by URL rewrites. That is the micro frontend point, drawn.
   Filter by tag in the graph (`type:app`, `type:lib`, `team:*`, `role:host|remote|zone`).
2. **`npx nx run-many -t build`** builds everything in parallel (about 10s). Run it again: all from cache in well under a second.
3. **`nx affected`, one team.** Make the runbook's SALE change in `apps/products/src/ProductSection.jsx`, then
   `npx nx show projects --affected` prints only `products`, and `npx nx affected -t build` rebuilds only Products.
   It needs that uncommitted change (or a commit that is not on `main`): on a clean tree the list is empty. In CI, only the Products team's pipeline would run and deploy.
4. **`nx affected`, the shared contract.** Change `libs/contracts/index.js` (even just a comment), then
   `npx nx show projects --affected` prints `@shop/contracts` and the nine apps that use it: products, cart, shell, blog, fragments,
   auth, shop-api, deals and ssi. Only web and portal are untouched. Changing a contract needs every team that uses it; changing an app needs one.
   Revert with `git checkout -- .` when done. (`affected` compares with git `main`; this folder has its own git repo.)
5. **Module boundaries.** Add this as line 1 of `apps/cart/src/CartBadge.jsx`, reaching into another team's code:
   ```js
   import { CATALOG } from '../../products/src/catalog';
   ```
   Run `npx nx run cart:lint --skip-nx-cache`. It fails:
   `Projects cannot be imported by a relative or absolute path, and must begin with a npm scope  @nx/enforce-module-boundaries`.
   Apps (`type:app`) may only depend on libraries (`type:lib`), so the only legal route between teams is `@shop/contracts`.
   Revert with `git checkout -- apps/cart/src/CartBadge.jsx`. `pnpm lint` (`nx run-many -t lint`) lints every project.

What Nx adds, in files:
- `nx.json`: `build` and `lint` are cached, `dev`/`start` are `continuous` (long-running servers)
- `apps/*/package.json` → `"nx"`: tags (`type:app`, `team:*`, `role:*`), build outputs, and on `web` a `dev` that `dependsOn` the four apps it routes to (so `npx nx dev web` alone also works)
- `libs/contracts`: `@shop/contracts`, the `cart:item-added` event (`publishCartItemAdded`, `onCartItemAdded`) and the URL
  contract (`url-state.js`: `readUrlState`, `writeUrlState`, `onUrlStateChange`) and the auth contract (`auth.js`:
  `PERMISSIONS`, `getSession`, `can`, `onAuthChange`, `apiFetch`), tagged `type:lib`
- `libs/ui`: `@shop/ui`, the shared UI, tagged `type:ui`. Apps may import it; it may import nothing but `type:ui`.
  Deals and the SSI gateway use it only by URL, so their `package.json` declares `implicitDependencies: ["@shop/ui"]`
  to keep them in `nx affected`
- `eslint.config.mjs`: the `@nx/enforce-module-boundaries` rule and its tag constraints
- `package.json`: `nx`, `@nx/eslint-plugin`, `eslint`, and `typescript` pinned to 5.9 through `pnpm.overrides`
  (Next would otherwise pull TypeScript 7, which crashes the Nx ESLint plugin). Nx infers targets from each project's
  `package.json` scripts, so no `project.json` files are needed.

## Hands-on lab (15 minutes)

[LAB.md](LAB.md): in pairs, put a new remote on the shop page, stop it, and make it react to the cart. The lab runs from the branch
`lab-start` (finished version: `lab-solution`), on ports 3100 to 3109, so it can run beside this demo. Trainees get it as a zip.

## Take-home assignment

[ASSIGNMENT.md](ASSIGNMENT.md): build the Wishlist micro frontend, alone, after the training. The work starts from the branch
`assignment-start`, which has the empty slots and `pnpm check:assignment`. Trainees get it as a zip. The reference answer is the
branch `assignment-solution`: for the trainer only, like the rubric.

## Where to look in the code

- `apps/shell/src/bootstrap.js`: `registerRemotes` + `loadRemote`, plus an error boundary per slot
- `apps/shell/public/index.html`: the template page, with `data-mfe` slots where remotes mount
- `apps/*/src/index.js`: the async boundary (`import('./bootstrap')`)
- `apps/*/webpack.config.js`: `ModuleFederationPlugin`, with React shared as a singleton
- `apps/cart/src/store.js`: the Cart team's state, fed only by events
- `apps/web/next.config.mjs`: zone routing with `rewrites` (+ `fallback` to the shop)
- `apps/blog/next.config.mjs`: `assetPrefix`
- `libs/ui`: the shared UI library; `apps/shell/webpack.config.js` copies `libs/ui/web` to `/ui/*`, and `apps/shell/src/galleryBootstrap.jsx` is the gallery

## Gotcha we hit (good story for the talk)

The Cart remote was first called `cart`. The template has an SVG symbol with `id="cart"`, and browsers expose element ids
as globals (`window.cart`), so Module Federation found the SVG instead of the remote container:
`The remote entry interface does not contain "init"`. The fix was renaming the remote to `cart_mfe`. Pick remote names that can't clash with globals.

## Config

- `PRODUCTS_URL`, `CART_URL` (shell): where the remotes' `mf-manifest.json` live (defaults: localhost:3001 / 3002)
- `BLOG_URL`, `SHOP_URL` (web): where the blog zone and the shop run (defaults: localhost:4001 / 3000)
- `AUTH_URL`, `API_URL` (web): where the auth service and the shop API run (defaults: localhost:3007 / 3008). `AUTH_URL` is also read by shop-api, deals and fragments (default: 127.0.0.1:3007). `SITE_ORIGIN` (auth, shop-api): the shop's origin for Origin checks and redirects (default: http://localhost:4000). `AUTH_EXTRA_ORIGINS` (auth): other pages allowed to post sign-in/out (default: the portal, http://localhost:4400).
- `SSI_URL` (web): where the SSI gateway runs (default: localhost:3005). `FRAGMENTS_URL`, `SHOP_URL` (ssi): where it fetches fragments and proxies assets from (defaults: 127.0.0.1:3004 / 3000). `FRAGMENTS_PUBLIC_URL` (fragments): the URL the browser uses for fragment images (default: localhost:3004).
- `DEALS_URL` (shell): where the Deals iframe page lives (default: localhost:3003). Its allowed parents are listed in `apps/deals/server.mjs` (CSP) and `apps/deals/src/deals.js`.

Tested with React 19.3, Next.js 16.5, webpack 5.113 and @module-federation/enhanced 2.9.

To stop all ten apps and the portal: `lsof -t -sTCP:LISTEN -i tcp:3000-3005,3007,3008,4000,4001,4400 | xargs kill`
(`-sTCP:LISTEN` matters: without it the list also includes browsers connected to those ports.)
