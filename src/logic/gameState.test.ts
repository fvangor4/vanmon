import { describe, expect, it } from 'vitest';
import { createCreature, type Creature, type CreatureData } from './creatures';
import { startBattle, type BattleState } from './battle';
import {
  addCaught,
  applyBattleOutcome,
  depositToBox,
  healAll,
  markSeen,
  newGame,
  PARTY_MAX,
  setLead,
  withdrawFromBox,
  type GameState,
} from './gameState';
import { START } from '../data/maps';
import { xpForWin } from './xp';
import { TRAINERS } from './trainers';

const data: CreatureData = {
  moves: [
    { id: 'bump', name: 'Bump', type: 'normal', power: 35 },
    { id: 'spark', name: 'Spark', type: 'fire', power: 45 },
    { id: 'splash', name: 'Splash', type: 'water', power: 45 },
  ],
  species: [
    { id: 'firey', name: 'Firey', type: 'fire', image: 'f.svg', baseStats: { hp: 50, attack: 50, defense: 50 }, moves: ['bump', 'spark'] },
    { id: 'watery', name: 'Watery', type: 'water', image: 'w.svg', baseStats: { hp: 50, attack: 50, defense: 50 }, moves: ['bump', 'splash'] },
  ],
};
const sp = (id: string) => data.species.find((s) => s.id === id)!;
const mon = (id: string, level = 5, hp?: number): Creature => {
  const c = createCreature(sp(id), level);
  return hp === undefined ? c : { ...c, hp };
};
const withParty = (party: Creature[], box: Creature[] = []): GameState => ({
  ...newGame(party[0]),
  party,
  box,
  book: Object.fromEntries([...party, ...box].map((c) => [c.speciesId, 'caught' as const])),
});

describe('newGame', () => {
  it('starts at the start spot with the starter in the party and in the Book as caught', () => {
    const starter = mon('firey');
    const g = newGame(starter);
    expect(g.party).toEqual([starter]);
    expect(g.box).toEqual([]);
    expect(g.book).toEqual({ firey: 'caught' });
    expect(g.position).toEqual(START);
    expect(g.npcsBeaten).toEqual([]);
  });
});

describe('markSeen', () => {
  it('records a newly seen species but never downgrades a caught one', () => {
    const g = newGame(mon('firey'));
    expect(markSeen(g, 'watery').book).toEqual({ firey: 'caught', watery: 'seen' });
    expect(markSeen(g, 'firey').book.firey).toBe('caught');
  });
});

describe('addCaught', () => {
  it('adds to the party while there is room and marks the Book', () => {
    const g = newGame(mon('firey'));
    const caught = mon('watery', 4, 3);
    const { state, where } = addCaught(g, caught);
    expect(where).toBe('party');
    expect(state.party.at(-1)).toEqual(caught);
    expect(state.book.watery).toBe('caught');
  });

  it(`sends the catch to the Box when the party already has ${PARTY_MAX}`, () => {
    const g = withParty(Array.from({ length: PARTY_MAX }, () => mon('firey')));
    const { state, where } = addCaught(g, mon('watery'));
    expect(where).toBe('box');
    expect(state.party).toHaveLength(PARTY_MAX);
    expect(state.box).toHaveLength(1);
  });
});

describe('healAll', () => {
  it('restores every creature in the party and the Box to full HP', () => {
    const g = withParty([mon('firey', 5, 0), mon('watery', 5, 3)], [mon('watery', 5, 1)]);
    const h = healAll(g);
    for (const c of [...h.party, ...h.box]) expect(c.hp).toBe(c.maxHp);
  });
});

describe('party and Box', () => {
  it('setLead moves a party creature to the front', () => {
    const a = mon('firey');
    const b = mon('watery');
    expect(setLead(withParty([a, b]), 1).party).toEqual([b, a]);
  });

  it('deposit moves a creature to the Box but always keeps one in the party', () => {
    const a = mon('firey');
    const b = mon('watery');
    const g = depositToBox(withParty([a, b]), 0);
    expect(g.party).toEqual([b]);
    expect(g.box).toEqual([a]);
    expect(() => depositToBox(g, 0)).toThrow();
  });

  it(`withdraw moves a Box creature into the party, up to ${PARTY_MAX}`, () => {
    const boxed = mon('watery');
    const g = withdrawFromBox(withParty([mon('firey')], [boxed]), 0);
    expect(g.party.at(-1)).toEqual(boxed);
    expect(g.box).toEqual([]);
    const full = withParty(Array.from({ length: PARTY_MAX }, () => mon('firey')), [boxed]);
    expect(() => withdrawFromBox(full, 0)).toThrow();
  });

  it('rejects bad slot numbers', () => {
    const g = withParty([mon('firey'), mon('watery')], [mon('watery')]);
    for (const bad of [3, -1, 0.5, Number.NaN]) {
      expect(() => setLead(g, bad)).toThrow(/slot/);
      expect(() => depositToBox(g, bad)).toThrow(/slot/);
      expect(() => withdrawFromBox(g, bad === 3 ? 1 : bad)).toThrow(/slot/);
    }
  });
});

