// How each kind of stick-on eyes looks. Everything stays inside eyesBox (logic/eyes);
// a test checks that, so the dashed box always goes right round them.

import type { Eyes } from '../../logic/eyes';

const INK = '#1d2b3a';
const WHITE = '#ffffff';

export function drawEyes(c: CanvasRenderingContext2D, { kind, x, y, r }: Eyes): void {
  /** Half the space between two eyes. */
  const d = r * 1.15;

  const dot = (cx: number, cy: number, radius: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(cx, cy, radius, 0, Math.PI * 2);
    c.fill();
  };
  /** An eyeball of radius q. `pupil` is how much of it the dark part fills. */
  const ball = (cx: number, cy: number, q: number, pupil = 0.5) => {
    dot(cx, cy, q, WHITE);
    c.strokeStyle = INK;
    c.lineWidth = q * 0.14;
    c.beginPath();
    c.arc(cx, cy, q, 0, Math.PI * 2);
    c.stroke();
    dot(cx, cy + q * 0.08, q * pupil, INK);
    dot(cx + q * 0.18, cy - q * 0.16, q * 0.17, WHITE);
  };
  /** A closed eye: half a circle, curving up or down. */
  const lid = (cx: number, cy: number, up: boolean) => {
    c.strokeStyle = INK;
    c.lineWidth = r * 0.26;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(cx, cy, r * 0.75, up ? Math.PI : 0, up ? Math.PI * 2 : Math.PI);
    c.stroke();
  };

  c.save();
  switch (kind) {
    case 'round':
      ball(x - d, y, r);
      ball(x + d, y, r);
      break;
    case 'happy':
      lid(x - d, y + r * 0.3, true);
      lid(x + d, y + r * 0.3, true);
      break;
    case 'sleepy':
      lid(x - d, y - r * 0.3, false);
      lid(x + d, y - r * 0.3, false);
      break;
    case 'angry':
      ball(x - d, y, r);
      ball(x + d, y, r);
      c.strokeStyle = INK;
      c.lineWidth = r * 0.32;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x - d - r, y - r * 1.25);
      c.lineTo(x - d + r * 0.8, y - r * 0.65);
      c.moveTo(x + d + r, y - r * 1.25);
      c.lineTo(x + d - r * 0.8, y - r * 0.65);
      c.stroke();
      break;
    case 'sparkle':
      for (const cx of [x - d, x + d]) {
        ball(cx, y, r, 0.78);
        dot(cx - r * 0.25, y + r * 0.35, r * 0.14, WHITE);
        dot(cx + r * 0.2, y - r * 0.22, r * 0.28, WHITE);
      }
      break;
    case 'one':
      ball(x, y, r * 1.4);
      break;
    case 'three':
      ball(x - d * 1.1, y + r * 0.3, r * 0.8);
      ball(x + d * 1.1, y + r * 0.3, r * 0.8);
      ball(x, y - r * 0.6, r * 0.8);
      break;
    case 'wow':
      ball(x - d, y, r * 1.05, 0.25);
      ball(x + d, y, r * 1.05, 0.25);
      break;
  }
  c.restore();
}
