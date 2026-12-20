import { describe, expect, it } from 'vitest';
import { detectOs } from '../src/lib/os';

const UA = {
  windows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  linux: 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
  ubuntu: 'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  android:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
  iphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  chromeos:
    'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
};

describe('detectOs', () => {
  it('detects desktop systems from the user agent', () => {
    expect(detectOs({ userAgent: UA.windows })).toBe('windows');
    expect(detectOs({ userAgent: UA.linux })).toBe('linux');
    expect(detectOs({ userAgent: UA.ubuntu })).toBe('linux');
    expect(detectOs({ userAgent: UA.mac })).toBe('macos');
  });

  it('prefers User-Agent Client Hints when present', () => {
    expect(detectOs({ userAgent: UA.mac, userAgentData: { platform: 'Windows' } })).toBe('windows');
    expect(detectOs({ userAgent: '', userAgentData: { platform: 'Linux' } })).toBe('linux');
  });

  it('never offers a desktop build to phones, tablets or ChromeOS', () => {
    expect(detectOs({ userAgent: UA.android })).toBe('unknown');
    expect(detectOs({ userAgent: UA.iphone })).toBe('unknown');
    expect(detectOs({ userAgent: UA.chromeos })).toBe('unknown');
    expect(detectOs({ userAgent: UA.windows, userAgentData: { mobile: true } })).toBe('unknown');
    // iPadOS asks for desktop sites with a Mac user agent but has touch.
    expect(detectOs({ userAgent: UA.mac, maxTouchPoints: 5 })).toBe('unknown');
  });

  it('falls back to navigator.platform, then unknown', () => {
    expect(detectOs({ userAgent: 'Something', platform: 'Win32' })).toBe('windows');
    expect(detectOs({ userAgent: 'Something', platform: 'Linux x86_64' })).toBe('linux');
    expect(detectOs({ userAgent: 'Something' })).toBe('unknown');
    expect(detectOs(null)).toBe('unknown');
  });
});
