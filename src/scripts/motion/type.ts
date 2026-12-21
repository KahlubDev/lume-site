import { animate } from 'animejs/animation';
import { splitText } from 'animejs/text';
import { set, stagger } from 'animejs/utils';
import { all, belowFold, EASE, follow, once, settle, small } from './core';

/** How a line of type arrives: up from behind its own baseline. */
export const LINE = {
  y: ['70%', '0%'],
  clipPath: ['inset(0% 0% 100% 0%)', 'inset(-10% -5% -25% -5%)'],
  opacity: [0, 1],
  duration: 700,
  ease: EASE,
};

/**
 * Splits a heading into the lines it has right now. splitText keeps a full, unsplit copy
 * for screen readers; revert() puts the original heading back so it can wrap again.
 */
export function splitLines(heading: HTMLElement) {
  return splitText(heading, { lines: true, accessible: true });
}

/** `data-lines`: headings that arrive line by line. */
export function revealLines() {
  for (const heading of all('[data-lines]')) {
    if (!belowFold(heading)) continue;
    set(heading, { opacity: 0 });
    let split: ReturnType<typeof splitLines> | undefined;
    once(
      heading,
      (done) => {
        // splitText measures its lines a moment later, once the fonts are ready.
        split = splitLines(heading).addEffect(({ lines }) => {
          settle([heading]);
          return animate(lines, { ...LINE, delay: stagger(90), onComplete: done });
        });
      },
      () => {
        split?.revert();
        settle([heading]);
      },
    );
  }
}

/**
 * `data-lyrics`: large lines that take their turn as you scroll, the way the current
 * line does in Lume's synced lyrics. Waiting lines stay readable, over 3:1 at this size.
 */
export function singAlong() {
  const shift = small.matches ? 8 : 28;
  for (const block of all('[data-lyrics]')) {
    const lines = all('[data-lyric]', block);
    lines.forEach((line, i) => {
      const last = i === lines.length - 1;
      follow(
        line,
        line,
        {
          opacity: [0.5, 1, last ? 1 : 0.5],
          x: [0, shift, last ? shift : 0],
        },
        { enter: 'bottom-=24% top', leave: 'top+=24% bottom' },
        () => settle([line]),
      );
    });
  }
}

/** `data-drift="48"`: large type that slides that many pixels into place with the scroll. */
export function drift() {
  for (const el of all('[data-drift]')) {
    const by = Number(el.dataset.drift) * (small.matches ? 0.35 : 1);
    follow(el, el, { x: [by, 0] }, { enter: 'bottom top', leave: 'center center' }, () =>
      settle([el]),
    );
  }
}
