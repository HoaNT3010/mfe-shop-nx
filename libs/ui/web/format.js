// Shared formatting, plain ES module: used by the React components (bundled),
// the SSI fragments (Node) and the <shop-price> web component (browser, from /ui/format.js).
export function money(value, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);
}

export function percentOff(price, was) {
  return was > price ? Math.round((1 - price / was) * 100) : 0;
}
