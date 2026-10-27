import { describe, expect, it } from 'vitest';
import { seasonFor } from './season';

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
