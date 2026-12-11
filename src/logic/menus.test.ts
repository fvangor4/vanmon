import { describe, expect, it } from 'vitest';
import { badgeGrid, badgeSlotView, bookBigView, bookEntries, bookProgress, fitInside, fitScale, pageCount, pageOf } from './menus';
import type { CreatureData, SpeciesDef } from './creatures';

const sp = (id: string): SpeciesDef => ({
  id, name: id, type: 'fire', image: `${id}.svg`, baseStats: { hp: 50, attack: 50, defense: 50 }, moves: ['bump', 'spark'],
});
const data: CreatureData = {
  moves: [],
  species: ['emberpup', 'toastle', 'puddlefin', 'bubbloo', 'sproutle', 'leafbun'].map(sp),
};

describe('bookEntries', () => {
  it('lists every species in data order with caught / seen / unknown', () => {
    const entries = bookEntries(data, { emberpup: 'caught', bubbloo: 'seen', ghost: 'caught' });
    expect(entries.map((e) => [e.species.id, e.status])).toEqual([
      ['emberpup', 'caught'],
      ['toastle', 'unknown'],
      ['puddlefin', 'unknown'],
      ['bubbloo', 'seen'],
      ['sproutle', 'unknown'],
      ['leafbun', 'unknown'],
    ]);
  });

  it('counts how many are caught out of all', () => {
    expect(bookProgress(data, { emberpup: 'caught', bubbloo: 'seen', ghost: 'caught' })).toEqual({ caught: 1, seen: 2, total: 6 });
  });
});

