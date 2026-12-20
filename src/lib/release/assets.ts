import type { AssetKind, Platform } from './types';

/**
 * File names exactly as the Lume release workflow writes them
 * (tools/package_linux.sh, tools/package_windows.ps1, docs/09-BUILD-RELEASE.md).
 * `{v}` is the release version without the leading "v".
 */
export const ASSET_PATTERNS: Record<AssetKind, string> = {
  'windows-installer': 'Lume-Setup-{v}-x64.exe',
  'windows-portable': 'Lume-{v}-x64-portable.zip',
  'linux-deb': 'lume_{v}_amd64.deb',
  'linux-appimage': 'Lume-{v}-x86_64.AppImage',
};

export const CHECKSUMS_NAME = 'SHA256SUMS';

export const PLATFORM_ASSETS: Record<Platform, AssetKind[]> = {
  windows: ['windows-installer', 'windows-portable'],
  linux: ['linux-deb', 'linux-appimage'],
  macos: [],
};

/** The file name the workflow would publish for this kind and version. */
export function expectedName(kind: AssetKind, version: string): string {
  return ASSET_PATTERNS[kind].replace('{v}', version);
}

/** "v1.2.3" → "1.2.3"; anything that is not a plain semver tag → null. */
export function versionFromTag(tag: string): string | null {
  const match = /^v(\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?)$/.exec(tag.trim());
  return match?.[1] ?? null;
}

/**
 * Which kind a file name is for this version, matched by exact name only.
 * Asset order, partial matches, other versions and source archives never match.
 */
export function classifyAsset(name: string, version: string): AssetKind | null {
  for (const kind of Object.keys(ASSET_PATTERNS) as AssetKind[]) {
    if (name === expectedName(kind, version)) return kind;
  }
  return null;
}

/** The placeholder name shown in instructions when no release is known. */
export function placeholderName(kind: AssetKind): string {
  return expectedName(kind, '<version>');
}
