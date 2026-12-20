import { describe, expect, it, vi } from 'vitest';
import { chooseState, isFresh, readCache, writeCache, FRESH_MS } from '../src/lib/release/cache';
import { fetchLatestRelease, type FetchLike } from '../src/lib/release/fetch';
import type { ReleaseState } from '../src/lib/release/types';

const okBody = {
  tag_name: 'v1.0.0',
  name: 'Lume v1.0.0',
  draft: false,
  prerelease: false,
  published_at: '2026-12-21T09:00:00Z',
  html_url: 'https://github.com/Xdashio/lume-player/releases/tag/v1.0.0',
  assets: [
    {
      name: 'lume_1.0.0_amd64.deb',
      state: 'uploaded',
      size: 100,
      browser_download_url:
        'https://github.com/Xdashio/lume-player/releases/download/v1.0.0/lume_1.0.0_amd64.deb',
    },
    {
      name: 'SHA256SUMS',
      state: 'uploaded',
      size: 90,
      browser_download_url:
        'https://github.com/Xdashio/lume-player/releases/download/v1.0.0/SHA256SUMS',
    },
  ],
};

function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}

describe('fetchLatestRelease', () => {
  it('reports no release on 404', async () => {
    const fetchImpl: FetchLike = async () => json({ message: 'Not Found' }, 404);
    const result = await fetchLatestRelease(fetchImpl);
    expect(result.state).toEqual({ kind: 'none' });
  });

  it('reports a rate limit with its reset time', async () => {
    const fetchImpl: FetchLike = async () =>
      json({ message: 'API rate limit exceeded' }, 403, {
        'x-ratelimit-remaining': '0',
        'x-ratelimit-reset': '1798000000',
      });
    const result = await fetchLatestRelease(fetchImpl);
    expect(result.state).toEqual({
      kind: 'rate-limited',
      resetAt: new Date(1798000000 * 1000).toISOString(),
    });
  });

  it('treats 429 as a rate limit too', async () => {
    const result = await fetchLatestRelease(async () => json({}, 429));
    expect(result.state.kind).toBe('rate-limited');
  });

  it('treats other 403s and 5xx as errors', async () => {
    expect((await fetchLatestRelease(async () => json({}, 403))).state.kind).toBe('error');
    expect((await fetchLatestRelease(async () => json({}, 502))).state.kind).toBe('error');
  });

  it('reports a network failure as an error', async () => {
    const fetchImpl: FetchLike = async () => {
      throw new TypeError('Failed to fetch');
    };
    const result = await fetchLatestRelease(fetchImpl);
    expect(result.state).toEqual({ kind: 'error', reason: 'GitHub could not be reached' });
  });

  it('reports a body that is not JSON as an error', async () => {
    const result = await fetchLatestRelease(async () => new Response('<html>', { status: 200 }));
    expect(result.state.kind).toBe('error');
  });

  it('parses a release and fills checksums from SHA256SUMS', async () => {
    const hex = 'e'.repeat(64);
    const fetchImpl = vi.fn<FetchLike>(async (url) =>
      url.endsWith('SHA256SUMS')
        ? new Response(`${hex}  lume_1.0.0_amd64.deb\n`)
        : json(okBody, 200, { etag: 'W/"abc"' }),
    );
    const result = await fetchLatestRelease(fetchImpl);
    expect(result.etag).toBe('W/"abc"');
    expect(result.state.kind).toBe('ok');
    if (result.state.kind === 'ok') {
      expect(result.state.release.assets['linux-deb']?.sha256).toBe(hex);
    }
  });

  it('keeps checksums unknown when SHA256SUMS cannot be read', async () => {
    const fetchImpl: FetchLike = async (url) => {
      if (url.endsWith('SHA256SUMS')) throw new TypeError('CORS');
      return json(okBody);
    };
    const result = await fetchLatestRelease(fetchImpl);
    expect(result.state.kind === 'ok' && result.state.release.assets['linux-deb']?.sha256).toBe(
      null,
    );
  });

  it('sends the cached ETag and reports 304 as not modified', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => new Response(null, { status: 304 }));
    const result = await fetchLatestRelease(fetchImpl, { etag: 'W/"abc"' });
    expect(result.notModified).toBe(true);
    const init = fetchImpl.mock.calls[0]?.[1];
    expect((init?.headers as Record<string, string>)['If-None-Match']).toBe('W/"abc"');
  });
});

describe('cache', () => {
  function memoryStorage() {
    const data = new Map<string, string>();
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    };
  }

  it('round-trips good states and refuses to cache errors', () => {
    const store = memoryStorage();
    writeCache(store, { savedAt: 1, etag: 'x', state: { kind: 'none' } });
    expect(readCache(store)).toEqual({ savedAt: 1, etag: 'x', state: { kind: 'none' } });
    writeCache(store, { savedAt: 2, etag: null, state: { kind: 'error', reason: 'x' } });
    expect(readCache(store)?.savedAt).toBe(1);
  });

  it('ignores broken entries and missing storage', () => {
    const store = memoryStorage();
    store.setItem('lume-site:latest-release:v1', '{not json');
    expect(readCache(store)).toBeNull();
    expect(readCache(null)).toBeNull();
  });

  it('knows when an entry is fresh', () => {
    const entry = { savedAt: 1000, etag: null, state: { kind: 'none' } as ReleaseState };
    expect(isFresh(entry, 1000 + FRESH_MS - 1)).toBe(true);
    expect(isFresh(entry, 1000 + FRESH_MS)).toBe(false);
    expect(isFresh(entry, 500)).toBe(false);
  });

  it('keeps a known release when a refresh fails', () => {
    const ok = { kind: 'ok', release: { tag: 'v1.0.0' } } as unknown as ReleaseState;
    const error: ReleaseState = { kind: 'error', reason: 'x' };
    expect(chooseState(error, [null, ok])).toBe(ok);
    expect(chooseState(error, [{ kind: 'none' }])).toBe(error);
    expect(chooseState({ kind: 'none' }, [ok])).toEqual({ kind: 'none' });
  });
});
