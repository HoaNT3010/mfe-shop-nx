import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Badge, Button, Card, DiscountBadge, Price, UI_VERSION, tokens } from '@shop/ui';

// A living style guide for @shop/ui: every token and every shared component, in one page.
// Teams check here what exists before building their own button.

const TOKENS = ['brand', 'brand-strong', 'accent', 'accent-soft', 'text', 'muted', 'border'];

const getTheme = () => document.documentElement.getAttribute('data-theme') || 'organic';

function setTheme(name) {
  document.cookie = `ui_theme=${name}; path=/; max-age=31536000; samesite=lax`;
  location.reload(); // every MFE reads the theme at load; no rebuild anywhere
}

function Swatch({ name }) {
  const [value, setValue] = useState('');
  useEffect(() => setValue(getComputedStyle(document.documentElement).getPropertyValue(`--ui-${name}`).trim()), [name]);
  return (
    <div className="swatch">
      <span style={{ background: `var(--ui-${name})` }} />
      <code>--ui-{name}</code>
      <small>{value}</small>
    </div>
  );
}

function Section({ title, note, children }) {
  return (
    <section>
      <h2>{title}</h2>
      {note && <p className="note">{note}</p>}
      <div className="row">{children}</div>
    </section>
  );
}

function Gallery() {
  const theme = getTheme();
  const share = globalThis.__SHOP_UI__;
  return (
    <main>
      <header>
        <div>
          <h1>@shop/ui gallery</h1>
          <p className="note">
            Version {UI_VERSION} · owned by the Design System team · loaded <strong data-testid="copies">{share?.copies}</strong>{' '}
            time(s) on this page
          </p>
        </div>
        <div className="row">
          <span className="note">Theme:</span>
          {['organic', 'harvest'].map((t) => (
            <Button key={t} variant={t === theme ? 'solid' : 'outline'} onClick={() => setTheme(t)}>
              {t}
            </Button>
          ))}
        </div>
      </header>

      <Section title="Design tokens" note="CSS custom properties in /ui/tokens.css: the one source of truth. Also exported as JS (tokens).">
        {TOKENS.map((t) => (
          <Swatch key={t} name={t} />
        ))}
        <div className="swatch">
          <span style={{ borderRadius: tokens.radius.base, background: 'var(--ui-surface)', border: '1px solid var(--ui-border)' }} />
          <code>--ui-radius</code>
          <small>{tokens.radius.base}</small>
        </div>
      </Section>

      <Section title="Button" note="React: <Button>. Any MFE: class ui-btn.">
        <Button>Add to cart</Button>
        <Button variant="outline">View in the shop</Button>
        <Button size="lg">Continue to checkout</Button>
        <Button disabled>Disabled</Button>
      </Section>

      <Section title="Price and Badge" note="React: <Price>, <Badge>, <DiscountBadge>.">
        <Price value={18} was={24} />
        <DiscountBadge value={18} was={24} />
        <Price value={12} />
        <Badge tone="sale">10% OFF</Badge>
        <Badge tone="brand">New</Badge>
        <Badge tone="count">3</Badge>
      </Section>

      <Section
        title="<shop-price> web component"
        note="Framework-agnostic, loaded from /ui/shop-price.js. Used by the Deals iframe (plain JS) and the SSI best-sellers fragment."
      >
        <shop-price value="15" was="24">$15.00</shop-price>
        <shop-price value="9.5">$9.50</shop-price>
      </Section>

      <Section title="Card" note="A layout primitive. Teams put their own content inside: no product logic in the shared library.">
        <Card image="http://localhost:3003/images/product-thumb-14.png" title="Fresh Green Celery">
          <Price value={9} was={24} />
          <Button block>Add to cart</Button>
        </Card>
        <Card image="http://localhost:3003/images/product-thumb-6.png" title="Fresh Salmon">
          <shop-price value="15" was="24">$15.00</shop-price>
          <Button block variant="outline">
            View
          </Button>
        </Card>
      </Section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<Gallery />);
