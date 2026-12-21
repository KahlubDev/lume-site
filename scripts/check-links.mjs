// Checks the built site (dist/) before it is deployed:
// - every internal link, image, script, stylesheet and font URL resolves to a
//   file, and starts with the base path (no root-relative links that would
//   escape /lume-site/ on GitHub Pages);
// - no page, sitemap or robots.txt mentions localhost;
// - no page was built from the test fixture release.
// External links are listed, not fetched, so this runs offline.
import { readFile, readdir, stat } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, SITE } from '../site.config.mjs';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const base = BASE === '/' ? '/' : `${BASE}/`;

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

async function exists(path) {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

async function resolves(url) {
  let path = decodeURIComponent(url.split('#')[0].split('?')[0]);
  if (!path.startsWith(base)) return false;
  path = path.slice(base.length);
  const target = join(dist, path);
  return (
    (await exists(target)) ||
    (await exists(join(target, 'index.html'))) ||
    (await exists(`${target}.html`))
  );
}

const files = await walk(dist);
const pages = files.filter((f) => f.endsWith('.html'));
const texts = files.filter((f) => ['.html', '.xml', '.txt', '.css', '.js'].includes(extname(f)));
const problems = [];
const external = new Set();
const ids = new Map();

for (const page of pages) {
  const html = await readFile(page, 'utf8');
  ids.set(page, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
}

async function checkUrl(file, url) {
  if (!url || url.startsWith('mailto:') || url.startsWith('data:')) return;
  if (/^https?:\/\//.test(url)) {
    if (url.startsWith(SITE)) {
      const local = url.slice(SITE.length) || '/';
      if (!(await resolves(local))) problems.push(`${relative(dist, file)} → ${url} (not in dist)`);
    } else {
      external.add(url);
    }
    return;
  }
  if (url.startsWith('#')) {
    const id = url.slice(1);
    if (id && !ids.get(file)?.has(id))
      problems.push(`${relative(dist, file)} → ${url} (no such id)`);
    return;
  }
  if (!url.startsWith('/')) {
    problems.push(`${relative(dist, file)} → ${url} (relative URL)`);
    return;
  }
  if (!(await resolves(url)))
    problems.push(`${relative(dist, file)} → ${url} (broken or outside ${base})`);
}

for (const file of texts) {
  const text = await readFile(file, 'utf8');
  const name = relative(dist, file);
  if (/localhost|127\.0\.0\.1/.test(text)) problems.push(`${name} mentions localhost`);
  if (/data-fixture|test fixture|v9\.9\.9/.test(text))
    problems.push(`${name} contains fixture data`);

  if (file.endsWith('.html')) {
    for (const [, attr, value] of text.matchAll(/\s(href|src|srcset|poster|content)="([^"]+)"/g)) {
      if (attr === 'content') {
        if (/^https?:\/\//.test(value)) await checkUrl(file, value);
        continue;
      }
      const urls =
        attr === 'srcset' ? value.split(',').map((s) => s.trim().split(/\s+/)[0]) : [value];
      for (const url of urls) await checkUrl(file, url);
    }
  }
  if (file.endsWith('.html') || file.endsWith('.css')) {
    for (const [, url] of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
      if (url.startsWith('data:') || url.startsWith('#')) continue;
      if (url.startsWith('/') || /^https?:/.test(url)) await checkUrl(file, url);
    }
  }
  if (file.endsWith('.xml') || file.endsWith('.txt')) {
    for (const [url] of text.matchAll(/https?:\/\/[^\s<"]+/g)) {
      if (url.startsWith(SITE)) await checkUrl(file, url);
    }
  }
}

console.log(`Checked ${pages.length} pages and ${texts.length} text files under ${SITE}${base}`);
console.log(`${external.size} external links (not fetched):`);
for (const url of [...external].sort()) console.log(`  ${url}`);
if (problems.length) {
  console.error(`\n${problems.length} problems:`);
  for (const line of problems) console.error(`  ${line}`);
  process.exit(1);
}
console.log('No broken links, root-relative escapes, localhost references or fixture data.');
