import { describe, expect, it } from 'vitest';
import { validateCreatureData, type CreatureData } from './creatures';
import type { MapDef } from './map';
import { afterGreeting, badgeList, talkTo, trainerQuiz, trainersById, TRAINERS, TrainerDataError, trainerGreeting, trainerTeam, validateTrainers, type TrainerDef } from './trainers';
import { MAPS } from '../data/maps';
import shippedCreatures from '../../public/data/creatures.json';
import shippedTrainers from '../data/trainers.json';

const data: CreatureData = {
  moves: [
    { id: 'bump', name: 'Bump', type: 'normal', power: 35 },
    { id: 'spark', name: 'Spark', type: 'fire', power: 45 },
  ],
  species: [
    { id: 'firey', name: 'Firey', type: 'fire', image: 'f.svg', baseStats: { hp: 50, attack: 50, defense: 50 }, moves: ['bump', 'spark'] },
    { id: 'blazey', name: 'Blazey', type: 'fire', image: 'b.svg', baseStats: { hp: 60, attack: 55, defense: 45 }, moves: ['bump', 'spark'] },
  ],
};
const map = (id: string, npcs: MapDef['npcs'] = []): MapDef => ({ id, name: id, rows: ['...'], warps: [], npcs });
const maps = { town: map('town', [{ id: 'coach', x: 0, y: 0 }]) };

const coach = (patch: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'coach',
  name: 'Coach Flame',
  image: 'coach.svg',
  team: [
    { species: 'firey', level: 8 },
    { species: 'blazey', level: 10 },
  ],
  greeting: "I'm Coach Flame! Let's battle!",
  rematchGreeting: 'Back for more?',
  prize: { species: 'blazey', level: 10 },
  ...patch,
});
const file = (...trainers: unknown[]) => ({ trainers });

/** The problems the validator lists for a file (empty when it passes). */
function problems(raw: unknown, mapDefs: Record<string, MapDef> = maps): string[] {
  try {
    validateTrainers(raw, data, mapDefs);
    return [];
  } catch (e) {
    if (e instanceof TrainerDataError) return e.problems;
    throw e;
  }
}

