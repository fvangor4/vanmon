import { describe, expect, it } from 'vitest';
import { badgeSlotView, bookBigView, bookEntries, bookProgress, fitScale, pageCount, pageOf } from './menus';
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
