/**
 * All motion on the site, built on Anime.js 5. Markup opts in with data attributes:
 *
 *   data-hero="..."        the Home entrance, one timeline            (hero.ts)
 *   data-parallax="48"     hero light that lags the scroll            (hero.ts)
 *   data-lines             a heading that arrives line by line        (type.ts)
 *   data-lyrics            large lines that take turns with scrolling (type.ts)
 *   data-drift="48"        large type that slides into place          (type.ts)
 *   data-reveal            fades up once when scrolled to
 *   data-reveal-group      its data-reveal children arrive staggered
 *   data-unveil            the .shot inside uncovers left to right, once
 *   data-scroll-progress   the thin line at the top of the page
 *
 * Content is visible by default. Only these scripts hide anything, only below the
 * fold, and only when the visitor has not asked for reduced motion.
 */
import { animate } from 'animejs/animation';
import { set, stagger } from 'animejs/utils';
import {
  all,
  arriveAround,
  belowFold,
  EASE,
  follow,
  once,
  RISE,
  root,
  settle,
  showEverything,
} from './core';
import { enterHero, parallax } from './hero';
import { drift, revealLines, singAlong } from './type';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

function rise(trigger: HTMLElement, items: HTMLElement[]) {
  if (!items.length || !belowFold(trigger)) return;
  set(items, { opacity: 0, y: RISE });
  const values = { opacity: 1, y: 0, duration: 600, ease: EASE, delay: stagger(70) };
  once(
    trigger,
    (done) => animate(items, { ...values, onComplete: done }),
    () => settle(items),
  );
}

function reveal() {
  const grouped = new Set<HTMLElement>();
  for (const group of all('[data-reveal-group]')) {
    const items = all('[data-reveal]', group);
    items.forEach((item) => grouped.add(item));
    rise(group, items);
  }
  for (const item of all('[data-reveal]')) if (!grouped.has(item)) rise(item, [item]);
}

function unveil() {
  for (const frame of all('[data-unveil]')) {
    const shots = all('.shot', frame);
    if (!shots.length || !belowFold(frame)) continue;
    set(shots, { clipPath: 'inset(0% 100% 0% 0%)' });
    const values = { clipPath: 'inset(0% 0% 0% 0%)', duration: 900, ease: 'inOut(3)' };
    once(
      frame,
      (done) => animate(shots, { ...values, onComplete: done }),
      () => settle(shots),
    );
  }
}

function trackProgress() {
  const bar = document.querySelector<HTMLElement>('[data-scroll-progress]');
  if (!bar || root.scrollHeight < window.innerHeight * 1.5) return;
  bar.hidden = false;
  const range = { enter: 'top top', leave: 'bottom bottom' };
  follow(document.body, bar, { scaleX: [0, 1] }, range, () => {
    bar.hidden = true;
  });
}

/** Motion is optional; the page is not. Show everything and carry on. */
function giveUp(error: unknown) {
  showEverything();
  console.warn('Page motion is off:', error);
}

if (reduced.matches) {
  root.classList.remove('hero-waiting');
} else {
  try {
    enterHero().catch(giveUp);
    revealLines();
    reveal();
    unveil();
    singAlong();
    drift();
    parallax();
    trackProgress();
  } catch (error) {
    giveUp(error);
  }
  document.addEventListener('focusin', (event) => {
    if (event.target instanceof Node) arriveAround(event.target);
  });
  window.addEventListener('beforeprint', showEverything);
  reduced.addEventListener('change', () => {
    if (reduced.matches) showEverything();
  });
}
