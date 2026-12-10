import { describe, expect, it } from 'vitest';
import shipped from '../../public/data/creatures.json';
import { AREAS, MAPS } from '../data/maps';
import { validateCreatureData, type SpeciesDef } from './creatures';
import type { MapDef } from './map';
import { TRAINERS, type TrainerDef } from './trainers';
import { speciesForArea } from './encounters';
import { PLACE_ICON, PRIZE_ICON, RARE_ICON, whereFound, whereIcons, whereText, type Place, type World } from './whereFound';

const sp = (id: string, extra: Partial<SpeciesDef> = {}): SpeciesDef => ({
  id, name: id, type: 'fire', image: `${id}.svg`, baseStats: { hp: 50, attack: 50, defense: 50 }, moves: ['bump', 'spark'], ...extra,
});
const map = (id: string, name: string, icon: string | undefined, extra: Partial<MapDef> = {}): MapDef => ({
  id, name, icon, rows: ['.'], warps: [], ...extra,
});
const kid: TrainerDef = {
  id: 'gold-kid',
  name: 'The Gold Kid',
  image: 'gold-kid.svg',
  team: [{ species: 'battle-mon', level: 6 }],
  greeting: 'Hi!',
  rematchGreeting: 'Hi again!',
  prize: { species: 'prize-mon', level: 6 },
};
const grass = { chance: 0.15, minLevel: 2, maxLevel: 4 };

/** A small world: a town with nobody wild in it, then three places with tall grass. */
const world: World = {
  maps: {
    town: map('town', 'Home Town', '🏠', { npcs: [{ id: 'gold-kid', x: 0, y: 0 }] }),
    route: map('route', 'Grassy Route', '🌾'),
    pond: map('pond', 'Sparkle Pond', '🌊'),
    valley: map('valley', 'Alien Valley', '👽'),
  },
  // Listed out of map order on purpose: the Book follows the maps, not this list.
  areas: { valley: grass, pond: grass, route: grass },
  npcs: { 'gold-kid': kid },
};

describe('the Book\'s own little pictures', () => {
  it('are the pin, the trophy and the sparkle', () => {
    expect([PLACE_ICON, PRIZE_ICON, RARE_ICON]).toEqual(['📍', '🏆', '✨']);
  });
});

describe('whereFound', () => {
  it('names the one place a creature lives, with its picture', () => {
    expect(whereFound(sp('ponder', { areas: ['pond'] }), world)).toEqual({
      places: [{ id: 'pond', name: 'Sparkle Pond', icon: '🌊' }],
      rare: false,
    });
  });

  it('lists two places in map order, whatever order the creature lists them in', () => {
    const found = whereFound(sp('wanderer', { areas: ['pond', 'route'] }), world);
    expect(found.places.map((p) => p.name)).toEqual(['Grassy Route', 'Sparkle Pond']);
  });

  it('a creature with no areas lives in every place with tall grass, and never in town', () => {
    const found = whereFound(sp('everywhere'), world);
    expect(found.places.map((p) => p.id)).toEqual(['route', 'pond', 'valley']);
  });

  it('a prize creature lives nowhere, and says who gives it and where they stand', () => {
    expect(whereFound(sp('prize-mon', { wild: false }), world)).toEqual({
      places: [],
      prize: { giver: 'The Gold Kid', place: { id: 'town', name: 'Home Town', icon: '🏠' } },
      rare: false,
    });
  });

  it("a creature a trainer only battles with is not a prize (it's the prize that counts)", () => {
    expect(whereFound(sp('battle-mon', { wild: false }), world).prize).toBeUndefined();
  });

  it('a prize creature whose giver is on no map still names the giver', () => {
    const nowhere: World = { ...world, maps: { ...world.maps, town: map('town', 'Home Town', '🏠') } };
    expect(whereFound(sp('prize-mon', { wild: false }), nowhere).prize).toEqual({ giver: 'The Gold Kid' });
  });

  it('marks a rare creature as rare, and keeps its place', () => {
    const found = whereFound(sp('shiny', { areas: ['route'], rare: true }), world);
    expect(found.rare).toBe(true);
    expect(found.places.map((p) => p.id)).toEqual(['route']);
  });

  it('a place with no picture of its own (none, or only spaces) gets the plain pin', () => {
    for (const icon of [undefined, '', '  ']) {
      const plain: World = { ...world, maps: { ...world.maps, pond: map('pond', 'Sparkle Pond', icon) } };
      expect(whereFound(sp('ponder', { areas: ['pond'] }), plain).places[0].icon, JSON.stringify(icon)).toBe(PLACE_ICON);
    }
  });
});

