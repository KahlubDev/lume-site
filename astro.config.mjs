// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Where the site is served. Set SITE_URL (and BASE_PATH for a sub-path such as
// GitHub Pages project sites) when building for production; canonical URLs,
// Open Graph tags, robots.txt and the sitemap use them.
const site = process.env.SITE_URL ?? 'http://localhost:4321';
const base = process.env.BASE_PATH ?? '/';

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
  site,
  base,
  trailingSlash: 'ignore',
  integrations: [sitemap()],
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
