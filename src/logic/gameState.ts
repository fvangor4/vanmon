// Everything a player has: their party, the Box at home, the Creature Book,
// and where they are standing. All updates return a new state.

import type { BattleState } from './battle';
import type { Creature, CreatureData } from './creatures';
import type { Point } from './map';
import { createCreature } from './creatures';
import { TRAINERS, type Badge } from './trainers';
import { gainXp, xpForWin } from './xp';
import { START } from '../data/maps';

export const PARTY_MAX = 6;

export type BookEntry = 'seen' | 'caught';

export interface Position extends Point {
  map: string;
}

export interface GameState {
  party: Creature[];
  box: Creature[];
  /** Species the player has met, by species id. */
  book: Record<string, BookEntry>;
  position: Position;
  /** NPCs the player has beaten at least once, by NPC id (their prize is given only once). */
  npcsBeaten: string[];
}

export function newGame(starter: Creature): GameState {
  return {
    party: [starter],
    box: [],
    book: { [starter.speciesId]: 'caught' },
    position: { ...START },
    npcsBeaten: [],
  };
}

export function markSeen(state: GameState, speciesId: string): GameState {
  if (state.book[speciesId]) return state;
  return { ...state, book: { ...state.book, [speciesId]: 'seen' } };
}

export function addCaught(
  state: GameState,
  creature: Creature,
): { state: GameState; where: 'party' | 'box' } {
  const book = { ...state.book, [creature.speciesId]: 'caught' as const };
  if (state.party.length < PARTY_MAX) {
    return { state: { ...state, book, party: [...state.party, creature] }, where: 'party' };
  }
  return { state: { ...state, book, box: [...state.box, creature] }, where: 'box' };
}

export function healAll(state: GameState): GameState {
  const heal = (c: Creature) => ({ ...c, hp: c.maxHp });
  return { ...state, party: state.party.map(heal), box: state.box.map(heal) };
}

function checkSlot(list: Creature[], index: number, what: string): void {
  if (!Number.isInteger(index) || index < 0 || index >= list.length) {
    throw new Error(`no creature in ${what} slot ${index}`);
  }
}

export function setLead(state: GameState, partyIndex: number): GameState {
  checkSlot(state.party, partyIndex, 'party');
  const party = [...state.party];
  const [lead] = party.splice(partyIndex, 1);
  return { ...state, party: [lead, ...party] };
}

export function depositToBox(state: GameState, partyIndex: number): GameState {
  checkSlot(state.party, partyIndex, 'party');
  if (state.party.length === 1) throw new Error('you always keep one creature with you');
  const party = [...state.party];
  const [moved] = party.splice(partyIndex, 1);
  return { ...state, party, box: [...state.box, moved] };
}

export function withdrawFromBox(state: GameState, boxIndex: number): GameState {
  checkSlot(state.box, boxIndex, 'box');
  if (state.party.length >= PARTY_MAX) throw new Error(`the party already has ${PARTY_MAX}`);
  const box = [...state.box];
  const [moved] = box.splice(boxIndex, 1);
  return { ...state, box, party: [...state.party, moved] };
}

export interface OutcomeResult {
  state: GameState;
  /** Party slots that grew, and the levels each reached (for the celebration). */
  levelUps: { partyIndex: number; levels: number[] }[];
  /** The creature won for beating an NPC the first time. */
  prize?: { creature: Creature; where: 'party' | 'box' };
  /** The badge won for beating a gym leader the first time. */
  badge?: Badge;
}

/**
 * Folds a finished battle back into the game. Losing to a wild creature sends
 * everyone home, healed; losing to an NPC heals everyone right where they are,
 * so they can try again. The first win against a trainer also gives its prize
 * (from trainers.json, at the prize's level) and its badge.
 */
export function applyBattleOutcome(
  prev: GameState,
  battle: BattleState,
  data: CreatureData,
): OutcomeResult {
  if (!battle.outcome) throw new Error('battle is not over yet');
  if (battle.npcId !== undefined && !Object.hasOwn(TRAINERS, battle.npcId)) throw new Error(`unknown NPC "${battle.npcId}"`);
  const npc = battle.npcId === undefined ? undefined : TRAINERS[battle.npcId];
  if (npc && battle.outcome === 'caught') throw new Error("can't catch another trainer's creature");
  const sameParty =
    battle.party.length === prev.party.length && battle.party.every((c, i) => c.uid === prev.party[i].uid);
  if (!sameParty) throw new Error('battle result is for a different party');
  checkSlot(battle.party, battle.activeIndex, 'party');
  let state: GameState = { ...prev, party: battle.party.map((c) => ({ ...c })) };
  // Every foe that came out goes in the Book, not just the last one.
  for (const id of [...battle.knockouts.map((k) => k.speciesId), battle.wild.speciesId]) state = markSeen(state, id);
  const levelUps: OutcomeResult['levelUps'] = [];
  // Each foe put to sleep gives its XP to the creature that did it, however the battle ended.
  for (const k of battle.knockouts) {
    checkSlot(state.party, k.partyIndex, 'party');
    const before = state.party[k.partyIndex];
    const species = data.species.find((s) => s.id === before.speciesId);
    if (!species) throw new Error(`unknown species "${before.speciesId}"`);
    const result = gainXp(before, xpForWin(k.level), species);
    // Growing a level doesn't wake up a creature that fell asleep later in the battle.
    state.party[k.partyIndex] = before.hp === 0 ? { ...result.creature, hp: 0 } : result.creature;
    if (result.levelUps.length > 0) {
      const entry = levelUps.find((l) => l.partyIndex === k.partyIndex);
      if (entry) entry.levels.push(...result.levelUps);
      else levelUps.push({ partyIndex: k.partyIndex, levels: result.levelUps });
    }
  }
  let prize: OutcomeResult['prize'];
  let badge: Badge | undefined;

  switch (battle.outcome) {
    case 'won': {
      // The first win is remembered (for rematches), and gives the trainer's prize if it has one.
      if (npc && !state.npcsBeaten.includes(npc.id)) {
        if (npc.prize) {
          const { species: prizeId, level } = npc.prize;
          const prizeSpecies = data.species.find((s) => s.id === prizeId);
          if (!prizeSpecies) throw new Error(`unknown species "${prizeId}"`);
          const added = addCaught(state, createCreature(prizeSpecies, level));
          prize = { creature: added.state[added.where].at(-1)!, where: added.where };
          state = added.state;
        }
        // The badge itself is the npcsBeaten entry (see badgeList); this is for the celebration.
        if (npc.badge) badge = { ...npc.badge };
        state = { ...state, npcsBeaten: [...state.npcsBeaten, npc.id] };
      }
      break;
    }
    case 'caught':
      state = addCaught(state, { ...battle.wild }).state;
      break;
    case 'lost':
      state = npc ? healAll(state) : { ...healAll(state), position: { ...START } };
      break;
    case 'ran':
      break;
  }
  return { state, levelUps, ...(prize && { prize }), ...(badge && { badge }) };
}
