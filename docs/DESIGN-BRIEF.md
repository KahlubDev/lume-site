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

Taken from the logo files (`assets/branding/*.svg` in the app repo), not picked by eye:

| Logo colour          | Where it is in the artwork                                     |
| -------------------- | -------------------------------------------------------------- |
| `#F2A541`            | the lamp slot and its light, in the mark and the dark wordmark |
| `#9A5404`            | the same slot and light in the wordmark for light backgrounds  |
| `#252320`, `#0E0D0C` | top and bottom of the app icon's dark tile                     |
| `#161616`, `#EDEDEA` | the letters "ume", on light and on dark                        |

| Token          | Value     | Use                                                                  |
| -------------- | --------- | -------------------------------------------------------------------- |
| `brand`        | `#F2A541` | primary. The lamp, its light, amber surfaces. Never text on paper    |
| `brand-ink`    | `#9A5404` | secondary. The active page and system, link and button hover (5.3:1) |
| `brand-bright` | `#F5B661` | accent. Pointing at the amber button (Lume dark `accentHover`)       |
| `on-brand`     | `#1A1205` | text on amber (9:1, Lume dark `onAccent`)                            |
| `tile`         | `#252320` | the warm side of charcoal surfaces, hover on ink buttons             |
| `wash`         | `#F5EADB` | soft primary background: 12% brand on paper                          |
| `wash-deep`    | `#F4D1A1` | soft secondary background: 45% brand on paper                        |
| `paper`        | `#F6F5F0` | page background (Lume light `surface`, a touch warmer)               |
| `paper-deep`   | `#ECEBE5` | tab strip, footer                                                    |
| `stage`        | `#131313` | dark surface for the app and the last call (Lume dark `surface`)     |
| `ink`          | `#161616` | primary text, buttons                                                |
| `ink-soft`     | `#55554F` | secondary text (6.9:1 on paper)                                      |
| `on-stage`     | `#EDEDEA` | text on charcoal, with `on-stage-soft` `#A3A39D` for captions        |
| `rule`         | 14% ink   | borders and hairlines                                                |
| `focus`        | varies    | focus ring: `brand-ink` on paper, `brand` on charcoal                |

**Who does what:** neutrals carry the surfaces, amber light carries the identity, `brand-ink`
marks what is active or under the pointer, and dark surfaces are for the app. Buttons are
neutral ink, as in Lume (D-02). The one amber button is the last call on charcoal.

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
│ Lyrics: three claims, very large, taking turns with the scroll│
│ ▒▒▒ Listen: heading │ text, then Albums full width on amber ▒▒▒│
│────── charcoal stage, bleeds off the left: the queue ──┐      │
│ What it does: three columns of plain lists, hairline rules    │
│ Where it runs: one row per system, status in words            │
│ ███ charcoal band: Download Lume for <system>  ███            │
│ footer                                                        │
└───────────────────────────────────────────────────────────────┘
```

## Principles

1. **The lamp is on.** The logo is a lamp slot throwing light, so that is the atmosphere: the
   slot stands beside the headline and its light falls across the page onto the app, with the
   play notch cut out of it. Same slopes as the mark. No blobs, orbs, particles or glass.
2. **The screenshots are the art.** Dark screens sit on charcoal, light ones on amber, always
   whole and straight. The hero stage runs off the right edge and the queue answers it off the
   left; nothing else breaks the grid.
3. **Amber is light or it is active.** Light comes from the slot; small marks show the current
   page, the chosen system and what is available. Never amber text on paper.
4. **Say what the file is.** Every download names the system it is for, its file name, size
   and checksum; nothing is a mystery button.
5. **Honest when empty.** No release yet, rate limited, offline or a missing file each get a
   plain sentence and a link that still works.
6. **Calm motion.** On Home the lamp comes on once. Section headings rise line by line. The
   lyrics section and "Get Lume" follow the scroll, and so does the hero light, by 48px at
   most. No loops, no pinning, and `prefers-reduced-motion` turns all of it off. The Download
   page keeps its files, tabs and status still.

## Review against the brief (what changed)

- First pass centred the hero and put the three platforms in three equal cards. That is the
  generic launch page; changed to a left-aligned hero with a bleeding stage, and platforms
  as a single typeset list (system, status, files).
- First pass used amber download buttons. Lume's own rule makes filled buttons neutral and
  keeps amber for "active", so buttons became ink.
- The trust line was a middle-dot string; it is now a short list with hairline separators,
  so screen readers read three items.
- Phase 3 first drew the light on the inner pages at the mark's slope; it stopped halfway and
  looked cut off, so those pages use the longer, shallower light of the wordmark.
- UI UX Pro Max proposed a rose and blue palette with Inter and Playfair. Set aside: the
  colours come from the logo and the typeface is Lume's own.
