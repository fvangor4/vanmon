import { describe, expect, it } from 'vitest';
import { findPath, isBeside, parseMap, placeNpcs, type GameMap, type MapDef, type Point } from './map';
import { AREAS, MAPS, START } from '../data/maps';
import { TYPE_ICON } from './battleText';
import { PLACE_ICON, PRIZE_ICON, RARE_ICON } from './whereFound';
import { talkTo, TRAINERS } from './trainers';
import { GAME_HEIGHT, GAME_WIDTH, TILE } from '../config';

function def(rows: string[], extra: Partial<MapDef> = {}): MapDef {
  return { id: 'test', name: 'Test', rows, warps: [], ...extra };
}

describe('parseMap', () => {
  it('knows which tiles you can walk on', () => {
    const m = parseMap(def(['.T~', '"#,', 'DF=']));
    expect(m.width).toBe(3);
    expect(m.height).toBe(3);
    expect(m.isWalkable(0, 0)).toBe(true); // path
    expect(m.isWalkable(1, 0)).toBe(false); // tree
    expect(m.isWalkable(2, 0)).toBe(false); // water
    expect(m.isWalkable(0, 1)).toBe(true); // tall grass
    expect(m.isWalkable(1, 1)).toBe(false); // house
    expect(m.isWalkable(2, 1)).toBe(true); // short grass
    expect(m.isWalkable(0, 2)).toBe(true); // door
    expect(m.isWalkable(1, 2)).toBe(true); // flowers
    expect(m.isWalkable(2, 2)).toBe(false); // fence
    expect(m.isWalkable(-1, 0)).toBe(false);
    expect(m.isWalkable(3, 0)).toBe(false);
    expect(m.tileAt(0, 1)).toBe('tallGrass');
  });

  it('has indoor tiles: a floor you walk on (_) and a wall you cannot (W)', () => {
    const m = parseMap(def(['_W']));
    expect(m.tileAt(0, 0)).toBe('floor');
    expect(m.tileAt(1, 0)).toBe('wall');
    expect(m.isWalkable(0, 0)).toBe(true);
    expect(m.isWalkable(1, 0)).toBe(false);
  });

  it('has a fire gym look too: ember floor (e), ember wall (E), and lava (L) nobody can walk on', () => {
    const m = parseMap(def(['eEL']));
    expect([0, 1, 2].map((x) => m.tileAt(x, 0))).toEqual(['emberFloor', 'emberWall', 'lava']);
    expect([0, 1, 2].map((x) => m.isWalkable(x, 0))).toEqual([true, false, false]);
  });

  it('rejects an empty map', () => {
    expect(() => parseMap(def([]))).toThrow(/no tiles/);
    expect(() => parseMap(def(['']))).toThrow(/no tiles/);
  });

  it('rejects ragged rows, unknown tiles, and warps on blocked tiles', () => {
    expect(() => parseMap(def(['...', '..']))).toThrow(/row 2/);
    expect(() => parseMap(def(['.?.']))).toThrow(/"\?"/);
    expect(() =>
      parseMap(def(['.T'], { warps: [{ x: 1, y: 0, to: 'x', toX: 0, toY: 0 }] })),
    ).toThrow(/warp/);
  });

  it('finds warps by position', () => {
    const m = parseMap(def(['..'], { warps: [{ x: 1, y: 0, to: 'route', toX: 3, toY: 4 }] }));
    expect(m.warpAt(1, 0)).toEqual({ x: 1, y: 0, to: 'route', toX: 3, toY: 4 });
    expect(m.warpAt(0, 0)).toBeUndefined();
  });
});

describe('signs on a building', () => {
  const rows = ['####.', '#D##.'];
  const sign = { x: 1, y: 0, width: 2, type: 'water', icon: '💧', word: 'GYM' } as const;

  it('accepts a sign that is wholly on a building, right up to its edge', () => {
    expect(() => parseMap(def(rows, { signs: [sign] }))).not.toThrow();
    expect(() => parseMap(def(rows, { signs: [{ ...sign, x: 2 }] }))).not.toThrow();
  });

  it('rejects a sign that hangs off the building, covers a door, or is off the map', () => {
    for (const at of [{ x: 3, y: 0 }, { x: 0, y: 1 }, { x: 4, y: 0 }, { x: 1, y: -1 }]) {
      expect(() => parseMap(def(rows, { signs: [{ ...sign, ...at }] })), JSON.stringify(at)).toThrow(/sign "GYM".*not on a building/);
    }
  });

  it('rejects a width that is not a whole number of tiles', () => {
    for (const width of [0, -1, 1.5, NaN]) {
      expect(() => parseMap(def(rows, { signs: [{ ...sign, width }] })), String(width)).toThrow(/sign "GYM".*width/);
    }
  });
});