describe('the shipped trainers.json', () => {
  it('passes the checks against the shipped creatures and maps', () => {
    const creatures = validateCreatureData(shippedCreatures);
    expect(() => validateTrainers(shippedTrainers, creatures, MAPS)).not.toThrow();
  });

  it('has the Gold Kid as before: Super Shadehog at level 6, the same greetings, math first, and a level-6 prize', () => {
    expect(TRAINERS['gold-kid']).toEqual({
      id: 'gold-kid',
      name: 'The Gold Kid',
      image: 'gold-kid.svg',
      team: [{ species: 'super-shadehog', level: 6 }],
      greeting: "Hi! I'm the Gold Kid! ✨ Answer my three math questions, then let's battle!",
      rematchGreeting: "Hi again! ✨ Rematch? Answer three new math questions, then let's battle!",
      quiz: 'addition',
      prize: { species: 'super-shadehog', level: 6 },
    });
  });

  it("the Gold Kid's team builds to one wide-awake level-6 Super Shadehog from the shipped creatures", () => {
    const team = trainerTeam(TRAINERS['gold-kid'], validateCreatureData(shippedCreatures));
    expect(team.map((c) => [c.speciesId, c.level])).toEqual([['super-shadehog', 6]]);
    expect(team[0].hp).toBe(team[0].maxHp);
  });

  it('has the Splash Gym as planned: water teams at 6/6 and 7/7/8, a talk-only helper, and a leader with take-away questions and a badge', () => {
    const creatures = validateCreatureData(shippedCreatures);
    const typeOf = (id: string) => creatures.species.find((s) => s.id === id)?.type;
    const kid = TRAINERS['splash-kid'];
    const leader = TRAINERS['leader-marina'];
    expect(trainerTeam(kid, creatures).map((c) => [typeOf(c.speciesId), c.level])).toEqual([['water', 6], ['water', 6]]);
    expect(trainerTeam(leader, creatures).map((c) => [typeOf(c.speciesId), c.level])).toEqual([['water', 7], ['water', 7], ['water', 8]]);
    expect(afterGreeting(kid, false)).toBe('battle');
    expect(afterGreeting(kid, true)).toBe('talk');
    expect(kid.badge).toBeUndefined();
    expect(leader.quiz).toBe('subtraction');
    expect(afterGreeting(leader, true)).toBe('quiz'); // a rematch, with new questions
    expect(leader.rematchGreeting).toBeDefined();
    expect(leader.badge).toEqual({ name: 'Splash Badge', icon: '💧' });
  });

  it('has the Ember Gym as planned: fire teams at 9/9 and 10/10/11, a helper who wants to see the Splash Badge, and a leader with sums up to 20', () => {
    const creatures = validateCreatureData(shippedCreatures);
    const typeOf = (id: string) => creatures.species.find((s) => s.id === id)?.type;
    const kid = TRAINERS['ember-kid'];
    const leader = TRAINERS['leader-blaze'];
    expect(trainerTeam(kid, creatures).map((c) => [typeOf(c.speciesId), c.level])).toEqual([['fire', 9], ['fire', 9]]);
    expect(trainerTeam(leader, creatures).map((c) => [typeOf(c.speciesId), c.level])).toEqual([['fire', 10], ['fire', 10], ['fire', 11]]);
    expect(talkTo(kid, ['gold-kid', 'splash-kid'])).toEqual({ say: kid.notYetGreeting, next: 'talk' });
    expect(kid.notYetGreeting, 'tells the kids which badge to go and win').toContain(TRAINERS['leader-marina'].badge!.name);
    expect(talkTo(kid, ['leader-marina'])).toEqual({ say: kid.greeting, next: 'battle' });
    expect(talkTo(kid, ['leader-marina', 'ember-kid'])).toEqual({ say: kid.doneGreeting, next: 'talk' });
    expect(kid.badge).toBeUndefined();
    expect(leader.quiz).toBe('addition20');
    expect(talkTo(leader, ['leader-marina', 'ember-kid', 'leader-blaze'])).toEqual({ say: leader.rematchGreeting, next: 'quiz' });
    expect(leader.badge).toEqual({ name: 'Ember Badge', icon: '🔥' });
    // The Badges screen: Splash first, then Ember.
    const shown = (beaten: string[]) => badgeList(Object.values(TRAINERS), beaten).map((b) => [b.name, b.earned]);
    expect(shown(['leader-marina'])).toEqual([['Splash Badge', true], ['Ember Badge', false]]);
    expect(shown(['leader-marina', 'leader-blaze'])).toEqual([['Splash Badge', true], ['Ember Badge', true]]);
  });

  it('TRAINERS holds every trainer in the file, by id', () => {
    expect(Object.keys(TRAINERS).sort()).toEqual(shippedTrainers.trainers.map((t) => t.id).sort());
  });
});

