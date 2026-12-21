import { createTimeline } from 'animejs/timeline';
import { set, stagger } from 'animejs/utils';
import { all, EASE, follow, root, settle, small, track } from './core';
import { LINE, splitLines } from './type';

/** Slower than this, the hero is already on show and is left alone. */
const DEADLINE_MS = 1500;

/** The Home entrance: the lamp comes on, its light opens, the headline and app follow. */
export async function enterHero() {
  const title = document.querySelector<HTMLElement>('[data-hero="title"]');
  if (!title) return;
  // Lines can only be measured in the real typeface. It is preloaded, so this is short.
  await Promise.race([document.fonts.ready, new Promise((done) => setTimeout(done, 500))]);
  const tooLate = performance.now() > DEADLINE_MS || document.fonts.status === 'loading';
  // The class goes away early when the visitor asks for no motion in the meantime.
  if (tooLate || window.scrollY > 80 || !root.classList.contains('hero-waiting')) {
    root.classList.remove('hero-waiting');
    return;
  }

  const copy = all('[data-hero="copy"]');
  const actions = all('[data-hero="action"]');
  const stage = all('[data-hero="stage"]');
  const slot = all('[data-hero="slot"]');
  const light = [...document.querySelectorAll<SVGElement>('[data-hero="light"]')];
  // Phones get less at once: there the headline arrives whole.
  const split = small.matches ? undefined : splitLines(title);
  await document.fonts.ready; // splitText measures its lines when this resolves

  // Buttons only move; they are never transparent, so Download is usable at once.
  set(copy, { opacity: 0, y: 16 });
  set(actions, { y: 12 });
  set(stage, { opacity: 0, y: 28 });

  const lines = split ? split.lines : [title];
  const moved = [title, ...copy, ...actions, ...stage, ...slot, ...light];
  const settled = new AbortController();
  const end = () => {
    settled.abort();
    split?.revert();
    settle(moved);
  };
  const timeline = createTimeline({
    defaults: { ease: EASE, duration: 600 },
    onComplete: () => {
      settle([...moved, ...lines]);
      // Browsers count a rewritten headline as the page's main paint, so the lines go back
      // to one heading when the visitor first does something, not while they are waiting.
      for (const event of ['pointerdown', 'keydown', 'scroll', 'resize']) {
        window.addEventListener(event, () => (forget(), end()), { signal: settled.signal });
      }
    },
  })
    .add(slot, { scaleY: [0.2, 1], opacity: [0, 1], duration: 350 }, 0)
    .add(lines, { ...LINE, delay: stagger(90) }, 60)
    .add(light, { scaleX: [0.3, 1], opacity: [0, 1], duration: 1100 }, 120)
    .add(actions, { y: 0, delay: stagger(60) }, 200)
    .add(copy, { opacity: 1, y: 0, delay: stagger(90) }, 160)
    .add(stage, { opacity: 1, y: 0, duration: 800 }, 340);
  const forget = track(timeline, end);
  root.classList.remove('hero-waiting');
}

/** `data-parallax="48"`: hero light that lags that many pixels behind the scroll. */
export function parallax() {
  const hero = document.querySelector<HTMLElement>('.hero');
  if (!hero) return;
  for (const el of all('[data-parallax]', hero)) {
    // Its own layer: the light is large, and should be moved rather than repainted.
    el.style.willChange = 'transform';
    const by = Number(el.dataset.parallax) * (small.matches ? 0.35 : 1);
    follow(hero, el, { y: [0, by] }, { enter: 'top top', leave: 'top bottom' }, () => settle([el]));
  }
}
