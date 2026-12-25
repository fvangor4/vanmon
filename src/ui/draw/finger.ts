// Fingers on the drawing screen: one that draws or drags on the paper, and one that holds a button.

import { PAPER_SIZE } from '../../logic/crayons';
import type { Point } from '../../logic/stroke';

/** A finger on the paper: where it touched, moved to and lifted. Positions are in drawing pixels. */
export interface PaperTouch {
  /** False when the touch does nothing; the rest of it is then ignored. */
  down(at: Point): boolean;
  move(to: Point): void;
  up(): void;
}

/**
 * Passes one finger's touch on `paper` along; other fingers wait until it lifts. `touchNow`
 * says what a new touch does. Listens for as long as `paper` lives, so give it one made for
 * this visit to the screen, never something that is kept between visits.
 *
 * Returns "let go": ends the touch there and then, whatever the finger does next.
 */
export function followFinger(paper: HTMLElement, touchNow: () => PaperTouch): () => void {
  let finger: { id: number; touch: PaperTouch } | null = null;
  const place = (e: PointerEvent): Point => {
    const box = paper.getBoundingClientRect();
    return { x: ((e.clientX - box.left) * PAPER_SIZE) / box.width, y: ((e.clientY - box.top) * PAPER_SIZE) / box.height };
  };
  const letGo = () => {
    const held = finger;
    finger = null;
    held?.touch.up();
  };
  paper.addEventListener('pointerdown', (e) => {
    if (finger || e.button !== 0) return;
    const touch = touchNow();
    if (!touch.down(place(e))) return;
    finger = { id: e.pointerId, touch };
    paper.setPointerCapture(e.pointerId);
  });
  paper.addEventListener('pointermove', (e) => {
    if (e.pointerId !== finger?.id) return;
    // An iPad joins several positions into one event; each one makes the line smoother.
    const all = e.getCoalescedEvents?.() ?? [];
    for (const each of all.length > 0 ? all : [e]) finger.touch.move(place(each));
  });
  for (const over of ['pointerup', 'pointercancel'] as const) {
    paper.addEventListener(over, (e) => {
      if (e.pointerId === finger?.id) letGo();
    });
  }
  return letGo;
}

/**
 * Calls `onHeld` once `b` has been held for `ms`, and gives it the class ds-held meanwhile.
 * Lifting early, or sliding off, cancels it. So does the function this returns.
 */
export function onHold(b: HTMLElement, ms: number, onHeld: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => {
    clearTimeout(timer);
    b.classList.remove('ds-held');
  };
  const hold = () => {
    cancel();
    b.classList.add('ds-held');
    timer = setTimeout(() => {
      cancel();
      onHeld();
    }, ms);
  };
  b.addEventListener('pointerdown', (e) => {
    // A touch stays tied to what it started on (the word or the icon, not the button); let go of it, so sliding off counts as leaving.
    const start = e.target as Element;
    if (start.hasPointerCapture(e.pointerId)) start.releasePointerCapture(e.pointerId);
    hold();
  });
  for (const over of ['pointerup', 'pointerleave', 'pointercancel', 'blur', 'keyup'] as const) b.addEventListener(over, cancel);
  b.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) hold();
  });
  return cancel;
}

/**
 * Keeps touches on `root` from the game underneath. Phaser listens on the whole window and
 * counts every finger it sees go down. One still down when `root` leaves the page is never
 * seen lifting, and after two of those the map would take no more taps.
 */
export function keepTouchesFromGame(root: HTMLElement): void {
  for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'mousedown', 'mousemove', 'mouseup']) {
    root.addEventListener(type, (e) => e.stopPropagation());
  }
}
