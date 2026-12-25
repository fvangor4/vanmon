// The stick-on eyes of the drawing screen: which kinds there are, where they sit and
// how big they are. They stay separate from the drawing, so they can still be moved
// tomorrow. How each kind looks is in ui/draw/eyeArt.

import { PAPER_SIZE } from './crayons';
import type { Point } from './stroke';

/** In the order of their buttons. Kept with the drawing, so a kind must not be renamed. */
export const EYE_KINDS = ['round', 'happy', 'sleepy', 'angry', 'sparkle', 'one', 'three', 'wow'] as const;
export type EyeKind = (typeof EYE_KINDS)[number];

/** A creature's eyes, both (or all three) together. */
export interface Eyes {
  kind: EyeKind;
  /** The middle of the eyes, in drawing pixels. */
  x: number;
  y: number;
  /** About the size of one eyeball, middle to edge. */
  r: number;
}

export const EYES_SMALLEST = 12;
export const EYES_BIGGEST = 72;
/** How much one tap of + or − changes the size. */
const STEP = 1.25;
/** How far beside the eyes a finger still picks them up. */
const NEAR = 10;

const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));

/** A tap on a kind's button: the first eyes, another kind in the same place, or (the same kind again) no eyes. */
export function pickEyes(now: Eyes | null, kind: EyeKind): Eyes | null {
  if (!now) return { kind, x: PAPER_SIZE / 2, y: Math.round(PAPER_SIZE * 0.42), r: 30 };
  return now.kind === kind ? null : { ...now, kind };
}

export function moveEyes(eyes: Eyes, x: number, y: number): Eyes {
  return { ...eyes, x: clamp(x, 0, PAPER_SIZE), y: clamp(y, 0, PAPER_SIZE) };
}

/** The same object when the eyes are already as big or small as they go. */
export function resizeEyes(eyes: Eyes, way: 'bigger' | 'smaller'): Eyes {
  const r = clamp(way === 'bigger' ? eyes.r * STEP : eyes.r / STEP, EYES_SMALLEST, EYES_BIGGEST);
  return r === eyes.r ? eyes : { ...eyes, r };
}

/** The space the eyes take up, whichever kind they are. */
export function eyesBox({ x, y, r }: Eyes): { left: number; right: number; top: number; bottom: number } {
  return { left: x - r * 2.6, right: x + r * 2.6, top: y - r * 1.9, bottom: y + r * 1.9 };
}

/** True where a finger picks the eyes up. */
export function touchesEyes(eyes: Eyes, at: Point): boolean {
  const box = eyesBox(eyes);
  return at.x >= box.left - NEAR && at.x <= box.right + NEAR && at.y >= box.top - NEAR && at.y <= box.bottom + NEAR;
}

/** Eyes as they were kept on this iPad; null if there are none, or they can't be read. */
export function readEyes(kept: unknown): Eyes | null {
  if (typeof kept !== 'object' || kept === null) return null;
  const { kind, x, y, r } = kept as Record<string, unknown>;
  const known = EYE_KINDS.find((k) => k === kind);
  const isNumber = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
  if (!known || !isNumber(x) || !isNumber(y) || !isNumber(r)) return null;
  return moveEyes({ kind: known, x: 0, y: 0, r: clamp(r, EYES_SMALLEST, EYES_BIGGEST) }, x, y);
}
