// Trainers: people on the maps who battle with a team. Who they are lives in
// src/data/trainers.json; where they stand lives in src/data/maps.ts (npcs).
// Beating one the first time gives its prize (see applyBattleOutcome in gameState.ts).

import { createCreature, type Creature, type CreatureData } from './creatures';
import type { MapDef } from './map';
import { makeQuiz, QUIZ_KINDS, type MathProblem, type QuizKind } from './mathQuiz';
import type { Rng } from './damage';
import { LEVEL_CAP } from './xp';
import shipped from '../data/trainers.json';

export const TEAM_MAX = 3;

export interface TeamMember {
  species: string;
  level: number;
}

export interface TrainerDef {
  id: string;
  /** Shown and read aloud, e.g. "The Gold Kid". */
  name: string;
  /** A file name in public/trainers/: their picture on the map and the math screen. */
  image: string;
  /** 1 to 3 creatures, sent out in this order. */
  team: TeamMember[];
  /** Read aloud the first time you talk to them. */
  greeting: string;
  /** Read aloud once you've beaten them, before a rematch. A trainer has this or doneGreeting. */
  rematchGreeting?: string;
  /** Read aloud once you've beaten them, instead of a rematch: they just talk (like a gym's helper). */
  doneGreeting?: string;
  /** Asks math questions before battling. Without it, the battle starts right after the greeting. */
  quiz?: QuizKind;
  /**
   * The id of the trainer whose badge you need before this one will battle (like a
   * later gym's helper). Until then they only say notYetGreeting. Both or neither.
   */
  needsBadge?: string;
  /** Read aloud instead of the greeting until you've won needsBadge's badge. */
  notYetGreeting?: string;
  /** Given the first time you beat them. */
  prize?: TeamMember;
  /** A gym leader's badge, earned the first time you beat them (shown on the Badges screen). */
  badge?: Badge;
}

export interface Badge {
  /** Shown and read aloud, e.g. "Splash Badge". */
  name: string;
  /** An emoji drawn on the badge, e.g. "💧". */
  icon: string;
}

export class TrainerDataError extends Error {
  constructor(readonly problems: string[]) {
    super(`trainers.json has problems:\n- ${problems.join('\n- ')}`);
    this.name = 'TrainerDataError';
  }
}

/** Trainers by id from a raw trainers.json, skipping anything without a string id. Never throws. */
export function trainersById(raw: unknown): Record<string, TrainerDef> {
  const list: unknown[] = isRecord(raw) && Array.isArray(raw.trainers) ? raw.trainers : [];
  return Object.fromEntries(list.filter((t): t is TrainerDef => isRecord(t) && typeof t.id === 'string').map((t) => [t.id, t]));
}

const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** Just a file name in public/trainers/, no folders. */
const IMAGE_PATTERN = /^[A-Za-z0-9_-]+\.(png|svg|jpe?g|webp)$/i;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const isLevel = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= LEVEL_CAP;

/**
 * Every trainer by id, as written in the file. validateTrainers checks the file at
 * boot and in the tests; building this never throws, so a broken entry still
 * reaches boot's on-screen message instead of a blank page.
 */
export const TRAINERS: Record<string, TrainerDef> = trainersById(shipped);

function checkMember(m: unknown, what: string, label: string, species: Set<string>, problems: string[]): void {
  const rec = isRecord(m) ? m : {};
  if (!isText(rec.species) || !species.has(rec.species)) {
    problems.push(`${label}: ${what} "${String(rec.species)}" is not in creatures.json`);
  }
  if (!isLevel(rec.level)) problems.push(`${label}: ${what} needs a level from 1 to ${LEVEL_CAP}`);
  checkKeys(rec, MEMBER_KEYS, `${label}: ${what}`, problems);
}

const TRAINER_KEYS = ['id', 'name', 'image', 'team', 'greeting', 'rematchGreeting', 'doneGreeting', 'quiz', 'needsBadge', 'notYetGreeting', 'prize', 'badge'];
const BADGE_KEYS = ['name', 'icon'];
const MEMBER_KEYS = ['species', 'level'];

