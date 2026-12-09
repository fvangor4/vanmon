import { describe, expect, it } from 'vitest';
import { createCreature, type Creature, type CreatureData } from './creatures';
import { makeBattleContext, startBattle, takeTurn, WILD_DAMAGE_SCALE, type BattleState } from './battle';

const data: CreatureData = {
  moves: [
    { id: 'bump', name: 'Bump', type: 'normal', power: 35 },
    { id: 'spark', name: 'Spark', type: 'fire', power: 45 },
    { id: 'splash', name: 'Splash', type: 'water', power: 45 },
    { id: 'leafy', name: 'Leafy', type: 'leaf', power: 45 },
  ],
  species: [
    { id: 'firey', name: 'Firey', type: 'fire', image: 'f.svg', baseStats: { hp: 50, attack: 50, defense: 50 }, moves: ['bump', 'spark'] },
    { id: 'watery', name: 'Watery', type: 'water', image: 'w.svg', baseStats: { hp: 50, attack: 50, defense: 50 }, moves: ['bump', 'splash'] },
    { id: 'leafy', name: 'Leafy', type: 'leaf', image: 'l.svg', baseStats: { hp: 50, attack: 50, defense: 50 }, moves: ['bump', 'leafy'] },
  ],
};
const sp = (id: string) => data.species.find((s) => s.id === id)!;
/** rng that always returns n (just under 1 = top damage roll, picks the last move). */
const always = (n: number) => () => n;
const ctx = (n = 0.999) => makeBattleContext(data, always(n));
/** rng that returns the given values in order (then repeats the last one). */
const seq = (...values: number[]) => {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
};

function mon(id: string, level = 5, hp?: number): Creature {
  const c = createCreature(sp(id), level);
  return hp === undefined ? c : { ...c, hp };
}

describe('startBattle', () => {
  it('leads with the first creature that is awake', () => {
    const s = startBattle([mon('firey', 5, 0), mon('watery')], mon('leafy'));
    expect(s.activeIndex).toBe(1);
    expect(s.outcome).toBeNull();
  });

  it('refuses to start when every party creature is asleep', () => {
    expect(() => startBattle([mon('firey', 5, 0)], mon('leafy'))).toThrow();
  });

  it('does not mutate the creatures passed in', () => {
    const party = [mon('firey')];
    const wild = mon('leafy');
    startBattle(party, wild);
    expect(party[0].hp).toBe(party[0].maxHp);
    expect(wild.hp).toBe(wild.maxHp);
  });

  it('refuses a wild creature that is already asleep', () => {
    expect(() => startBattle([mon('firey')], mon('leafy', 5, 0))).toThrow();
  });
});

