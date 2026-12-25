import { describe, expect, it } from 'vitest';
import { PAPER_SIZE } from './crayons';
import { EYE_KINDS, EYES_BIGGEST, EYES_SMALLEST, eyesBox, moveEyes, pickEyes, readEyes, resizeEyes, touchesEyes, type Eyes } from './eyes';
import { drawEyes } from '../ui/draw/eyeArt';

const MIDDLE = PAPER_SIZE / 2;
const eyes = (over: Partial<Eyes> = {}): Eyes => ({ kind: 'round', x: MIDDLE, y: MIDDLE, r: 30, ...over });

describe('picking eyes', () => {
  it('puts the first eyes on the upper middle of the paper, where a face usually is', () => {
    const put = pickEyes(null, 'happy')!;
    expect(put.kind).toBe('happy');
    expect(put.x).toBe(MIDDLE);
    expect(put.y).toBeLessThan(MIDDLE);
    expect(put.y).toBeGreaterThan(PAPER_SIZE / 4);
    // All of it on the paper, with room to get bigger and smaller.
    expect(eyesBox(put).left).toBeGreaterThan(PAPER_SIZE / 5);
    expect(eyesBox(put).right).toBeLessThan((PAPER_SIZE * 4) / 5);
    expect(resizeEyes(put, 'smaller').r).toBeGreaterThan(EYES_SMALLEST);
    expect(resizeEyes(put, 'bigger').r).toBeLessThan(EYES_BIGGEST);
  });

  it('swaps to another kind in the same place and size', () => {
    expect(pickEyes(eyes({ x: 100, y: 90, r: 41 }), 'wow')).toEqual({ kind: 'wow', x: 100, y: 90, r: 41 });
  });

  it('takes the eyes off when the chosen kind is tapped again', () => {
    expect(pickEyes(eyes({ kind: 'one' }), 'one')).toBeNull();
  });
});

describe('dragging eyes', () => {
  it('follows the finger but never leaves the paper', () => {
    expect(moveEyes(eyes(), 40, 50)).toEqual(eyes({ x: 40, y: 50 }));
    expect(moveEyes(eyes(), -80, PAPER_SIZE + 80)).toEqual(eyes({ x: 0, y: PAPER_SIZE }));
  });

  it('picks the eyes up from anywhere on them or just beside, and not from far away', () => {
    const e = eyes();
    const box = eyesBox(e);
    expect(touchesEyes(e, { x: e.x, y: e.y })).toBe(true);
    expect(touchesEyes(e, { x: box.left - 6, y: box.top - 6 })).toBe(true);
    expect(touchesEyes(e, { x: box.right + 40, y: e.y })).toBe(false);
    expect(touchesEyes(e, { x: e.x, y: box.bottom + 40 })).toBe(false);
  });

  it('leaves even the smallest eyes big enough for a small finger to pick up', () => {
    const e = eyes({ r: EYES_SMALLEST });
    // The paper shows at about its own size on an iPad, and Apple's smallest comfortable target is 44.
    for (const [dx, dy] of [[-22, 0], [22, 0], [0, -22], [0, 22]]) {
      expect(touchesEyes(e, { x: e.x + dx, y: e.y + dy }), `${dx}, ${dy}`).toBe(true);
    }
  });
});

describe('resizing eyes', () => {
  it('gets bigger and smaller without moving', () => {
    const e = eyes();
    expect(resizeEyes(e, 'bigger').r).toBeGreaterThan(e.r);
    expect(resizeEyes(e, 'smaller').r).toBeLessThan(e.r);
    expect(resizeEyes(e, 'bigger')).toEqual({ ...e, r: expect.any(Number) });
  });

  it.each([['bigger', EYES_BIGGEST], ['smaller', EYES_SMALLEST]] as const)('stops at the limit when made %s, handing back the very same eyes', (way, limit) => {
    let e = eyes();
    for (let i = 0; i < 20; i++) e = resizeEyes(e, way);
    expect(e.r).toBe(limit);
    // The same object, so the screen can tell there is nothing to undo.
    expect(resizeEyes(e, way)).toBe(e);
  });
});

describe('readEyes (eyes kept on the iPad)', () => {
  it('reads back every kind', () => {
    for (const kind of EYE_KINDS) expect(readEyes(JSON.parse(JSON.stringify(eyes({ kind }))))).toEqual(eyes({ kind }));
  });

  it('gives no eyes for anything damaged', () => {
    for (const bad of [undefined, null, 'round', 7, [], {}, eyes({ kind: 'laser' as never }), eyes({ x: Number.NaN }), { ...eyes(), y: '5' }, { ...eyes(), r: null }]) {
      expect(readEyes(bad), JSON.stringify(bad)).toBeNull();
    }
  });

  it('brings eyes from off the paper, or of a silly size, back into range', () => {
    expect(readEyes(eyes({ x: -500, y: 9000, r: 9000 }))).toEqual(eyes({ x: 0, y: PAPER_SIZE, r: EYES_BIGGEST }));
    expect(readEyes(eyes({ r: 0 }))?.r).toBe(EYES_SMALLEST);
  });
});