describe('validateTrainers', () => {
  it('accepts a good trainer and returns it typed', () => {
    const [t] = validateTrainers(file(coach()), data, maps);
    expect(t.name).toBe('Coach Flame');
    expect(t.team).toHaveLength(2);
  });

  it('accepts a trainer with no prize and no quiz, standing nowhere yet', () => {
    expect(problems(file(coach({ prize: undefined })), { town: map('town') })).toEqual([]);
  });

  it('names a creature that is not in creatures.json, in the team or the prize', () => {
    expect(problems(file(coach({ team: [{ species: 'nope', level: 5 }] })))).toEqual([
      'trainer "coach": team creature 1 "nope" is not in creatures.json',
    ]);
    expect(problems(file(coach({ prize: { species: 'nada', level: 5 } })))).toEqual([
      'trainer "coach": prize "nada" is not in creatures.json',
    ]);
  });

  it('wants levels from 1 to 20, whole numbers', () => {
    for (const level of [0, 21, 5.5, '5']) {
      expect(problems(file(coach({ team: [{ species: 'firey', level }] }))), String(level)).toEqual([
        'trainer "coach": team creature 1 needs a level from 1 to 20',
      ]);
    }
    expect(problems(file(coach({ prize: { species: 'firey', level: 25 } })))).toEqual([
      'trainer "coach": prize needs a level from 1 to 20',
    ]);
  });

  it('wants a team of 1 to 3 creatures', () => {
    expect(problems(file(coach({ team: [] })))).toEqual(['trainer "coach": team must have 1 to 3 creatures']);
    const four = Array.from({ length: 4 }, () => ({ species: 'firey', level: 5 }));
    expect(problems(file(coach({ team: four })))).toEqual(['trainer "coach": team must have 1 to 3 creatures']);
    expect(problems(file(coach({ team: 'firey' })))).toEqual(['trainer "coach": team must have 1 to 3 creatures']);
  });

  it('wants a picture file name, a name, a greeting, and one of rematchGreeting or doneGreeting', () => {
    expect(problems(file(coach({ image: undefined })))).toEqual([
      'trainer "coach": image must be a file name in public/trainers/ (like "coach.svg")',
    ]);
    expect(problems(file(coach({ image: '../x.svg' })))).toEqual([
      'trainer "coach": image must be a file name in public/trainers/ (like "coach.svg")',
    ]);
    expect(problems(file(coach({ name: ' ' })))).toEqual(['trainer "coach": missing name']);
    expect(problems(file(coach({ greeting: '' })))).toEqual(['trainer "coach": missing greeting']);
    expect(problems(file(coach({ rematchGreeting: undefined })))).toEqual([
      'trainer "coach": needs a rematchGreeting (battles again) or a doneGreeting (just talks once beaten)',
    ]);
    expect(problems(file(coach({ rematchGreeting: undefined, doneGreeting: 'Good luck with the leader!' })))).toEqual([]);
    expect(problems(file(coach({ doneGreeting: 'Good luck!' })))).toEqual([
      'trainer "coach": has both rematchGreeting and doneGreeting; keep one (doneGreeting means no rematch)',
    ]);
    expect(problems(file(coach({ rematchGreeting: '', doneGreeting: 'Good luck!' })))).toEqual([
      'trainer "coach": has both rematchGreeting and doneGreeting; keep one (doneGreeting means no rematch)',
    ]);
    expect(problems(file(coach({ rematchGreeting: undefined, doneGreeting: ' ' })))).toEqual([
      'trainer "coach": needs a rematchGreeting (battles again) or a doneGreeting (just talks once beaten)',
    ]);
  });

  it('accepts a badge with a name and an icon, and refuses a half-made one', () => {
    expect(problems(file(coach({ badge: { name: 'Splash Badge', icon: '💧' } })))).toEqual([]);
    expect(problems(file(coach({ badge: { name: 'Splash Badge' } })))).toEqual(['trainer "coach": badge needs a name and an icon']);
    expect(problems(file(coach({ badge: { name: ' ', icon: '💧' } })))).toEqual(['trainer "coach": badge needs a name and an icon']);
    expect(problems(file(coach({ badge: 'Splash Badge' })))).toEqual(['trainer "coach": badge needs a name and an icon']);
    expect(problems(file(coach({ badge: { name: 'Splash Badge', icon: '💧', colour: 'blue' } })))).toEqual([
      'trainer "coach": badge: unknown key "colour"',
    ]);
  });

  it('refuses a badge trainer who stands on no map (the badge could never be won)', () => {
    expect(problems(file(coach({ badge: { name: 'Splash Badge', icon: '💧' } })), {})).toEqual([
      'trainer "coach" gives a prize but stands on no map: add them to a map\'s npcs in src/data/maps.ts',
      'trainer "coach" gives a badge but stands on no map: add them to a map\'s npcs in src/data/maps.ts',
    ]);
  });

  it('refuses two trainers giving badges with the same name', () => {
    const second = coach({ id: 'coach-two', badge: { name: 'Splash Badge', icon: '🌊' }, prize: undefined });
    const twoMaps = { town: map('town', [{ id: 'coach', x: 0, y: 0 }, { id: 'coach-two', x: 1, y: 0 }]) };
    expect(problems(file(coach({ badge: { name: 'Splash Badge', icon: '💧' } }), second), twoMaps)).toEqual([
      'trainer "coach-two": badge "Splash Badge" is already given by another trainer',
    ]);
    // Names that look and sound the same count as the same.
    const lookalike = coach({ id: 'coach-two', badge: { name: ' splash badge ', icon: '🌊' }, prize: undefined });
    expect(problems(file(coach({ badge: { name: 'Splash Badge', icon: '💧' } }), lookalike), twoMaps)).toEqual([
      'trainer "coach-two": badge " splash badge " is already given by another trainer',
    ]);
  });

  it('refuses a misspelled key, which would otherwise quietly mean "no prize" or "no quiz"', () => {
    expect(problems(file(coach({ prise: { species: 'firey', level: 5 } })))).toEqual(['trainer "coach": unknown key "prise"']);
    expect(problems(file(coach({ team: [{ species: 'firey', lvl: 5, level: 5 }] })))).toEqual([
      'trainer "coach": team creature 1: unknown key "lvl"',
    ]);
    expect(problems(file(coach({ prize: { species: 'firey', level: 5, shiny: true } })))).toEqual([
      'trainer "coach": prize: unknown key "shiny"',
    ]);
  });

  it('knows the addition, subtraction and addition20 quizzes, nothing else', () => {
    expect(problems(file(coach({ quiz: 'addition' })))).toEqual([]);
    expect(problems(file(coach({ quiz: 'subtraction' })))).toEqual([]);
    expect(problems(file(coach({ quiz: 'addition20' })))).toEqual([]);
    expect(problems(file(coach({ quiz: 'spelling' })))).toEqual(['trainer "coach": quiz can only be "addition", "subtraction" or "addition20"']);
  });

  it('refuses a missing or badly written id, and the same id twice', () => {
    expect(problems(file(coach({ id: undefined, prize: undefined })), { town: map('town') })).toEqual(['trainer 1: missing id']);
    expect(problems(file(coach({ id: 'Coach Flame' })))[0]).toMatch(/id must be lowercase/);
    expect(problems(file(coach(), coach()))).toEqual(['duplicate trainer id "coach"']);
  });

  it('refuses someone standing on a map who is not in trainers.json', () => {
    const withStranger = { town: map('town', [{ id: 'coach', x: 0, y: 0 }, { id: 'stranger', x: 1, y: 0 }]) };
    expect(problems(file(coach()), withStranger)).toEqual(['map "town" has "stranger" standing on it, who is not in trainers.json']);
  });

  it('refuses a prize giver who stands on no map (the prize could never be won)', () => {
    expect(problems(file(coach()), { town: map('town') })).toEqual([
      'trainer "coach" gives a prize but stands on no map: add them to a map\'s npcs in src/data/maps.ts',
    ]);
  });

  it('lists every problem at once', () => {
    expect(problems(file(coach({ name: '', team: [] }), coach({ id: 'x', image: 'nope', prize: undefined })))).toEqual([
      'trainer "coach": missing name',
      'trainer "coach": team must have 1 to 3 creatures',
      'trainer "x": image must be a file name in public/trainers/ (like "x.svg")',
    ]);
  });

  it('refuses a file that is not an object with a trainers list', () => {
    expect(problems([])).toEqual(['file must contain a JSON object with a "trainers" list']);
    expect(problems({ trainers: {} })).toEqual(['file must contain a JSON object with a "trainers" list']);
  });
});

