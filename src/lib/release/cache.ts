import type { Release, ReleaseState } from './types';

export const CACHE_KEY = 'lume-site:latest-release:v1';
/** How long a good answer is trusted before GitHub is asked again. */
export const FRESH_MS = 30 * 60 * 1000;

export interface CacheEntry {
  savedAt: number;
  etag: string | null;
  state: ReleaseState;
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRelease(value: unknown): value is Release {
  if (!isRecord(value)) return false;
  const { tag, version, name, publishedAt, notesUrl, assets, checksumsUrl } = value;
  if (typeof tag !== 'string' || !tag) return false;
  if (typeof version !== 'string' || !version) return false;
  if (typeof name !== 'string' || !name) return false;
  if (typeof publishedAt !== 'string' || !publishedAt) return false;
  if (typeof notesUrl !== 'string' || !notesUrl) return false;
  if (typeof checksumsUrl !== 'string' && checksumsUrl !== null) return false;
  if (!isRecord(assets)) return false;
  return true;
}

function isState(value: unknown): value is ReleaseState {
  if (typeof value !== 'object' || value === null) return false;
  const state = value as ReleaseState;
  if (state.kind === 'ok') {
    return isRelease(state.release);
  }
  return state.kind === 'none';
}

/** Reads the cached entry. Only "ok" and "none" are ever cached. */
export function readCache(storage: StorageLike | null): CacheEntry | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(CACHE_KEY);
    if (!raw) return null;
    const entry = JSON.parse(raw) as Partial<CacheEntry>;
    if (typeof entry.savedAt !== 'number' || !isState(entry.state)) return null;
    return { savedAt: entry.savedAt, etag: entry.etag ?? null, state: entry.state };
  } catch {
    return null;
  }
}

export function writeCache(storage: StorageLike | null, entry: CacheEntry): void {
  if (!storage || !isState(entry.state)) return;
  try {
    storage.setItem(CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Storage full or blocked: the page still works without a cache.
  }
}

export function isFresh(entry: CacheEntry, now: number): boolean {
  return now - entry.savedAt >= 0 && now - entry.savedAt < FRESH_MS;
}

/**
 * Picks what to show after a fetch. A failed fetch never replaces a known
 * release: the last good answer (cached, or written into the page at build)
 * stays, because an old real release is more useful than an error.
 */
export function chooseState(
  fetched: ReleaseState,
  fallbacks: Array<ReleaseState | null | undefined>,
): ReleaseState {
  if (fetched.kind === 'ok' || fetched.kind === 'none') return fetched;
  for (const candidate of fallbacks) {
    if (candidate && candidate.kind === 'ok') return candidate;
  }
  return fetched;
}