describe('paging', () => {
  const items = Array.from({ length: 13 }, (_, i) => i);

  it('splits a list into pages of a fixed size', () => {
    expect(pageCount(items, 6)).toBe(3);
    expect(pageOf(items, 0, 6)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(pageOf(items, 2, 6)).toEqual([12]);
  });

  it('always has at least one (possibly empty) page, and clamps page numbers', () => {
    expect(pageCount([], 6)).toBe(1);
    expect(pageOf([], 0, 6)).toEqual([]);
    expect(pageOf(items, 9, 6)).toEqual([12]);
    expect(pageOf(items, -1, 6)).toEqual([0, 1, 2, 3, 4, 5]);
  });
});

describe('bookBigView (the big picture you get by tapping a Book tile)', () => {
  const species: SpeciesDef = { ...sp('emberpup'), name: 'Emberpup' };
  const where = 'Lives at Grassy Route.';

  it('a caught creature shows its type and name, and says them with where it lives', () => {
    expect(bookBigView({ species, status: 'caught' }, where)).toEqual({
      label: '🔥 Emberpup',
      say: 'Emberpup! A Fire creature. Lives at Grassy Route.',
    });
  });

  it('a creature only seen shows its name as a question, and asks you to catch one', () => {
    expect(bookBigView({ species, status: 'seen' }, where)).toEqual({
      label: 'Emberpup?',
      say: 'You saw Emberpup. Can you catch one? Lives at Grassy Route.',
    });
  });

  it('a creature never met keeps its name and type secret, and still says where to look', () => {
    const view = bookBigView({ species, status: 'unknown' }, where);
    expect(view).toEqual({ label: '???', say: 'A mystery creature! Lives at Grassy Route.' });
    expect(`${view.label} ${view.say}`).not.toMatch(/Emberpup|Fire|🔥/);
  });

  it('says nothing extra, and leaves no stray space, when there is nowhere to find it', () => {
    expect(bookBigView({ species, status: 'unknown' }, '').say).toBe('A mystery creature!');
    expect(bookBigView({ species, status: 'caught' }, '').say).toBe('Emberpup! A Fire creature.');
  });
});

describe('fitScale (shrinks a row of the Book that is too big for its box)', () => {
  it('leaves alone anything that already fits', () => {
    expect(fitScale(140, 176)).toBe(1);
    expect(fitScale(176, 176)).toBe(1);
    expect(fitScale(0, 176)).toBe(1);
  });

  it('shrinks anything bigger by just enough to fit', () => {
    expect(fitScale(352, 176)).toBe(0.5);
    expect(fitScale(220, 176) * 220).toBeCloseTo(176);
  });
});

describe('badgeSlotView (a slot on the Badges screen)', () => {
  const splash = { trainerId: 'leader-marina', name: 'Splash Badge', icon: '💧' };
  it('shows a won badge with its name, and says who gave it', () => {
    expect(badgeSlotView({ ...splash, earned: true }, 'Leader Marina')).toEqual({
      icon: '💧',
      label: 'Splash Badge',
      say: 'The Splash Badge! You won it from Leader Marina.',
    });
  });

  it('keeps a badge not won yet a mystery, but says who to beat', () => {
    expect(badgeSlotView({ ...splash, earned: false }, 'Leader Marina')).toEqual({
      icon: '❓',
      label: '???',
      say: 'A badge you have not won yet. Beat Leader Marina to win it!',
    });
  });
});

describe('badgeGrid (where each slot sits on the Badges screen)', () => {
  const area = { left: 40, right: 984, top: 140, bottom: 730 };
  const slot = { w: 200, h: 240, gapX: 228, gapY: 270 };
  const middle = (area.top + area.bottom) / 2;

  it('puts one badge in the middle, full size', () => {
    expect(badgeGrid(1, area, slot)).toEqual([{ x: 512, y: middle, scale: 1 }]);
  });

  it('fills rows of 4 and centres a short last row', () => {
    const g = badgeGrid(5, area, slot);
    expect(g.slice(0, 4).map((p) => p.x)).toEqual([512 - 342, 512 - 114, 512 + 114, 512 + 342]);
    expect(new Set(g.slice(0, 4).map((p) => p.y)).size).toBe(1);
    expect(g[4]).toEqual({ x: 512, y: g[0].y + 270, scale: 1 });
    expect((g[0].y + g[4].y) / 2).toBe(middle); // both rows centred together
  });

  it('shrinks the slots, and the gaps between them, so any number of badges stays inside the area', () => {
    for (const n of [8, 9, 12, 20, 40]) {
      const g = badgeGrid(n, area, slot);
      expect(g).toHaveLength(n);
      expect(g[1].x - g[0].x, `${n}: gap shrinks with the slots`).toBeCloseTo(slot.gapX * g[0].scale);
      for (const p of g) {
        expect(p.scale, `${n}`).toBeLessThanOrEqual(1);
        expect(p.x - (slot.w / 2) * p.scale, `${n}`).toBeGreaterThanOrEqual(area.left - 1e-9);
        expect(p.x + (slot.w / 2) * p.scale, `${n}`).toBeLessThanOrEqual(area.right + 1e-9);
        expect(p.y - (slot.h / 2) * p.scale, `${n}`).toBeGreaterThanOrEqual(area.top - 1e-9);
        expect(p.y + (slot.h / 2) * p.scale, `${n}`).toBeLessThanOrEqual(area.bottom + 1e-9);
      }
    }
    expect(badgeGrid(8, area, slot)[0].scale).toBe(1);
    expect(badgeGrid(9, area, slot)[0].scale).toBeLessThan(1);
  });

  it('shrinks a row that is too wide for a narrow area', () => {
    const narrow = { ...area, left: 212, right: 812 }; // 600 wide: a row of 4 needs 884
    const g = badgeGrid(4, narrow, slot);
    expect(g[0].scale).toBeCloseTo(600 / 884);
    expect(g[0].x - (slot.w / 2) * g[0].scale).toBeCloseTo(narrow.left);
    expect(g[3].x + (slot.w / 2) * g[3].scale).toBeCloseTo(narrow.right);
  });

  it('sizes a short row by its own width, not a full row of 4', () => {
    const narrow = { ...area, left: 312, right: 712 }; // 400 wide: 2 slots need 428, 1 slot fits
    expect(badgeGrid(2, narrow, slot)[0].scale).toBeCloseTo(400 / 428);
    expect(badgeGrid(1, narrow, slot)[0].scale).toBe(1);
  });

  it('has no slots when there are no badges', () => {
    expect(badgeGrid(0, area, slot)).toEqual([]);
  });
});

describe('fitInside (shrinks a badge name to fit its box both ways)', () => {
  const box = { w: 180, h: 64 };
  it('leaves something that fits alone', () => {
    expect(fitInside({ w: 120, h: 30 }, box)).toBe(1);
  });
  it('shrinks by whichever side is too big, or the one too big by more', () => {
    expect(fitInside({ w: 360, h: 30 }, box)).toBe(0.5); // one long word: too wide
    expect(fitInside({ w: 150, h: 128 }, box)).toBe(0.5); // many lines: too tall
    expect(fitInside({ w: 270, h: 128 }, box)).toBe(0.5); // both: the tighter one wins
    expect(fitInside({ w: 360, h: 96 }, box)).toBe(0.5);
  });
});