describe('trainerTeam', () => {
  const t = validateTrainers(file(coach()), data, maps)[0];

  it("is the trainer's creatures in order, at their levels, wide awake", () => {
    const team = trainerTeam(t, data);
    expect(team.map((c) => [c.speciesId, c.level])).toEqual([
      ['firey', 8],
      ['blazey', 10],
    ]);
    for (const c of team) expect(c.hp).toBe(c.maxHp);
  });

  it('refuses a creature missing from creatures.json', () => {
    expect(() => trainerTeam(t, { ...data, species: [data.species[0]] })).toThrow(/blazey/);
  });
});

describe('trainersById', () => {
  it('never throws on a broken file, so boot can still show what is wrong', () => {
    for (const raw of [null, [], 'x', {}, { trainers: {} }]) expect(trainersById(raw), String(raw)).toEqual({});
    const t = coach();
    expect(Object.keys(trainersById({ trainers: [null, 5, 'x', { name: 'no id' }, { id: 7 }, t] }))).toEqual(['coach']);
  });
});

describe('afterGreeting', () => {
  it('goes to the math quiz only for a trainer with one; everyone else battles right away', () => {
    const [t] = validateTrainers(file(coach()), data, maps);
    expect(afterGreeting(t, false)).toBe('battle');
    expect(afterGreeting(t, true)).toBe('battle');
    expect(afterGreeting({ ...t, quiz: 'addition' }, false)).toBe('quiz');
    expect(afterGreeting(TRAINERS['gold-kid'], true)).toBe('quiz');
  });

  it('just talks once a trainer with a doneGreeting is beaten (no quiz, no battle)', () => {
    const [t] = validateTrainers(file(coach({ rematchGreeting: undefined, doneGreeting: 'Good luck!', quiz: 'subtraction' })), data, maps);
    expect(afterGreeting(t, false)).toBe('quiz');
    expect(afterGreeting(t, true)).toBe('talk');
    expect(afterGreeting({ ...t, quiz: undefined }, true)).toBe('talk');
  });
});

