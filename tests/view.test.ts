import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseRelease } from '../src/lib/release/parse';
import {
  downloadLabel,
  escapeHtml,
  formatSize,
  renderPlatform,
  renderStatus,
} from '../src/lib/release/view';
import type { ReleaseState } from '../src/lib/release/types';

const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/release-ok.json', import.meta.url), 'utf8'),
) as unknown;
const release = parseRelease(fixture);
if (!release) throw new Error('fixture should parse');
const ok: ReleaseState = { kind: 'ok', release };

describe('renderStatus', () => {
  it('shows version and date for a release', () => {
    const html = renderStatus(ok);
    expect(html).toContain('Lume 9.9.9, released');
    expect(html).toContain('2 January 2026');
    expect(html).toContain('datetime="2026-01-02T10:00:00Z"');
    expect(html).toContain('SHA256SUMS');
  });

  it('says the first release is on the way when there is none', () => {
    const html = renderStatus({ kind: 'none' });
    expect(html).toContain('The first public release is on the way.');
    expect(html).toContain('https://github.com/Xdashio/lume-player/releases');
  });

  it('explains a rate limit and an error, both with a Releases link', () => {
    const limited = renderStatus({ kind: 'rate-limited', resetAt: null });
    expect(limited).toContain('limiting requests');
    expect(limited).toContain('/releases"');
    const error = renderStatus({ kind: 'error', reason: 'x' });
    expect(error).toContain('couldn’t be loaded');
    expect(error).toContain('/releases"');
  });
});

describe('renderPlatform', () => {
  it('links each present file to its GitHub download with size and checksum', () => {
    const html = renderPlatform('windows', ok);
    expect(html).toContain(
      'href="https://github.com/Xdashio/lume-player/releases/download/v9.9.9/Lume-Setup-9.9.9-x64.exe"',
    );
    expect(html).toContain('46 MB');
    expect(html).toContain('3'.repeat(64));
  });

  it('marks a missing file without inventing a link', () => {
    const html = renderPlatform('windows', ok);
    expect(html).toContain('Lume-9.9.9-x64-portable.zip</code> is not attached');
    expect(html).not.toContain('releases/download/v9.9.9/Lume-9.9.9-x64-portable.zip');
  });

  it('puts the real file name in the Linux commands', () => {
    const html = renderPlatform('linux', ok);
    expect(html).toContain('sudo apt install ./lume_9.9.9_amd64.deb');
    expect(html).toContain('chmod +x Lume-9.9.9-x86_64.AppImage');
  });

  it('shows no download links at all when there is no release', () => {
    for (const p of ['windows', 'linux'] as const) {
      const html = renderPlatform(p, { kind: 'none' });
      expect(html).not.toContain('releases/download');
      expect(html).toContain('Available with the first release.');
    }
    expect(renderPlatform('linux', { kind: 'none' })).toContain(
      'apt install ./lume_&lt;version&gt;_amd64.deb',
    );
  });

  it('sends people to the Releases page when GitHub could not be read', () => {
    const html = renderPlatform('linux', { kind: 'error', reason: 'x' });
    expect(html).not.toContain('releases/download');
    expect(html).toContain('Releases page');
  });

  it('never offers a macOS download', () => {
    for (const state of [ok, { kind: 'none' } as ReleaseState]) {
      const html = renderPlatform('macos', state);
      expect(html).toContain('Coming soon');
      expect(html).not.toContain('btn');
      expect(html).not.toContain('releases/download');
    }
  });
});

describe('helpers', () => {
  it('escapes HTML', () => {
    expect(escapeHtml('<a href="x">\'&')).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
  });
  it('formats sizes and refuses unknown ones', () => {
    expect(formatSize(98765432)).toBe('99 MB');
    expect(formatSize(1_500_000)).toBe('1.5 MB');
    expect(formatSize(420)).toBe('1 KB');
    expect(formatSize(0)).toBeNull();
  });
  it('labels the download button', () => {
    expect(downloadLabel(ok)).toBe('Download Lume 9.9.9');
    expect(downloadLabel({ kind: 'none' })).toBe('Download Lume');
  });
});
