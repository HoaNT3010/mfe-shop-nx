// <shop-price value="15" was="24"></shop-price>
// A framework-agnostic web component for MFEs that don't use React (the Deals iframe,
// the SSI fragments). Loaded from one URL: http://localhost:3000/ui/shop-price.js
// Its shadow DOM keeps its CSS private, while the --ui-* tokens still flow in
// (CSS custom properties cross the shadow boundary), so it follows the theme.
// Put the plain price inside the tag as a fallback for when JS has not run yet.
import { money, percentOff } from './format.js';

const template = document.createElement('template');
template.innerHTML = `
  <style>
    :host { display: inline-flex; align-items: baseline; gap: var(--ui-space-2, 8px); font-family: var(--ui-font, sans-serif); }
    .now { color: var(--ui-text, #222); font-weight: 700; }
    .was { color: var(--ui-muted, #888); text-decoration: line-through; font-size: 0.9em; }
    .off { align-self: center; padding: 2px 6px; border-radius: var(--ui-radius-pill, 999px);
      background: var(--ui-accent-soft, #fff3e8); color: var(--ui-accent, #f95f09); font: 600 11px/1.4 var(--ui-font, sans-serif); }
    [hidden] { display: none; }
  </style>
  <span class="was" part="was"></span><span class="now" part="now"></span><span class="off" part="off"></span>`;

class ShopPrice extends HTMLElement {
  static observedAttributes = ['value', 'was', 'currency'];

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(template.content.cloneNode(true));
  }

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    this.render();
  }

  render() {
    const value = Number(this.getAttribute('value'));
    const was = Number(this.getAttribute('was'));
    const currency = this.getAttribute('currency') || 'USD';
    const $ = (sel) => this.shadowRoot.querySelector(sel);
    $('.now').textContent = Number.isFinite(value) ? money(value, currency) : '';
    const off = Number.isFinite(was) ? percentOff(value, was) : 0;
    $('.was').textContent = off ? money(was, currency) : '';
    $('.was').hidden = !off;
    $('.off').textContent = off ? `-${off}%` : '';
    $('.off').hidden = !off;
  }
}

if (!customElements.get('shop-price')) customElements.define('shop-price', ShopPrice);