describe('a trainer who wants to see a badge first (needsBadge)', () => {
  const badge = { name: 'Splash Badge', icon: '💧' };
  const leader = coach({ badge, prize: undefined });
  const guard = (patch: Record<string, unknown> = {}) =>
    coach({ id: 'guard', prize: undefined, needsBadge: 'coach', notYetGreeting: 'Come back with the Splash Badge!', ...patch });

  it('says so, and nothing starts, until that badge is won; then greets and battles like anyone', () => {
    const [, t] = validateTrainers(file(leader, guard()), data, maps);
    expect(talkTo(t, [])).toEqual({ say: 'Come back with the Splash Badge!', next: 'talk' });
    expect(talkTo(t, ['someone-else'])).toEqual({ say: 'Come back with the Splash Badge!', next: 'talk' });
    expect(talkTo(t, ['coach'])).toEqual({ say: t.greeting, next: 'battle' });
    expect(talkTo(t, ['coach', 'guard'])).toEqual({ say: t.rematchGreeting, next: 'battle' });
    expect(talkTo({ ...t, quiz: 'addition20' }, ['coach'])).toEqual({ say: t.greeting, next: 'quiz' });
  });

  it('changes nothing for a trainer without needsBadge', () => {
    const gold = TRAINERS['gold-kid'];
    expect(talkTo(gold, [])).toEqual({ say: gold.greeting, next: 'quiz' });
    expect(talkTo(gold, ['gold-kid'])).toEqual({ say: gold.rematchGreeting, next: 'quiz' });
    const splash = TRAINERS['splash-kid'];
    expect(talkTo(splash, [])).toEqual({ say: splash.greeting, next: 'battle' });
    expect(talkTo(splash, ['splash-kid'])).toEqual({ say: splash.doneGreeting, next: 'talk' });
  });

  it('refuses one of needsBadge and notYetGreeting without the other', () => {
    const both = 'trainer "guard": needsBadge and notYetGreeting go together: who gives the badge, and what to say until it is won';
    expect(problems(file(leader, guard({ notYetGreeting: undefined })))).toEqual([both]);
    expect(problems(file(leader, guard({ needsBadge: undefined })))).toEqual([both]);
    expect(problems(file(leader, guard({ notYetGreeting: ' ' })))).toEqual([both]);
    expect(problems(file(leader, guard({ needsBadge: 7 })))).toEqual([both]);
  });

  it('refuses a badge nobody else gives (they could never be battled)', () => {
    const wrong = (id: string) => `trainer "guard": needsBadge "${id}" is not another trainer who gives a badge`;
    expect(problems(file(leader, guard({ needsBadge: 'nobody' })))).toEqual([wrong('nobody')]);
    expect(problems(file(coach(), guard()))).toEqual([wrong('coach')]); // coach has no badge here
    const twoMaps = { town: map('town', [{ id: 'coach', x: 0, y: 0 }, { id: 'guard', x: 1, y: 0 }]) };
    expect(problems(file(leader, guard({ needsBadge: 'guard', badge: { name: 'Own Badge', icon: '🔥' } })), twoMaps)).toEqual([wrong('guard')]);
  });
});

