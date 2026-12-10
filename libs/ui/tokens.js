// The design tokens as a JS object, for React code that needs a value rather than a
// class (inline styles, charts, canvas). Same values as web/tokens.css: keep them in sync.
// Prefer the CSS variables (var(--ui-brand)) where you can: they follow the theme switch.
export const tokens = {
  color: {
    brand: '#6BB252',
    brandStrong: '#4e8f39',
    brandContrast: '#fff',
    accent: '#F95F09',
    accentSoft: '#FFF3E8',
    text: '#222',
    muted: '#8a8a8a',
    surface: '#fff',
    border: '#ececec',
  },
  radius: { base: '8px', pill: '999px' },
  space: { 1: '4px', 2: '8px', 3: '16px', 4: '24px' },
  font: '"Inter", "Nunito", Arial, sans-serif',
};

export const themes = {
  organic: { brand: '#6BB252', accent: '#F95F09' },
  harvest: { brand: '#D9480F', accent: '#7048E8' },
};

// CSS variable references, so React inline styles also follow the theme.
export const cssVar = (name) => `var(--ui-${name})`;
