import { describe, expect, it } from 'vitest';
import { MAPS } from '../data/maps';
import { hasBat, seasonFor } from './season';

const on = (y: number, month: number, day: number, hour = 12) => new Date(y, month - 1, day, hour);

describe('seasonFor', () => {
  it('is Halloween from Oct 20 to Nov 1, by the local date, in any year', () => {
    expect(seasonFor(on(2026, 10, 19, 23))).toBe('normal');
    expect(seasonFor(on(2026, 10, 20, 0))).toBe('halloween');
    expect(seasonFor(on(2026, 10, 31))).toBe('halloween');
    expect(seasonFor(on(2026, 11, 1, 23))).toBe('halloween');
    expect(seasonFor(on(2026, 11, 2, 0))).toBe('normal');
    expect(seasonFor(on(2027, 10, 25))).toBe('halloween');
    expect(seasonFor(on(2027, 3, 25))).toBe('normal');
  });

  it('lets ?season= in the URL force either look; anything else is ignored', () => {
    expect(seasonFor(on(2026, 3, 1), '?season=halloween')).toBe('halloween');
    expect(seasonFor(on(2026, 10, 31), '?season=normal')).toBe('normal');
    expect(seasonFor(on(2026, 10, 31), '?season=winter')).toBe('halloween');
    expect(seasonFor(on(2026, 3, 1), '?foo=1&season=halloween')).toBe('halloween');
    expect(seasonFor(on(2026, 3, 1), '')).toBe('normal');
  });
});

describe('hasBat', () => {
  const trees = Object.values(MAPS).flatMap((m) =>
    m.rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === 'T' ? [{ x, y }] : []))),
  );

  it('is the same every time for the same spot', () => {
    for (const t of trees) expect(hasBat(t.x, t.y)).toBe(hasBat(t.x, t.y));
  });

  it('depends on both x and y: some row and some column have trees with and without a bat', () => {
    const mixed = (line: (n: number) => { x: number; y: number }) =>
      Array.from({ length: 40 }, (_, n) => hasBat(line(n).x, line(n).y));
    const hasBoth = (spots: boolean[]) => spots.includes(true) && spots.includes(false);
    expect(hasBoth(mixed((n) => ({ x: n, y: 0 })))).toBe(true);
    expect(hasBoth(mixed((n) => ({ x: 0, y: n })))).toBe(true);
  });

  it('puts a bat on some trees but not many (about 1 in 8)', () => {
    const bats = trees.filter((t) => hasBat(t.x, t.y)).length;
    expect(bats).toBeGreaterThan(trees.length / 15);
    expect(bats).toBeLessThan(trees.length / 5);
  });
});