describe('applyBattleOutcome', () => {
  /** A finished battle as the engine leaves it: a win has knocked out the foe with the active creature. */
  const finished = (g: GameState, wild: Creature, patch: Partial<BattleState>): BattleState => {
    const b: BattleState = { ...startBattle(g.party, { ...wild, hp: wild.maxHp }), wild, ...patch };
    if (b.outcome === 'won' && !patch.knockouts) b.knockouts = [{ partyIndex: b.activeIndex, speciesId: wild.speciesId, level: wild.level }];
    return b;
  };
  const ko = (partyIndex: number, speciesId: string, level: number) => ({ partyIndex, speciesId, level });

  it('XP: each foe put to sleep gives its XP to the creature that did it', () => {
    const g = withParty([mon('firey'), mon('firey'), mon('watery')]);
    const b = finished(g, mon('watery', 6, 0), { outcome: 'won', activeIndex: 1, knockouts: [ko(0, 'firey', 4), ko(1, 'watery', 6)] });
    const { state } = applyBattleOutcome(g, b, data);
    expect(state.party.map((c) => c.xp)).toEqual([xpForWin(4), xpForWin(6), 0]);
  });

  it('XP: one creature that put two foes to sleep gets both', () => {
    const g = withParty([mon('firey')]);
    const b = finished(g, mon('watery', 6, 0), { outcome: 'won', knockouts: [ko(0, 'firey', 2), ko(0, 'watery', 3)] });
    expect(applyBattleOutcome(g, b, data).state.party[0].xp).toBe(xpForWin(2) + xpForWin(3));
  });

  it('XP: kept after a loss or a run (beating 2 of 3 still counts)', () => {
    const g = withParty([mon('firey'), mon('firey')]);
    for (const outcome of ['lost', 'ran'] as const) {
      const b = finished(g, mon('watery'), { outcome, knockouts: [ko(1, 'firey', 4)] });
      expect(applyBattleOutcome(g, b, data).state.party[1].xp, outcome).toBe(xpForWin(4));
    }
  });

  it('XP: a creature that fell asleep after its knockout stays asleep after a win, even if it grows a level', () => {
    const g = withParty([{ ...mon('firey'), xp: 49 }, mon('firey')]);
    const b = finished(g, mon('watery', 5, 0), { outcome: 'won', activeIndex: 1, knockouts: [ko(0, 'firey', 5), ko(1, 'watery', 5)] });
    b.party[0] = { ...b.party[0], hp: 0 };
    const { state, levelUps } = applyBattleOutcome(g, b, data);
    expect(state.party[0].level).toBe(6);
    expect(state.party[0].hp).toBe(0);
    expect(levelUps).toEqual([{ partyIndex: 0, levels: [6] }]);
  });

  it('a creature asleep at the end of a won, run or catch battle is saved asleep, even after growing a level', () => {
    const g = withParty([{ ...mon('firey'), xp: 49 }, mon('firey')]);
    for (const outcome of ['won', 'ran', 'caught'] as const) {
      // Slot 0 put a foe to sleep (enough XP to grow) before it fell asleep itself.
      const b = finished(g, mon('watery', 5, outcome === 'won' ? 0 : 3), { outcome, activeIndex: 1, knockouts: [ko(0, 'firey', 5)] });
      b.party[0] = { ...b.party[0], hp: 0 };
      const saved = applyBattleOutcome(g, b, data).state.party[0];
      expect(saved.level, outcome).toBe(6);
      expect(saved.hp, outcome).toBe(0);
    }
  });

  it('level-ups: one entry per party slot, with every level it reached across its knockouts', () => {
    const g = withParty([{ ...mon('firey'), xp: 49 }, { ...mon('firey'), xp: 49 }, mon('firey')]);
    const b = finished(g, mon('watery', 20, 0), {
      outcome: 'won',
      knockouts: [ko(0, 'watery', 5), ko(1, 'watery', 5), ko(0, 'watery', 20)],
    });
    const { state, levelUps } = applyBattleOutcome(g, b, data);
    expect(levelUps.map((l) => l.partyIndex)).toEqual([0, 1]);
    const zero = levelUps[0].levels;
    expect(zero[0]).toBe(6);
    expect(zero.length).toBeGreaterThan(1);
    expect(zero).toEqual(Array.from({ length: zero.length }, (_, i) => 6 + i));
    expect(zero.at(-1)).toBe(state.party[0].level);
    expect(levelUps[1]).toEqual({ partyIndex: 1, levels: [6] });
  });

  it('marks every foe that came out as seen, not just the last one', () => {
    const g = withParty([mon('firey')]);
    const b = finished(g, mon('firey', 5, 0), { outcome: 'won', knockouts: [ko(0, 'watery', 4), ko(0, 'firey', 5)] });
    const g2 = { ...g, book: {} };
    expect(applyBattleOutcome(g2, b, data).state.book).toEqual({ watery: 'seen', firey: 'seen' });
  });

  it('won: keeps HP from the battle, marks the wild species seen, and gives XP to the creature that fought', () => {
    const g = withParty([mon('firey'), mon('firey')]);
    const wild = mon('watery', 5, 0);
    const b = finished(g, wild, { activeIndex: 1, outcome: 'won', wild });
    b.party[1] = { ...b.party[1], hp: 7 };
    const { state, levelUps } = applyBattleOutcome(g, b, data);
    expect(state.party[1].hp).toBe(7);
    expect(state.party[1].xp).toBe(xpForWin(5));
    expect(state.party[0].xp).toBe(0);
    expect(state.book.watery).toBe('seen');
    expect(levelUps).toEqual([]);
  });

  it('won: reports level-ups for the celebration', () => {
    const g = withParty([{ ...mon('firey'), xp: 49 }]);
    const wild = mon('watery', 5, 0);
    const { state, levelUps } = applyBattleOutcome(g, finished(g, wild, { outcome: 'won', wild }), data);
    expect(levelUps).toEqual([{ partyIndex: 0, levels: [6] }]);
    expect(state.party[0].level).toBe(6);
  });

  it('caught: keeps HP from the battle and adds the wild creature to the collection', () => {
    const g = withParty([mon('firey')]);
    const wild = mon('watery', 3, 2);
    const b = finished(g, wild, { outcome: 'caught', wild });
    b.party[0] = { ...b.party[0], hp: 6 };
    const { state } = applyBattleOutcome(g, b, data);
    expect(state.party[0].hp).toBe(6);
    expect(state.party).toHaveLength(2);
    expect(state.party[1]).toEqual(wild);
    expect(state.book.watery).toBe('caught');
  });

  it('ran: keeps HP from the battle and marks the species seen', () => {
    const g = withParty([mon('firey')]);
    const wild = mon('watery');
    const b = finished(g, wild, { outcome: 'ran' });
    b.party[0] = { ...b.party[0], hp: 5 };
    const { state } = applyBattleOutcome(g, b, data);
    expect(state.party[0].hp).toBe(5);
    expect(state.book.watery).toBe('seen');
  });

  it('lost: "your creatures got sleepy" — home, everyone fully healed, nothing lost', () => {
    const g = { ...withParty([mon('firey'), mon('watery')], [mon('watery', 5, 2)]), position: { map: 'route', x: 3, y: 3 } };
    const b = finished(g, mon('watery'), { outcome: 'lost' });
    b.party[0] = { ...b.party[0], hp: 0 };
    const { state } = applyBattleOutcome(g, b, data);
    expect(state.position).toEqual(START);
    for (const c of [...state.party, ...state.box]) expect(c.hp).toBe(c.maxHp);
    expect(state.party.map((c) => c.uid)).toEqual(g.party.map((c) => c.uid));
    expect(state.box.map((c) => c.uid)).toEqual(g.box.map((c) => c.uid));
    expect(state.book).toEqual(g.book); // watery was already caught; nothing lost
  });

  it('lost: a newly met species is still remembered as seen', () => {
    const g = withParty([mon('firey')]);
    const b = finished(g, mon('watery'), { outcome: 'lost' });
    expect(applyBattleOutcome(g, b, data).state.book).toEqual({ firey: 'caught', watery: 'seen' });
  });

  it('refuses a battle result for a different party, or with a bad active slot', () => {
    const g = withParty([mon('firey'), mon('watery')]);
    const b = finished(g, mon('watery'), { outcome: 'ran' });
    expect(() => applyBattleOutcome(depositToBox(g, 1), b, data)).toThrow(/different party/);
    expect(() => applyBattleOutcome(g, { ...b, activeIndex: 4 }, data)).toThrow(/slot/);
  });

  it('refuses a battle that has not finished', () => {
    const g = withParty([mon('firey')]);
    expect(() => applyBattleOutcome(g, startBattle(g.party, mon('watery')), data)).toThrow();
  });

  it('does not change the state passed in, for any outcome', () => {
    for (const outcome of ['won', 'caught', 'ran', 'lost'] as const) {
      const g = withParty([{ ...mon('firey'), xp: 49 }]);
      const before = structuredClone(g);
      const wild = mon('watery', 3, outcome === 'won' ? 0 : 2);
      applyBattleOutcome(g, finished(g, wild, { outcome, wild }), data);
      expect(g, outcome).toEqual(before);
    }
  });
});