describe('badgeList', () => {
  it('lists every badge in file order, earned once its trainer is beaten', () => {
    const list = validateTrainers(
      file(
        coach({ badge: { name: 'Splash Badge', icon: '💧' } }),
        coach({ id: 'walker', prize: undefined }),
        coach({ id: 'rocky', prize: undefined, badge: { name: 'Pebble Badge', icon: '🪨' } }),
      ),
      data,
      { town: map('town', [{ id: 'coach', x: 0, y: 0 }, { id: 'walker', x: 1, y: 0 }, { id: 'rocky', x: 2, y: 0 }]) },
    );
    expect(badgeList(list, [])).toEqual([
      { trainerId: 'coach', name: 'Splash Badge', icon: '💧', earned: false },
      { trainerId: 'rocky', name: 'Pebble Badge', icon: '🪨', earned: false },
    ]);
    expect(badgeList(list, ['walker', 'rocky']).map((b) => b.earned)).toEqual([false, true]);
  });
});

describe('trainerQuiz', () => {
  it("asks the trainer's own kind of questions", () => {
    const [sub] = validateTrainers(file(coach({ quiz: 'subtraction' })), data, maps);
    const [add] = validateTrainers(file(coach({ quiz: 'addition' })), data, maps);
    const rng = () => 0.5;
    expect(trainerQuiz(sub, rng).map((p) => p.kind)).toEqual(['subtraction', 'subtraction', 'subtraction']);
    expect(trainerQuiz(add, rng).map((p) => p.kind)).toEqual(['addition', 'addition', 'addition']);
    const [none] = validateTrainers(file(coach()), data, maps);
    expect(none.quiz).toBeUndefined();
    expect(trainerQuiz(none, rng).map((p) => p.kind)).toEqual(['addition', 'addition', 'addition']);
  });
});

describe('trainerGreeting', () => {
  const t = TRAINERS['gold-kid'] as TrainerDef;
  it('greets a first visit, and a rematch once beaten', () => {
    expect(trainerGreeting(t, false)).toBe(t.greeting);
    expect(trainerGreeting(t, true)).toBe(t.rematchGreeting);
  });

  it('says the doneGreeting once beaten, for a trainer that only talks after', () => {
    const [done] = validateTrainers(file(coach({ rematchGreeting: undefined, doneGreeting: 'Good luck with the leader!' })), data, maps);
    expect(trainerGreeting(done, false)).toBe("I'm Coach Flame! Let's battle!");
    expect(trainerGreeting(done, true)).toBe('Good luck with the leader!');
  });
});