describe('the shipped game', () => {
  const data = validateCreatureData(shipped);
  const shippedWorld: World = { maps: MAPS, areas: AREAS, npcs: TRAINERS };

  it('every creature in the Book has somewhere to be found: a place, or someone who gives it', () => {
    for (const species of data.species) {
      const found = whereFound(species, shippedWorld);
      const fix =
        species.wild === false
          ? `"${species.id}" is "wild": false, so someone has to give it: make it a trainer's prize in src/data/trainers.json`
          : `"${species.id}" lives in no place with tall grass: check its "areas" against AREAS in src/data/maps.ts`;
      expect(found.places.length > 0 || found.prize !== undefined, fix).toBe(true);
      // A giver nobody can walk up to is no way to get the creature.
      if (found.prize) {
        expect(found.prize.place, `${found.prize.giver} gives "${species.id}" but stands on no map: add them to a map's npcs in src/data/maps.ts`).toBeDefined();
      }
    }
  });

  it('the Book and the tall grass agree: each place lists exactly the creatures you can meet there', () => {
    for (const id of Object.keys(AREAS)) {
      const inBook = data.species.filter((s) => whereFound(s, shippedWorld).places.some((p) => p.id === id));
      expect(inBook.map((s) => s.id), id).toEqual(speciesForArea(data, id).map((s) => s.id));
    }
  });

  it('lists places in the order you walk to them from home: Grassy Route, Sparkle Pond, Alien Valley', () => {
    // A made-up creature that lists its homes backwards, so only the order of the real maps can put them right.
    const backwards = sp('backwards', { areas: ['valley', 'pond', 'route'] });
    expect(whereFound(backwards, shippedWorld).places.map((p) => p.name)).toEqual([
      'Grassy Route',
      'Sparkle Pond',
      'Alien Valley',
    ]);
  });

  it('the Gold Kid, in Home Town, gives the prize creature', () => {
    expect(whereFound(data.species.find((s) => s.id === 'super-shadehog')!, shippedWorld)).toEqual({
      places: [],
      prize: { giver: 'The Gold Kid', place: { id: 'town', name: 'Home Town', icon: '🏠' } },
      rare: false,
    });
  });
});

describe('whereText (the line the Book writes and reads aloud)', () => {
  const route: Place = { id: 'route', name: 'Grassy Route', icon: '🌾' };
  const pond: Place = { id: 'pond', name: 'Sparkle Pond', icon: '🌊' };
  const valley: Place = { id: 'valley', name: 'Alien Valley', icon: '👽' };
  const town: Place = { id: 'town', name: 'Home Town', icon: '🏠' };
  const prize = { giver: 'The Gold Kid', place: town };

  it('says where it lives: one place, two, or three', () => {
    expect(whereText({ places: [pond], rare: false })).toBe('Lives at Sparkle Pond.');
    expect(whereText({ places: [route, pond], rare: false })).toBe('Lives at Grassy Route and Sparkle Pond.');
    expect(whereText({ places: [route, pond, valley], rare: false })).toBe(
      'Lives at Grassy Route, Sparkle Pond and Alien Valley.',
    );
  });

  it('says who gives a prize creature, and where they are', () => {
    expect(whereText({ places: [], prize, rare: false })).toBe('A prize from the Gold Kid in Home Town.');
    expect(whereText({ places: [], prize: { giver: 'The Gold Kid' }, rare: false })).toBe('A prize from the Gold Kid.');
    expect(whereText({ places: [], prize: { giver: 'Sunny', place: town }, rare: false })).toBe(
      'A prize from Sunny in Home Town.',
    );
  });

  it('says both for a creature that is wild and also a prize', () => {
    expect(whereText({ places: [pond], prize, rare: false })).toBe(
      'Lives at Sparkle Pond. A prize from the Gold Kid in Home Town.',
    );
  });

  it('adds the rare note to each of those', () => {
    expect(whereText({ places: [pond], rare: true })).toBe('Lives at Sparkle Pond. Rare!');
    expect(whereText({ places: [route, pond], rare: true })).toBe('Lives at Grassy Route and Sparkle Pond. Rare!');
    expect(whereText({ places: [route, pond, valley], rare: true })).toBe(
      'Lives at Grassy Route, Sparkle Pond and Alien Valley. Rare!',
    );
    expect(whereText({ places: [], prize, rare: true })).toBe('A prize from the Gold Kid in Home Town. Rare!');
  });

  it('says nothing at all for a creature with nowhere to be found', () => {
    expect(whereText({ places: [], rare: false })).toBe('');
    expect(whereText({ places: [], rare: true })).toBe('');
  });
});

describe('whereIcons (the little pictures on a Book tile)', () => {
  const route: Place = { id: 'route', name: 'Grassy Route', icon: '🌾' };
  const pond: Place = { id: 'pond', name: 'Sparkle Pond', icon: '🌊' };
  const prize = { giver: 'The Gold Kid', place: { id: 'town', name: 'Home Town', icon: '🏠' } };

  it('shows one picture per place, in order', () => {
    expect(whereIcons({ places: [route, pond], rare: false })).toEqual(['🌾', '🌊']);
  });

  it('shows a trophy for a prize creature, not the picture of where the giver stands', () => {
    expect(whereIcons({ places: [], prize, rare: false })).toEqual(['🏆']);
  });

  it('puts the sparkle for a rare creature last', () => {
    expect(whereIcons({ places: [pond], rare: true })).toEqual(['🌊', '✨']);
    expect(whereIcons({ places: [pond], prize, rare: true })).toEqual(['🌊', '🏆', '✨']);
  });

  it('shows nothing for a creature with nowhere to be found', () => {
    expect(whereIcons({ places: [], rare: true })).toEqual([]);
  });
});
