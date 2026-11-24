import type { BrandConfig } from './brand.ts';

/**
 * Social card of pseudoku: the one image used for link previews and for the GitHub social preview.
 * Edit the values below and run `npm run brand`; the layout itself is in brand.ts.
 * Paths are relative to the folder that holds `public/`.
 */
export default {
  name: 'pseudoku',
  // The wordmark as HTML. The families are the ones listed in `fonts`; an accent letter is a coloured span.
  wordmark: `<span style="font-family:Archivo;font-weight:700;letter-spacing:.14em">PSEUDOKU</span>`,
  wordmarkSize: 130,
  // One short creative line, specific to this project.
  line: 'Please refine every number.',
  background: '#0a1018',
  // Accent: rules, diamonds, first glow and most lights. Secondary: second glow and some lights.
  primary: '#78d8f8',
  secondary: '#2a6fb0',
  // The icon tile shown on the card.
  icon: 'public/favicon/icon-512.png',
  bodyFont: 'Archivo',
  fonts: [
    { family: 'Archivo', file: 'scripts/brand/fonts/archivo-700-normal.woff', weight: 700 },
    { family: 'Archivo', file: 'scripts/brand/fonts/archivo-400-normal.woff', weight: 400 },
  ],
  output: 'public/og-image.jpg',
} satisfies BrandConfig;
