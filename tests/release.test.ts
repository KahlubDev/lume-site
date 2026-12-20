import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { classifyAsset, expectedName, versionFromTag } from '../src/lib/release/assets';
import { digestToSha256, parseSha256Sums } from '../src/lib/release/checksums';
import { applyChecksums, isTrustedDownloadUrl, parseRelease } from '../src/lib/release/parse';

const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/release-ok.json', import.meta.url), 'utf8'),
) as Record<string, unknown>;

function asset(name: string, extra: Record<string, unknown> = {}) {
  return {
    name,
    state: 'uploaded',
    size: 1000,
    browser_download_url: `https://github.com/Xdashio/lume-player/releases/download/v1.0.0/${name}`,
    ...extra,
  };
}

function release(assets: unknown[], extra: Record<string, unknown> = {}) {
  return {
    tag_name: 'v1.0.0',
    name: 'Lume v1.0.0',
    draft: false,
    prerelease: false,
    published_at: '2026-12-21T09:00:00Z',
    html_url: 'https://github.com/Xdashio/lume-player/releases/tag/v1.0.0',
    assets,
    ...extra,
  };
}

describe('versionFromTag', () => {
  it('strips the v from a semver tag', () => {
    expect(versionFromTag('v1.0.0')).toBe('1.0.0');
    expect(versionFromTag('v1.2.3-beta.1')).toBe('1.2.3-beta.1');
  });
  it('rejects tags that are not versions', () => {
    expect(versionFromTag('1.0.0')).toBeNull();
    expect(versionFromTag('nightly')).toBeNull();
    expect(versionFromTag('v1.0')).toBeNull();
  });
});

describe('asset matching', () => {
  it('matches the workflow names exactly', () => {
    expect(classifyAsset('Lume-Setup-1.0.0-x64.exe', '1.0.0')).toBe('windows-installer');
    expect(classifyAsset('Lume-1.0.0-x64-portable.zip', '1.0.0')).toBe('windows-portable');
    expect(classifyAsset('lume_1.0.0_amd64.deb', '1.0.0')).toBe('linux-deb');
    expect(classifyAsset('Lume-1.0.0-x86_64.AppImage', '1.0.0')).toBe('linux-appimage');
  });
  it('does not match other versions, near misses or source archives', () => {
    expect(classifyAsset('Lume-Setup-0.9.0-x64.exe', '1.0.0')).toBeNull();
    expect(classifyAsset('lume_1.0.0_arm64.deb', '1.0.0')).toBeNull();
    expect(classifyAsset('Lume-1.0.0-x86_64.AppImage.zsync', '1.0.0')).toBeNull();
    expect(classifyAsset('lume-setup-1.0.0-x64.exe', '1.0.0')).toBeNull();
    expect(classifyAsset('Source code (zip)', '1.0.0')).toBeNull();
    expect(classifyAsset('SHA256SUMS', '1.0.0')).toBeNull();
  });
  it('builds expected names', () => {
    expect(expectedName('linux-deb', '2.1.0')).toBe('lume_2.1.0_amd64.deb');
  });
});

describe('isTrustedDownloadUrl', () => {
  const name = 'lume_1.0.0_amd64.deb';
  it('accepts this repo’s release download for the tag and file', () => {
    expect(
      isTrustedDownloadUrl(
        `https://github.com/Xdashio/lume-player/releases/download/v1.0.0/${name}`,
        'v1.0.0',
        name,
      ),
    ).toBe(true);
  });
  it('rejects other hosts, repos, tags, files, archives and plain http', () => {
    const bad = [
      `https://evil.example/Xdashio/lume-player/releases/download/v1.0.0/${name}`,
      `https://github.com/someone/lume-player/releases/download/v1.0.0/${name}`,
      `https://github.com/Xdashio/lume-player/releases/download/v0.9.0/${name}`,
      `https://github.com/Xdashio/lume-player/releases/download/v1.0.0/other.deb`,
      'https://api.github.com/repos/Xdashio/lume-player/zipball/v1.0.0',
      `http://github.com/Xdashio/lume-player/releases/download/v1.0.0/${name}`,
      `https://github.com/Xdashio/lume-player/releases/download/v1.0.0/${name}?x=1`,
      'not a url',
    ];
    for (const url of bad) expect(isTrustedDownloadUrl(url, 'v1.0.0', name)).toBe(false);
  });
});

