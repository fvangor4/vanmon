import { describe, expect, it } from 'vitest';
import { BRUSH_SIZES, CRAYONS, FIRST_BRUSH, FIRST_COLOR, PAPER_SIZE, TELL_APART } from './crayons';
import { FILL_TOLERANCE } from './fill';

const rgb = (c: number) => [(c >> 16) & 0xff, (c >> 8) & 0xff, c & 0xff];
const COLORS = CRAYONS.map((c) => c.color);

/** Every two different crayons, once each. */
const pairs = CRAYONS.flatMap((a, i) => CRAYONS.slice(i + 1).map((b) => ({ a, b, who: `${a.name} and ${b.name}` })));

describe('CRAYONS (the colors a kid can draw with)', () => {
  it('has nine rows of three, each with its own name', () => {
    expect(CRAYONS).toHaveLength(27);
    expect(new Set(CRAYONS.map((c) => c.name)).size).toBe(27);
  });

  it('still has the first eight crayons, exactly as they were', () => {
    for (const old of [0x222222, 0xe53935, 0xfb8c00, 0xfdd835, 0x43a047, 0x1e88e5, 0x8e24aa, 0xf06292]) {
      expect(COLORS, old.toString(16)).toContain(old);
    }
  });

  it('has a white crayon, and starts a new drawing with black', () => {
    expect(COLORS).toContain(0xffffff);
    expect(CRAYONS.find((c) => c.color === FIRST_COLOR)?.name).toBe('black');
  });

  it('has no two crayons a kid could mix up: every pair is well apart in color', () => {
    expect(TELL_APART).toBe(60);
    for (const { a, b, who } of pairs) {
      const [x, y] = [rgb(a.color), rgb(b.color)];
      expect(Math.hypot(...x.map((v, i) => v - y[i])), who).toBeGreaterThanOrEqual(TELL_APART);
    }
  });

  it('has no two crayons the fill bucket would take for the same color', () => {
    // The bucket fills across pixels within its tolerance on every channel, so each pair must differ by more on at least one.
    for (const { a, b, who } of pairs) {
      const [x, y] = [rgb(a.color), rgb(b.color)];
      expect(Math.max(...x.map((v, i) => Math.abs(v - y[i]))), who).toBeGreaterThan(FILL_TOLERANCE);
    }
  });
});

describe('BRUSH_SIZES', () => {
  it('has six, each clearly bigger than the last, and starts on one of them', () => {
    expect(BRUSH_SIZES).toHaveLength(6);
    for (let i = 1; i < BRUSH_SIZES.length; i++) {
      expect(BRUSH_SIZES[i].width / BRUSH_SIZES[i - 1].width, BRUSH_SIZES[i].name).toBeGreaterThan(1.4);
    }
    expect(BRUSH_SIZES.map((s) => s.width)).toContain(FIRST_BRUSH);
  });

  it('goes from a line fine enough for whiskers to one that colors in a body', () => {
    expect(BRUSH_SIZES[0].width).toBeLessThanOrEqual(PAPER_SIZE / 100);
    expect(BRUSH_SIZES[5].width).toBeGreaterThanOrEqual(PAPER_SIZE / 8);
  });
});
