/**
 * All scroll and entrance motion on the site, built on Anime.js 5.
 *
 * Markup opts in with data attributes:
 *   data-hero="copy|action|stage"  the Home entrance, one timeline
 *   data-reveal                    fades up once when scrolled to
 *   data-reveal-group              its data-reveal children arrive together, staggered
 *   data-unveil                    the .shot inside uncovers from left to right, once
 *   data-scroll-progress           the thin bar at the top of the page
 *
 * Content is visible by default. Only this module hides anything, only below
 * the fold, and only when the visitor has not asked for reduced motion.
 */
import { animate } from 'animejs/animation';
import { onScroll } from 'animejs/events';
import { createTimeline } from 'animejs/timeline';
import { set, stagger } from 'animejs/utils';

const EASE = 'out(3)';
const RISE = 20;
/** Slower than this, the hero is already on show and is left alone. */
const HERO_DEADLINE_MS = 1500;

const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
/** For each trigger still waiting or playing: ends its motion and shows its elements. */
const pending = new Map<Element, () => void>();
const running = new Set<{ cancel: () => unknown }>();

const all = (selector: string, within: ParentNode = document) => [
  ...within.querySelectorAll<HTMLElement>(selector),
];

/** Anything at or above the fold stays as it is, so nothing visible blinks out. */
const belowFold = (el: Element) => el.getBoundingClientRect().top > window.innerHeight * 0.9;

/** Hands the elements back to the stylesheet once they have arrived. */
function settle(elements: HTMLElement[]) {
  for (const el of elements) {
    el.style.removeProperty('opacity');
    el.style.removeProperty('transform');
    el.style.removeProperty('clip-path');
  }
}

function enterHero() {
  const copy = all('[data-hero="copy"]');
  const actions = all('[data-hero="action"]');
  const stage = all('[data-hero="stage"]');
  if (copy.length && performance.now() < HERO_DEADLINE_MS && window.scrollY < 80) {
    // Buttons only move; they are never transparent, so Download is usable at once.
    set(copy, { opacity: 0, y: 16 });
    set(actions, { y: 12 });
    set(stage, { opacity: 0, y: 28 });
    const timeline = createTimeline({
      defaults: { ease: EASE, duration: 600 },
      onComplete: (self) => {
        settle([...copy, ...actions, ...stage]);
        running.delete(self);
      },
    })
      .add(copy, { opacity: 1, y: 0, delay: stagger(110) }, 0)
      .add(actions, { y: 0, delay: stagger(60) }, 160)
      .add(stage, { opacity: 1, y: 0, duration: 800 }, 260);
    running.add(timeline);
  }
  root.classList.remove('hero-waiting');
}

/** Plays once when `trigger` scrolls in, then removes its inline styles. */
function playOnEnter(
  trigger: HTMLElement,
  targets: HTMLElement[],
  parameters: Parameters<typeof animate>[1],
) {
  const observer = onScroll({
    target: trigger,
    enter: 'bottom-=10% top',
    leave: 'top bottom',
    sync: 'play',
  });
  const arrive = () => {
    pending.delete(trigger);
    animation.cancel();
    observer.revert();
    settle(targets);
  };
  const animation = animate(targets, { ...parameters, autoplay: observer, onComplete: arrive });
  pending.set(trigger, arrive);
}

function revealOnScroll() {
  const grouped = new Set<HTMLElement>();
  for (const group of all('[data-reveal-group]')) {
    const items = all('[data-reveal]', group);
    items.forEach((item) => grouped.add(item));
    if (!items.length || !belowFold(group)) continue;
    set(items, { opacity: 0, y: RISE });
    playOnEnter(group, items, {
      opacity: 1,
      y: 0,
      duration: 600,
      ease: EASE,
      delay: stagger(70),
    });
  }
  for (const item of all('[data-reveal]')) {
    if (grouped.has(item) || !belowFold(item)) continue;
    set(item, { opacity: 0, y: RISE });
    playOnEnter(item, [item], { opacity: 1, y: 0, duration: 600, ease: EASE });
  }
  for (const frame of all('[data-unveil]')) {
    const shots = all('.shot', frame);
    if (!shots.length || !belowFold(frame)) continue;
    set(shots, { clipPath: 'inset(0% 100% 0% 0%)' });
    playOnEnter(frame, shots, {
      clipPath: 'inset(0% 0% 0% 0%)',
      duration: 900,
      ease: 'inOut(3)',
    });
  }
}

function trackProgress() {
  const bar = document.querySelector<HTMLElement>('[data-scroll-progress]');
  if (!bar || root.scrollHeight < window.innerHeight * 1.5) return;
  bar.hidden = false;
  const observer = onScroll({
    target: document.body,
    enter: 'top top',
    leave: 'bottom bottom',
    sync: true,
  });
  running.add(animate(bar, { scaleX: [0, 1], duration: 1000, ease: 'linear', autoplay: observer }));
}

/** Ends all motion at once: for printing, for reduced motion, and if anything goes wrong. */
function showEverything() {
  pending.forEach((arrive) => arrive());
  running.forEach((animation) => animation.cancel());
  running.clear();
  root.classList.remove('hero-waiting');
  settle(all('[data-hero], [data-reveal], [data-unveil] .shot'));
}

if (reduced.matches) {
  root.classList.remove('hero-waiting');
} else {
  try {
    enterHero();
    revealOnScroll();
    trackProgress();
  } catch (error) {
    // Motion is optional; the page is not. Show everything and carry on.
    showEverything();
    console.warn('Page motion is off:', error);
  }

  // Keyboard focus must never land on something still waiting to appear.
  document.addEventListener('focusin', (event) => {
    for (const [trigger, arrive] of pending) {
      if (event.target instanceof Node && trigger.contains(event.target)) arrive();
    }
  });
  window.addEventListener('beforeprint', showEverything);
  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    showEverything();
    const bar = document.querySelector<HTMLElement>('[data-scroll-progress]');
    if (bar) bar.hidden = true;
  });
}
