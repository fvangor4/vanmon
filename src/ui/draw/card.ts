// The finished picture, as it is shown, screenshotted and shared: the drawing with its
// eyes, on a card in its type's color, with its name and type underneath.

import { TYPE_COLOR, typeLabel } from '../../logic/battleText';
import { PAPER_SIZE } from '../../logic/crayons';
import { css } from './dom';
import { drawEyes } from './eyeArt';
import type { Sketch } from './sketch';

export const CARD = { width: 1024, height: 1200 } as const;
const EDGE = 32;
const PICTURE = CARD.width - EDGE * 2;
/** The card of a creature without a type. */
const PLAIN = '#1273b0';
const FONT = 'Fredoka, "Arial Rounded MT Bold", system-ui, sans-serif';

/** The card's lettering has to be loaded before a canvas can use it. */
export async function loadCardFont(): Promise<void> {
  await Promise.all([document.fonts.load(`700 84px ${FONT}`), document.fonts.load(`600 44px ${FONT}`)]);
}

export function drawCard(c: CanvasRenderingContext2D, { canvas, eyes, name, type }: Pick<Sketch, 'canvas' | 'eyes' | 'name' | 'type'>): void {
  c.fillStyle = type ? css(TYPE_COLOR[type]) : PLAIN;
  c.fillRect(0, 0, CARD.width, CARD.height);

  c.save();
  c.beginPath();
  c.roundRect(EDGE, EDGE, PICTURE, PICTURE, 36);
  c.clip();
  c.translate(EDGE, EDGE);
  c.scale(PICTURE / PAPER_SIZE, PICTURE / PAPER_SIZE);
  c.imageSmoothingQuality = 'high';
  c.drawImage(canvas, 0, 0);
  if (eyes) drawEyes(c, eyes);
  c.restore();

  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  const widest = CARD.width - EDGE * 2;
  c.font = `700 84px ${FONT}`;
  c.fillText(name.trim() || 'My creature', CARD.width / 2, 1090, widest);
  c.font = `600 44px ${FONT}`;
  c.fillText(type ? typeLabel(type) : 'VanMon', CARD.width / 2, 1160, widest);
}
