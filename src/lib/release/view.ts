/**
 * Renders the download page's release-driven parts as HTML strings. The same
 * functions run at build time (Astro) and in the browser after a fresh fetch,
 * so both paths show identical markup.
 */
import { PLATFORM_ASSETS, expectedName, placeholderName } from './assets';
import {
  RELEASES_URL,
  REPO_URL,
  type AssetKind,
  type Platform,
  type Release,
  type ReleaseAsset,
  type ReleaseState,
} from './types';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatSize(bytes: number): string | null {
  if (!Number.isFinite(bytes) || bytes <= 0) return null;
  const mb = bytes / 1_000_000;
  if (mb < 1) return `${Math.max(1, Math.round(bytes / 1000))} KB`;
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(iso));
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(
    new Date(iso),
  );
}

interface FileCopy {
  title: string;
  system: string;
  how: string;
  button: string;
}

/** Wording from the Lume README's Install table. */
export const FILE_COPY: Record<AssetKind, FileCopy> = {
  'windows-installer': {
    title: 'Installer',
    system: 'Windows 10 and 11 (64-bit)',
    how: 'Run it. It installs for you only, so no admin rights are needed. Tick the file types box to add Lume to “Open with” for video and music files.',
    button: 'Download installer',
  },
  'windows-portable': {
    title: 'Portable ZIP',
    system: 'Windows 10 and 11 (64-bit), no install',
    how: 'Unzip it anywhere and run <code>lume.exe</code>. Settings and your library are still kept in <code>%APPDATA%</code>.',
    button: 'Download portable ZIP',
  },
  'linux-deb': {
    title: '.deb package',
    system: 'Ubuntu, Debian and Mint (22.04 or newer)',
    how: 'Install it with apt, which also pulls in libmpv:',
    button: 'Download .deb',
  },
  'linux-appimage': {
    title: 'AppImage',
    system: 'Other Linux (x86_64)',
    how: 'Make it executable, then run it. It carries its own libmpv.',
    button: 'Download AppImage',
  },
};

function commandsFor(kind: AssetKind, fileName: string): string[] {
  if (kind === 'linux-deb') return [`sudo apt install ./${fileName}`];
  if (kind === 'linux-appimage') return [`chmod +x ${fileName}`, `./${fileName}`];
  return [];
}

function renderCommand(lines: string[]): string {
  if (lines.length === 0) return '';
  const text = lines.join('\n');
  return `<div class="cmd"><pre tabindex="0"><code>${escapeHtml(text)}</code></pre><button type="button" class="copy" data-copy="${escapeHtml(text)}" hidden>Copy</button></div>`;
}

function renderFacts(asset: ReleaseAsset, checksumsUrl: string | null): string {
  const size = formatSize(asset.size);
  const sha = asset.sha256
    ? `<code class="hash">${escapeHtml(asset.sha256)}</code><button type="button" class="copy" data-copy="${escapeHtml(asset.sha256)}" hidden>Copy</button>`
    : checksumsUrl
      ? `Listed in <a href="${escapeHtml(checksumsUrl)}">SHA256SUMS</a>`
      : 'Not published with this release';
  return `<dl class="facts">
<div><dt>File</dt><dd><code>${escapeHtml(asset.name)}</code></dd></div>
${size ? `<div><dt>Size</dt><dd>${size}</dd></div>` : ''}
<div><dt>SHA-256</dt><dd class="sha">${sha}</dd></div>
</dl>`;
}

function renderFile(kind: AssetKind, state: ReleaseState): string {
  const copy = FILE_COPY[kind];
  const head = `<div class="file-head"><h3>${copy.title}</h3><p class="file-system">${copy.system}</p></div>`;

  if (state.kind === 'ok') {
    const asset = state.release.assets[kind];
    if (asset) {
      return `<li class="file" data-kind="${kind}">${head}
<div class="file-body"><p>${copy.how}</p>${renderCommand(commandsFor(kind, asset.name))}
${renderFacts(asset, state.release.checksumsUrl)}</div>
<a class="btn btn-ink file-action" href="${escapeHtml(asset.url)}">${copy.button}<span class="visually-hidden">, ${escapeHtml(asset.name)}</span></a></li>`;
    }
    const expected = expectedName(kind, state.release.version);
    return `<li class="file is-missing" data-kind="${kind}">${head}
<div class="file-body"><p class="notice"><code>${escapeHtml(expected)}</code> is not attached to Lume ${escapeHtml(state.release.version)}. Look for it on the <a href="${escapeHtml(state.release.notesUrl)}">release page</a> or in <a href="${RELEASES_URL}">all releases</a>.</p></div></li>`;
  }

  const name = placeholderName(kind);
  const when =
    state.kind === 'none'
      ? 'Available with the first release.'
      : `Get it from the <a href="${RELEASES_URL}">Releases page</a>.`;
  return `<li class="file is-pending" data-kind="${kind}">${head}
<div class="file-body"><p>${copy.how}</p>${renderCommand(commandsFor(kind, name))}
<p class="file-pending">${when}</p></div></li>`;
}

/** The files for one system, or the macOS "coming soon" note. */
export function renderPlatform(platform: Platform, state: ReleaseState): string {
  if (platform === 'macos') {
    return `<div class="coming-soon"><p class="status">Coming soon</p>
<p>Lume for macOS isn’t built yet. It needs a contributor with a Mac that can build it (macOS 13.5 or later, for Xcode 15). The plan is in <a href="${REPO_URL}/blob/main/docs/13-MACOS-SETUP.md">docs/13-MACOS-SETUP.md</a>.</p></div>`;
  }
  const files = PLATFORM_ASSETS[platform].map((kind) => renderFile(kind, state)).join('\n');
  return `<ul class="files" role="list">${files}</ul>`;
}

/** The line about which release is shown, or why none is. */
export function renderStatus(state: ReleaseState): string {
  switch (state.kind) {
    case 'ok':
      return renderReleaseLine(state.release);
    case 'none':
      return `<p class="status-title">The first public release is on the way.</p>
<p>When it is published, the files appear here and on the <a href="${RELEASES_URL}">Releases page</a>. Until then you can <a href="${REPO_URL}#build-from-source">build Lume from source</a>.</p>`;
    case 'rate-limited': {
      const after = state.resetAt ? ` after ${formatTime(state.resetAt)}` : ' in a few minutes';
      return `<p class="status-title">GitHub is limiting requests from your network right now.</p>
<p>The latest release can’t be shown. Reload the page${after}, or get the files from the <a href="${RELEASES_URL}">Releases page</a>.</p>`;
    }
    case 'error':
      return `<p class="status-title">The latest release couldn’t be loaded from GitHub.</p>
<p>Check your connection and reload, or get the files from the <a href="${RELEASES_URL}">Releases page</a>.</p>`;
  }
}

function renderReleaseLine(release: Release): string {
  return `<p class="status-title">Lume ${escapeHtml(release.version)}, released <time datetime="${escapeHtml(release.publishedAt)}">${formatDate(release.publishedAt)}</time></p>
<p><a href="${escapeHtml(release.notesUrl)}">Release notes</a><span aria-hidden="true" class="sep"></span><a href="${RELEASES_URL}">All releases</a>${release.checksumsUrl ? `<span aria-hidden="true" class="sep"></span><a href="${escapeHtml(release.checksumsUrl)}">SHA256SUMS</a>` : ''}</p>`;
}

/** A short label for buttons elsewhere: "Download Lume 1.0.0" or "Download Lume". */
export function downloadLabel(state: ReleaseState): string {
  return state.kind === 'ok' ? `Download Lume ${state.release.version}` : 'Download Lume';
}