describe('drawEyes', () => {
  /** Stands in for a canvas: notes every arc and line, its color, and how thick the line round it is. */
  function recorder() {
    const marks: { x: number; y: number; reach: number; color: string }[] = [];
    /** Goes up at save and down at restore. */
    const depth = { now: 0, most: 0 };
    const calls: string[] = [];
    let path: { x: number; y: number; r: number }[] = [];
    const note = (name: string, args: number[]) => calls.push(`${name} ${args.map((n) => n.toFixed(2)).join(' ')}`);
    const c = {
      lineWidth: 1, fillStyle: '', strokeStyle: '', lineCap: '',
      save() { depth.most = Math.max(depth.most, ++depth.now); }, restore() { depth.now--; },
      beginPath() { path = []; },
      arc(...a: number[]) { note('arc', a); path.push({ x: a[0], y: a[1], r: a[2] }); },
      moveTo(...a: number[]) { note('move', a); path.push({ x: a[0], y: a[1], r: 0 }); },
      lineTo(...a: number[]) { note('line', a); path.push({ x: a[0], y: a[1], r: 0 }); },
      fill() { for (const p of path) marks.push({ x: p.x, y: p.y, reach: p.r, color: c.fillStyle }); },
      stroke() { for (const p of path) marks.push({ x: p.x, y: p.y, reach: p.r + c.lineWidth / 2, color: c.strokeStyle }); },
    };
    return { c: c as unknown as CanvasRenderingContext2D, marks, calls, depth };
  }

  it.each(EYE_KINDS)('draws %s eyes inside the box that picks them up', (kind) => {
    const { c, marks } = recorder();
    const e = eyes({ kind });
    drawEyes(c, e);
    expect(marks.length).toBeGreaterThan(0);
    const box = eyesBox(e);
    for (const m of marks) {
      expect(m.x - m.reach).toBeGreaterThanOrEqual(box.left);
      expect(m.x + m.reach).toBeLessThanOrEqual(box.right);
      expect(m.y - m.reach).toBeGreaterThanOrEqual(box.top);
      expect(m.y + m.reach).toBeLessThanOrEqual(box.bottom);
    }
  });

  it.each(EYE_KINDS)('fills that box with %s eyes, so a finger well beside them draws instead', (kind) => {
    const { c, marks } = recorder();
    const e = eyes({ kind });
    drawEyes(c, e);
    const box = eyesBox(e);
    // How far the art reaches from its middle, at its widest and tallest.
    const across = Math.max(...marks.map((m) => Math.abs(m.x - e.x) + m.reach));
    const up = Math.max(...marks.map((m) => Math.abs(m.y - e.y) + m.reach));
    for (const side of [box.right - e.x, e.x - box.left]) expect(side).toBeLessThan(across * 2);
    for (const side of [box.bottom - e.y, e.y - box.top]) expect(side).toBeLessThan(up * 2);
  });

  it.each(EYE_KINDS)('draws %s eyes with a dark line (and white eyeballs, unless shut), and leaves the canvas as it found it', (kind) => {
    const { c, marks, depth } = recorder();
    drawEyes(c, eyes({ kind }));
    expect(marks.some((m) => m.color === '#1d2b3a')).toBe(true);
    expect(marks.some((m) => m.color === '#ffffff')).toBe(kind !== 'happy' && kind !== 'sleepy');
    expect(depth).toEqual({ now: 0, most: 1 });
  });

  it('gives sparkle eyes a bigger dark part than round eyes', () => {
    const dark = (kind: Eyes['kind']) => {
      const { c, marks } = recorder();
      drawEyes(c, eyes({ kind }));
      // The outline round the eyeball is dark too, but reaches further than the ball itself.
      return Math.max(...marks.filter((m) => m.color === '#1d2b3a' && m.reach < 30).map((m) => m.reach));
    };
    expect(dark('sparkle')).toBeGreaterThan(dark('round') * 1.3);
  });

  it('draws every kind differently', () => {
    const looks = EYE_KINDS.map((kind) => {
      const { c, calls } = recorder();
      drawEyes(c, eyes({ kind }));
      return calls.join('\n');
    });
    expect(new Set(looks).size).toBe(8);
  });
});
