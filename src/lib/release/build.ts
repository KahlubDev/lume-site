/**
 * Build-time release loading (runs in Node during `astro build`/`astro dev`,
 * never shipped to the browser). No token is used, so no secret can leak.
 */
import { readFile } from 'node:fs/promises';
import { fetchLatestRelease } from './fetch';
import { parseRelease } from './parse';
import type { ReleaseState } from './types';

export interface BuildRelease {
  state: ReleaseState;
  /** True when a local fixture was used (LUME_RELEASE_FIXTURE); the page then skips live fetches. */
  fixture: boolean;
}

export async function loadBuildRelease(): Promise<BuildRelease> {
  const fixturePath = process.env.LUME_RELEASE_FIXTURE;
  if (fixturePath) {
    // A fixture release must never reach a deployed site.
    if (process.env.CI || process.env.GITHUB_ACTIONS) {
      throw new Error(
        'LUME_RELEASE_FIXTURE is set in CI. Fixture builds are for local previews only.',
      );
    }
    console.warn(`[release] Using fixture ${fixturePath}. Do not deploy this build.`);
    const release = parseRelease(JSON.parse(await readFile(fixturePath, 'utf8')));
    return { state: release ? { kind: 'ok', release } : { kind: 'none' }, fixture: true };
  }
  if (process.env.LUME_RELEASE_OFFLINE === '1') {
    return { state: { kind: 'error', reason: 'Build ran offline' }, fixture: false };
  }
  const { state } = await fetchLatestRelease(fetch);
  console.info(`[release] Latest release at build time: ${state.kind}`);
  return { state, fixture: false };
}