describe('fight', () => {
  it('player hits first, then the wild creature hits back with a random move', () => {
    const s = startBattle([mon('firey')], mon('watery'));
    const { state, events } = takeTurn(s, { kind: 'fight', moveIndex: 0 }, ctx());
    expect(events.map((e) => e.kind)).toEqual(['move', 'damage', 'move', 'damage']);
    expect(events[0]).toMatchObject({ side: 'player', moveName: 'Bump' });
    expect(events[1]).toMatchObject({ target: 'wild', effectiveness: 'normal' });
    // rng 0.999 picks the wild creature's last move (Splash: water on fire = super)
    expect(events[2]).toMatchObject({ side: 'wild', moveName: 'Splash' });
    expect(events[3]).toMatchObject({ target: 'player', effectiveness: 'super' });
    expect(state.wild.hp).toBe(s.wild.hp - (events[1] as any).amount);
    expect(state.party[0].hp).toBe(s.party[0].hp - (events[3] as any).amount);
  });

  it('leaves the previous turn\'s state untouched', () => {
    const s = startBattle([mon('firey')], mon('watery'));
    const before = structuredClone(s);
    takeTurn(s, { kind: 'fight', moveIndex: 0 }, ctx());
    expect(s).toEqual(before);
  });

  it('the wild creature picks its move at random across its moves', () => {
    const s = startBattle([mon('firey')], mon('watery'));
    // rng calls: player damage roll, wild move pick, wild damage roll
    const low = takeTurn(s, { kind: 'fight', moveIndex: 0 }, makeBattleContext(data, seq(0.5, 0.1, 0.5))).events;
    const high = takeTurn(s, { kind: 'fight', moveIndex: 0 }, makeBattleContext(data, seq(0.5, 0.9, 0.5))).events;
    expect(low[2]).toMatchObject({ side: 'wild', moveName: 'Bump' });
    expect(high[2]).toMatchObject({ side: 'wild', moveName: 'Splash' });
  });

  it('refuses an rng outside [0, 1) for the wild move pick', () => {
    const s = startBattle([mon('firey')], mon('watery'));
    expect(() => takeTurn(s, { kind: 'fight', moveIndex: 0 }, makeBattleContext(data, seq(0.5, 1)))).toThrow(RangeError);
    expect(() => takeTurn(s, { kind: 'fight', moveIndex: 0 }, makeBattleContext(data, seq(0.5, -0.2)))).toThrow(RangeError);
  });

  it('reports super effective hits from the player', () => {
    const s = startBattle([mon('firey')], mon('leafy'));
    const { events } = takeTurn(s, { kind: 'fight', moveIndex: 1 }, ctx());
    expect(events[1]).toMatchObject({ target: 'wild', effectiveness: 'super' });
  });

  it('softens wild damage to 60% so fights are gentle', () => {
    expect(WILD_DAMAGE_SCALE).toBe(0.6);
    // level 5 equal stats, Spark (45, fire on fire = neutral): player hits 5, wild hits floor(5 × 0.6) = 3
    const t = takeTurn(startBattle([mon('firey')], mon('firey')), { kind: 'fight', moveIndex: 1 }, ctx()).events;
    expect((t[1] as any).amount).toBe(5);
    expect((t[3] as any).amount).toBe(3);
    // same creature, same move: the player's hit vs the wild's hit
    const s = startBattle([mon('firey')], mon('firey'));
    const { events } = takeTurn(s, { kind: 'fight', moveIndex: 1 }, ctx());
    const playerHit = (events[1] as any).amount;
    const wildHit = (events[3] as any).amount;
    expect(wildHit).toBe(Math.max(1, Math.floor(playerHit * WILD_DAMAGE_SCALE)));
  });

  it('wins when the wild creature runs out of HP, and it does not hit back', () => {
    const s = startBattle([mon('firey')], mon('leafy', 5, 1));
    const { state, events } = takeTurn(s, { kind: 'fight', moveIndex: 0 }, ctx());
    expect(events.map((e) => e.kind)).toEqual(['move', 'damage', 'faint', 'won']);
    expect(state.wild.hp).toBe(0);
    expect(state.outcome).toBe('won');
    expect(state.knockouts).toEqual([{ partyIndex: 0, speciesId: 'leafy', level: 5 }]);
    expect(state.party[0].hp).toBe(s.party[0].hp);
  });

  it('loses (nap time) when the last awake creature runs out of HP', () => {
    const s = startBattle([mon('firey', 5, 1), mon('watery', 5, 0)], mon('watery'));
    const { state, events } = takeTurn(s, { kind: 'fight', moveIndex: 0 }, ctx());
    expect(events.slice(-2).map((e) => e.kind)).toEqual(['faint', 'lost']);
    expect(events.at(-2)).toMatchObject({ side: 'player' });
    expect(state.party[0].hp).toBe(0);
    expect(state.outcome).toBe('lost');
    expect(state.mustPick).toBeFalsy();
  });

  it('never drops HP below 0 and reports only the HP actually lost', () => {
    const s = startBattle([mon('firey', 20)], mon('leafy', 2, 3));
    const { state, events } = takeTurn(s, { kind: 'fight', moveIndex: 1 }, ctx());
    expect(state.wild.hp).toBe(0);
    expect(events[1]).toMatchObject({ kind: 'damage', target: 'wild', amount: 3, hpAfter: 0 });
  });
});

