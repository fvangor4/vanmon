import { describe, expect, it } from 'vitest';
import { GAME_WIDTH } from '../config';
import { STARTER_CONFIRM, STARTER_RING, STARTER_TOP_ROW, pickStarters, starterLayout, titleRow } from './starters';
import { CREATURE_TYPES, validateCreatureData } from './creatures';
import shipped from '../../public/data/creatures.json';

// There is one starter per type at most, so the screens are checked for every count up to the number
// of types. A new type makes these tests try one more card, on purpose.
const COUNTS = CREATURE_TYPES.map((_, i) => i + 1);
/** The smallest tap size Apple asks for on an iPad, in points. */
const SMALLEST_TAP = 44;

describe('pickStarters', () => {
  it('offers the first fire, water and leaf creature, in that order', () => {
    const data = validateCreatureData(shipped);
    const sp = (id: string, type: string) => ({ ...data.species[0], id, type: type as 'fire' });
    const mixed = { ...data, species: [sp('w1', 'water'), sp('l1', 'leaf'), sp('f1', 'fire'), sp('f2', 'fire'), sp('w2', 'water')] };
    expect(pickStarters(mixed).map((s) => s.id)).toEqual(['f1', 'w1', 'l1']);
  });

  it('offers the first creature of a newer type after the first three, electric before rock and wind', () => {
    const data = validateCreatureData(shipped);
    const sp = (id: string, type: string) => ({ ...data.species[0], id, type: type as 'fire' });
    const mixed = { ...data, species: [sp('w1', 'wind'), sp('r1', 'rock'), sp('e1', 'electric'), sp('e2', 'electric'), sp('f1', 'fire'), sp('l1', 'leaf'), sp('a1', 'water')] };
    expect(pickStarters(mixed).map((s) => s.id)).toEqual(['f1', 'a1', 'l1', 'e1', 'r1', 'w1']);
  });

  // Starters are the first of each type in creatures.json that is not prize-only or rare, so new
  // creatures must go at the end. Every type has its starter now, one each.
  it('keeps the shipped starters as Emberpup, Puddlefin, Sproutle, Zappit, Rock Man and Blastwing', () => {
    expect(pickStarters(validateCreatureData(shipped)).map((s) => s.id)).toEqual(['emberpup', 'puddlefin', 'sproutle', 'zappit', 'rock-man', 'blastwing']);
  });

  it('never offers a prize-only (wild: false) creature', () => {
    const data = validateCreatureData(shipped);
    const sp = (id: string, wild?: boolean) => ({ ...data.species[0], id, type: 'fire' as const, wild });
    const prizeFirst = { ...data, species: [sp('prize', false), sp('f1'), sp('f2', true)] };
    expect(pickStarters(prizeFirst).map((s) => s.id)).toEqual(['f1']);
  });

  // A rare creature (a shiny) is a lucky find in the grass, never a buddy to start with.
  it('never offers a rare creature: the next one of its type that is not rare is offered instead', () => {
    const data = validateCreatureData(shipped);
    const sp = (id: string, type: string, rare?: boolean) => ({ ...data.species[0], id, type: type as 'fire', rare });
    const rareFirst = { ...data, species: [sp('shiny-f', 'fire', true), sp('f1', 'fire'), sp('w1', 'water', false), sp('shiny-w', 'water', true)] };
    expect(pickStarters(rareFirst).map((s) => s.id)).toEqual(['f1', 'w1']);
  });

  it('leaves out a type whose only creatures are rare', () => {
    const data = validateCreatureData(shipped);
    const sp = (id: string, type: string, rare?: boolean) => ({ ...data.species[0], id, type: type as 'fire', rare });
    const onlyRareRock = { ...data, species: [sp('f1', 'fire'), sp('shiny-r1', 'rock', true), sp('shiny-r2', 'rock', true)] };
    expect(pickStarters(onlyRareRock).map((s) => s.id)).toEqual(['f1']);
  });

  it('skips a type with no creatures', () => {
    const data = validateCreatureData(shipped);
    const noWater = { ...data, species: data.species.filter((s) => s.type !== 'water') };
    // No water creature: that type is left out, and the others keep their order.
    expect(pickStarters(noWater).map((s) => s.type)).toEqual(['fire', 'leaf', 'electric', 'rock', 'wind']);
  });
});