/** '"a", "b" or "c"' */
function oneOf(words: readonly string[]): string {
  const quoted = words.map((w) => `"${w}"`);
  return quoted.length < 2 ? quoted.join('') : `${quoted.slice(0, -1).join(', ')} or ${quoted.at(-1)}`;
}

/** A misspelled optional key ("prise") would silently mean "no prize", so unknown keys are problems. */
function checkKeys(rec: Record<string, unknown>, known: string[], label: string, problems: string[]): void {
  for (const k of Object.keys(rec)) if (!known.includes(k)) problems.push(`${label}: unknown key "${k}"`);
}

function checkTrainer(raw: unknown, i: number, species: Set<string>, problems: string[]): void {
  const t = isRecord(raw) ? raw : {};
  const label = isText(t.id) ? `trainer "${t.id}"` : `trainer ${i + 1}`;
  if (!isText(t.id)) problems.push(`${label}: missing id`);
  else if (!ID_PATTERN.test(t.id)) problems.push(`${label}: id must be lowercase letters, numbers and dashes (like "gold-kid")`);
  if (!isText(t.name)) problems.push(`${label}: missing name`);
  if (!isText(t.image) || !IMAGE_PATTERN.test(t.image)) {
    problems.push(`${label}: image must be a file name in public/trainers/ (like "${isText(t.id) ? t.id : 'trainer'}.svg")`);
  }
  if (!Array.isArray(t.team) || t.team.length < 1 || t.team.length > TEAM_MAX) {
    problems.push(`${label}: team must have 1 to ${TEAM_MAX} creatures`);
  } else {
    t.team.forEach((m, j) => checkMember(m, `team creature ${j + 1}`, label, species, problems));
  }
  if (!isText(t.greeting)) problems.push(`${label}: missing greeting`);
  if (t.rematchGreeting !== undefined && t.doneGreeting !== undefined) {
    problems.push(`${label}: has both rematchGreeting and doneGreeting; keep one (doneGreeting means no rematch)`);
  } else if (!isText(t.rematchGreeting) && !isText(t.doneGreeting)) {
    problems.push(`${label}: needs a rematchGreeting (battles again) or a doneGreeting (just talks once beaten)`);
  }
  if (t.quiz !== undefined && !(QUIZ_KINDS as readonly unknown[]).includes(t.quiz)) {
    problems.push(`${label}: quiz can only be ${oneOf(QUIZ_KINDS)}`);
  }
  if ((t.needsBadge !== undefined || t.notYetGreeting !== undefined) && !(isText(t.needsBadge) && isText(t.notYetGreeting))) {
    problems.push(`${label}: needsBadge and notYetGreeting go together: who gives the badge, and what to say until it is won`);
  }
  if (t.prize !== undefined) checkMember(t.prize, 'prize', label, species, problems);
  if (t.badge !== undefined) {
    const b = isRecord(t.badge) ? t.badge : {};
    if (!isText(b.name) || !isText(b.icon)) problems.push(`${label}: badge needs a name and an icon`);
    checkKeys(b, BADGE_KEYS, `${label}: badge`, problems);
  }
  checkKeys(t, TRAINER_KEYS, label, problems);
}

