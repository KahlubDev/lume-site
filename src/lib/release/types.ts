/** The repository every release, link and download comes from. */
export const REPO = 'Xdashio/lume-player';
export const REPO_URL = `https://github.com/${REPO}`;
export const RELEASES_URL = `${REPO_URL}/releases`;
export const LATEST_RELEASE_API = `https://api.github.com/repos/${REPO}/releases/latest`;

/** The four files the release workflow publishes, plus the checksum list. */
export type AssetKind = 'windows-installer' | 'windows-portable' | 'linux-deb' | 'linux-appimage';

export type Platform = 'windows' | 'linux' | 'macos';

export interface ReleaseAsset {
  kind: AssetKind;
  name: string;
  url: string;
  size: number;
  /** Lowercase hex SHA-256, only when GitHub or SHA256SUMS gave one for this exact file. */
  sha256: string | null;
}

export interface Release {
  tag: string;
  version: string;
  name: string;
  /** ISO 8601 timestamp of publication. */
  publishedAt: string;
  notesUrl: string;
  assets: Partial<Record<AssetKind, ReleaseAsset>>;
  checksumsUrl: string | null;
}

export type ReleaseState =
  | { kind: 'ok'; release: Release }
  | { kind: 'none' }
  | { kind: 'rate-limited'; resetAt: string | null }
  | { kind: 'error'; reason: string };