describe('NPCs on a map', () => {
  it('stand on a tile nobody can walk onto, and can be found by position', () => {
    const m = parseMap(def(['...', '...'], { npcs: [{ id: 'gold-kid', x: 1, y: 0 }] }));
    expect(m.isWalkable(1, 0)).toBe(false);
    expect(m.isWalkable(0, 0)).toBe(true);
    expect(m.npcAt(1, 0)?.id).toBe('gold-kid');
    expect(m.npcAt(0, 0)).toBeUndefined();
  });

  it('knows when you are right beside someone (one step, not diagonal)', () => {
    const npc = { x: 1, y: 1 };
    for (const p of [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: 2, y: 1 }, { x: 1, y: 2 }]) expect(isBeside(p, npc), JSON.stringify(p)).toBe(true);
    for (const p of [{ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 1, y: 1 }, { x: 1, y: 3 }]) expect(isBeside(p, npc), JSON.stringify(p)).toBe(false);
  });

  it('tapping an NPC walks you to the spot right next to it', () => {
    const m = parseMap(def(['.....'], { npcs: [{ id: 'gold-kid', x: 3, y: 0 }] }));
    expect(findPath(m, { x: 0, y: 0 }, { x: 3, y: 0 }).at(-1)).toEqual({ x: 2, y: 0 });
  });

  it('rejects an NPC on a blocked tile, a warp, the home door, or another NPC', () => {
    const warps = [{ x: 0, y: 0, to: 'town', toX: 1, toY: 1 }];
    expect(() => parseMap(def(['.T'], { npcs: [{ id: 'a', x: 1, y: 0 }] }))).toThrow(/NPC "a".*walkable/);
    expect(() => parseMap(def(['..'], { warps, npcs: [{ id: 'a', x: 0, y: 0 }] }))).toThrow(/NPC "a".*exit/);
    expect(() => parseMap(def(['D.'], { home: { x: 0, y: 0 }, npcs: [{ id: 'a', x: 0, y: 0 }] }))).toThrow(/NPC "a".*door/);
    expect(() => parseMap(def(['..'], { npcs: [{ id: 'a', x: 1, y: 0 }, { id: 'b', x: 1, y: 0 }] }))).toThrow(/NPC "b".*another NPC/);
  });
});

describe('a trainer who steps aside once beaten (beatenAt)', () => {
  // A wall with one gap at (1, 1). The helper stands in the gap and, once beaten,
  // steps up and to the side, to (0, 0). The boss waits below at (2, 2).
  const corridor = () =>
    def(['...', 'T.T', '...'], { npcs: [{ id: 'helper', x: 1, y: 1, beatenAt: { x: 0, y: 0 } }, { id: 'boss', x: 2, y: 2 }] });
  const helperSpot = { id: 'helper', x: 1, y: 1, beatenAt: { x: 0, y: 0 } };

  it('stands in the gap until beaten, then steps aside and opens the way', () => {
    expect(placeNpcs(corridor(), []).npcs).toEqual([helperSpot, { id: 'boss', x: 2, y: 2 }]);
    expect(placeNpcs(corridor(), ['helper']).npcs).toEqual([{ id: 'helper', x: 0, y: 0 }, { id: 'boss', x: 2, y: 2 }]);
    const before = parseMap(placeNpcs(corridor(), []));
    expect(findPath(before, { x: 2, y: 0 }, { x: 0, y: 2 }).at(-1)).not.toEqual({ x: 0, y: 2 });
    const after = parseMap(placeNpcs(corridor(), ['helper', 'boss']));
    expect(after.npcAt(0, 0)?.id).toBe('helper');
    expect(findPath(after, { x: 2, y: 0 }, { x: 0, y: 2 }).at(-1)).toEqual({ x: 0, y: 2 });
    expect(after.npcAt(2, 2)?.id).toBe('boss'); // no beatenAt: stays put
  });

  it('keeps an unbeaten trainer\'s beatenAt, so the placed map still knows where they will go', () => {
    expect(placeNpcs(corridor(), ['boss']).npcs?.[0]).toEqual(helperSpot);
    expect(() => parseMap(placeNpcs(corridor(), ['helper']))).not.toThrow();
  });

  it('leaves the map it was given alone', () => {
    const d = corridor();
    placeNpcs(d, ['helper']);
    expect(d.npcs?.[0]).toEqual(helperSpot);
  });

  it('rejects a beatenAt off the map, on a blocked tile, a warp, the home door, or their own spot', () => {
    const at = (beatenAt: Point, extra: Partial<MapDef> = {}) =>
      () => parseMap(def(['TT.', '...', 'D..'], { npcs: [{ id: 'a', x: 1, y: 1, beatenAt }], ...extra }));
    expect(at({ x: -1, y: 0 })).toThrow(/NPC "a" steps aside to \(-1, 0\), which is not walkable/);
    expect(at({ x: 0, y: 0 })).toThrow(/NPC "a" steps aside to \(0, 0\), which is not walkable/);
    expect(at({ x: 2, y: 0 }, { warps: [{ x: 2, y: 0, to: 'x', toX: 0, toY: 0 }] })).toThrow(/NPC "a" steps aside to \(2, 0\), an exit/);
    expect(at({ x: 0, y: 2 }, { home: { x: 0, y: 2 } })).toThrow(/NPC "a" steps aside to \(0, 2\), the home door/);
    expect(at({ x: 1, y: 1 })).toThrow(/NPC "a" steps aside to \(1, 1\), where they already stand/);
    expect(at({ x: 2, y: 0 })).not.toThrow();
  });

  it('rejects a beatenAt right beside their spot (you might be standing there when you win)', () => {
    const at = (beatenAt: Point) => () => parseMap(def(['...', '...', '...'], { npcs: [{ id: 'a', x: 1, y: 1, beatenAt }] }));
    for (const p of [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: 2, y: 1 }, { x: 1, y: 2 }]) {
      expect(at(p), JSON.stringify(p)).toThrow(/NPC "a" steps aside to .*, right beside where they stand/);
    }
    for (const p of [{ x: 0, y: 0 }, { x: 2, y: 2 }]) expect(at(p), JSON.stringify(p)).not.toThrow();
  });

  it('rejects a beatenAt where another NPC stands or steps, whichever of them comes first', () => {
    const rows = ['...', '...', '...'];
    const a = { id: 'a', x: 1, y: 1, beatenAt: { x: 0, y: 0 } };
    const clash = /NPC "a" steps aside to \(0, 0\), where another NPC stands or steps/;
    expect(() => parseMap(def(rows, { npcs: [a, { id: 'b', x: 0, y: 0 }] }))).toThrow(clash);
    expect(() => parseMap(def(rows, { npcs: [{ id: 'b', x: 0, y: 0 }, a] }))).toThrow(clash);
    expect(() => parseMap(def(rows, { npcs: [{ id: 'b', x: 2, y: 2, beatenAt: { x: 0, y: 0 } }, a] }))).toThrow(
      /NPC "b" steps aside to \(0, 0\), where another NPC stands or steps/,
    );
  });
});

