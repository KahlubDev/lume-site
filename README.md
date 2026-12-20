# Lume website

The website for [Lume](https://github.com/Xdashio/lume-player), a desktop player for video
and music. Astro, TypeScript and Tailwind CSS; a static site with no backend, no analytics and
no cookies.

Routes: `/` (home), `/features/`, `/download/`, `/about/`, plus `404.html`, `robots.txt` and
`sitemap-index.xml`.

## Run it

Needs Node 20.3 or newer (tested with Node 24).

```sh
npm install
npm run dev        # http://localhost:4321
```

## Build and check

```sh
npm run verify     # format check, lint, type check, tests, build, internal link check
npm run build      # static site in dist/
npm run preview    # serve dist/ locally
```

For production, set where the site lives so canonical URLs, Open Graph tags, `robots.txt` and
the sitemap point at it:

```sh
SITE_URL=https://example.org npm run build
SITE_URL=https://user.github.io BASE_PATH=/lume-site/ npm run build   # a sub-path
```

In PowerShell: `$env:SITE_URL='https://example.org'; npm run build`.

Astro's CLI collects anonymous usage data unless turned off: `npx astro telemetry disable`.

## Release data

The download page shows the latest GitHub release of `Xdashio/lume-player`. Nothing about a
release (version, date, size, checksum) is written by hand.

- **At build time** the page asks `https://api.github.com/repos/Xdashio/lume-player/releases/latest`
  and renders the result into the HTML, so the page works without JavaScript.
- **In the browser** it asks again, at most every 30 minutes (cached in `localStorage`, with
  `If-None-Match` so unchanged answers don't count against GitHub's rate limit). A failed
  request never replaces a release that is already known.
- **Files are matched by exact name**, the names the release workflow writes
  (`Lume-Setup-<v>-x64.exe`, `Lume-<v>-x64-portable.zip`, `lume_<v>_amd64.deb`,
  `Lume-<v>-x86_64.AppImage`, `SHA256SUMS`), never by order. Only
  `https://github.com/Xdashio/lume-player/releases/download/<tag>/<file>` URLs are used, so
  source archives and other hosts are never linked. Binaries download straight from GitHub.
- **Checksums** come from GitHub's asset `digest` or from `SHA256SUMS`; if they disagree, or
  neither is there, no checksum is shown.
- **States:** a release; no release yet ("The first public release is on the way."); rate
  limited; GitHub unreachable; a file missing from a release. Each has its own wording and a
  link to the Releases page.

To preview the page with a release before one exists, build with the test fixture (never deploy
that build):

```sh
LUME_RELEASE_FIXTURE=tests/fixtures/release-ok.json npm run build
```

`LUME_RELEASE_OFFLINE=1` skips the build-time request.

The code is in `src/lib/release/` and the tests in `tests/`.

## Screenshots

Only real Lume screenshots are used (`src/assets/screens/`, from the app repo's
`docs/images`). The video player has none yet; `src/lib/screens.ts` lists the two that are
needed, and the page shows a marked empty frame until they are added.

## Design

See [docs/DESIGN-BRIEF.md](docs/DESIGN-BRIEF.md).

## License

GPL-3.0-or-later, like Lume. The Lume mark, wordmark and screenshots come from the Lume
repository. Plus Jakarta Sans is under the SIL Open Font License 1.1.
