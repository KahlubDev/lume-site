import type { Platform } from './release/types';

export type DetectedOs = Platform | 'unknown';

export interface NavigatorLike {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
  userAgentData?: { platform?: string; mobile?: boolean } | null;
}

/**
 * Best guess at the visitor's desktop system. Phones, tablets and ChromeOS
 * return "unknown" so nobody is handed a desktop installer by mistake; the
 * person can always pick a system by hand.
 */
export function detectOs(nav: NavigatorLike | null | undefined): DetectedOs {
  if (!nav) return 'unknown';
  const ua = (nav.userAgent ?? '').toLowerCase();
  const hint = (nav.userAgentData?.platform ?? '').toLowerCase();
  const legacy = (nav.platform ?? '').toLowerCase();

  if (nav.userAgentData?.mobile) return 'unknown';
  if (/android|iphone|ipad|ipod|mobile|cros/.test(ua)) return 'unknown';
  if (hint === 'android' || hint === 'chrome os' || hint === 'chromeos') return 'unknown';

  if (hint === 'windows' || /windows nt|win64|win32/.test(ua) || legacy.startsWith('win')) {
    return 'windows';
  }
  if (hint === 'macos' || /macintosh|mac os x/.test(ua) || legacy.startsWith('mac')) {
    // iPadOS reports itself as a Mac but has touch; treat touch Macs as unknown.
    return (nav.maxTouchPoints ?? 0) > 1 ? 'unknown' : 'macos';
  }
  if (hint === 'linux' || /linux|x11|ubuntu|fedora/.test(ua) || legacy.includes('linux')) {
    return 'linux';
  }
  return 'unknown';
}

export const OS_LABEL: Record<Platform, string> = {
  windows: 'Windows',
  linux: 'Linux',
  macos: 'macOS',
};

export function isPlatform(value: unknown): value is Platform {
  return value === 'windows' || value === 'linux' || value === 'macos';
}