describe('applyBattleOutcome in a Gold Kid battle', () => {
  const npcData: CreatureData = {
    ...data,
    species: [
      ...data.species,
      { id: 'super-shadehog', name: 'Super Shadehog', type: 'fire', image: 's.svg', baseStats: { hp: 55, attack: 65, defense: 45 }, moves: ['bump', 'spark'], wild: false },
    ],
  };
  const hog = (level = 5, hp?: number) => {
    const c = createCreature(npcData.species[2], level);
    return hp === undefined ? c : { ...c, hp };
  };
  const away = { map: 'route', x: 5, y: 5 };
  const npcBattle = (g: GameState, outcome: BattleState['outcome'], foe = hog(5, 0)): BattleState => ({
    ...startBattle(g.party, { ...foe, hp: foe.maxHp }, { npcId: 'gold-kid' }),
    wild: foe,
    outcome,
    knockouts: outcome === 'won' ? [{ partyIndex: 0, speciesId: foe.speciesId, level: foe.level }] : [],
  });

  it("first win: XP, plus a fresh Super Shadehog at the prize's level in trainers.json, and the win is remembered", () => {
    expect(TRAINERS['gold-kid'].prize).toEqual({ species: 'super-shadehog', level: 6 });
    const g = { ...withParty([mon('firey')]), position: away };
    const { state, prize } = applyBattleOutcome(g, npcBattle(g, 'won', hog(7, 0)), npcData);
    expect(state.party[0].xp).toBe(xpForWin(7));
    expect(state.party).toHaveLength(2);
    // The prize level comes from the trainer, not from the creature it battled with.
    expect(state.party[1]).toMatchObject({ speciesId: 'super-shadehog', level: 6, xp: 0 });
    expect(state.party[1].hp).toBe(state.party[1].maxHp);
    expect(state.party[1].uid).not.toBe(state.party[0].uid);
    expect(prize).toEqual({ creature: state.party[1], where: 'party' });
    expect(state.book['super-shadehog']).toBe('caught');
    expect(state.npcsBeaten).toEqual(['gold-kid']);
    expect(state.position).toEqual(away);
  });

  it('first win with a full party: the prize goes to the Box', () => {
    const g = withParty(Array.from({ length: PARTY_MAX }, () => mon('firey')));
    const { state, prize } = applyBattleOutcome(g, npcBattle(g, 'won'), npcData);
    expect(state.party).toHaveLength(PARTY_MAX);
    expect(state.box.map((c) => c.speciesId)).toEqual(['super-shadehog']);
    expect(prize?.where).toBe('box');
  });

  it('a trainer with no prize: the first win is still remembered, and nothing is given', () => {
    TRAINERS.walker = { ...TRAINERS['gold-kid'], id: 'walker', prize: undefined };
    try {
      const g = withParty([mon('firey')]);
      const b = { ...npcBattle(g, 'won'), npcId: 'walker' };
      const { state, prize } = applyBattleOutcome(g, b, npcData);
      expect(prize).toBeUndefined();
      expect(state.party).toHaveLength(1);
      expect(state.box).toEqual([]);
      expect(state.npcsBeaten).toEqual(['walker']);
    } finally {
      delete TRAINERS.walker;
    }
  });

  it('a rematch win gives XP but never a second Super Shadehog', () => {
    const g = { ...withParty([mon('firey')]), npcsBeaten: ['gold-kid'] };
    const { state, prize } = applyBattleOutcome(g, npcBattle(g, 'won'), npcData);
    expect(state.party[0].xp).toBe(xpForWin(5));
    expect(state.party).toHaveLength(1);
    expect(state.box).toEqual([]);
    expect(prize).toBeUndefined();
    expect(state.npcsBeaten).toEqual(['gold-kid']);
  });

  it('a loss heals everyone and leaves the player where they are (next to the Gold Kid)', () => {
    const g = { ...withParty([mon('firey'), mon('watery', 5, 3)], [mon('watery', 2, 1)]), position: away };
    const b = npcBattle(g, 'lost', hog(5));
    b.party[0] = { ...b.party[0], hp: 0 };
    const { state, prize } = applyBattleOutcome(g, b, npcData);
    expect(state.position).toEqual(away);
    for (const c of [...state.party, ...state.box]) expect(c.hp).toBe(c.maxHp);
    expect(state.npcsBeaten).toEqual([]);
    expect(prize).toBeUndefined();
  });

  it('a wild loss still sends the player home', () => {
    const g = { ...withParty([mon('firey')]), position: away };
    const b = { ...npcBattle(g, 'lost', hog(5)), npcId: undefined };
    expect(applyBattleOutcome(g, b, npcData).state.position).toEqual(START);
  });

  it('running away only records Super Shadehog as seen in the Book', () => {
    const g = { ...withParty([mon('firey', 5, 4)], [mon('watery', 2, 1)]), position: away };
    const { state, prize } = applyBattleOutcome(g, npcBattle(g, 'ran', hog(5)), npcData);
    expect(state).toEqual({ ...g, book: { ...g.book, 'super-shadehog': 'seen' } });
    expect(prize).toBeUndefined();
  });

  it('refuses an unknown NPC, even one named like a built-in object key', () => {
    const g = withParty([mon('firey')]);
    for (const npcId of ['nobody', 'constructor', 'toString']) {
      expect(() => applyBattleOutcome(g, { ...npcBattle(g, 'lost'), npcId }, npcData), npcId).toThrow(`unknown NPC "${npcId}"`);
    }
  });

  it("refuses a first win when the prize creature is missing from creatures.json", () => {
    const g = withParty([mon('firey')]);
    expect(() => applyBattleOutcome(g, npcBattle(g, 'won'), data)).toThrow('unknown species "super-shadehog"');
  });

  it('a first win against a badge trainer gives the badge, once; a rematch or a loss gives none', () => {
    TRAINERS.leader = { ...TRAINERS['gold-kid'], id: 'leader', name: 'Leader Marina', prize: undefined, badge: { name: 'Splash Badge', icon: '💧' } };
    try {
      const g = withParty([mon('firey')]);
      const first = applyBattleOutcome(g, { ...npcBattle(g, 'won'), npcId: 'leader' }, npcData);
      expect(first.badge).toEqual({ name: 'Splash Badge', icon: '💧' });
      expect(first.state.npcsBeaten).toEqual(['leader']);
      // The badge is the npcsBeaten entry: nothing new is saved.
      expect(Object.keys(first.state).sort()).toEqual(['book', 'box', 'npcsBeaten', 'party', 'position']);
      const again = applyBattleOutcome(first.state, { ...npcBattle(first.state, 'won'), npcId: 'leader' }, npcData);
      expect(again.badge).toBeUndefined();
      expect(applyBattleOutcome(g, { ...npcBattle(g, 'lost'), npcId: 'leader' }, npcData).badge).toBeUndefined();
    } finally {
      delete TRAINERS.leader;
    }
  });

  it('a trainer without a badge gives none', () => {
    const g = withParty([mon('firey')]);
    expect(applyBattleOutcome(g, npcBattle(g, 'won'), npcData).badge).toBeUndefined();
  });

  it('refuses a "caught" result from an NPC battle', () => {
    const g = withParty([mon('firey')]);
    expect(() => applyBattleOutcome(g, npcBattle(g, 'caught', hog(5)), npcData)).toThrow(/catch/);
  });
});
