import { describe, expect, it } from 'vitest';
import { CREATURE_TYPES } from './creatures';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { CRAYONS, DOUBLE_TAP_MS, drawHelp, drawLayout, FINISHED, needsOutline, tapGoesBack, typeQuestion, typeStepLayout, type Box, type DrawLayout } from './drawLayout';
import { FILL_TOLERANCE } from './fill';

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
    ['done', l.done],
    ['help', l.help],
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
  it('stacks the rows: colors, brushes, actions, then Done with the speaker button beside it', () => {
    const l = drawLayout(COLORS);
    expect(l.colors).toEqual([
      square(700, 176), square(780, 176), square(860, 176), square(940, 176),
      square(700, 260), square(780, 260), square(860, 260), square(940, 260),
      square(700, 344), square(780, 344), square(860, 344), square(940, 344),
      square(700, 428), square(780, 428), square(860, 428), square(940, 428),
    ]);
    expect([l.thin, l.thick, l.crayon, l.eraser]).toEqual([square(700, 512), square(780, 512), square(860, 512), square(940, 512)]);
    expect([l.bucket, l.undo]).toEqual([square(700, 596), square(780, 596)]);
    expect(l.clear).toEqual({ x: 900, y: 596, width: 148, height: 68 });
    expect(l.done).toEqual({ x: 780, y: 680, width: 228, height: 72 });
    expect(l.help).toEqual(square(940, 680));
  });

  it('has no type buttons: the type is picked after Done', () => {
    expect(drawLayout(COLORS)).not.toHaveProperty('types');
  });

  it.each([0, 1, 4, 5, 8, 13, COLORS])('with %i colors, no button or its ring touches another button, and everything stays inside the panel', (count) => {
    const boxes = allBoxes(drawLayout(count));
    expect(boxes).toHaveLength(count + 9);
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

  it('keeps the Done button big enough for a small finger, three columns wide', () => {
    const { done, help } = drawLayout(COLORS);
    expect(done.height).toBeGreaterThanOrEqual(68);
    expect(edges(done).left).toBe(700 - 34);
    expect(edges(done).right).toBe(860 + 34);
    expect(help.y).toBe(done.y);
  });

  it('has room for every crayon in the game: sixteen, four rows of four full-size buttons', () => {
    expect(CRAYONS).toHaveLength(16);
    const { colors } = drawLayout(CRAYONS.length);
    expect(colors).toHaveLength(16);
    for (const b of colors) expect([b.width, b.height]).toEqual([68, 68]);
    expect(new Set(colors.map((b) => b.y)).size).toBe(4);
    expect(new Set(colors.map((b) => b.x)).size).toBe(4);
  });

  it('places as many colors as it is asked for, and refuses more than four rows of them', () => {
    expect(drawLayout(5).colors).toEqual([square(700, 176), square(780, 176), square(860, 176), square(940, 176), square(700, 260)]);
    expect(drawLayout(0).colors).toEqual([]);
    for (const bad of [17, -1, 2.5, Number.NaN]) expect(() => drawLayout(bad), `${bad} colors`).toThrow(RangeError);
  });
});

describe('CRAYONS (the colors a kid can draw with)', () => {
  const rgb = (c: number) => [(c >> 16) & 0xff, (c >> 8) & 0xff, c & 0xff];
  const hex = (c: number) => c.toString(16).padStart(6, '0');

  it('starts with black, the crayon a new drawing begins with', () => {
    expect(CRAYONS[0]).toBe(0x222222);
  });

  it('still has the first eight crayons, exactly as they were', () => {
    for (const old of [0x222222, 0xe53935, 0xfb8c00, 0xfdd835, 0x43a047, 0x1e88e5, 0x8e24aa, 0xf06292]) {
      expect(CRAYONS, hex(old)).toContain(old);
    }
  });

  it('has a white crayon, which nothing else can paint or fill with', () => {
    expect(CRAYONS).toContain(0xffffff);
  });

  it('has no two crayons a kid could mix up: every pair is well apart in color', () => {
    // Straight-line distance between the two colors' red, green and blue; the same floor the type colors keep.
    const distance = (a: number, b: number) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
    for (let i = 0; i < CRAYONS.length; i++) {
      for (let j = i + 1; j < CRAYONS.length; j++) {
        expect(distance(CRAYONS[i], CRAYONS[j]), `${hex(CRAYONS[i])} and ${hex(CRAYONS[j])}`).toBeGreaterThanOrEqual(60);
      }
    }
  });

  it('has no two crayons the fill bucket would take for the same color', () => {
    // The bucket fills across pixels within its tolerance on every channel, so each pair must differ by more on at least one.
    for (let i = 0; i < CRAYONS.length; i++) {
      for (let j = i + 1; j < CRAYONS.length; j++) {
        const furthest = Math.max(...rgb(CRAYONS[i]).map((v, c) => Math.abs(v - rgb(CRAYONS[j])[c])));
        expect(furthest, `${hex(CRAYONS[i])} and ${hex(CRAYONS[j])}`).toBeGreaterThan(FILL_TOLERANCE);
      }
    }
  });
});

