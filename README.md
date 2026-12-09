# mfe-shop-demo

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

Bootstrap and Swiper are bundled locally, so the demo works offline.

## Run it

Requires Node 20+ and pnpm (`npm i -g pnpm` or `corepack enable`).

```bash
pnpm install
pnpm dev        # starts all five apps
```

Open **http://localhost:4000**. That's the one domain users see.

## Demo runbook

1. **Open http://localhost:4000** and click **Show MFE boundaries** (bottom right). Red outlines are other teams' micro frontends, and purple is the shell.
   Click **Add to Cart**: the badge on the bag icon and the cart drawer update. Products publishes a `cart:item-added` event,
   Cart listens to it, and neither imports the other.
2. **Change and redeploy only Products.** In `apps/products/src/ProductSection.jsx`, change `BADGE = '10% OFF'` to `'SALE'` and save.
   Refresh the shop and every product shows SALE. The shell was never rebuilt.
3. **Stop the Products app** (or run without it: `pnpm --filter shell --filter cart --filter web --filter blog dev`).
   Refresh: the product sections show a fallback message, and the header, cart and blog keep working.
4. **DevTools → Network.** React is downloaded once, even though three apps use it (shared singleton).
5. **Click a post in "Our Recent Blog".** `/blog/...` is served by a different Next.js app through the main zone's rewrites, so it's a full page load.
   Inside the blog, links are soft navigations (`next/link`). The **Shop** link is a plain `<a>`, so going back is a full page load.

You can also open each remote on its own (http://localhost:3001, http://localhost:3002). Teams develop without the shell.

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

Tested with React 19.3, Next.js 16.5, webpack 5.113 and @module-federation/enhanced 2.9.