describe('swap', () => {
  it('switches the active creature, then the wild creature attacks the new one', () => {
    const s = startBattle([mon('firey'), mon('leafy')], mon('watery'));
    const { state, events } = takeTurn(s, { kind: 'swap', partyIndex: 1 }, ctx());
    expect(events[0]).toEqual({ kind: 'swap', partyIndex: 1 });
    expect(state.activeIndex).toBe(1);
    expect(events.at(-1)).toMatchObject({ kind: 'damage', target: 'player', effectiveness: 'weak' });
    expect(state.party[1].hp).toBeLessThan(s.party[1].hp);
    expect(state.party[0].hp).toBe(s.party[0].hp);
  });

  it('loses if the creature swapped in runs out of HP and nobody else is awake', () => {
    const s = startBattle([mon('firey'), mon('leafy', 5, 1)], mon('watery'));
    const tired = { ...s, party: [{ ...s.party[0], hp: 0 }, s.party[1]] };
    const { state, events } = takeTurn(tired, { kind: 'swap', partyIndex: 1 }, ctx());
    expect(events.map((e) => e.kind)).toEqual(['swap', 'move', 'damage', 'faint', 'lost']);
    expect(state.outcome).toBe('lost');
    expect(state.party[1].hp).toBe(0);
  });

  it('rejects swapping to the current, a sleeping, or a missing creature', () => {
    const s = startBattle([mon('firey'), mon('leafy', 5, 0)], mon('watery'));
    expect(() => takeTurn(s, { kind: 'swap', partyIndex: 0 }, ctx())).toThrow();
    expect(() => takeTurn(s, { kind: 'swap', partyIndex: 1 }, ctx())).toThrow();
    expect(() => takeTurn(s, { kind: 'swap', partyIndex: 5 }, ctx())).toThrow();
  });
});

