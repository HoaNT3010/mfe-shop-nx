# Assignment: build the Wishlist micro frontend

**Due date: 24 December 2026 (24 DEC).** Submit by email, as one zip file: see [Submit](#submit). **Work alone**, unless the trainer says otherwise.

The shop has hearts that do nothing: one in the header and one on every product card. You are the new **Wishlist team**. Make them work, as a micro frontend that your team could deploy on its own.

![The finished panel](docs/assignment/panel.png)

It practises what the training covered: a runtime remote, contracts between teams, fallbacks, shared libraries and Nx boundaries. The Cart app is your best example. Read `apps/cart`, `libs/contracts/index.js` and `apps/shell/src/bootstrap.js` first.

## Set up

You need Node 20.19 or newer, pnpm 10, Git, and Chrome or Edge for the check script.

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

## Names the check script needs

Everything else is your choice.

| What | Name |
|---|---|
| Project, tags | `wishlist`, with `type:app`, `team:wishlist`, `role:remote` |
| Scripts in its `package.json` | `dev`, `build`, `lint`, `test` |
| Exposed modules | `./WishlistBadge`, `./WishlistPanel` |
| Config in the shell | `WISHLIST_URL`, with `http://localhost:3010` as the default |
| Slots, already in the page | `#wishlist-badge`, `#wishlist-panel` |
| Storage key | starts with `wishlist:` |
| `data-testid` on the card's heart | `wishlist-toggle`, with `aria-pressed="true"` or `"false"` |
| `data-testid` around the count | `wishlist-badge` |
| `data-testid` on each row in the panel | `wishlist-item` |
| `data-testid` on the row's buttons | `wishlist-move`, `wishlist-remove` |

Choose the Module Federation container name with care. The lab sheet explains what happened to a remote called `cart`.

## What not to do

- No import from one app into another, and no `loadRemote` outside the shell
- No global store, and no reading of another team's storage
- No tokens or other secrets in web storage or in the repository
- No switching off the boundary rule
- Do not break what works: the cart, the filters, sign-in, the theme

Any of these except the global store sends the work back without a score. You may fix it and submit again.

## Check your work

```bash
pnpm check:assignment
```

It builds the apps, opens the shop in a real browser and tells you what is missing. Run it early and often. At the start 5 of 21 checks pass, because they cover what the shop can already do. Add `--show` to watch the browser.

The script cannot judge your design, your tests or your code. The trainer does.

Before you submit:

- [ ] `pnpm check:assignment` passes all checks
- [ ] I stopped my app and used the shop without it
- [ ] I opened http://localhost:3010 and my app works alone
- [ ] I reloaded several times, and the hearts were right every time
- [ ] I pressed the theme switch in the portal (`T`)
- [ ] `DESIGN.md` says what I would do differently in production
- [ ] `git status` is clean, with no `node_modules` and no secrets
- [ ] The zip has `SUMMARY.md`, `screenshots/` and `source/`, and the source runs after `pnpm install`

## Extra (up to 10 bonus points)

Choose at most one. Finish the core first: extras do not replace it.

- **Deep link.** `/?wishlist=open` opens the panel. Register the parameter in the URL contract, with an owner.
- **Server-side wishlist.** Signed-in users keep their list in `shop-api`. It checks a new `wishlist:write` permission on the server, and answers 401 or 403.
- **SSI fragment.** "Most wished for" on the Our stores page, with a timeout and a fallback.

## Submit

**Due: 24 December 2026 (24 DEC).** Send one zip file by email to the trainer. The address is given in the training.

| What | Name |
|---|---|
| Zip file | `MFEs-Assigment-SDXXXX.zip` |
| Email title | `MFEs-Assigmnet-SDXXXX` |

Replace `SDXXXX` with your ID, in both names.

The zip holds one folder with three parts:

```text
MFEs-Assigment-SDXXXX/
├── SUMMARY.md        the summary
├── screenshots/      the screenshots
└── source/           the runnable source code, without node_modules
```

**1. Summary: `SUMMARY.md`.** Half a page to one page:
- what you built and what works;
- anything that does not work, or that you did differently from this brief;
- the result of `pnpm check:assignment`, for example "21 of 21 checks pass";
- whether you did an extra, and which one.

Your design notes stay in `apps/wishlist/DESIGN.md`, inside the source code. The summary may link to them or repeat the main points.

**2. Screenshots: `screenshots/`.** PNG files, at least:
- the panel with two or more products;
- the hearts on the product cards, with one product on the list;
- the shop with your app stopped: the heart stays and the panel shows its message;
- the output of `pnpm check:assignment`.

**3. Runnable source code: `source/`.** The whole project with your commits, but no `node_modules`.

Commit your work first. Then, in the project folder, run:

```bash
git clone --branch wishlist . ../MFEs-Assigment-SDXXXX/source
```

This copies your committed work and its history, without `node_modules` or other files that git ignores. Put `SUMMARY.md` and `screenshots/` in `../MFEs-Assigment-SDXXXX` and zip that folder. On macOS or Linux:

```bash
cd .. && zip -r MFEs-Assigment-SDXXXX.zip MFEs-Assigment-SDXXXX
```

On Windows, right-click the folder and choose **Compress to ZIP file**.

**How the trainer runs it.** The trainer unzips your file, then in `source/` runs:

```bash
pnpm install
pnpm check:assignment
pnpm dev
```

Then the trainer uses the shop at http://localhost:4000. Before you send the zip, test it yourself the same way: unzip it in a new folder and run these three commands.

## If something goes wrong

| You see | Look here |
|---|---|
| `does not contain "init"` in the console | Your container has the same name as an element id in the page |
| The fallback, although your app runs | `WISHLIST_URL`, the container name in the shell, and `http://localhost:3010/mf-manifest.json` |
| `Shared module is not available for eager consumption` | `src/index.js` must only do `import('./bootstrap')` |
| Two copies of `@shop/ui`, or hooks that fail | The `shared` block in your webpack config |
| A change in a webpack config does nothing | Restart the app: webpack reads its config only at the start |
| `EADDRINUSE` | An old copy is still running. Stop it first |

The shop uses the free **Organic** template by [TemplatesJungle](https://templatesjungle.com/), distributed by [ThemeWagon](https://themewagon.com). Keep the credit link in the footer and `apps/shell/public/TEMPLATE-LICENSE.txt`.
