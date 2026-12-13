# Assignment: build the Wishlist micro frontend

**Due date: 24 December 2026 (24 DEC).** <br>
**Submit:** tin.thaithanh@nashtechglobal.com, as one zip file: see [Submit](#submit).


The shop has hearts that do nothing: one in the header and one on every product card. You are the new **Wishlist team**. Make them work, as a micro frontend that your team could deploy on its own.

![The finished panel](docs/assignment/panel.png)

It practises what the training covered: a runtime remote, contracts between teams, fallbacks, shared libraries and Nx boundaries. The Cart app is your best example. Read `apps/cart`, `libs/contracts/index.js` and `apps/shell/src/bootstrap.js` first.

## Set up
1. Unzip `mfe-shop-assignment.zip` and open a terminal in the `mfe-shop-assignment` folder.
2. Install and start the shop, then open http://localhost:4000:

```bash
pnpm install
pnpm dev
```

3. Work on your own branch. Leave `main` as it is: Nx compares with it.

```bash
git checkout -b wishlist
```

The header heart already opens an empty panel. The Explore team prepared the two slots for you in `apps/shell/public/index.html`.

## What to build

**1. The remote.** An app in `apps/wishlist`, with its own dev server on port 3010. It exposes `WishlistBadge` (the count next to the header heart) and `WishlistPanel` (the list).

**2. The hearts.** The heart on a product card adds the product, or removes it. It shows whether the product is on the list, on every card for that product, also after a reload. Products and Wishlist talk only through new events in `@shop/contracts`.

**3. The panel.** It lists the products with a **Move to cart** and a **Remove** button. Move to cart uses the existing cart contract, so the cart badge changes and the product leaves the wishlist.

**4. The state.** The Wishlist team owns it. It survives a reload, under its own storage key.

**5. The look.** Use the components and tokens of `@shop/ui`. The theme switch must recolour your parts. React, React DOM and `@shop/ui` stay shared singletons.

**6. Failure.** When your server is down, the header heart stays, the panel shows a short message, and the rest of the shop works. The shell gets your URL from config, not from code.

**7. The workspace.** `pnpm dev` starts your app, lint passes in every project, and `nx affected` lists the right projects. The demo portal shows your app, with a status dot and a key.

**8. Tests.** Unit tests for your store, and a contract test for your new events. `libs/contracts/cart.test.js` is an example.

**9. `apps/wishlist/DESIGN.md`.** One page: what you decided and why, what you gave up, and what you would do differently in production.

### A question to think about

Products and Wishlist load separately, and either can be first. An event that is sent before the other side listens is lost. How does a heart know that its product is already on the list? There is more than one good answer. Put yours in `DESIGN.md`.

## Expectations
| What | Name |
|---|---|
| Scripts in its `package.json` | `dev`, `build`, `lint`, `test` |
| Exposed modules | `./WishlistBadge`, `./WishlistPanel` |
| Config in the shell | `WISHLIST_URL`, with `http://localhost:3010` as the default |

## Submit
Submission format:

| What | Name |
|---|---|
| ZIP file | `MFEs-Assignment-SDXXXX.zip` |
| Email title | `MFEs-Assignment-SDXXXX` |

Replace `SDXXXX` with your employee code, in both names.

The zip holds one folder with three parts:

```text
MFEs-Assignment-SDXXXX/
├── SUMMARY.md        the summary
├── screenshots/      the screenshots
└── source/           the runnable source code, without node_modules
```

**1. Summary: `SUMMARY.md`.**
- What you built and what works
- Anything that does not work.
- The result of `pnpm check:assignment`
- Whether you did an extra, and which one.

Your design notes stay in `apps/wishlist/DESIGN.md`, inside the source code.

**2. Screenshots: `screenshots/`.**
- The panel with two or more products.
- The hearts on the product cards, with one product on the list.
- The shop with your app stopped: the heart stays and the panel shows its message
- The output of `pnpm check:assignment`.

**3. Runnable source code: `source/`.** The whole project with your commits, but no `node_modules`.

**Expecting** that, trainer can unzips the file, then runs:

```bash
pnpm install
pnpm check:assignment
pnpm dev
```

Then the trainer uses the shop at http://localhost:4000. Before you send the zip, test it yourself the same way: unzip it in a new folder and run these three commands.

**Legal Note**

The shop uses the free **Organic** template by [TemplatesJungle](https://templatesjungle.com/), distributed by [ThemeWagon](https://themewagon.com). Keep the credit link in the footer and `apps/shell/public/TEMPLATE-LICENSE.txt`.
