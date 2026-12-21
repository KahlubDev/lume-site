import { REPO_URL } from './release/types';

/** A site-internal path with the configured base (BASE_PATH) in front. */
export function href(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${base}${clean}` || '/';
}

export const DOCS_URL = `${REPO_URL}/tree/main/docs`;
export const SHORTCUTS_URL = `${REPO_URL}/blob/main/docs/08-SHORTCUTS.md`;
export const LICENSE_URL = `${REPO_URL}/blob/main/LICENSE`;
export const NOTICES_URL = `${REPO_URL}/blob/main/THIRD_PARTY_NOTICES.md`;
export const ISSUES_URL = `${REPO_URL}/issues`;
export const CONTRIBUTING_URL = `${REPO_URL}/blob/main/CONTRIBUTING.md`;
export const INTEGRATIONS_URL = `${REPO_URL}/blob/main/docs/05-INTEGRATIONS.md`;

/** The film in the player recording. Its licence asks for this credit. */
export const BUNNY_URL = 'https://peach.blender.org/';
export const CC_BY_URL = 'https://creativecommons.org/licenses/by/3.0/';
