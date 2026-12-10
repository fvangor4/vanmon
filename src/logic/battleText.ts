// What the battle screen says (and reads aloud) for each battle event.
// Short, cheerful sentences a 5-year-old can follow by ear.

import type { BattleEvent } from './battle';
import type { CreatureType, MoveType } from './creatures';

export const TYPE_ICON: Record<MoveType, string> = {
  normal: '⭐',
  fire: '🔥',
  water: '💧',
  leaf: '🍃',
  electric: '⚡',
  rock: '🪨',
  wind: '💨',
};

/**
 * Each type's color: its buttons, card borders and the type label on the cream
 * battle cards. Tests stop a near-copy of another type's color and keep every
 * creature type's color readable on cream (normal is a move type only, never a
 * label there). They cannot judge look-alikes: check a new color on screen.
 */
export const TYPE_COLOR: Record<MoveType, number> = {
  normal: 0x9e9e9e,
  fire: 0xf26b3a,
  water: 0x3b8fe0,
  leaf: 0x4caf50,
  // A darker gold than the "Super!" badge and the chosen-card border (0xffc83d).
  electric: 0xc98a00,
  // Dark enough to tell from electric and fire, the two types rock beats.
  rock: 0x7d6552,
  wind: 0x2a9d95,
};

/** A type's icon and name, e.g. "🔥 Fire", for the battle cards. */
export function typeLabel(type: MoveType): string {
  return `${TYPE_ICON[type]} ${typeWord(type)}`;
}

function typeWord(type: MoveType): string {
  return `${type[0].toUpperCase()}${type.slice(1)}`;
}

/** What the Creature Book reads aloud about a caught creature, e.g. "An Electric creature." */
export function creatureKind(type: CreatureType): string {
  const word = typeWord(type);
  return `${/^[AEIOU]/.test(word) ? 'An' : 'A'} ${word} creature.`;
}

export interface BattleNames {
  /** Name of the player's creature in a party slot. */
  player(partyIndex: number): string;
  /** Party slot of the creature currently out. */
  active: number;
  wild: string;
  /** Set in an NPC battle: the NPC's name, e.g. "The Gold Kid". */
  npc?: string;
}

/** "The Gold Kid" reads as "the Gold Kid" mid-sentence. */
const midSentence = (name: string) => name.replace(/^The /, 'the ');

/** The message for one event, or null if it needs no words. */
export function battleText(e: BattleEvent, n: BattleNames): string | null {
  const foe = n.npc ? `${n.npc}'s ${n.wild}` : `The wild ${n.wild}`;
  switch (e.kind) {
    case 'move':
      return e.side === 'player' ? `${n.player(n.active)} used ${e.moveName}!` : `${foe} used ${e.moveName}!`;
    case 'damage':
      if (e.effectiveness === 'super') return '💥 Super effective!';
      if (e.effectiveness === 'weak') return 'Not very effective…';
      return null;
    case 'faint':
      return e.side === 'wild' ? `${foe} is sleepy! 💤` : `${n.player(n.active)} is sleepy! 💤`;
    case 'swap':
      return `Go, ${n.player(e.partyIndex)}!`;
    case 'pickNext':
      return 'Who will help next? Pick a friend!';
    case 'foeNext':
      // The scene names the new creature as the current foe before asking.
      return npcIntroText(n.npc ?? 'The trainer', n.wild);
    case 'catch':
      if (e.caught) return `Yay! You caught ${n.wild}! 🎉`;
      return ['Oh no! It popped right out!', 'It broke free!', 'Aww! So close!'][e.wiggles] ?? 'It broke free!';
    case 'ran':
      return 'You got away safely! 🏃';
    case 'won':
      return n.npc ? `You beat ${midSentence(n.npc)}! 🎉` : 'You won! 🎉';
    case 'lost':
      return n.npc
        ? `Time for a nap! 💤 Good try! Talk to ${midSentence(n.npc)} to try again.`
        : "Time for a nap! 💤 Let's go home and rest.";
  }
}

export function levelUpText(name: string, level: number): string {
  return `${name} grew to level ${level}! ⭐`;
}

export function boxText(name: string): string {
  return `Your party is full, so ${name} went to your Box at home. 📦`;
}

export function npcIntroText(npc: string, creature: string): string {
  return `${npc} sends out ${creature}!`;
}

export function badgeText(npc: string, badge: { name: string; icon: string }): string {
  return `${npc} gives you the ${badge.name}! ${badge.icon}`;
}

export function prizeText(npc: string, creature: string, where: 'party' | 'box'): string {
  const gift = `${npc} gives you a ${creature} to keep! 🎁`;
  return where === 'box' ? `${gift} Your party is full, so it went to your Box at home. 📦` : gift;
}