describe('when your creature faints', () => {
  it('asks you to pick the next one while another is still awake, instead of losing', () => {
    const s = startBattle([mon('firey', 5, 1), mon('watery', 5, 0), mon('leafy')], mon('watery'));
    const { state, events } = takeTurn(s, { kind: 'fight', moveIndex: 0 }, ctx());
    expect(events.slice(-2)).toEqual([{ kind: 'faint', side: 'player' }, { kind: 'pickNext' }]);
    expect(state.outcome).toBeNull();
    expect(state.mustPick).toBe(true);
    expect(state.party[0].hp).toBe(0);
  });

  it('the pick brings the new creature out and the foe does not get a free hit', () => {
    const s = startBattle([mon('firey', 5, 1), mon('leafy')], mon('watery'));
    const fainted = takeTurn(s, { kind: 'fight', moveIndex: 0 }, ctx()).state;
    const { state, events } = takeTurn(fainted, { kind: 'swap', partyIndex: 1 }, ctx());
    expect(events).toEqual([{ kind: 'swap', partyIndex: 1 }]);
    expect(state.activeIndex).toBe(1);
    // Back to the same shape as a battle that never needed a pick.
    expect(state).not.toHaveProperty('mustPick');
    expect(state.party[1].hp).toBe(s.party[1].hp);
    expect(state.wild.hp).toBe(fainted.wild.hp);
  });

  it('only a pick of an awake creature is accepted while waiting for one', () => {
    const s = startBattle([mon('firey', 5, 1), mon('watery', 5, 0), mon('leafy')], mon('watery'));
    const fainted = takeTurn(s, { kind: 'fight', moveIndex: 0 }, ctx()).state;
    expect(() => takeTurn(fainted, { kind: 'swap', partyIndex: 0 }, ctx())).toThrow(/already out/);
    expect(() => takeTurn(fainted, { kind: 'swap', partyIndex: 1 }, ctx())).toThrow(/asleep/);
    expect(() => takeTurn(fainted, { kind: 'fight', moveIndex: 0 }, ctx())).toThrow(/pick/);
    expect(() => takeTurn(fainted, { kind: 'catch' }, ctx())).toThrow(/pick/);
    expect(() => takeTurn(fainted, { kind: 'run' }, ctx())).toThrow(/pick/);
  });

  it('goes on through the whole party and is lost only when everyone is asleep', () => {
    let s: BattleState = startBattle([mon('firey', 5, 1), mon('leafy', 5, 1)], mon('watery'));
    s = takeTurn(s, { kind: 'fight', moveIndex: 0 }, ctx()).state;
    expect(s.outcome).toBeNull();
    s = takeTurn(s, { kind: 'swap', partyIndex: 1 }, ctx()).state;
    const last = takeTurn(s, { kind: 'fight', moveIndex: 0 }, ctx());
    expect(last.events.slice(-2).map((e) => e.kind)).toEqual(['faint', 'lost']);
    expect(last.state.outcome).toBe('lost');
  });

  it('asks for a pick when the creature you chose to swap in falls asleep', () => {
    const s = startBattle([mon('firey'), mon('leafy', 5, 1)], mon('watery'));
    const { state, events } = takeTurn(s, { kind: 'swap', partyIndex: 1 }, ctx());
    expect(events.map((e) => e.kind)).toEqual(['swap', 'move', 'damage', 'faint', 'pickNext']);
    expect(state.outcome).toBeNull();
    expect(state.mustPick).toBe(true);
  });

  it('works the same in a trainer battle', () => {
    const s = startBattle([mon('firey', 5, 1), mon('leafy')], mon('watery'), { npcId: 'gold-kid' });
    const { state, events } = takeTurn(s, { kind: 'fight', moveIndex: 0 }, ctx());
    expect(events.at(-1)).toEqual({ kind: 'pickNext' });
    expect(state.outcome).toBeNull();
    expect(state.mustPick).toBe(true);
  });

  it('works the same after a failed catch in a wild battle', () => {
    const s = startBattle([mon('firey', 5, 1), mon('leafy')], mon('watery'));
    const { state, events } = takeTurn(s, { kind: 'catch' }, makeBattleContext(data, seq(0.99, 0.5, 0.5)));
    expect(events.at(-1)).toEqual({ kind: 'pickNext' });
    expect(state.mustPick).toBe(true);
  });
});

describe('NPC battles', () => {
  it('remember which NPC is battling', () => {
    expect(startBattle([mon('firey')], mon('leafy'), { npcId: 'gold-kid' }).npcId).toBe('gold-kid');
    expect(startBattle([mon('firey')], mon('leafy')).npcId).toBeUndefined();
  });

  it("can't catch an NPC's creature, but can still run", () => {
    const s = startBattle([mon('firey')], mon('leafy'), { npcId: 'gold-kid' });
    expect(() => takeTurn(s, { kind: 'catch' }, makeBattleContext(data, seq(0, 0, 0)))).toThrow(/catch/);
    expect(takeTurn(s, { kind: 'run' }, ctx()).state.outcome).toBe('ran');
  });

  it('keep the NPC id through turns', () => {
    const s = startBattle([mon('firey')], mon('leafy'), { npcId: 'gold-kid' });
    expect(takeTurn(s, { kind: 'fight', moveIndex: 0 }, ctx(0.5)).state.npcId).toBe('gold-kid');
  });
});

