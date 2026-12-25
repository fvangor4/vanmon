// Hold to clear: a bar fills while the button is held, and only a full hold wipes the paper.

import { button } from './dom';

/** Matches the bar's animation in draw.css. */
const HOLD_MS = 800;

export function clearButton(onHeld: () => void): HTMLButtonElement {
  const b = button({ className: 'ds-clear', icon: 'bin', text: 'Hold to clear', label: 'Clear. Hold to clear the paper' }, () => {});
  let timer: number | undefined;
  const stop = () => {
    clearTimeout(timer);
    timer = undefined;
    b.classList.remove('ds-held');
  };
  const hold = () => {
    stop();
    b.classList.add('ds-held');
    timer = window.setTimeout(() => {
      stop();
      onHeld();
    }, HOLD_MS);
  };
  b.addEventListener('pointerdown', (e) => {
    // A touch stays tied to what it started on (the word or the icon, not the button); let go of it, so sliding off counts as leaving.
    const start = e.target as Element;
    if (start.hasPointerCapture(e.pointerId)) start.releasePointerCapture(e.pointerId);
    hold();
  });
  for (const over of ['pointerup', 'pointerleave', 'pointercancel', 'blur', 'keyup'] as const) b.addEventListener(over, stop);
  b.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) hold();
  });
  // A long press must not bring up the browser's own menu.
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  return b;
}