describe('parseRelease', () => {
  it('parses the fixture by name, not by order, and notes the missing zip', () => {
    const parsed = parseRelease(fixture);
    expect(parsed).not.toBeNull();
    expect(parsed?.version).toBe('9.9.9');
    expect(parsed?.publishedAt).toBe('2026-01-02T10:00:00Z');
    expect(parsed?.assets['linux-deb']?.name).toBe('lume_9.9.9_amd64.deb');
    expect(parsed?.assets['linux-deb']?.size).toBe(31234567);
    expect(parsed?.assets['windows-installer']?.sha256).toBe('3'.repeat(64));
    expect(parsed?.assets['windows-portable']).toBeUndefined();
    expect(parsed?.checksumsUrl).toMatch(/\/SHA256SUMS$/);
  });

  it('gives the same result whatever order the assets come in', () => {
    const files = [
      asset('Lume-Setup-1.0.0-x64.exe'),
      asset('Lume-1.0.0-x64-portable.zip'),
      asset('lume_1.0.0_amd64.deb'),
      asset('Lume-1.0.0-x86_64.AppImage'),
    ];
    const a = parseRelease(release(files));
    const b = parseRelease(release([...files].reverse()));
    expect(a).toEqual(b);
    expect(Object.keys(a?.assets ?? {}).sort()).toEqual([
      'linux-appimage',
      'linux-deb',
      'windows-installer',
      'windows-portable',
    ]);
  });

  it('ignores unknown files, unfinished uploads and untrusted URLs', () => {
    const parsed = parseRelease(
      release([
        asset('notes.txt'),
        asset('lume_1.0.0_amd64.deb', { state: 'starter' }),
        asset('Lume-1.0.0-x86_64.AppImage', {
          browser_download_url: 'https://mirror.example/Lume-1.0.0-x86_64.AppImage',
        }),
      ]),
    );
    expect(parsed?.assets).toEqual({});
  });

  it('never invents a size or checksum', () => {
    const parsed = parseRelease(
      release([asset('lume_1.0.0_amd64.deb', { size: undefined, digest: 'md5:abc' })]),
    );
    expect(parsed?.assets['linux-deb']?.size).toBe(0);
    expect(parsed?.assets['linux-deb']?.sha256).toBeNull();
  });

  it('rejects drafts, prereleases, bad tags, missing dates and non-objects', () => {
    expect(parseRelease(release([], { draft: true }))).toBeNull();
    expect(parseRelease(release([], { prerelease: true }))).toBeNull();
    expect(parseRelease(release([], { tag_name: 'latest' }))).toBeNull();
    expect(parseRelease(release([], { published_at: null }))).toBeNull();
    expect(parseRelease(null)).toBeNull();
    expect(parseRelease([])).toBeNull();
  });

  it('falls back to the repo’s tag page when html_url points elsewhere', () => {
    const parsed = parseRelease(release([], { html_url: 'https://evil.example/' }));
    expect(parsed?.notesUrl).toBe('https://github.com/Xdashio/lume-player/releases/tag/v1.0.0');
  });
});

describe('checksums', () => {
  const hexA = 'a'.repeat(64);
  const hexB = 'B'.repeat(64);

  it('parses sha256sum output in text and binary modes', () => {
    const sums = parseSha256Sums(
      `${hexA}  lume_1.0.0_amd64.deb\n${hexB} *Lume-Setup-1.0.0-x64.exe\r\ngarbage line\n`,
    );
    expect(sums.get('lume_1.0.0_amd64.deb')).toBe(hexA);
    expect(sums.get('Lume-Setup-1.0.0-x64.exe')).toBe('b'.repeat(64));
    expect(sums.size).toBe(2);
  });

  it('reads GitHub digests', () => {
    expect(digestToSha256(`sha256:${hexA}`)).toBe(hexA);
    expect(digestToSha256('sha1:abc')).toBeNull();
    expect(digestToSha256(undefined)).toBeNull();
  });

  it('fills missing hashes from SHA256SUMS by exact name, and drops conflicts', () => {
    const parsed = parseRelease(
      release([
        asset('lume_1.0.0_amd64.deb'),
        asset('Lume-Setup-1.0.0-x64.exe', { digest: `sha256:${'c'.repeat(64)}` }),
      ]),
    );
    if (!parsed) throw new Error('expected a release');
    const sums = new Map([
      ['lume_1.0.0_amd64.deb', hexA],
      ['Lume-Setup-1.0.0-x64.exe', 'd'.repeat(64)],
    ]);
    const filled = applyChecksums(parsed, sums);
    expect(filled.assets['linux-deb']?.sha256).toBe(hexA);
    expect(filled.assets['windows-installer']?.sha256).toBeNull();
  });
});
