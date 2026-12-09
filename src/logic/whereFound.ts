// Where a creature can be found, for the Book. Worked out from the same data
// the game plays by (the "areas" in creatures.json, the maps, the NPCs), so a
// new creature gets its place in the Book without any code change.

import type { SpeciesDef } from './creatures';
import { speciesForArea } from './encounters';
import type { MapDef } from './map';
import type { NpcDef } from './npcs';

/** Shown for a place whose map has no picture of its own. */
export const PLACE_ICON = '📍';
export const PRIZE_ICON = '🏆';
export const RARE_ICON = '✨';

export interface Place {
  id: string;
  name: string;
  icon: string;
}

export interface Prize {
  /** The NPC's name, as shown and read aloud. */
  giver: string;
  /** Where the giver stands. Left out if they are on no map. */
  place?: Place;
}

export interface WhereFound {
  /** Every place whose tall grass it can be met in, in map order. Empty for a prize-only creature. */
  places: Place[];
  /** Set when beating someone wins it. */
  prize?: Prize;
  rare: boolean;
}

/** The parts of the game the answer is read from (MAPS, AREAS and NPCS in the real game). */
export interface World {
  maps: Record<string, MapDef>;
  /** Keyed by the id of each map that has wild creatures. */
  areas: Record<string, unknown>;
  npcs: Record<string, NpcDef>;
}

function placeOf(map: MapDef): Place {
  return { id: map.id, name: map.name, icon: map.icon?.trim() || PLACE_ICON };
}

export function whereFound(species: SpeciesDef, world: World): WhereFound {
  const maps = Object.values(world.maps);
  const only = { moves: [], species: [species] };
  const places = maps
    .filter((m) => Object.hasOwn(world.areas, m.id) && speciesForArea(only, m.id).length > 0)
    .map(placeOf);

  const found: WhereFound = { places, rare: species.rare === true };
  const giver = Object.values(world.npcs).find((n) => n.speciesId === species.id);
  if (giver) {
    const stands = maps.find((m) => m.npcs?.some((n) => n.id === giver.id));
    found.prize = stands ? { giver: giver.name, place: placeOf(stands) } : { giver: giver.name };
  }
  return found;
}
