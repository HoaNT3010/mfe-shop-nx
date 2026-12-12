# Lab: ship your own micro frontend

**15 minutes, in pairs.** One person types, the other reads the sheet and checks the result. Swap after Task 2.

You join the shop as a new team. Your job is to put a **Recommendations** widget on the shop page. It is a separate app, with its own
server, and the shell loads it at runtime.

| Task | Time | You will show that |
|---|---|---|
| 1. Put your remote on the page | 8 min | the shell loads your code at runtime, and your next change needs no shell rebuild |
| 2. Break it | 4 min | when your app is down, only your slot changes |
| 3. React to the cart (stretch) | 3 min or more | teams talk through a contract, not through each other's code |

## Before the session (at home, about 10 minutes)

You need:

- **Node 20 or newer** (tested with 22.19): `node -v`
- **pnpm 10** (tested with 10.28): `corepack enable`, or `npm i -g pnpm@10`
- **Git** and a code editor
- About 1 GB of free disk space, and internet for the install

Then:

1. Unzip `mfe-shop-lab.zip` and open a terminal in the `mfe-shop-lab` folder.
2. `pnpm install`
3. `pnpm lab` and wait until `shell`, `products` and `cart` each print `compiled successfully`.
4. Open **http://localhost:3100**. You should see the grocery shop. Press Ctrl+C to stop.

The lab has its own ports: shell 3100, products 3101, cart 3102, your remote 3109. It does not clash with the full demo (3000 to 4400).
Weekly deals, the blog, stores and sign-in are not started. Their links do not work in the lab, and Weekly deals shows its fallback. That is expected.

## Task 1: put your remote on the page (8 min)

**1.1** In terminal 1, start the shop and leave it running:

```bash
pnpm lab
```

Open **http://localhost:3100/?boundaries=1** and scroll past the products and Weekly deals. There is an empty red box labelled *Recommendations MFE*. That slot is yours.

**1.2** Your app already exists in `apps/recs`, but it shares nothing yet. In `apps/recs/webpack.config.js`, replace the `LAB 1` comment with:

```js
'./Recommendations': './src/Recommendations',
```

**1.3** In terminal 2, start your app:

```bash
pnpm lab:recs
```

Check it alone at **http://localhost:3109**. A team can work without the shell.

**1.4** Now tell the shell about it. In `apps/shell/src/bootstrap.js` there are three `LAB` comments. Replace each one:

`LAB 2`, where the remote lives:

```js
{ name: 'recs_mfe', entry: `${process.env.RECS_URL}/mf-manifest.json` },
```

`LAB 3`, load it only when it is needed:

```js
const Recommendations = lazy(() => loadRemote('recs_mfe/Recommendations'));
```

`LAB 4`, put it in the slot, with a fallback. `mount` wraps it in an error boundary:

```js
mount('recs-slot', 'recommendations', <Recommendations />, <Unavailable what="Recommendations" />);
```

Save. The shop reloads and your widget is in the slot:

![The widget in its slot](docs/lab/1-widget.png)

**1.5** The important part. In `apps/recs/src/Recommendations.jsx`, change `TITLE` to anything you like and save. Watch both terminals:
terminal 2 compiles, **terminal 1 prints nothing**. You shipped a change and the shell was not rebuilt.

## Task 2: break it (4 min)

**2.1** Press Ctrl+C in terminal 2. Your app is down. Reload the shop.

![The fallback](docs/lab/2-fallback.png)

Only your slot changed. Add a product to the cart: the rest of the shop still works.

**2.2** Run `pnpm lab:recs` again, wait for `compiled successfully`, and reload the shop. Your widget is back.

**Talk about it (1 min):** what would the page look like without the fallback in `LAB 4`?

## Task 3 (stretch): react to the cart

For fast pairs, or to finish after the session. Your title should follow what the customer adds to the cart. You may not import anything from Products or Cart. Use the shared contract.

**3.1** In `apps/recs/src/Recommendations.jsx`, add at the top:

```js
import { useEffect, useState } from 'react';
import { onCartItemAdded } from '@shop/contracts';
```

Replace the `LAB 5` comment with:

```js
const [last, setLast] = useState(null);
useEffect(() => onCartItemAdded((item) => setLast(item.name)), []);
```

And change the heading from `{TITLE}` to:

```jsx
{last ? `Goes well with ${last}` : TITLE}
```

**3.2** In the shop, move the mouse over a product and click **Add to Cart**. Your title changes:

![The title follows the cart](docs/lab/3-event.png)

**3.3** In a third terminal, ask Nx who is affected by your work:

```bash
npx nx show projects --affected
```

Expected: `recs` and `shell`. Products and Cart do not need a new build.

**3.4** Now break the rules. Add this as line 1 of `apps/recs/src/Recommendations.jsx`:

```js
import { CATALOG } from '../../products/src/catalog';
```

```bash
npx nx run recs:lint --outputStyle=static
```

Lint fails on `@nx/enforce-module-boundaries`: an app may not import another team's app. Delete the line and run it again: it passes.

## Done?

- [ ] My widget shows in the shop at http://localhost:3100
- [ ] I changed the title and the shell did not compile
- [ ] With my app stopped, only my slot shows a fallback
- [ ] My app came back after a restart
- [ ] Stretch: my title follows the cart
- [ ] Stretch: `recs:lint` fails with the bad import and passes without it

Press Ctrl+C in both terminals when you finish.

## If something goes wrong

| You see | Why | Do this |
|---|---|---|
| `EADDRINUSE` | The port is busy, often an old copy of the lab | Stop the old terminal. To use another port for your app, set `RECS_PORT` and `RECS_URL` in both terminals before starting |
| The fallback, although your app runs | `LAB 1` was added after the app started, or a name has a typo | webpack reads its config only at the start: restart terminal 2. Then check that `http://localhost:3109/mf-manifest.json` lists `Recommendations` |
| Nothing in the slot, not even the fallback | `LAB 4` is missing, or the shell did not compile | Read terminal 1 and the browser console |
| `does not contain "init"` in the console | The remote's name clashes with an element id. Browsers turn ids into globals, so a remote called `cart` found `<svg id="cart">` | Keep the name `recs_mfe`. This really happened in the demo: that is why the cart is called `cart_mfe` |
| A CORS error for `:3109` | The shell and your app are different origins, so your server must allow it | Keep `Access-Control-Allow-Origin` in the `devServer.headers` of `apps/recs/webpack.config.js` |
| `404` and `frame-ancestors` messages in the console | Sign-in, prices and Weekly deals are not started in the lab | Ignore them |
| Nothing helps | | Copy the finished version: `git checkout solution -- apps`, then restart both terminals |

## For the trainer

- The zip is a small git repository: `main` is the start, `solution` is the finished lab. In `mfe-shop-nx` the same states are the branches `lab-start` and `lab-solution`. The lab cannot be run from `main` there.
- Send the zip and the "Before the session" part at least one day ahead. Installing takes lab time.
- If a pair is stuck after 8 minutes, let them copy the solution and continue with Task 2. Task 2 is the one nobody should miss.

The shop uses the free **Organic** template by [TemplatesJungle](https://templatesjungle.com/), distributed by [ThemeWagon](https://themewagon.com).
Keep the credit link in the footer and `apps/shell/public/TEMPLATE-LICENSE.txt` in every copy.