describe('trainer teams', () => {
  const team = () => [mon('leafy', 5, 1), mon('watery', 5, 1), mon('firey', 5, 1)];

  it('starts with the first creature out and the rest waiting', () => {
    const s = startBattle([mon('firey')], team(), { npcId: 'gk' });
    expect(s.wild.speciesId).toBe('leafy');
    expect(s.bench.map((c) => c.speciesId)).toEqual(['watery', 'firey']);
    expect(s.knockouts).toEqual([]);
  });

  it('a wild battle is a team of one', () => {
    const s = startBattle([mon('firey')], mon('leafy'));
    expect(s.bench).toEqual([]);
  });

  it('sends in the next creature when one falls asleep, and the new one does not attack that turn', () => {
    const s = startBattle([mon('firey')], team(), { npcId: 'gk' });
    const { state, events } = takeTurn(s, { kind: 'fight', moveIndex: 0 }, ctx());
    expect(events.map((e) => e.kind)).toEqual(['move', 'damage', 'faint', 'foeNext']);
    expect(events.at(-1)).toMatchObject({ kind: 'foeNext', creature: { speciesId: 'watery' } });
    expect(state.outcome).toBeNull();
    expect(state.wild.speciesId).toBe('watery');
    expect(state.wild.hp).toBe(1);
    expect(state.bench.map((c) => c.speciesId)).toEqual(['firey']);
    expect(state.party[0].hp).toBe(s.party[0].hp);
  });

  it('is won only after the whole team is asleep', () => {
    let s: BattleState = startBattle([mon('firey')], team(), { npcId: 'gk' });
    s = takeTurn(s, { kind: 'fight', moveIndex: 0 }, ctx()).state;
    const second = takeTurn(s, { kind: 'fight', moveIndex: 0 }, ctx());
    expect(second.events.at(-1)).toMatchObject({ kind: 'foeNext', creature: { speciesId: 'firey' } });
    s = second.state;
    expect(s.outcome).toBeNull();
    expect(s.wild.speciesId).toBe('firey');
    const last = takeTurn(s, { kind: 'fight', moveIndex: 0 }, ctx());
    expect(last.events.slice(-2).map((e) => e.kind)).toEqual(['faint', 'won']);
    expect(last.state.outcome).toBe('won');
    expect(last.state.bench).toEqual([]);
  });

  it('records each knockout with the party slot of the creature that did it', () => {
    let s: BattleState = startBattle([mon('firey'), mon('leafy', 7)], [mon('leafy', 4, 1), mon('watery', 6, 1)], { npcId: 'gk' });
    s = takeTurn(s, { kind: 'fight', moveIndex: 0 }, ctx()).state;
    s = takeTurn(s, { kind: 'swap', partyIndex: 1 }, ctx(0.5)).state;
    s = takeTurn(s, { kind: 'fight', moveIndex: 0 }, ctx()).state;
    expect(s.outcome).toBe('won');
    expect(s.knockouts).toEqual([
      { partyIndex: 0, speciesId: 'leafy', level: 4 },
      { partyIndex: 1, speciesId: 'watery', level: 6 },
    ]);
  });

  it('refuses a team with no creatures, or one that starts asleep', () => {
    expect(() => startBattle([mon('firey')], [], { npcId: 'gk' })).toThrow();
    expect(() => startBattle([mon('firey')], [mon('leafy'), mon('watery', 5, 0)], { npcId: 'gk' })).toThrow();
  });

  it('copies the team passed in, and a turn leaves the previous state alone', () => {
    const t = team();
    const s = startBattle([mon('firey')], t, { npcId: 'gk' });
    s.wild.hp = 99;
    s.bench[0].hp = 99;
    expect(t.map((c) => c.hp)).toEqual([1, 1, 1]);
    const fresh = startBattle([mon('firey')], team(), { npcId: 'gk' });
    const before = structuredClone(fresh);
    takeTurn(fresh, { kind: 'fight', moveIndex: 0 }, ctx());
    expect(fresh).toEqual(before);
  });
});

