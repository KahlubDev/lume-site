// Checks every internal link and asset reference in the built site (dist/)
// resolves to a file. External links are listed, not fetched, so the check
// runs offline and never hits GitHub's rate limit.
import { readFile, readdir, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const base = (process.env.BASE_PATH ?? '/').replace(/\/?$/, '/');

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else if (entry.name.endsWith('.html')) out.push(full);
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

const pages = await walk(dist);
const broken = [];
const external = new Set();
const ids = new Map();

for (const page of pages) {
  const html = await readFile(page, 'utf8');
  ids.set(page, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
}

for (const page of pages) {
  const html = await readFile(page, 'utf8');
  for (const [, attr, value] of html.matchAll(/\s(href|src|srcset)="([^"]+)"/g)) {
    const urls =
      attr === 'srcset' ? value.split(',').map((s) => s.trim().split(/\s+/)[0]) : [value];
    for (const url of urls) {
      if (!url || url.startsWith('mailto:') || url.startsWith('data:')) continue;
      if (/^https?:\/\//.test(url)) {
        if (!url.startsWith('http://localhost')) external.add(url);
        continue;
      }
      if (url.startsWith('#')) {
        const id = url.slice(1);
        if (id && !ids.get(page)?.has(id)) broken.push(`${relative(dist, page)} → ${url}`);
        continue;
      }
      if (!(await resolves(url))) broken.push(`${relative(dist, page)} → ${url}`);
    }
  }
}

console.log(`Checked ${pages.length} pages. ${external.size} external links (not fetched):`);
for (const url of [...external].sort()) console.log(`  ${url}`);
if (broken.length) {
  console.error(`\n${broken.length} broken internal links:`);
  for (const line of broken) console.error(`  ${line}`);
  process.exit(1);
}
console.log('No broken internal links.');
