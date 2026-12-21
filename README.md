# Lume website

The website for [Lume](https://github.com/Xdashio/lume-player), a desktop player for video
and music. Astro, TypeScript and Tailwind CSS; a static site with no backend, no analytics and
no cookies.

Published at **https://kahlubdev.github.io/lume-site/** (GitHub Pages, repository
`KahlubDev/lume-site`).

Routes: `/lume-site/` (home), `/lume-site/features/`, `/lume-site/download/`,
`/lume-site/about/`, plus `404.html`, `robots.txt`, `sitemap-index.xml` and `sitemap-0.xml`.

## Run it locally

Needs Node 22.23.4 or newer (Astro's minimum; CI uses Node 24).

```sh
npm install
npm run dev        # http://localhost:4321/lume-site/
```

The site always runs under its base path, `/lume-site/`, locally too, so links behave the same
as on GitHub Pages.

## Build and check

```sh
npm run verify     # format check, lint, type check, tests, production build, dist check
npm run build      # production build only, into dist/
npm run preview    # serve dist/ at http://localhost:4321/lume-site/
```

`npm run check:links` (the last step of `verify`) reads `dist/` and fails if any internal link,
image, font, script or stylesheet is missing or skips the `/lume-site/` base path, if any page,
the sitemap or `robots.txt` mentions localhost, or if a page was built from the test fixture.

## Hosting on GitHub Pages

The production address lives in one file, `site.config.mjs`:

| Setting              | Value                         |
| -------------------- | ----------------------------- |
| Site origin (`site`) | `https://kahlubdev.github.io` |
| Base path (`base`)   | `/lume-site`                  |

`astro.config.mjs` and the dist check both read it. Inside the site, internal links go through
`href()` in `src/lib/links.ts`, which puts `import.meta.env.BASE_URL` in front; images, fonts,
CSS and scripts get the base path from Astro. Canonical URLs, Open Graph URLs, the sitemap and
`robots.txt` are absolute `https://kahlubdev.github.io/lume-site/...` addresses. The 404 page
is marked `noindex`, has no canonical URL and is left out of the sitemap.

To build for another address (a custom domain, say), override both:

```sh
SITE_URL=https://example.org BASE_PATH=/ npm run build
```

In PowerShell: `$env:SITE_URL='https://example.org'; $env:BASE_PATH='/'; npm run build`.

`robots.txt` is published at `/lume-site/robots.txt`. Search engines only read `robots.txt`
at the root of a host, so on a project site it is informational; the sitemap link in each page's
`<head>` and a sitemap submitted in Search Console are what count.

### Deployment workflow

`.github/workflows/deploy.yml` runs on every push to `main` and can be started by hand
(Actions > Deploy to GitHub Pages > Run workflow).

1. **Check and build:** `actions/checkout@v7`, then Astro's official `withastro/action@v6`
   on Node 24. It installs dependencies and runs `npm run verify` as its build command, so
   formatting, lint, types, tests, the single production build and the dist check must all pass.
   It then uploads `dist/` as the Pages artifact.
2. **Deploy:** `actions/deploy-pages@v5` publishes that artifact to the `github-pages`
   environment. It only runs if the build job succeeded.

The workflow has `contents: read`, `pages: write` and `id-token: write` permissions, and one
deployment runs at a time. `dist/` is never committed (it is in `.gitignore`); Pages serves the
uploaded artifact.

### Turning it on (once, in GitHub)

1. Push this repository to GitHub with `main` as the default branch. The repository's name
   is the base path, so a repository with another name needs `BASE_PATH` (or
   `site.config.mjs`) changed to match.
2. In the repository, open **Settings > Pages**.
3. Under **Build and deployment > Source**, choose **GitHub Actions**. The site will not
   publish while the source is "Deploy from a branch".
4. In **Settings > Actions > General**, make sure Actions are allowed for the repository.
5. Push to `main`, or run the workflow by hand from the **Actions** tab. When it finishes, the
   deploy job links to the published site.

If the **Deploy** job fails with `Failed to create deployment (status: 404)`, Pages is not
enabled with **GitHub Actions** as its source: set it as in step 3, then re-run the failed
jobs.

Astro's CLI collects anonymous usage data unless turned off: `npx astro telemetry disable`
locally; the workflow sets `ASTRO_TELEMETRY_DISABLED=1`.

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

When Lume has no published release, GitHub answers `releases/latest` with 404. The site treats
that as the normal no-release state, both at build time and in the browser; the browser's
developer console still lists the 404 response, as it does for any failed request, but no script
error is raised.

To preview the page with a release before one exists, build with the test fixture. Never deploy
that build: the build refuses a fixture when `CI` or `GITHUB_ACTIONS` is set, and the dist check
fails if fixture data reaches `dist/`.

```sh
LUME_RELEASE_FIXTURE=tests/fixtures/release-ok.json npm run build
```

`LUME_RELEASE_OFFLINE=1` skips the build-time request.

The code is in `src/lib/release/` and the tests in `tests/`.

## Screenshots

Only real Lume screens are used (`src/assets/screens/`); `src/lib/screens.ts` says where each
one came from.

The video on Home (`src/assets/video/lume-player.mp4`) is the last 7.7 seconds of a 19 second
screen recording. The start is left out because it shows a settings page that was not built
yet. To replace it, export H.264 with AAC sound and the index at the front:

```sh
ffmpeg -i recording.mp4 -c:v libx264 -crf 21 -preset slow -pix_fmt yuv420p \
  -c:a aac -b:a 112k -movflags +faststart -map_metadata -1 src/assets/video/lume-player.mp4
```

Then update `player-poster.png`, and the size and length in `src/components/PlayerVideo.astro`.
The film shown is Big Buck Bunny, © 2008 Blender Foundation, CC BY 3.0; keep the credit under
the video and the still while it is on screen.

## Motion

`src/scripts/motion/` holds all of it, built on Anime.js 5. `index.ts` lists the data
attributes pages use to opt in; `hero.ts` is the Home entrance, `type.ts` the moving type and
`core.ts` what they share. Content is visible without scripts, and nothing moves when the
visitor asks for reduced motion.

The light behind the page titles is `src/components/Beam.astro`, drawn from Lume's logo.
Colours are in `src/styles/global.css` and explained in the design brief.

## Design

See [docs/DESIGN-BRIEF.md](docs/DESIGN-BRIEF.md).

## License

GPL-3.0-or-later, like Lume. The Lume mark, wordmark and screenshots come from the Lume
repository. Plus Jakarta Sans is under the SIL Open Font License 1.1.