/** Checks raw trainers.json against the creatures and maps; returns it typed, or throws listing every problem. */
export function validateTrainers(raw: unknown, data: CreatureData, maps: Record<string, MapDef>): TrainerDef[] {
  if (!isRecord(raw) || !Array.isArray(raw.trainers)) {
    throw new TrainerDataError(['file must contain a JSON object with a "trainers" list']);
  }
  const list: unknown[] = raw.trainers;
  const problems: string[] = [];
  const species = new Set(data.species.map((s) => s.id));
  list.forEach((t, i) => checkTrainer(t, i, species, problems));

  const ids = list.filter(isRecord).map((t) => t.id).filter(isText);
  for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) problems.push(`duplicate trainer id "${id}"`);

  const standing = new Set<string>();
  for (const m of Object.values(maps)) {
    for (const n of m.npcs ?? []) {
      standing.add(n.id);
      if (!ids.includes(n.id)) problems.push(`map "${m.id}" has "${n.id}" standing on it, who is not in trainers.json`);
    }
  }
  const badgeNames = new Set<string>();
  const givesBadge = (id: string) => list.some((o) => isRecord(o) && o.id === id && o.badge !== undefined);
  for (const t of list.filter(isRecord)) {
    if (isText(t.needsBadge) && isText(t.notYetGreeting) && (t.needsBadge === t.id || !givesBadge(t.needsBadge))) {
      problems.push(`trainer "${String(t.id)}": needsBadge "${t.needsBadge}" is not another trainer who gives a badge`);
    }
    for (const what of ['prize', 'badge'] as const) {
      if (t[what] !== undefined && isText(t.id) && !standing.has(t.id)) {
        problems.push(`trainer "${t.id}" gives a ${what} but stands on no map: add them to a map's npcs in src/data/maps.ts`);
      }
    }
    const name = isRecord(t.badge) && isText(t.badge.name) ? t.badge.name : undefined;
    if (name !== undefined) {
      // Compared as the child sees and hears it: spacing and capitals don't make a different badge.
      const heard = name.trim().replace(/\s+/g, ' ').toLowerCase();
      if (badgeNames.has(heard)) problems.push(`trainer "${String(t.id)}": badge "${name}" is already given by another trainer`);
      badgeNames.add(heard);
    }
  }

  if (problems.length > 0) throw new TrainerDataError(problems);
  return list as TrainerDef[];
}

/** The trainer's creatures, in order, at their levels, wide awake. */
export function trainerTeam(trainer: TrainerDef, data: CreatureData): Creature[] {
  return trainer.team.map((m) => {
    const species = data.species.find((s) => s.id === m.species);
    if (!species) throw new Error(`${trainer.name}'s creature "${m.species}" is not in creatures.json`);
    return createCreature(species, m.level);
  });
}

/**
 * What comes after the greeting: the math quiz, the battle right away, or
 * nothing more ('talk') for a beaten trainer who has a doneGreeting.
 */
export function afterGreeting(trainer: TrainerDef, beatenBefore: boolean): 'quiz' | 'battle' | 'talk' {
  if (beatenBefore && trainer.doneGreeting !== undefined) return 'talk';
  return trainer.quiz ? 'quiz' : 'battle';
}

/**
 * Every badge in the file, in order, and whether it's been won (its trainer is in
 * npcsBeaten). So a badge added later to a trainer a save has already beaten shows
 * as earned with no celebration: give badges only to new trainers (gym leaders).
 */
export function badgeList(
  trainers: TrainerDef[],
  npcsBeaten: readonly string[],
): { trainerId: string; name: string; icon: string; earned: boolean }[] {
  return trainers.flatMap((t) =>
    t.badge ? [{ trainerId: t.id, name: t.badge.name, icon: t.badge.icon, earned: npcsBeaten.includes(t.id) }] : [],
  );
}

/** The trainer's math questions, of their own kind (addition if the file says none). */
export function trainerQuiz(trainer: TrainerDef, rng: Rng): MathProblem[] {
  return makeQuiz(rng, trainer.quiz ?? 'addition');
}

/** What the trainer says when you walk up and talk to them (read aloud). */
export function trainerGreeting(trainer: TrainerDef, beatenBefore: boolean): string {
  if (!beatenBefore) return trainer.greeting;
  return trainer.doneGreeting ?? trainer.rematchGreeting ?? trainer.greeting;
}

/**
 * Walking up to a trainer: what they say, and what follows. Someone who wants to
 * see a badge first (needsBadge) just says so until it's won.
 */
export function talkTo(trainer: TrainerDef, npcsBeaten: readonly string[]): { say: string; next: 'quiz' | 'battle' | 'talk' } {
  if (trainer.needsBadge !== undefined && !npcsBeaten.includes(trainer.needsBadge)) {
    return { say: trainer.notYetGreeting ?? trainer.greeting, next: 'talk' };
  }
  const beaten = npcsBeaten.includes(trainer.id);
  return { say: trainerGreeting(trainer, beaten), next: afterGreeting(trainer, beaten) };
}
