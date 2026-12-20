// Where the site is published: GitHub Pages for KahlubDev/lume-site.
// One place for the origin and base path, read by astro.config.mjs and
// scripts/check-links.mjs. SITE_URL and BASE_PATH override them, for example
// to build for a custom domain (SITE_URL=https://example.org BASE_PATH=/).

/** @param {string} path */
function normaliseBase(path) {
  const trimmed = path.trim().replace(/^\/*/, '/').replace(/\/*$/, '');
  return trimmed === '' ? '/' : trimmed;
}

export const SITE = (process.env.SITE_URL || 'https://kahlubdev.github.io').replace(/\/+$/, '');
export const BASE = normaliseBase(process.env.BASE_PATH ?? '/lume-site');
/** The public address of the home page, with a trailing slash. */
export const HOME_URL = `${SITE}${BASE === '/' ? '' : BASE}/`;
