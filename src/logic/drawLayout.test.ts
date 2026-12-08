import { describe, expect, it } from 'vitest';
import { CREATURE_TYPES } from './creatures';
import { drawHelp, drawLayout, type Box, type DrawLayout } from './drawLayout';

const edges = (b: Box) => ({ left: b.x - b.width / 2, right: b.x + b.width / 2, top: b.y - b.height / 2, bottom: b.y + b.height / 2 });

function allBoxes(l: DrawLayout): [string, Box][] {
  return [
    ...l.colors.map((b, i): [string, Box] => [`color ${i}`, b]),
    ['thin', l.thin],
    ['thick', l.thick],
    ['crayon', l.crayon],
    ['eraser', l.eraser],
    ['bucket', l.bucket],
    ['undo', l.undo],
    ['clear', l.clear],
    ...l.types.map((b, i): [string, Box] => [`type ${i}`, b]),
    ['help', l.help],
    ['done', l.done],
  ];
}

/** The space between two boxes: negative when they overlap. */
function gap(a: Box, b: Box): number {
  const ea = edges(a);
  const eb = edges(b);
  return Math.max(eb.left - ea.right, ea.left - eb.right, eb.top - ea.bottom, ea.top - eb.bottom);
}

describe('drawLayout (the tool panel of the drawing screen)', () => {
  it("keeps today's layout exactly for three types", () => {
    const l = drawLayout(3);
    expect(l.colors.map((b) => [b.x, b.y])).toEqual([
      [700, 185], [780, 185], [860, 185], [940, 185],
      [700, 269], [780, 269], [860, 269], [940, 269],
    ]);
    expect([l.thin, l.thick, l.crayon, l.eraser].map((b) => [b.x, b.y])).toEqual([[700, 355], [780, 355], [860, 355], [940, 355]]);
    expect([l.bucket, l.undo].map((b) => [b.x, b.y])).toEqual([[700, 440], [780, 440]]);
    expect(l.clear).toEqual({ x: 900, y: 440, width: 148, height: 68 });
    expect(l.types).toEqual([
      { x: 700, y: 525, width: 68, height: 68 },
      { x: 780, y: 525, width: 68, height: 68 },
      { x: 860, y: 525, width: 68, height: 68 },
    ]);
    expect(l.help).toEqual({ x: 940, y: 525, width: 68, height: 68 });
    expect(l.done).toEqual({ x: 820, y: 640, width: 308, height: 104 });
  });

  it('gives six types two rows of three full-size buttons', () => {
    const l = drawLayout(6);
    expect(l.types).toHaveLength(6);
    for (const b of l.types) expect([b.width, b.height]).toEqual([68, 68]);
    expect(l.types.map((b) => b.x)).toEqual([700, 780, 860, 700, 780, 860]);
    const [first, second] = [l.types[0].y, l.types[3].y];
    expect(l.types.map((b) => b.y)).toEqual([first, first, first, second, second, second]);
    expect(second).toBeGreaterThan(first);
  });

  it.each([0, 1, 2, 3, 4, 5, 6])('with %i types, nothing overlaps and everything stays inside the panel', (count) => {
    const boxes = allBoxes(drawLayout(count));
    expect(boxes).toHaveLength(8 + 7 + count + 2);
    for (const [name, b] of boxes) {
      const e = edges(b);
      // Right of the drawing (ends at x 632), below the close button (ends at y 124), above the frame's bottom (y 744).
      expect(e.left, `${name} left`).toBeGreaterThanOrEqual(640);
      expect(e.right, `${name} right`).toBeLessThanOrEqual(984);
      expect(e.top, `${name} top`).toBeGreaterThanOrEqual(132);
      expect(e.bottom, `${name} bottom`).toBeLessThanOrEqual(736);
    }
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        expect(gap(boxes[i][1], boxes[j][1]), `${boxes[i][0]} and ${boxes[j][0]}`).toBeGreaterThanOrEqual(8);
      }
    }
  });

  it('keeps the Done button big enough for a small finger with six types', () => {
    expect(drawLayout(6).done.height).toBeGreaterThanOrEqual(68);
    expect(drawLayout(6).done.width).toBe(308);
  });

  it('refuses more types than it has room for, and has room for every type in the game', () => {
    expect(() => drawLayout(7)).toThrow(RangeError);
    expect(() => drawLayout(-1)).toThrow(RangeError);
    expect(() => drawLayout(CREATURE_TYPES.length)).not.toThrow();
  });
});

describe('drawHelp (what the speaker button reads out)', () => {
  it('names the types from the list', () => {
    expect(drawHelp(['fire', 'water', 'leaf'])).toBe(
      'Draw a new creature! Pick a color and draw with your finger. Tap fire, water or leaf to pick its type. Then tap Done.',
    );
    expect(drawHelp(['fire', 'water', 'leaf', 'rock', 'electric', 'wind'])).toContain('Tap fire, water, leaf, rock, electric or wind to pick its type.');
    expect(drawHelp(['fire', 'water'])).toContain('Tap fire or water to pick its type.');
    expect(drawHelp(['fire'])).toContain('Tap fire to pick its type.');
  });
});
