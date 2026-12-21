# Lume website: design brief

## Subject, audience, job

- **Subject:** Lume, a free GPL desktop player for local video and music (Flutter + libmpv),
  shipped for Windows and Linux. macOS is not built yet.
- **Audience:** people who keep films, shows and albums as files on their own computer and
  want one calm player for both. Many arrive from a search or a GitHub link and want to know
  "what is it, does it run on my machine, where is the file".
- **Primary job:** explain Lume in one screen, then get the right build onto the right
  system, with the checksum to prove it.

Every claim on the site comes from the Lume repository (README, docs, workflow). Release
facts (version, date, size, SHA-256) come only from the GitHub release API at the time the
page is built or viewed. Nothing is invented: no stats, no testimonials, no version numbers.

## References: what was taken, what was not

| Site             | Pattern taken                                                                                                 | Left behind                                             |
| ---------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| videolan.org/vlc | One primary download action with the version, system and size directly under it; other systems one step away. | Carousel, donation chrome, orange everywhere.           |
| potplayer.tv     | Each build variant is its own explicit, labelled action (x64, portable), not hidden in a menu.                | Decorative illustration, all-caps buttons.              |
| chamjo.design    | Generous space around one headline and one image; the product screenshot carries the hero.                    | Centred SaaS hero, badges, gradient-orange pill button. |

## Tokens

Colour comes straight from Lume's own light and dark palettes (docs/06-DESIGN-SPEC.md),
so the site and the app read as one product.

| Name          | Hex       | Role                                                                          |
| ------------- | --------- | ----------------------------------------------------------------------------- |
| `paper`       | `#F6F5F0` | page background (Lume light `surface`, a touch warmer)                        |
| `ink`         | `#161616` | text, primary buttons (Lume light `textPrimary`)                              |
| `ink-soft`    | `#55554F` | secondary text (6.9:1 on paper)                                               |
| `lamp`        | `#9A5404` | the one accent on paper: active state, links on hover (5.3:1)                 |
| `stage`       | `#131313` | charcoal surround for screenshots and the download band (Lume dark `surface`) |
| `lamp-bright` | `#F2A541` | the accent on charcoal (Lume dark `accent`, 9.1:1)                            |

**Accent rule (from the app, D-02):** amber marks only what is active: the current page in
the nav, the detected system on the download page, focus rings. Buttons are neutral ink
with a paper label, exactly as filled buttons are in Lume.

**Type:** Plus Jakarta Sans, Lume's own bundled typeface (OFL), self-hosted. One family,
contrast by weight: 800 with tight tracking for display, 500/600 for UI, 400 for reading
text at 18px / 1.6. Scale (major third): 14 · 16 · 18 · 22 · 28 · 36 · 48, display up to
80px. Sentence case everywhere, no tracked-out capitals, no monospace labels. Code and
commands use the system monospace only inside code blocks.

**Layout:** a 12-column grid with a 1200px content width, left-aligned like the app (D-03:
"nothing is centred"). Reading text stops at about 62 characters.

```
Home, desktop
┌───────────────────────────────────────────────────────────────┐
│ ▌lume        Features   Download   About          GitHub      │
│                                                               │
│ A quiet player for the films                                  │
│ and music on your computer.        (display, 7 of 12 cols)    │
│ Lume plays files you already have ... (reading width)         │
│ [Download Lume]  Explore features                             │
│ Free and open source | Windows and Linux | No accounts ...    │
│        ┌──────────── charcoal stage, bleeds off the right ────│
│        │   Now playing screenshot                             │
│        └──────────────────────────────────────────────────────│
│                                                               │
│ ███ Watch: charcoal band, recording 848px │ text column   ███ │
│ Listen  screenshot 7 │  text 5 cols                           │
│────── charcoal stage, bleeds off the left: the queue ──┐      │
│ What it does: three columns of plain lists, hairline rules    │
│ Where it runs: one row per system, status in words            │
│ ███ charcoal band: Download Lume for <system>  ███            │
│ footer                                                        │
└───────────────────────────────────────────────────────────────┘
```

## Principles

1. **The screenshots are the art.** Real app screens sit on charcoal "stages" the way the app
   puts video on black. No illustration, no blobs, no glow.
2. **One bold move:** the hero stage runs off the right edge of the page. The queue answers it
   once, further down, off the left edge. Nothing else breaks the grid.
3. **Amber means active.** Never decoration.
4. **Say what the file is.** Every download names the system it is for, its file name, size
   and checksum; nothing is a mystery button.
5. **Honest when empty.** No release yet, rate limited, offline or a missing file each get a
   plain sentence and a link that still works.
6. **Calm motion.** One short hero sequence, then sections that rise 20px once as they are
   reached; two pictures uncover instead. A 3px amber line shows how far down the page you
   are, like Lume's seek bar. No loops, and `prefers-reduced-motion` turns all of it off.

## Review against the brief (what changed)

- First pass centred the hero and put the three platforms in three equal cards. That is the
  generic launch page; changed to a left-aligned hero with a bleeding stage, and platforms
  as a single typeset list (system, status, files).
- First pass used amber download buttons. Lume's own rule makes filled buttons neutral and
  keeps amber for "active", so buttons became ink.
- The trust line was a middle-dot string; it is now a short list with hairline separators,
  so screen readers read three items.
