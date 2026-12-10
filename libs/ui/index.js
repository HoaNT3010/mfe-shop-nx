// @shop/ui: shared by every MFE. Shared at runtime as a Module Federation singleton
// (see the `shared` config in apps/shell, apps/products and apps/cart), so the browser
// downloads it once even though several MFEs use it.
export { Button, Price, Badge, DiscountBadge, Card } from './react/components.jsx';
export { money, percentOff } from './web/format.js';
export { tokens, themes, cssVar } from './tokens.js';
export const UI_VERSION = '1.0.0';

// Runtime check for the demo: counts how many copies of this module were evaluated on
// the page. With the Module Federation singleton it stays at 1, however many MFEs use it.
globalThis.__SHOP_UI__ = { version: UI_VERSION, copies: (globalThis.__SHOP_UI__?.copies || 0) + 1 };
