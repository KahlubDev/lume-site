import { CHECKSUMS_NAME, classifyAsset, versionFromTag } from './assets';
import { digestToSha256 } from './checksums';
import { REPO, type Release, type ReleaseAsset } from './types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * A download URL is accepted only if it is this repository's release download
 * for this tag and file. Source archives (zipball/tarball) and anything hosted
 * elsewhere are rejected.
 */
export function isTrustedDownloadUrl(url: string, tag: string, name: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'github.com') return false;
  if (parsed.search || parsed.hash) return false;
  const expected = `/${REPO}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(name)}`;
  return parsed.pathname === expected;
}

function trustedHtmlUrl(url: unknown, tag: string): string {
  const fallback = `https://github.com/${REPO}/releases/tag/${encodeURIComponent(tag)}`;
  if (typeof url !== 'string') return fallback;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' && parsed.hostname === 'github.com') {
      if (parsed.pathname.startsWith(`/${REPO}/releases/`)) return parsed.href;
    }
  } catch {
    // fall through
  }
  return fallback;
}

/**
 * Turns the GitHub "latest release" JSON into a Release, or null when it is
 * not a published, final release with a version tag. Never fills in values
 * GitHub did not give.
 */
export function parseRelease(json: unknown): Release | null {
  if (!isRecord(json)) return null;
  if (json.draft === true || json.prerelease === true) return null;
  const tag = typeof json.tag_name === 'string' ? json.tag_name : null;
  if (!tag) return null;
  const version = versionFromTag(tag);
  if (!version) return null;
  const publishedAt = typeof json.published_at === 'string' ? json.published_at : null;
  if (!publishedAt || Number.isNaN(Date.parse(publishedAt))) return null;

  const release: Release = {
    tag,
    version,
    name: typeof json.name === 'string' && json.name.trim() ? json.name.trim() : `Lume ${tag}`,
    publishedAt,
    notesUrl: trustedHtmlUrl(json.html_url, tag),
    assets: {},
    checksumsUrl: null,
  };

  const assets = Array.isArray(json.assets) ? json.assets : [];
  for (const raw of assets) {
    if (!isRecord(raw)) continue;
    const name = typeof raw.name === 'string' ? raw.name : '';
    const url = typeof raw.browser_download_url === 'string' ? raw.browser_download_url : '';
    if (!name || !isTrustedDownloadUrl(url, tag, name)) continue;
    if (raw.state !== undefined && raw.state !== 'uploaded') continue;

    if (name === CHECKSUMS_NAME) {
      release.checksumsUrl = url;
      continue;
    }
    const kind = classifyAsset(name, version);
    if (!kind || release.assets[kind]) continue;
    const size = typeof raw.size === 'number' && raw.size > 0 ? raw.size : 0;
    const asset: ReleaseAsset = { kind, name, url, size, sha256: digestToSha256(raw.digest) };
    release.assets[kind] = asset;
  }
  return release;
}

/** Fills in SHA-256 values from a parsed SHA256SUMS, only for exact file names. */
export function applyChecksums(release: Release, sums: Map<string, string>): Release {
  const assets: Release['assets'] = {};
  for (const [kind, asset] of Object.entries(release.assets)) {
    if (!asset) continue;
    const fromSums = sums.get(asset.name) ?? null;
    // Two sources that disagree means neither can be shown as the checksum.
    const conflict = asset.sha256 !== null && fromSums !== null && asset.sha256 !== fromSums;
    const sha256 = conflict ? null : (asset.sha256 ?? fromSums);
    assets[kind as keyof Release['assets']] = { ...asset, sha256 };
  }
  return { ...release, assets };
}
