// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { BASE, SITE } from './site.config.mjs';

// Plus Jakarta Sans is Lume's own typeface (OFL-1.1). Served from this site,
// never from a font CDN, latin subset only.
/**
 * @param {400 | 500 | 600 | 800} weight
 * @returns {{ weight: number, style: 'normal', src: [string] }}
 */
const jakarta = (weight) => ({
  weight,
  style: 'normal',
  src: [
    `./node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-${weight}-normal.woff2`,
  ],
});

export default defineConfig({
  // GitHub Pages: https://kahlubdev.github.io/lume-site/ (see site.config.mjs).
  // Canonical URLs, Open Graph tags, robots.txt and the sitemap all use these.
  site: SITE,
  base: BASE,
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  integrations: [sitemap({ filter: (page) => !/\/404\/?$/.test(new URL(page).pathname) })],
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Plus Jakarta Sans',
      cssVariable: '--font-jakarta',
      fallbacks: ['system-ui', 'sans-serif'],
      options: { variants: [jakarta(400), jakarta(500), jakarta(600), jakarta(800)] },
    },
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
