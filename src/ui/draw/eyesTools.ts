// Step 2, Eyes: pick a kind, drag it into place on the paper, and make it bigger or smaller.

import { PAPER_SIZE } from '../../logic/crayons';
import { EYE_KINDS, eyesBox, moveEyes, pickEyes, resizeEyes, touchesEyes, type EyeKind } from '../../logic/eyes';
import { button, el, press } from './dom';
import { drawEyes } from './eyeArt';
import type { PaperTouch } from './finger';
import type { Step } from './screen';
import type { Sketch } from './sketch';

const LABELS: Record<EyeKind, string> = {
  round: 'Round eyes',
  happy: 'Happy eyes',
  sleepy: 'Sleepy eyes',
  angry: 'Angry eyes',
  sparkle: 'Sparkly eyes',
  one: 'One big eye',
  three: 'Three eyes',
  wow: 'Surprised eyes',
};
/** The eyes are drawn at twice the paper's pixels, so their edges stay sharp on an iPad. */
const SHARP = 2;

function sample(kind: EyeKind): HTMLCanvasElement {
  const canvas = el('canvas', '', { width: '160', height: '110' });
  drawEyes(canvas.getContext('2d')!, { kind, x: 80, y: 57, r: 28 });
  return canvas;
}

/** A finger on the eyes drags them; anywhere else it does nothing. */
export function eyesTouch(sketch: Sketch): PaperTouch {
  /** How far the finger is from the middle of the eyes it is dragging, so they don't jump to it. */
  let grip = { x: 0, y: 0 };
  return {
    down(at) {
      const { eyes } = sketch;
      if (!eyes || !touchesEyes(eyes, at)) return false;
      grip = { x: eyes.x - at.x, y: eyes.y - at.y };
      return true;
    },
    move(to) {
      if (sketch.eyes) sketch.dragEyes(moveEyes(sketch.eyes, to.x + grip.x, to.y + grip.y));
    },
    up: () => sketch.endDrag(),
  };
}

/** `layer` lies over the paper and shows the eyes. */
export function eyesTools(sketch: Sketch): { step: Step; layer: HTMLCanvasElement; showEyes: (framed: boolean) => void; touch: PaperTouch } {
  const kinds = EYE_KINDS.map((kind) => {
    const b = button({ className: 'ds-tool', label: LABELS[kind] }, () => sketch.setEyes(pickEyes(sketch.eyes, kind)));
    b.append(sample(kind));
    return b;
  });
  const resize = (way: 'bigger' | 'smaller') => () => {
    if (sketch.eyes) sketch.setEyes(resizeEyes(sketch.eyes, way));
  };
  const smaller = button({ className: 'ds-tool', icon: 'minus', label: 'Smaller eyes' }, resize('smaller'));
  const bigger = button({ className: 'ds-tool', icon: 'plus', label: 'Bigger eyes' }, resize('bigger'));

  const layer = el('canvas', 'ds-eyes', { width: String(PAPER_SIZE * SHARP), height: String(PAPER_SIZE * SHARP), 'aria-label': 'Eyes on the drawing' });
  const c = layer.getContext('2d')!;
  c.scale(SHARP, SHARP);

  return {
    layer,
    showEyes(framed) {
      c.clearRect(0, 0, PAPER_SIZE, PAPER_SIZE);
      if (!sketch.eyes) return;
      drawEyes(c, sketch.eyes);
      if (!framed) return;
      const box = eyesBox(sketch.eyes);
      c.save();
      c.strokeStyle = '#1273b0';
      c.lineWidth = 3;
      c.setLineDash([9, 8]);
      c.strokeRect(box.left, box.top, box.right - box.left, box.bottom - box.top);
      c.restore();
    },
    step: {
      title: 'Eyes',
      help: 'Pick some eyes. Then drag them where you want.',
      panel: el(
        'div',
        'ds-group',
        {},
        el('h2', '', {}, 'Pick eyes'),
        el('div', 'ds-kinds', {}, ...kinds),
        el('h2', '', {}, 'Eye size'),
        el('div', 'ds-pair', {}, smaller, bigger),
      ),
      refresh() {
        const { eyes } = sketch;
        kinds.forEach((b, i) => press(b, eyes?.kind === EYE_KINDS[i]));
        smaller.disabled = !eyes || resizeEyes(eyes, 'smaller') === eyes;
        bigger.disabled = !eyes || resizeEyes(eyes, 'bigger') === eyes;
      },
    },
    touch: eyesTouch(sketch),
  };
}
