import { animate } from 'animejs/animation';
import { onScroll } from 'animejs/events';

/** One motion language for the whole site. */
export const EASE = 'out(3)';
export const RISE = 20;

export const root = document.documentElement;
export const small = window.matchMedia('(max-width: 47.99rem)');

type Stoppable = { cancel: () => unknown };
type Animated = Parameters<typeof animate>[0];
type Values = Parameters<typeof animate>[1];

/** Waiting or playing once: ends that motion and shows the final state. */
const pending = new Map<Element, () => void>();
/** Everything else that is moving, with what puts it back. */
const running = new Map<Stoppable, () => void>();

export const all = (selector: string, within: ParentNode = document) => [
  ...within.querySelectorAll<HTMLElement>(selector),
];

/** Anything at or above the fold stays as it is, so nothing visible blinks out. */
export const belowFold = (el: Element) => el.getBoundingClientRect().top > window.innerHeight * 0.9;

/** Hands elements back to the stylesheet once they have arrived. */
export function settle(elements: Iterable<HTMLElement | SVGElement>) {
  for (const el of elements) {
    for (const name of ['opacity', 'transform', 'clip-path']) el.style.removeProperty(name);
  }
}

/** Registers motion so showEverything() can stop it. Returns a way to forget it again. */
export function track(animation: Stoppable, end: () => void) {
  running.set(animation, end);
  return () => running.delete(animation);
}

/**
 * Runs `play` once, when `trigger` scrolls in. `play` is given a callback for when it is
 * done; `end` puts everything in its final state, however the motion stopped.
 */
export function once(
  trigger: HTMLElement,
  play: (done: () => void) => Stoppable | void,
  end: () => void,
) {
  let started = false;
  let playing: Stoppable | void;
  const arrive = () => {
    if (!pending.delete(trigger)) return;
    playing?.cancel();
    observer.revert();
    end();
  };
  const observer = onScroll({
    target: trigger,
    enter: 'bottom-=10% top',
    // Never leaves, so jumping past it (End key, a link) counts as arriving too.
    leave: 'top bottom+=99999',
    onEnter: () => {
      if (started || !pending.has(trigger)) return;
      started = true;
      playing = play(arrive);
    },
  });
  pending.set(trigger, arrive);
}

/** Ties motion to the scroll position, both ways. It never takes the scroll over. */
export function follow(
  target: HTMLElement,
  animated: Animated,
  values: Values,
  range: { enter: string; leave: string },
  end: () => void,
) {
  const autoplay = onScroll({ target, ...range, sync: true });
  const animation = animate(animated, { ease: 'linear', duration: 1000, ...values, autoplay });
  track(animation, () => {
    autoplay.revert();
    end();
  });
}

/** Ends all motion: for printing, for reduced motion, and if anything goes wrong. */
export function showEverything() {
  for (const arrive of [...pending.values()]) arrive();
  for (const [animation, end] of [...running]) {
    animation.cancel();
    end();
  }
  running.clear();
  root.classList.remove('hero-waiting');
}

/** Keyboard focus must never land on something still waiting to appear. */
export function arriveAround(node: Node) {
  for (const [trigger, arrive] of [...pending]) if (trigger.contains(node)) arrive();
}