describe('catch', () => {
  it('catches the wild creature after 3 wiggles and ends the battle', () => {
    const s = startBattle([mon('firey')], mon('watery'));
    const { state, events } = takeTurn(s, { kind: 'catch' }, makeBattleContext(data, seq(0, 0, 0)));
    expect(events).toEqual([{ kind: 'catch', wiggles: 3, caught: true }]);
    expect(state.outcome).toBe('caught');
    expect(state.wild.speciesId).toBe('watery');
  });

  it('when it breaks free, the battle goes on and the wild creature takes its turn', () => {
    const s = startBattle([mon('firey')], mon('watery'));
    // wiggle rolls: pass, fail → 1 wiggle; then wild move pick + damage roll
    const { state, events } = takeTurn(s, { kind: 'catch' }, makeBattleContext(data, seq(0.1, 0.99, 0.1, 0.5)));
    expect(events[0]).toEqual({ kind: 'catch', wiggles: 1, caught: false });
    expect(events.slice(1).map((e) => e.kind)).toEqual(['move', 'damage']);
    expect(state.outcome).toBeNull();
    expect(state.party[0].hp).toBeLessThan(s.party[0].hp);
  });

  it('can still lose if the wild creature knocks you out after breaking free', () => {
    const s = startBattle([mon('firey', 5, 1)], mon('watery'));
    const { state, events } = takeTurn(s, { kind: 'catch' }, makeBattleContext(data, seq(0.99, 0.5, 0.5)));
    expect(events.slice(-2).map((e) => e.kind)).toEqual(['faint', 'lost']);
    expect(state.outcome).toBe('lost');
  });

  it('gets easier when the wild creature is tired', () => {
    // a 0.9 roll fails a full-HP wiggle (≈0.843) but passes a 1-HP one (≈0.98)
    const tired = startBattle([mon('firey')], mon('watery', 5, 1));
    const fresh = startBattle([mon('firey')], mon('watery'));
    expect(takeTurn(tired, { kind: 'catch' }, makeBattleContext(data, seq(0.9, 0.9, 0.9))).state.outcome).toBe('caught');
    const freshTry = takeTurn(fresh, { kind: 'catch' }, makeBattleContext(data, seq(0.9, 0.5, 0.5)));
    expect(freshTry.events[0]).toEqual({ kind: 'catch', wiggles: 0, caught: false });
    expect(freshTry.state.outcome).toBeNull();
  });

  it('lets you try again after it breaks free', () => {
    const s = startBattle([mon('firey')], mon('watery'));
    const first = takeTurn(s, { kind: 'catch' }, makeBattleContext(data, seq(0.99, 0.5, 0.5)));
    const second = takeTurn(first.state, { kind: 'catch' }, makeBattleContext(data, seq(0, 0, 0)));
    expect(second.state.outcome).toBe('caught');
  });
});

describe('run', () => {
  it('always gets away', () => {
    const s = startBattle([mon('firey')], mon('watery'));
    const { state, events } = takeTurn(s, { kind: 'run' }, ctx());
    expect(events).toEqual([{ kind: 'ran' }]);
    expect(state.outcome).toBe('ran');
  });
});

describe('after the battle ends', () => {
  it('refuses more actions', () => {
    let s: BattleState = startBattle([mon('firey')], mon('watery'));
    s = takeTurn(s, { kind: 'run' }, ctx()).state;
    expect(() => takeTurn(s, { kind: 'fight', moveIndex: 0 }, ctx())).toThrow();
  });
});

describe('makeBattleContext', () => {
  it('names unknown species and moves', () => {
    const c = ctx();
    expect(() => c.species('nope')).toThrow(/unknown species "nope"/);
    expect(() => c.move('nada')).toThrow(/unknown move "nada"/);
    expect(c.move('bump').name).toBe('Bump');
  });
});

describe('takeTurn input checks', () => {
  it('rejects a move index the creature does not have', () => {
    const s = startBattle([mon('firey')], mon('watery'));
    expect(() => takeTurn(s, { kind: 'fight', moveIndex: 2 }, ctx())).toThrow();
  });
});