describe('findPath', () => {
  const open = parseMap(def(['.....', '.....', '.....']));

  it('returns the steps to the tapped tile (not including where you stand)', () => {
    const path = findPath(open, { x: 0, y: 0 }, { x: 2, y: 0 });
    expect(path).toEqual([{ x: 1, y: 0 }, { x: 2, y: 0 }]);
  });

  it('returns no steps when you tap where you stand', () => {
    expect(findPath(open, { x: 1, y: 1 }, { x: 1, y: 1 })).toEqual([]);
  });

  it('walks around obstacles using a shortest route with only up/down/left/right steps', () => {
    const m = parseMap(def(['.T.', '.T.', '...']));
    const path = findPath(m, { x: 0, y: 0 }, { x: 2, y: 0 });
    expect(path).toHaveLength(6);
    expect(path.at(-1)).toEqual({ x: 2, y: 0 });
    let prev = { x: 0, y: 0 };
    for (const step of path) {
      expect(Math.abs(step.x - prev.x) + Math.abs(step.y - prev.y)).toBe(1);
      expect(m.isWalkable(step.x, step.y)).toBe(true);
      prev = step;
    }
  });

  it('tapping a tree or water walks to the reachable spot closest to it', () => {
    // (5,3) is the only reachable tile right next to the tapped water at (4,3)
    const m = parseMap(def(['......', '.~~~~.', '.~~~~.', '.~~~~.', 'TTTTTT']));
    expect(findPath(m, { x: 0, y: 0 }, { x: 4, y: 3 }).at(-1)).toEqual({ x: 5, y: 3 });
  });

  it('never walks through or ends on a warp unless the warp itself was tapped', () => {
    const m = parseMap(def(['T..', '...', 'T..'], { warps: [{ x: 1, y: 0, to: 'x', toX: 0, toY: 0 }] }));
    // tapping the tree next to the warp stops beside it, not on it
    expect(findPath(m, { x: 2, y: 1 }, { x: 0, y: 0 })).not.toContainEqual({ x: 1, y: 0 });
    // a path that would be shortest through the warp detours around it
    const around = parseMap(def(['...', '...'], { warps: [{ x: 1, y: 0, to: 'x', toX: 0, toY: 0 }] }));
    expect(findPath(around, { x: 0, y: 0 }, { x: 2, y: 0 })).toEqual([
      { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 2, y: 0 },
    ]);
    // ...and with no way around, you stay put rather than step on it
    const blocked = parseMap(def(['...', 'T.T'], { warps: [{ x: 1, y: 0, to: 'x', toX: 0, toY: 0 }] }));
    expect(findPath(blocked, { x: 0, y: 0 }, { x: 2, y: 0 })).toEqual([]);
    // a tap just off the map beside an exit doesn't count as tapping the exit
    const edge = parseMap(def(['.T.', '...'], { warps: [{ x: 0, y: 0, to: 'x', toX: 0, toY: 0 }] }));
    expect(findPath(edge, { x: 0, y: 1 }, { x: -1, y: 0 })).not.toContainEqual({ x: 0, y: 0 });
    // tapping the warp walks onto it
    expect(findPath(m, { x: 2, y: 1 }, { x: 1, y: 0 }).at(-1)).toEqual({ x: 1, y: 0 });
  });

  it('refuses to start from a tile you could not be standing on', () => {
    const m = parseMap(def(['.T.']));
    expect(() => findPath(m, { x: 1, y: 0 }, { x: 0, y: 0 })).toThrow(/can't start/);
    expect(() => findPath(m, { x: -1, y: 0 }, { x: 0, y: 0 })).toThrow(/can't start/);
  });

  it('returns no steps when nothing closer is reachable', () => {
    const m = parseMap(def(['.T.']));
    expect(findPath(m, { x: 0, y: 0 }, { x: 2, y: 0 })).toEqual([]);
  });

  it('ignores taps outside the map by clamping to the edge', () => {
    expect(findPath(open, { x: 0, y: 0 }, { x: 99, y: 0 }).at(-1)).toEqual({ x: 4, y: 0 });
  });
});

/**
 * The map for every mix of beaten trainers who step aside (any one of them,
 * any two, ...), so no order of wins can wall anyone in.
 */
function layouts(d: MapDef): { when: string; beaten: string[]; def: MapDef }[] {
  const steppers = (d.npcs ?? []).filter((n) => n.beatenAt).map((n) => n.id);
  expect(steppers.length, `${d.id}: too many trainers step aside to try every mix`).toBeLessThanOrEqual(10);
  return Array.from({ length: 2 ** steppers.length }, (_, mask) => {
    const beaten = steppers.filter((_, i) => mask & (1 << i));
    return { when: beaten.length ? `beaten: ${beaten.join(', ')}` : 'nobody beaten', beaten, def: placeNpcs(d, beaten) };
  });
}

/** Every tile you can walk to from `from`. Like findPath, exits can be stepped onto but not walked through. */
function reachableFrom(m: GameMap, from: Point): Point[] {
  const seen = new Set([`${from.x},${from.y}`]);
  const queue = [from];
  for (let i = 0; i < queue.length; i++) {
    const { x, y } = queue[i];
    if (i > 0 && m.warpAt(x, y)) continue;
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const k = `${x + dx},${y + dy}`;
      if (m.isWalkable(x + dx, y + dy) && !seen.has(k)) {
        seen.add(k);
        queue.push({ x: x + dx, y: y + dy });
      }
    }
  }
  return queue;
}

/**
 * Every way a map could leave someone stuck, given where people come in
 * (`entries`: warp arrivals, START). Wins only ever add to who's beaten, so the
 * places you can be with some trainers beaten are: the entries, plus anywhere
 * you could already be with fewer beaten (where you stood to win, or where a
 * save left you) that isn't now under a trainer, plus anywhere you can walk
 * from those. Every such place must reach every exit.
 *
 * Limit: saves are checked against the map as it is now. Moving an existing
 * beatenAt, or redrawing rows, can strand an old save this can't see; give
 * stepping aside only to new trainers on new maps (see README).
 */
function strandingProblems(d: MapDef, entries: Point[]): string[] {
  const problems = new Set<string>();
  const all = layouts(d); // smaller beaten sets come before the sets that contain them
  const spotsOf = new Map<string, Map<string, Point>>();
  for (const now of all) {
    const m = parseMap(now.def);
    const seeds: Point[] = [];
    for (const e of entries) {
      if (!m.isWalkable(e.x, e.y)) problems.add(`${now.when}: you come in at (${e.x},${e.y}), but it is blocked`);
      else if (m.warpAt(e.x, e.y)) problems.add(`${now.when}: you come in at (${e.x},${e.y}), but it is an exit (you'd bounce away)`);
      else seeds.push(e);
    }
    for (const earlier of all) {
      if (earlier === now || !earlier.beaten.every((id) => now.beaten.includes(id))) continue;
      // Like save repair: a spot now under a trainer, or on an exit, goes to START instead.
      for (const p of spotsOf.get(earlier.when)!.values()) if (m.isWalkable(p.x, p.y) && !m.warpAt(p.x, p.y)) seeds.push(p);
    }
    const spots = new Map<string, Point>();
    for (const seed of seeds) {
      if (spots.has(`${seed.x},${seed.y}`)) continue;
      for (const p of reachableFrom(m, seed)) spots.set(`${p.x},${p.y}`, p);
    }
    spotsOf.set(now.when, spots);
    for (const t of spots.values()) {
      if (m.warpAt(t.x, t.y)) continue;
      for (const w of d.warps) {
        const end = findPath(m, t, w).at(-1) ?? t;
        if (end.x !== w.x || end.y !== w.y) problems.add(`${now.when}: stuck at (${t.x},${t.y}), can't reach the exit at (${w.x},${w.y})`);
      }
    }
  }
  return [...problems];
}

/** Where people come into a shipped map: every warp's arrival spot, and START. */
function entriesOf(d: MapDef): Point[] {
  const arrivals = Object.values(MAPS).flatMap((o) => o.warps.filter((w) => w.to === d.id).map((w) => ({ x: w.toX, y: w.toY })));
  return START.map === d.id ? [...arrivals, { x: START.x, y: START.y }] : arrivals;
}

describe('game maps', () => {
  it('all parse, and the start spot is walkable whoever has been beaten', () => {
    for (const d of Object.values(MAPS)) for (const { def: placed } of layouts(d)) parseMap(placed);
    for (const { when, def: placed } of layouts(MAPS[START.map])) {
      expect(parseMap(placed).isWalkable(START.x, START.y), when).toBe(true);
    }
  });

  it('each map is listed under its own id', () => {
    for (const [key, d] of Object.entries(MAPS)) expect(d.id).toBe(key);
  });

  it('nobody arrives standing on a warp (no ping-pong between maps)', () => {
    for (const d of Object.values(MAPS)) {
      for (const w of d.warps) {
        expect(MAPS[w.to], `${d.id} warp to ${w.to}`).toBeDefined();
        expect(parseMap(MAPS[w.to]).warpAt(w.toX, w.toY), `${d.id} → ${w.to}`).toBeUndefined();
      }
    }
  });

  it('every warp lands on a walkable tile of an existing map, and has a way back', () => {
    for (const d of Object.values(MAPS)) {
      for (const w of d.warps) {
        const target = MAPS[w.to];
        expect(target, `${d.id} warp to ${w.to}`).toBeDefined();
        for (const { when, def: t } of layouts(target)) {
          expect(parseMap(t).isWalkable(w.toX, w.toY), `${d.id} → ${w.to} (${w.toX},${w.toY}), ${when}`).toBe(true);
        }
        expect(target.warps.some((back) => back.to === d.id), `${w.to} has a warp back to ${d.id}`).toBe(true);
      }
    }
  });

  it('never leaves anyone stuck, whatever order the trainers are beaten in (no one gets stuck)', () => {
    for (const d of Object.values(MAPS)) {
      expect(entriesOf(d).length, `${d.id}: some way in`).toBeGreaterThan(0);
      expect(strandingProblems(d, entriesOf(d)), d.id).toEqual([]);
    }
  });

  describe('the stuck-check itself', () => {
    const exit = { x: 0, y: 0, to: 'town', toX: 1, toY: 1 };

    it('passes a map where stepping aside opens the way', () => {
      // The helper fills the only gap at (1,1) and steps up into the far room.
      const d = def(['...', 'T.T', '...'], { warps: [{ ...exit, x: 0, y: 2 }], npcs: [{ id: 'a', x: 1, y: 1, beatenAt: { x: 0, y: 0 } }] });
      expect(strandingProblems(d, [{ x: 2, y: 2 }])).toEqual([]);
    });

    it('catches a trainer who steps two tiles over and walls in where you won', () => {
      // You beat "a" from (2,0); they step to (1,0), between you and the exit.
      const d = def(['....'], { warps: [exit], npcs: [{ id: 'a', x: 3, y: 0, beatenAt: { x: 1, y: 0 } }] });
      expect(strandingProblems(d, [{ x: 1, y: 0 }])).toContainEqual(expect.stringMatching(/^beaten: a: stuck at \(2,0\)/));
    });

    it('catches a trainer who steps onto where people come in (like START)', () => {
      const d = def(['...', '...'], { warps: [exit], npcs: [{ id: 'a', x: 2, y: 1, beatenAt: { x: 0, y: 1 } }] });
      expect(strandingProblems(d, [{ x: 0, y: 1 }])).toEqual(['beaten: a: you come in at (0,1), but it is blocked']);
    });

    it('catches a mix that neither nobody-beaten nor everyone-beaten shows', () => {
      // "a" steps into (1,1) while "b" still stands at (1,2): with the tree at (1,0)
      // that seals the right side. Beat "b" too and b walks off, opening (1,2).
      const d = def(['.T...', '.....', '.....'], {
        warps: [{ ...exit, y: 1 }],
        npcs: [{ id: 'a', x: 3, y: 1, beatenAt: { x: 1, y: 1 } }, { id: 'b', x: 1, y: 2, beatenAt: { x: 4, y: 0 } }],
      });
      const problems = strandingProblems(d, [{ x: 2, y: 1 }]);
      expect(problems.length).toBeGreaterThan(0);
      expect(problems.every((p) => p.startsWith('beaten: a: '))).toBe(true);
    });

    it('catches a step-aside in a room you could only get into after an earlier one', () => {
      // Beat n (from (7,2)) and walk through where n stood into the right-hand room;
      // beat m there from (10,0), and m steps to (9,2), shutting that room.
      const d = def(['........T...', '....T...T...', '....T.......', '........T...', 'TTTTTTTTTTTT'], {
        warps: [{ ...exit, x: 4, y: 0 }],
        npcs: [{ id: 'n', x: 8, y: 2, beatenAt: { x: 4, y: 3 } }, { id: 'm', x: 11, y: 0, beatenAt: { x: 9, y: 2 } }],
      });
      const problems = strandingProblems(d, [{ x: 1, y: 0 }]);
      expect(problems).toContainEqual(expect.stringMatching(/^beaten: n, m: stuck at \(10,0\)/));
      expect(problems.every((p) => p.startsWith('beaten: n, m: '))).toBe(true);
    });

    it('never walks through an exit: the far side of one is not somewhere you can be', () => {
      // Exits at (0,0) and (3,0). Beaten "a" steps to (2,0), so from (1,0) the exit at (3,0)
      // is cut off: a real problem. Past (3,0), at (4,0) and (5,0), nobody can ever stand.
      const d = def(['......'], { warps: [exit, { ...exit, x: 3 }], npcs: [{ id: 'a', x: 5, y: 0, beatenAt: { x: 2, y: 0 } }] });
      expect(strandingProblems(d, [{ x: 1, y: 0 }])).toEqual(["beaten: a: stuck at (1,0), can't reach the exit at (3,0)"]);
    });

    it('catches coming in on an exit (like a START on one), and does not walk through it', () => {
      const d = def(['....'], { warps: [exit, { ...exit, x: 2 }] });
      expect(strandingProblems(d, [{ x: 2, y: 0 }])).toEqual(["nobody beaten: you come in at (2,0), but it is an exit (you'd bounce away)"]);
    });

    it('catches an old save in a dead end that a later step-aside plugs', () => {
      // A nook down at (3,1)-(3,2). Saved there before "a" was beaten, then "a"
      // (beaten later) steps into the nook's mouth at (3,1).
      const d = def(['.....', 'TTT.T', 'TTT.T'], { warps: [exit], npcs: [{ id: 'a', x: 4, y: 0, beatenAt: { x: 3, y: 1 } }] });
      expect(strandingProblems(d, [{ x: 1, y: 0 }])).toEqual(["beaten: a: stuck at (3,2), can't reach the exit at (0,0)"]);
    });
  });

  it('has a home door in town, and tall grass on the route, at the pond and in Alien Valley', () => {
    const town = parseMap(MAPS.town);
    expect(MAPS.town.home).toBeDefined();
    expect(town.tileAt(MAPS.town.home!.x, MAPS.town.home!.y)).toBe('door');
    for (const id of ['route', 'pond', 'valley']) {
      expect(MAPS[id].rows.join('')).toContain('"');
    }
  });

  it('reaches Alien Valley through the bottom of Sparkle Pond', () => {
    const pond = parseMap(MAPS.pond);
    const toValley = MAPS.pond.warps.filter((w) => w.to === 'valley');
    expect(toValley.length).toBeGreaterThan(0);
    for (const w of toValley) expect(w.y, 'on the bottom row').toBe(pond.height - 1);
    expect(MAPS.valley.name).toBe('Alien Valley');
  });

  it('every place with wild creatures has a name and its own little picture (the Book shows them)', () => {
    const icons = Object.keys(AREAS).map((id) => {
      expect(MAPS[id], id).toBeDefined();
      expect(MAPS[id].name.trim(), `${id} name`).not.toBe('');
      expect((MAPS[id].icon ?? '').trim(), `${id} picture`).not.toBe('');
      return MAPS[id].icon?.trim(); // the Book trims it too
    });
    expect(new Set(icons).size, 'no two places share a picture').toBe(icons.length);
  });

  it('no place picture already means something else in the Book (💧 would read as "a water creature", 🏆 as "a prize")', () => {
    const taken = [...Object.values(TYPE_ICON), PRIZE_ICON, RARE_ICON, PLACE_ICON];
    for (const d of Object.values(MAPS)) {
      if (d.icon) expect(taken, `${d.id} ${d.icon}`).not.toContain(d.icon.trim()); // the Book trims it too
    }
  });
});

describe('the Gold Kid in town', () => {
  const reachable = (m: GameMap, from: Point) => new Set(reachableFrom(m, from).map((p) => `${p.x},${p.y}`));

  it('stands in town, away from the start spot, with a spot next to it to talk from', () => {
    const town = parseMap(MAPS.town);
    const npc = MAPS.town.npcs?.find((n) => n.id === 'gold-kid');
    expect(npc).toBeDefined();
    expect(town.isWalkable(npc!.x, npc!.y)).toBe(false);
    expect(npc).not.toMatchObject({ x: START.x, y: START.y });
    const fromStart = reachable(town, START);
    // a spot you can stand on: reachable, and not an exit (that would send you to another map)
    const talkSpots = [[0, -1], [1, 0], [0, 1], [-1, 0]].filter(
      ([dx, dy]) => fromStart.has(`${npc!.x + dx},${npc!.y + dy}`) && !town.warpAt(npc!.x + dx, npc!.y + dy),
    );
    expect(talkSpots.length).toBeGreaterThan(0);
  });

  it('does not cut off any part of town', () => {
    const withNpc = reachable(parseMap(MAPS.town), START);
    const without = reachable(parseMap({ ...MAPS.town, npcs: [] }), START);
    const npc = MAPS.town.npcs!.find((n) => n.id === 'gold-kid')!;
    without.delete(`${npc.x},${npc.y}`);
    expect(withNpc).toEqual(without);
  });

  it('every NPC placed on any map is a trainer in trainers.json', () => {
    for (const map of Object.values(MAPS)) {
      for (const n of map.npcs ?? []) expect(Object.hasOwn(TRAINERS, n.id), `${map.id}: ${n.id}`).toBe(true);
    }
  });
});

/** Every gym, in the order to beat them: where its door is, who stands in the gap, and who leads it. */
const GYMS = [
  { id: 'gym', outside: 'valley', helper: 'splash-kid', leader: 'leader-marina', type: 'water' },
  { id: 'ember-gym', outside: 'route', helper: 'ember-kid', leader: 'leader-blaze', type: 'fire' },
] as const;

describe.each(GYMS)('the gym with id "$id"', ({ id, outside: outsideId, helper, leader, type }) => {
  const gym = MAPS[id] ?? MAPS.gym;
  const outside = MAPS[outsideId];
  const spot = (who: string) => gym.npcs!.find((n) => n.id === who)!;
  /** The door into the gym (checked to exist in the first test), and where you land inside. */
  const door = outside.warps.find((w) => w.to === id) ?? { x: -1, y: -1, to: id, toX: -1, toY: -1 };
  const inside = { x: door.toX, y: door.toY };
  const reaches = (beaten: string[], to: Point) => {
    const m = parseMap(placeNpcs(gym, beaten));
    const end = findPath(m, inside, to).at(-1) ?? inside;
    return end.x === to.x && end.y === to.y;
  };
  /** The tiles you'd stand on to talk to someone. */
  const beside = (p: Point) => [{ x: p.x, y: p.y - 1 }, { x: p.x + 1, y: p.y }, { x: p.x, y: p.y + 1 }, { x: p.x - 1, y: p.y }];

  it('has its helper, then its leader, behind one door you can walk to', () => {
    expect(MAPS[id], 'the gym is a map').toBeDefined();
    expect(gym.npcs!.map((n) => n.id)).toEqual([helper, leader]);
    expect(outside.warps.filter((w) => w.to === id), 'one door into the gym').toHaveLength(1);
    const m = parseMap(outside);
    expect(m.tileAt(door.x, door.y)).toBe('door');
    for (const from of entriesOf(outside)) {
      if (from.x === door.x && from.y === door.y + 1) continue; // coming back out of this gym
      expect(findPath(m, from, door).at(-1), JSON.stringify(from)).toEqual({ x: door.x, y: door.y });
    }
    expect(Object.keys(TRAINERS)).toEqual(expect.arrayContaining([helper, leader])); // their details: trainers.test.ts
  });

  it('has a sign with its badge picture in the middle of the roof, clear of the menu buttons', () => {
    const [sign, ...rest] = outside.signs ?? [];
    expect(rest).toEqual([]);
    expect(sign).toMatchObject({ icon: TRAINERS[leader].badge!.icon, word: 'GYM', type });
    // Up from the door to the top row of its building, then out to both sides.
    const m = parseMap(outside);
    const isHouse = (x: number, y: number) => m.tileAt(x, y) === 'house';
    let roof = door.y;
    while (isHouse(door.x, roof - 1)) roof--;
    let left = door.x;
    while (isHouse(left - 1, roof)) left--;
    let right = door.x;
    while (isHouse(right + 1, roof)) right++;
    expect(sign.y).toBe(roof);
    expect(sign.x + sign.width / 2, 'middle of the sign').toBe((left + right + 1) / 2);
    expect(sign.y, 'the menu buttons cover the top two rows of a map').toBeGreaterThanOrEqual(2);
  });

  it('lets you walk back out, to just below the gym door', () => {
    const exits = gym.warps;
    expect(exits.length).toBeGreaterThan(0);
    for (const w of exits) {
      expect({ to: w.to, x: w.toX, y: w.toY }).toEqual({ to: outsideId, x: door.x, y: door.y + 1 });
      expect(parseMap(outside).isWalkable(w.toX, w.toY)).toBe(true);
      expect(reaches([], w)).toBe(true);
    }
  });

  it('keeps the whole far side out of reach while the helper stands in the gap', () => {
    const kid = spot(helper);
    const before = reachableFrom(parseMap(placeNpcs(gym, [])), inside);
    expect(before.some((p) => p.y < kid.y), 'nothing past the gap').toBe(false);
    const after = reachableFrom(parseMap(placeNpcs(gym, [helper])), inside);
    expect(after.some((p) => p.y < kid.y)).toBe(true);
  });

  it('keeps the leader out of reach while the helper stands in the gap', () => {
    for (const p of beside(spot(leader))) expect(reaches([], p), JSON.stringify(p)).toBe(false);
    expect(reaches([], spot(helper).beatenAt!)).toBe(false); // nobody can stand where they will step
    expect(beside(spot(helper)).some((p) => reaches([], p))).toBe(true); // but you can walk up and battle them
  });

  it('lets you reach the leader once the helper steps aside', () => {
    expect(beside(spot(leader)).some((p) => reaches([helper], p))).toBe(true);
  });
});

/**
 * Trainers a new player can never battle. Walks the whole world from START, beats
 * everyone they can walk up to who will battle, and goes round again until nothing
 * new opens (a trainer steps aside, or a badge is won that someone asks to see).
 */
function neverBattled(maps: Record<string, MapDef>, trainers: typeof TRAINERS): string[] {
  const beaten: string[] = [];
  for (let more = true; more; ) {
    more = false;
    const queue: { map: string; at: Point }[] = [{ map: START.map, at: START }];
    const been = new Set<string>();
    for (let i = 0; i < queue.length; i++) {
      const { map, at } = queue[i];
      if (been.has(`${map} ${at.x},${at.y}`)) continue;
      const m = parseMap(placeNpcs(maps[map], beaten));
      for (const p of reachableFrom(m, at)) {
        been.add(`${map} ${p.x},${p.y}`);
        const w = m.warpAt(p.x, p.y);
        if (w) queue.push({ map: w.to, at: { x: w.toX, y: w.toY } });
        else for (const n of m.def.npcs ?? []) {
          if (isBeside(p, n) && !beaten.includes(n.id) && talkTo(trainers[n.id], beaten).next !== 'talk') {
            beaten.push(n.id);
            more = true;
          }
        }
      }
    }
  }
  return Object.values(maps).flatMap((d) => (d.npcs ?? []).map((n) => n.id)).filter((id) => !beaten.includes(id));
}

describe('all the gyms', () => {
  it('can be won: starting a new game, there is an order in which every trainer will battle you', () => {
    expect(neverBattled(MAPS, TRAINERS)).toEqual([]);
  });

  it('and that check catches a helper who asks for the badge of the leader they are blocking', () => {
    const stuck = { ...TRAINERS, 'ember-kid': { ...TRAINERS['ember-kid'], needsBadge: 'leader-blaze' } };
    expect(neverBattled(MAPS, stuck)).toEqual(['ember-kid', 'leader-blaze']);
  });

  it('are the only buildings with a sign, and every badge is won in one', () => {
    expect(Object.values(MAPS).filter((m) => m.signs?.length).map((m) => m.id).sort()).toEqual(GYMS.map((g) => g.outside).sort());
    expect(Object.values(TRAINERS).filter((t) => t.badge).map((t) => t.id)).toEqual(GYMS.map((g) => g.leader));
  });

  it('the Splash Gym door is on the last open row of the valley, above the trees', () => {
    const door = MAPS.valley.warps.find((w) => w.to === 'gym')!;
    expect(door.y + 1).toBe(parseMap(MAPS.valley).height - 2);
  });
});

describe('every map', () => {
  it('fills the screen (16 × 12 tiles today), so the camera never shows past the edge', () => {
    expect([GAME_WIDTH / TILE, GAME_HEIGHT / TILE]).toEqual([16, 12]);
    for (const d of Object.values(MAPS)) {
      const m = parseMap(d);
      expect(m.width, d.id).toBeGreaterThanOrEqual(GAME_WIDTH / TILE);
      expect(m.height, d.id).toBeGreaterThanOrEqual(GAME_HEIGHT / TILE);
    }
  });
});
