import { describe, expect, it } from 'vitest';
import { GAME_WIDTH } from '../config';
import { pickStarters, starterLayout } from './starters';
import { validateCreatureData } from './creatures';
import shipped from '../../public/data/creatures.json';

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
  // creatures must go at the end. Rock and wind have no starter yet (the rock creatures so far are
  // rare, and wind has none). The first rock creature that is not rare, or the first wind creature,
  // would join the starters: that needs this test and the starter screen changed, on purpose.
  it('keeps the shipped starters as Emberpup, Puddlefin, Sproutle and Zappit', () => {
    expect(pickStarters(validateCreatureData(shipped)).map((s) => s.id)).toEqual(['emberpup', 'puddlefin', 'sproutle', 'zappit']);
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
    // No water creature, only rare ones for rock, and none yet for wind: those types are left out.
    expect(pickStarters(noWater).map((s) => s.type)).toEqual(['fire', 'leaf', 'electric']);
  });
});

describe('starterLayout (the cards on the "Pick your buddy!" screen)', () => {
  it("keeps today's big cards for up to three starters", () => {
    expect(starterLayout(3)).toEqual({ xs: [192, 512, 832], cardWidth: 280, imageSize: 230, fontSize: 36 });
    expect(starterLayout(2)).toEqual({ xs: [352, 672], cardWidth: 280, imageSize: 230, fontSize: 36 });
    expect(starterLayout(1)).toEqual({ xs: [512], cardWidth: 280, imageSize: 230, fontSize: 36 });
  });

  it('fits four cards across the screen, a little smaller', () => {
    expect(starterLayout(4)).toEqual({ xs: [146, 390, 634, 878], cardWidth: 216, imageSize: 186, fontSize: 30 });
  });

  it('shrinks the cards and names again for five or six', () => {
    expect(starterLayout(5)).toEqual({ xs: [122, 317, 512, 707, 902], cardWidth: 167, imageSize: 137, fontSize: 24 });
    expect(starterLayout(6)).toEqual({ xs: [107, 269, 431, 593, 755, 917], cardWidth: 134, imageSize: 104, fontSize: 24 });
  });

  it('has no cards to place when there are no starters', () => {
    expect(starterLayout(0).xs).toEqual([]);
  });

  it.each([1, 2, 3, 4, 5, 6])('keeps %i cards on the screen, apart from each other, with the picture inside its card', (count) => {
    const l = starterLayout(count);
    expect(l.xs).toHaveLength(count);
    expect(l.xs[0] - l.cardWidth / 2).toBeGreaterThanOrEqual(24);
    expect(l.xs[count - 1] + l.cardWidth / 2).toBeLessThanOrEqual(GAME_WIDTH - 24);
    for (let i = 1; i < count; i++) expect(l.xs[i] - l.xs[i - 1] - l.cardWidth).toBeGreaterThanOrEqual(24);
    expect(l.imageSize).toBeLessThan(l.cardWidth);
    expect(l.imageSize).toBeGreaterThan(0);
  });

  // A fifth starter (the first wind creature, or the first rock one that is not rare) would make the cards too small: time for a second row.
  it('gives the starters the game ships a picture big enough for a small finger', () => {
    const count = pickStarters(validateCreatureData(shipped)).length;
    expect(starterLayout(count).imageSize).toBeGreaterThanOrEqual(170);
  });
});
