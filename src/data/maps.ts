// The world: home town, a grassy route, a pond, Alien Valley south of the pond,
// and the Splash Gym at the bottom of the valley.
// Legend: . path  , grass  " tall grass (wild creatures!)  F flowers  D door
//         T tree  ~ water  # house  = fence  _ floor  W wall (indoors)

import type { AreaEncounters } from '../logic/encounters';
import type { MapDef, Point } from '../logic/map';

export const MAPS: Record<string, MapDef> = {
  town: {
    id: 'town',
    name: 'Home Town',
    icon: '🏠',
    home: { x: 7, y: 4 },
    rows: [
    'TTTTTTTTT..TTTTTTTTT',
    'T..................T',
    'T.F..####....F..,,.T',
    'T....####.......,,.T',
    'T....##D#..........T',
    'T.......,,,....F...T',
    'T..F....,,,........T',
    'T..................T',
    'T.====......FF.....T',
    'T.......~~~~.......T',
    'T..F....~~~~...F...T',
    'T.......~~~~.......T',
    'T.F..........,,,,..T',
    'T........F.........T',
    'TTTTTTTTTTTTTTTTTTTT',
    ],
    warps: [
      { x: 9, y: 0, to: 'route', toX: 11, toY: 16 },
      { x: 10, y: 0, to: 'route', toX: 12, toY: 16 },
    ],
    // Just right of home, off the path north to the route.
    npcs: [{ id: 'gold-kid', x: 12, y: 4 }],
  },
  route: {
    id: 'route',
    name: 'Grassy Route',
    icon: '🌾',
    rows: [
    'TTTTTTTTTTTTTTTTTTTTTTTT',
    'T......""""""........TTT',
    'T.....""""""""......TTTT',
    'T.....""""""""...TT....T',
    'T......""""""....TT....T',
    'T......................T',
    'T..TT.......""""""".....',
    'T..TT......"""""""""....',
    'T.........."""""""""....',
    'T...F.......""""""".....',
    'T......................T',
    'T.""""".........F......T',
    'T"""""""......TT.......T',
    'T""""""".....TT..""""..T',
    'T."""""........."""""".T',
    'T................""""..T',
    'T......................T',
    'TTTTTTTTTTT..TTTTTTTTTTT',
    ],
    warps: [
      { x: 11, y: 17, to: 'town', toX: 9, toY: 1 },
      { x: 12, y: 17, to: 'town', toX: 10, toY: 1 },
      { x: 23, y: 7, to: 'pond', toX: 1, toY: 7 },
      { x: 23, y: 8, to: 'pond', toX: 1, toY: 8 },
    ],
  },
  pond: {
    id: 'pond',
    name: 'Sparkle Pond',
    icon: '🌊',
    rows: [
    'TTTTTTTTTTTTTTTTTTTT',
    'T..""""......""""..T',
    'T.""""""...."""""".T',
    'T.""~~~~~~~~~~~~"".T',
    'T..~~~~~~~~~~~~~~..T',
    'T..~~~~~~~~~~~~~~..T',
    'T...~~~~~~~~~~~~...T',
    '.........~~~~~.....T',
    '..........~~~......T',
    'T..""".............T',
    'T.""""""....""""...T',
    'T."""""....."""""".T',
    'T..""".....""""....T',
    'T....F.........F...T',
    'TTTTTTTTT..TTTTTTTTT',
    ],
    warps: [
      { x: 0, y: 7, to: 'route', toX: 22, toY: 7 },
      { x: 0, y: 8, to: 'route', toX: 22, toY: 8 },
      { x: 9, y: 14, to: 'valley', toX: 9, toY: 1 },
      { x: 10, y: 14, to: 'valley', toX: 10, toY: 1 },
    ],
  },
  valley: {
    id: 'valley',
    name: 'Alien Valley',
    icon: '👽',
    rows: [
    'TTTTTTTTT..TTTTTTTTT',
    'T..................T',
    'T."""""......""""".T',
    'T..""""..TT..""""..T',
    'T..................T',
    'T.TT....F....F..TT.T',
    'T...""""""""""""...T',
    'T..""""""""""""""..T',
    'T...""""""""""""...T',
    'T..................T',
    'T.F..TT..~~~~..####T',
    'T""""....~~~~..####T',
    'T""""".........#D##T',
    'T..................T',
    'TTTTTTTTTTTTTTTTTTTT',
    ],
    warps: [
      { x: 9, y: 0, to: 'pond', toX: 9, toY: 13 },
      { x: 10, y: 0, to: 'pond', toX: 10, toY: 13 },
      { x: 16, y: 12, to: 'gym', toX: 7, toY: 10 }, // the gym's door
    ],
    // Across the gym's roof. The icon is the Splash Badge's.
    signs: [{ x: 15, y: 10, width: 4, type: 'water', icon: '💧', word: 'GYM' }],
  },
  gym: {
    id: 'gym',
    name: 'Splash Gym',
    icon: '🏊',
    // _ floor  W wall  ~ pool. Splash Kid stands in the only gap in the middle
    // wall; once beaten they step up and aside, and the way to Leader Marina opens.
    rows: [
      'WWWWWWWWWWWWWWWW',
      'W______________W',
      'W_~~________~~_W',
      'W_~~________~~_W',
      'W______________W',
      'WWWWWWW_WWWWWWWW',
      'W______________W',
      'W_~~________~~_W',
      'W______________W',
      'W______________W',
      'W______________W',
      'WWWWWWW__WWWWWWW',
    ],
    warps: [
      { x: 7, y: 11, to: 'valley', toX: 16, toY: 13 },
      { x: 8, y: 11, to: 'valley', toX: 16, toY: 13 },
    ],
    npcs: [
      { id: 'splash-kid', x: 7, y: 5, beatenAt: { x: 6, y: 4 } },
      { id: 'leader-marina', x: 7, y: 2 },
    ],
  },
};

/** Where a new game begins: just outside the home door. */
export const START: Point & { map: string } = { map: 'town', x: 7, y: 5 };

/** Wild creatures in each map's tall grass. Which species live where is in creatures.json ("areas"). */
export const AREAS: Record<string, AreaEncounters> = {
  route: { chance: 0.15, minLevel: 2, maxLevel: 4 },
  pond: { chance: 0.15, minLevel: 3, maxLevel: 5 },
  valley: { chance: 0.15, minLevel: 4, maxLevel: 6 },
};
