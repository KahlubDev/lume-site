import { parseSha256Sums } from './checksums';
import { applyChecksums, parseRelease } from './parse';
import { LATEST_RELEASE_API, type Release, type ReleaseState } from './types';

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface FetchResult {
  state: ReleaseState;
  /** ETag of a 200 response, for a conditional request next time. */
  etag: string | null;
  /** True when GitHub answered 304: the cached state is still current. */
  notModified: boolean;
}

function rateLimitReset(res: Response): string | null {
  const reset = Number(res.headers.get('x-ratelimit-reset'));
  if (Number.isFinite(reset) && reset > 0) return new Date(reset * 1000).toISOString();
  const retryAfter = Number(res.headers.get('retry-after'));
  if (Number.isFinite(retryAfter) && retryAfter > 0) {
    return new Date(Date.now() + retryAfter * 1000).toISOString();
  }
  return null;
}

function isRateLimited(res: Response): boolean {
  if (res.status === 429) return true;
  return res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0';
}

/** Turns a GitHub API response into a release state. */
export async function stateFromResponse(res: Response): Promise<ReleaseState> {
  if (res.status === 404) return { kind: 'none' };
  if (isRateLimited(res)) return { kind: 'rate-limited', resetAt: rateLimitReset(res) };
  if (!res.ok) return { kind: 'error', reason: `GitHub answered ${res.status}` };
  let json: unknown;
  try {
    json = await res.json();
  } catch {
    return { kind: 'error', reason: 'GitHub sent a reply that is not JSON' };
  }
  const release = parseRelease(json);
  // "latest" only ever returns published final releases; anything else is treated as none.
  return release ? { kind: 'ok', release } : { kind: 'none' };
}

/**
 * Reads SHA256SUMS for files that GitHub gave no digest for. In the browser the
 * download host may refuse cross-origin reads; then the checksums stay unknown.
 */
export async function withChecksums(release: Release, fetchImpl: FetchLike): Promise<Release> {
  const missing = Object.values(release.assets).some((a) => a && !a.sha256);
  if (!missing || !release.checksumsUrl) return release;
  try {
    const res = await fetchImpl(release.checksumsUrl, { redirect: 'follow' });
    if (!res.ok) return release;
    return applyChecksums(release, parseSha256Sums(await res.text()));
  } catch {
    return release;
  }
}

export interface FetchOptions {
  etag?: string | null;
  checksums?: boolean;
  timeoutMs?: number;
}

export async function fetchLatestRelease(
  fetchImpl: FetchLike,
  options: FetchOptions = {},
): Promise<FetchResult> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (options.etag) headers['If-None-Match'] = options.etag;

  const controller = typeof AbortController === 'undefined' ? null : new AbortController();
  const timer = controller
    ? setTimeout(() => controller.abort(), options.timeoutMs ?? 10000)
    : null;
  let res: Response;
  try {
    const init: RequestInit = { headers };
    if (controller) init.signal = controller.signal;
    res = await fetchImpl(LATEST_RELEASE_API, init);
  } catch {
    return {
      state: { kind: 'error', reason: 'GitHub could not be reached' },
      etag: null,
      notModified: false,
    };
  } finally {
    if (timer) clearTimeout(timer);
  }

  if (res.status === 304) {
    return { state: { kind: 'none' }, etag: options.etag ?? null, notModified: true };
  }
  let state = await stateFromResponse(res);
  if (state.kind === 'ok' && options.checksums !== false) {
    state = { kind: 'ok', release: await withChecksums(state.release, fetchImpl) };
  }
  return { state, etag: res.ok ? res.headers.get('etag') : null, notModified: false };
}
