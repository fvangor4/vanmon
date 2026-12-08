import { describe, expect, it } from 'vitest';
import { CREATURE_TYPES } from './creatures';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { CRAYONS, drawHelp, drawLayout, FINISHED, typeQuestion, typeStepLayout, type Box, type DrawLayout } from './drawLayout';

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

const COLORS = CRAYONS.length;
/** How far a chosen button's dark ring reaches past the button (8px away, plus half its 6px line). */
const RING_REACH = 11;
/** How far a button's shadow hangs below it. */
const SHADOW = 6;
/** The bottom of the close button's shadow, the right edge of the drawing's shadow, and the inside of the frame's line (right and bottom). */
const CLOSE_BOTTOM = 130;
const DRAWING_RIGHT = 636;
const FRAME_RIGHT = 997;
const FRAME_BOTTOM = 741;

const square = (x: number, y: number): Box => ({ x, y, width: 68, height: 68 });

describe('drawLayout (the tool panel of the drawing screen)', () => {
  it("keeps today's layout exactly for three types", () => {
    const l = drawLayout(3, COLORS);
    expect(l.colors).toEqual([
      square(700, 185), square(780, 185), square(860, 185), square(940, 185),
      square(700, 269), square(780, 269), square(860, 269), square(940, 269),
    ]);
    expect([l.thin, l.thick, l.crayon, l.eraser]).toEqual([square(700, 355), square(780, 355), square(860, 355), square(940, 355)]);
    expect([l.bucket, l.undo]).toEqual([square(700, 440), square(780, 440)]);
    expect(l.clear).toEqual({ x: 900, y: 440, width: 148, height: 68 });
    expect(l.types).toEqual([square(700, 525), square(780, 525), square(860, 525)]);
    expect(l.help).toEqual(square(940, 525));
    expect(l.done).toEqual({ x: 820, y: 640, width: 308, height: 104 });
  });

  it('gives six types two rows of three full-size buttons', () => {
    const l = drawLayout(6, COLORS);
    expect(l.types).toHaveLength(6);
    for (const b of l.types) expect([b.width, b.height]).toEqual([68, 68]);
    expect(l.types.map((b) => b.x)).toEqual([700, 780, 860, 700, 780, 860]);
    const [first, second] = [l.types[0].y, l.types[3].y];
    expect(l.types.map((b) => b.y)).toEqual([first, first, first, second, second, second]);
    expect(second).toBeGreaterThan(first);
  });

  it.each([1, 2, 3, 4, 5, 6])('keeps the speaker button beside the first row of types, with %i types', (count) => {
    const l = drawLayout(count, COLORS);
    expect(l.help).toEqual(square(940, l.types[0].y));
  });

  it.each([0, 1, 2, 3, 4, 5, 6])('with %i types, no button or its ring touches another button, and everything stays inside the panel', (count) => {
    const boxes = allBoxes(drawLayout(count, COLORS));
    expect(boxes).toHaveLength(COLORS + 7 + count + 2);
    for (const [name, b] of boxes) {
      const e = edges(b);
      // A chosen button's ring (which reaches further than its shadow) must clear the drawing, the close button and the frame.
      expect(e.left - RING_REACH, `${name} left`).toBeGreaterThan(DRAWING_RIGHT);
      expect(e.right + RING_REACH, `${name} right`).toBeLessThan(FRAME_RIGHT);
      expect(e.top - RING_REACH, `${name} top`).toBeGreaterThan(CLOSE_BOTTOM);
      expect(e.bottom + Math.max(RING_REACH, SHADOW), `${name} bottom`).toBeLessThan(FRAME_BOTTOM);
    }
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        // More than the ring's reach apart, so a ring never paints over the next button.
        expect(gap(boxes[i][1], boxes[j][1]), `${boxes[i][0]} and ${boxes[j][0]}`).toBeGreaterThan(RING_REACH);
      }
    }
  });

  it('keeps the Done button big enough for a small finger with six types', () => {
    expect(drawLayout(6, COLORS).done.height).toBeGreaterThanOrEqual(68);
    expect(drawLayout(6, COLORS).done.width).toBe(308);
  });

  it('refuses more types than it has room for, and has room for every type in the game', () => {
    for (const bad of [7, -1, 2.5, Number.NaN]) expect(() => drawLayout(bad, COLORS), `${bad} types`).toThrow(RangeError);
    expect(() => drawLayout(CREATURE_TYPES.length, COLORS)).not.toThrow();
  });

  it('has room for every crayon in the game, eight of them today', () => {
    expect(CRAYONS).toHaveLength(8);
    expect(new Set(CRAYONS).size).toBe(CRAYONS.length);
    expect(drawLayout(CREATURE_TYPES.length, CRAYONS.length).colors).toHaveLength(CRAYONS.length);
  });

  it('places as many colors as it is asked for, and refuses more than two rows of them', () => {
    expect(drawLayout(3, 5).colors).toEqual([square(700, 185), square(780, 185), square(860, 185), square(940, 185), square(700, 269)]);
    expect(drawLayout(3, 0).colors).toEqual([]);
    for (const bad of [9, -1, 2.5, Number.NaN]) expect(() => drawLayout(3, bad), `${bad} colors`).toThrow(RangeError);
  });
});