describe('starterLayout (the cards on the "Pick your buddy!" screen)', () => {
  // One row, as the screen has always had it: every card 170 from the top and 340 tall.
  const oneRow = (count: number) => ({ tops: Array(count).fill(170), cardHeight: 340, imageOffset: 150, nameOffset: 300, bounce: 30 });

  it("keeps today's big cards for up to three starters", () => {
    expect(starterLayout(3)).toEqual({ xs: [192, 512, 832], cardWidth: 280, imageSize: 230, fontSize: 36, ...oneRow(3) });
    expect(starterLayout(2)).toEqual({ xs: [352, 672], cardWidth: 280, imageSize: 230, fontSize: 36, ...oneRow(2) });
    expect(starterLayout(1)).toEqual({ xs: [512], cardWidth: 280, imageSize: 230, fontSize: 36, ...oneRow(1) });
  });

  it('fits four cards across the screen, a little smaller', () => {
    expect(starterLayout(4)).toEqual({ xs: [146, 390, 634, 878], cardWidth: 216, imageSize: 186, fontSize: 30, ...oneRow(4) });
  });

  it('puts five or six cards in two rows: three on top, the rest centred below', () => {
    const six = starterLayout(6);
    expect(six.xs).toEqual([192, 512, 832, 192, 512, 832]);
    expect(six.tops.slice(0, 3)).toEqual([six.tops[0], six.tops[0], six.tops[0]]);
    expect(six.tops.slice(3)).toEqual([six.tops[3], six.tops[3], six.tops[3]]);
    expect(six.tops[3]).toBeGreaterThan(six.tops[0]);

    const five = starterLayout(5);
    expect(five.xs).toEqual([192, 512, 832, 352, 672]);
    expect(five.tops).toEqual(six.tops.slice(0, 5));
    expect({ ...five, xs: 0, tops: 0 }).toEqual({ ...six, xs: 0, tops: 0 });
  });

  it('has no cards to place when there are no starters', () => {
    expect(starterLayout(0).xs).toEqual([]);
    expect(starterLayout(0).tops).toEqual([]);
  });

  it.each(COUNTS)('keeps %i cards on the screen, apart from each other, and clear of the buttons above and below', (count) => {
    const l = starterLayout(count);
    expect(l.xs).toHaveLength(count);
    expect(l.tops).toHaveLength(count);
    // The gold ring around the chosen card reaches a little outside it.
    const ring = STARTER_RING.gap + STARTER_RING.line / 2;
    const rects = l.xs.map((x, i) => ({ left: x - l.cardWidth / 2, right: x + l.cardWidth / 2, top: l.tops[i], bottom: l.tops[i] + l.cardHeight }));
    for (const r of rects) {
      expect(r.left).toBeGreaterThanOrEqual(24);
      expect(r.right).toBeLessThanOrEqual(GAME_WIDTH - 24);
      // Not even touching: the top buttons reach down as far as their shadow.
      expect(r.top - ring).toBeGreaterThan(STARTER_TOP_ROW.y + STARTER_TOP_ROW.height / 2 + STARTER_TOP_ROW.shadow);
      expect(r.bottom + ring).toBeLessThan(STARTER_CONFIRM.y - STARTER_CONFIRM.height / 2);
    }
    for (let a = 0; a < count; a++) {
      for (let b = a + 1; b < count; b++) {
        const apartAcross = rects[b].left - rects[a].right >= 24 || rects[a].left - rects[b].right >= 24;
        // One card's ring must not touch the card below or above it.
        const apartDown = rects[b].top - rects[a].bottom >= ring || rects[a].top - rects[b].bottom >= ring;
        expect(apartAcross || apartDown, `cards ${a} and ${b}`).toBe(true);
      }
    }
  });

  it.each(COUNTS)('keeps the picture and the name of %i cards inside the card, the picture even at the top of its hop', (count) => {
    const l = starterLayout(count);
    expect(l.imageSize).toBeGreaterThan(0);
    expect(l.imageSize).toBeLessThan(l.cardWidth);
    expect(l.bounce).toBeGreaterThan(0);
    expect(l.imageOffset - l.imageSize / 2 - l.bounce).toBeGreaterThanOrEqual(0);
    expect(l.nameOffset - l.fontSize / 2).toBeGreaterThanOrEqual(l.imageOffset + l.imageSize / 2);
    expect(l.nameOffset + l.fontSize / 2).toBeLessThanOrEqual(l.cardHeight);
  });

  // The picture is what a kid taps. Three times the smallest tap size leaves room for a small finger,
  // and for the game being drawn a little smaller than one pixel per point (Safari with its toolbars).
  it('gives the starters the game ships a picture big enough for a small finger', () => {
    const count = pickStarters(validateCreatureData(shipped)).length;
    expect(starterLayout(count).imageSize).toBeGreaterThanOrEqual(3 * SMALLEST_TAP);
  });
});

describe('titleRow (the buddies bobbing on the title screen)', () => {
  it("keeps today's big pictures, 260 apart, for up to four buddies", () => {
    expect(titleRow(4)).toEqual({ xs: [122, 382, 642, 902], size: 190 });
    expect(titleRow(3)).toEqual({ xs: [252, 512, 772], size: 190 });
    expect(titleRow(1)).toEqual({ xs: [512], size: 190 });
  });

  it('makes five or six pictures smaller and closer', () => {
    const gap = (count: number) => titleRow(count).xs[1] - titleRow(count).xs[0];
    expect(titleRow(5).size).toBeLessThan(190);
    expect(titleRow(6).size).toBeLessThan(titleRow(5).size);
    expect(gap(5)).toBeLessThan(260);
    expect(gap(6)).toBeLessThan(gap(5));
  });

  // The title pictures are not tapped, so this is about looks: at about two thirds of the usual 190 the
  // buddies are still easy to tell apart. If one more type trips this, the row needs a new design
  // (a second row, say), not a smaller number here.
  it.each(COUNTS)('keeps %i pictures big enough to tell the buddies apart', (count) => {
    const SMALLEST_TITLE_PICTURE = 130;
    expect(titleRow(count).size).toBeGreaterThanOrEqual(SMALLEST_TITLE_PICTURE);
  });

  it.each(COUNTS)('keeps %i pictures on the screen, in one centred row, without touching', (count) => {
    const { xs, size } = titleRow(count);
    expect(xs).toHaveLength(count);
    expect(xs[0] - size / 2).toBeGreaterThanOrEqual(24);
    expect(xs[count - 1] + size / 2).toBeLessThanOrEqual(GAME_WIDTH - 24);
    expect(xs[0] + xs[count - 1]).toBe(GAME_WIDTH);
    for (let i = 1; i < count; i++) expect(xs[i] - xs[i - 1] - size).toBeGreaterThanOrEqual(16);
  });

  it('has no pictures to place when there are no buddies', () => {
    expect(titleRow(0).xs).toEqual([]);
  });
});
