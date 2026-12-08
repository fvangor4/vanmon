import { describe, expect, it } from 'vitest';
import { SmoothStroke, type Curve, type Point } from './stroke';

/** Every piece a finger path draws: one per move, then the last one when the finger lifts. */
function draw(points: Point[]): Curve[] {
  const stroke = new SmoothStroke(points[0]);
  const pieces: (Curve | null)[] = points.slice(1).map((p) => stroke.add(p));
  pieces.push(stroke.finish());
  return pieces.filter((c): c is Curve => c !== null);
}

const ZIGZAG: Point[] = [
  { x: 10, y: 10 },
  { x: 40, y: 30 },
  { x: 70, y: 10 },
  { x: 100, y: 60 },
  { x: 90, y: 120 },
];

describe('SmoothStroke (turns a finger path into curves)', () => {
  it('starts at the touch point and leaves no gaps: each piece starts where the last ended', () => {
    const pieces = draw(ZIGZAG);
    expect(pieces).toHaveLength(ZIGZAG.length);
    expect(pieces[0].from).toEqual(ZIGZAG[0]);
    for (let i = 1; i < pieces.length; i++) expect(pieces[i].from, `piece ${i}`).toEqual(pieces[i - 1].to);
  });

  it('ends exactly where the finger lifted', () => {
    const pieces = draw(ZIGZAG);
    expect(pieces[pieces.length - 1].to).toEqual(ZIGZAG[ZIGZAG.length - 1]);
  });

  it('rounds a corner: the line bends toward the corner point instead of passing through it', () => {
    const [first, second] = draw([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
    ]);
    expect(first).toEqual({ from: { x: 0, y: 0 }, control: { x: 0, y: 0 }, to: { x: 5, y: 0 } });
    // From halfway along the first side to halfway down the second, pulled toward the corner.
    expect(second).toEqual({ from: { x: 5, y: 0 }, control: { x: 10, y: 0 }, to: { x: 10, y: 5 } });
  });

  it('keeps a straight path straight', () => {
    const pieces = draw([0, 7, 20, 26, 50].map((x) => ({ x, y: 2 * x + 3 })));
    for (const { from, control, to } of pieces) {
      for (const p of [from, control, to]) expect(p.y).toBeCloseTo(2 * p.x + 3);
    }
  });

  it('stays close behind the finger: after a move the line reaches halfway to the newest point', () => {
    const stroke = new SmoothStroke({ x: 0, y: 0 });
    stroke.add({ x: 20, y: 0 });
    expect(stroke.add({ x: 20, y: 40 })?.to).toEqual({ x: 20, y: 20 });
  });

  it('draws nothing for a tap, or for a finger that has not moved', () => {
    expect(new SmoothStroke({ x: 5, y: 5 }).finish()).toBeNull();
    const stroke = new SmoothStroke({ x: 5, y: 5 });
    expect(stroke.add({ x: 5, y: 5 })).toBeNull();
    expect(stroke.finish()).toBeNull();
  });

  it('finishes only once', () => {
    const stroke = new SmoothStroke({ x: 0, y: 0 });
    stroke.add({ x: 10, y: 0 });
    expect(stroke.finish()?.to).toEqual({ x: 10, y: 0 });
    expect(stroke.finish()).toBeNull();
  });
});