describe('drawHelp (what the speaker button reads out)', () => {
  it('names the types from the list', () => {
    expect(drawHelp(['fire', 'water', 'leaf'])).toBe(
      'Draw a new creature! Pick a color and draw with your finger. Tap fire, water or leaf to pick its type. Then tap Done.',
    );
    expect(drawHelp(['fire', 'water', 'leaf', 'electric', 'rock', 'wind'])).toContain('Tap fire, water, leaf, electric, rock or wind to pick its type.');
    expect(drawHelp(CREATURE_TYPES)).toContain('Tap fire, water, leaf, electric, rock or wind to pick its type.');
    expect(drawHelp(['fire', 'water'])).toContain('Tap fire or water to pick its type.');
    expect(drawHelp(['fire'])).toContain('Tap fire to pick its type.');
  });

  it('skips the type sentence when there are no types to pick', () => {
    expect(drawHelp([])).toBe('Draw a new creature! Pick a color and draw with your finger. Then tap Done.');
  });
});

describe('typeStepLayout (the type buttons beside the finished picture)', () => {
  it('keeps the finished picture where it has always been: as tall as fits, at the left', () => {
    expect(FINISHED).toEqual({ x: 40, y: 24, size: GAME_HEIGHT - 48 });
  });

  it('gives six types three rows of two big buttons, with "no type" below them', () => {
    const l = typeStepLayout(6);
    expect(l.types).toHaveLength(6);
    for (const b of l.types) {
      expect(b.width).toBeGreaterThanOrEqual(96);
      expect(b.height).toBeGreaterThanOrEqual(96);
    }
    const [left, right] = [l.types[0].x, l.types[1].x];
    expect(right).toBeGreaterThan(left);
    expect(l.types.map((b) => b.x)).toEqual([left, right, left, right, left, right]);
    const ys = [l.types[0].y, l.types[2].y, l.types[4].y];
    expect(l.types.map((b) => b.y)).toEqual([ys[0], ys[0], ys[1], ys[1], ys[2], ys[2]]);
    expect(ys[1]).toBeGreaterThan(ys[0]);
    expect(ys[2]).toBeGreaterThan(ys[1]);
    expect(l.none.y).toBeGreaterThan(ys[2]);
    expect(l.none.height).toBeGreaterThanOrEqual(68);
  });

  it.each([1, 2, 3, 4, 5, 6])('with %i types, no button or its ring touches another, the picture or the edge of the screen', (count) => {
    const l = typeStepLayout(count);
    const boxes: [string, Box][] = [...l.types.map((b, i): [string, Box] => [`type ${i}`, b]), ['none', l.none]];
    expect(boxes).toHaveLength(count + 1);
    for (const [name, b] of boxes) {
      const e = edges(b);
      expect(e.left - RING_REACH, `${name} left`).toBeGreaterThan(FINISHED.x + FINISHED.size);
      expect(e.right + RING_REACH, `${name} right`).toBeLessThan(GAME_WIDTH);
      expect(e.top - RING_REACH, `${name} top`).toBeGreaterThan(0);
      expect(e.bottom + Math.max(RING_REACH, SHADOW), `${name} bottom`).toBeLessThan(GAME_HEIGHT);
    }
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        expect(gap(boxes[i][1], boxes[j][1]), `${boxes[i][0]} and ${boxes[j][0]}`).toBeGreaterThan(RING_REACH);
      }
    }
  });

  it.each([1, 2, 3, 4, 5, 6])('centres the %i-type group up and down on the screen', (count) => {
    const l = typeStepLayout(count);
    const top = edges(l.types[0]).top;
    const bottom = edges(l.none).bottom;
    expect(top + bottom).toBe(GAME_HEIGHT);
  });

  it('has no type buttons to place when the game has no types', () => {
    expect(typeStepLayout(0).types).toEqual([]);
  });

  it('refuses more types than it has room for, and has room for every type in the game', () => {
    for (const bad of [7, -1, 2.5, Number.NaN]) expect(() => typeStepLayout(bad), `${bad} types`).toThrow(RangeError);
    expect(() => typeStepLayout(CREATURE_TYPES.length)).not.toThrow();
  });
});

describe('typeQuestion (what is read out when the type buttons appear)', () => {
  it('asks, then names the types in the order of their buttons', () => {
    expect(typeQuestion(['fire', 'water', 'leaf'])).toBe('What type is it? Tap fire, water or leaf.');
    expect(typeQuestion(CREATURE_TYPES)).toBe('What type is it? Tap fire, water, leaf, electric, rock or wind.');
    expect(typeQuestion(['fire', 'water'])).toBe('What type is it? Tap fire or water.');
    expect(typeQuestion(['fire'])).toBe('What type is it? Tap fire.');
  });

  it('asks nothing when there are no types', () => {
    expect(typeQuestion([])).toBe('');
  });
});