describe('needsOutline (which crayon buttons would vanish on the pale blue screen behind them)', () => {
  /** What the tool buttons sit on: the fill of the menu frame (scenes/menuBase). */
  const SCREEN = 0xeaf7ff;

  it('outlines white, and a crayon the color of the screen itself', () => {
    expect(needsOutline(0xffffff)).toBe(true);
    expect(needsOutline(SCREEN)).toBe(true);
  });

  it('outlines only the white crayon: every other one shows on its own', () => {
    expect(CRAYONS.filter(needsOutline)).toEqual([0xffffff]);
  });
});

describe('drawHelp (what the speaker button reads out)', () => {
  it('says to pick the type after Done, without listing the types', () => {
    expect(drawHelp(true)).toBe('Draw a new creature! Pick a color and draw with your finger. Then tap Done and pick its type.');
  });

  it('skips the type part when there are no types to pick', () => {
    expect(drawHelp(false)).toBe('Draw a new creature! Pick a color and draw with your finger. Then tap Done.');
  });
});

describe('typeStepLayout (the type buttons beside the finished picture)', () => {
  it('shows the finished picture as tall as fits, with the same space above and below, nearer the left', () => {
    expect(FINISHED.y).toBeGreaterThan(0);
    expect(FINISHED.y * 2 + FINISHED.size).toBe(GAME_HEIGHT);
    expect(FINISHED.x).toBeGreaterThan(0);
    expect(GAME_WIDTH - (FINISHED.x + FINISHED.size)).toBeGreaterThan(FINISHED.x);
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

  it.each([0, 1, 2, 3, 4, 5, 6])('makes "no type" as wide as both columns, with %i types', (count) => {
    const six = typeStepLayout(6);
    const none = edges(typeStepLayout(count).none);
    expect(none.left).toBe(edges(six.types[0]).left);
    expect(none.right).toBe(edges(six.types[1]).right);
  });

  it.each([0, 1, 2, 3, 4, 5, 6])('with %i types, no button or its ring touches another, the picture or the edge of the screen', (count) => {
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

  it.each([0, 1, 2, 3, 4, 5, 6])('centres the %i-type group up and down on the screen', (count) => {
    const l = typeStepLayout(count);
    const top = edges(l.types[0] ?? l.none).top;
    const bottom = edges(l.none).bottom;
    expect(top + bottom).toBe(GAME_HEIGHT);
  });

  it('has only "no type" to place when the game has no types (the screen then skips the question)', () => {
    const l = typeStepLayout(0);
    expect(l.types).toEqual([]);
    expect(l.none.y).toBe(GAME_HEIGHT / 2);
  });

  it('refuses more types than it has room for, and has room for every type in the game', () => {
    for (const bad of [7, -1, 2.5, Number.NaN]) expect(() => typeStepLayout(bad), `${bad} types`).toThrow(RangeError);
    expect(() => typeStepLayout(CREATURE_TYPES.length)).not.toThrow();
  });
});

describe('tapGoesBack (which taps beside the buttons, after Done, go back to drawing)', () => {
  const onPicture = FINISHED.x + FINISHED.size / 2;
  const besideButtons = typeStepLayout(6).types[0].x + 64; // the space between the two columns

  it('goes back from the question only for a tap on the picture, not a near miss between the type buttons', () => {
    expect(tapGoesBack({ x: onPicture, asking: true, msSincePick: null })).toBe(true);
    expect(tapGoesBack({ x: besideButtons, asking: true, msSincePick: null })).toBe(false);
    expect(tapGoesBack({ x: FINISHED.x + FINISHED.size + 1, asking: true, msSincePick: null })).toBe(false);
  });

  it('ignores the second tap of a double tap on a type button, so the picture to screenshot stays', () => {
    expect(tapGoesBack({ x: besideButtons, asking: false, msSincePick: 0 })).toBe(false);
    expect(tapGoesBack({ x: besideButtons, asking: false, msSincePick: DOUBLE_TAP_MS - 1 })).toBe(false);
    expect(tapGoesBack({ x: onPicture, asking: false, msSincePick: DOUBLE_TAP_MS - 1 })).toBe(false);
  });

  it('goes back for a tap anywhere once the picture has been up a moment', () => {
    expect(tapGoesBack({ x: besideButtons, asking: false, msSincePick: DOUBLE_TAP_MS })).toBe(true);
    expect(tapGoesBack({ x: onPicture, asking: false, msSincePick: 5000 })).toBe(true);
  });

  it('goes back for a tap anywhere when there was no question (a game with no types)', () => {
    expect(tapGoesBack({ x: besideButtons, asking: false, msSincePick: null })).toBe(true);
  });

  it('waits long enough for a kid\'s double tap, but not so long that going back feels stuck', () => {
    expect(DOUBLE_TAP_MS).toBeGreaterThanOrEqual(400);
    expect(DOUBLE_TAP_MS).toBeLessThanOrEqual(1000);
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
