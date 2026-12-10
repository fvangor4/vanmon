import { describe, expect, it } from 'vitest';
import { badgeText, battleText, boxText, creatureKind, levelUpText, npcIntroText, prizeText, TYPE_COLOR, TYPE_ICON, typeLabel } from './battleText';
import { CREATURE_TYPES } from './creatures';

const names = { player: (i: number) => ['Emberpup', 'Puddlefin'][i], active: 0, wild: 'Leafbun' };

describe('battleText', () => {
  it('names who used which move', () => {
    expect(battleText({ kind: 'move', side: 'player', moveId: 'spark', moveName: 'Spark' }, names)).toBe('Emberpup used Spark!');
    expect(battleText({ kind: 'move', side: 'wild', moveId: 'bump', moveName: 'Bump' }, names)).toBe('The wild Leafbun used Bump!');
  });

  it('cheers super effective hits, notes weak ones, and stays quiet otherwise', () => {
    const hit = { kind: 'damage', target: 'wild', amount: 5, hpAfter: 3 } as const;
    expect(battleText({ ...hit, effectiveness: 'super' }, names)).toBe('💥 Super effective!');
    expect(battleText({ ...hit, effectiveness: 'weak' }, names)).toBe('Not very effective…');
    expect(battleText({ ...hit, effectiveness: 'normal' }, names)).toBeNull();
  });

  it('says who got sleepy', () => {
    expect(battleText({ kind: 'faint', side: 'wild' }, names)).toBe('The wild Leafbun is sleepy! 💤');
    expect(battleText({ kind: 'faint', side: 'player' }, names)).toBe('Emberpup is sleepy! 💤');
  });

  it('asks who goes next when your creature falls asleep and others are awake', () => {
    expect(battleText({ kind: 'pickNext' }, names)).toBe('Who will help next? Pick a friend!');
  });

  it('uses the newly sent-out creature after a swap', () => {
    expect(battleText({ kind: 'swap', partyIndex: 1 }, names)).toBe('Go, Puddlefin!');
    expect(battleText({ kind: 'move', side: 'player', moveId: 'x', moveName: 'Splash Shot' }, { ...names, active: 1 })).toBe('Puddlefin used Splash Shot!');
  });

  it('builds suspense for catching', () => {
    expect(battleText({ kind: 'catch', wiggles: 3, caught: true }, names)).toBe('Yay! You caught Leafbun! 🎉');
    expect(battleText({ kind: 'catch', wiggles: 0, caught: false }, names)).toBe('Oh no! It popped right out!');
    expect(battleText({ kind: 'catch', wiggles: 1, caught: false }, names)).toBe('It broke free!');
    expect(battleText({ kind: 'catch', wiggles: 2, caught: false }, names)).toBe('Aww! So close!');
    expect(battleText({ kind: 'catch', wiggles: 3, caught: false }, names)).toBe('It broke free!');
  });

  it('describes how the battle ended, gently', () => {
    expect(battleText({ kind: 'ran' }, names)).toBe('You got away safely! 🏃');
    expect(battleText({ kind: 'won' }, names)).toBe('You won! 🎉');
    expect(battleText({ kind: 'lost' }, names)).toBe("Time for a nap! 💤 Let's go home and rest.");
  });
});

describe('other battle messages', () => {
  it('celebrates level-ups and says where a caught creature went', () => {
    expect(levelUpText('Emberpup', 6)).toBe('Emberpup grew to level 6! ⭐');
    expect(boxText('Leafbun')).toBe('Your party is full, so Leafbun went to your Box at home. 📦');
  });

  it('has an icon for every move type', () => {
    expect(Object.keys(TYPE_ICON).sort()).toEqual(['electric', 'fire', 'leaf', 'normal', 'rock', 'water', 'wind']);
    expect(new Set(Object.values(TYPE_ICON)).size).toBe(7);
    for (const icon of Object.values(TYPE_ICON)) expect(icon.trim()).not.toBe('');
  });

  // WCAG contrast ratio between two 0xRRGGBB colors.
  const luminance = (color: number) =>
    [16, 8, 0]
      .map((shift) => ((color >> shift) & 0xff) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a: number, b: number) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);
  const CREAM_CARD = 0xfffbea;
  const SUNNY = 0xffc83d; // the "Super!" badge and the chosen-card border

  it('gives every creature type a color its label can be read in on the cream battle card', () => {
    // Leaf, the faintest of the first three types, is 2.68:1; a new type must do at least as well as 2.6.
    for (const type of CREATURE_TYPES) expect(contrast(TYPE_COLOR[type], CREAM_CARD), type).toBeGreaterThanOrEqual(2.6);
  });

  it('keeps the type colors apart from each other and from the "Super!" yellow', () => {
    // Distance between two colors as points in red-green-blue space (0 to 441). Today's closest
    // pair, fire and electric, is 77 apart. A coarse guard: it catches a near-copy of another
    // type's color, not every look-alike, so still look at a new color on screen beside the rest.
    const rgb = (color: number) => [16, 8, 0].map((shift) => (color >> shift) & 0xff);
    const distance = (a: number, b: number) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
    const colors = Object.entries(TYPE_COLOR);
    for (const [a, colorA] of colors) {
      for (const [b, colorB] of colors) {
        if (a < b) expect(distance(colorA, colorB), `${a} and ${b}`).toBeGreaterThanOrEqual(60);
      }
    }
    expect(contrast(TYPE_COLOR.electric, SUNNY)).toBeGreaterThanOrEqual(1.8);
    // Rock beats electric and fire, so it must not look like either: clearly darker than both.
    expect(contrast(TYPE_COLOR.electric, TYPE_COLOR.rock)).toBeGreaterThanOrEqual(1.5);
    expect(contrast(TYPE_COLOR.fire, TYPE_COLOR.rock)).toBeGreaterThanOrEqual(1.5);
  });

  it('labels each creature type with its icon and name', () => {
    expect(typeLabel('fire')).toBe('🔥 Fire');
    expect(typeLabel('water')).toBe('💧 Water');
    expect(typeLabel('leaf')).toBe('🍃 Leaf');
    expect(typeLabel('rock')).toBe('🪨 Rock');
    expect(typeLabel('electric')).toBe('⚡ Electric');
    expect(typeLabel('wind')).toBe('💨 Wind');
  });

  it('says what kind of creature it is, with "an" before Electric', () => {
    expect(creatureKind('fire')).toBe('A Fire creature.');
    expect(creatureKind('water')).toBe('A Water creature.');
    expect(creatureKind('leaf')).toBe('A Leaf creature.');
    expect(creatureKind('rock')).toBe('A Rock creature.');
    expect(creatureKind('electric')).toBe('An Electric creature.');
    expect(creatureKind('wind')).toBe('A Wind creature.');
  });
});

describe('battle text against an NPC', () => {
  const vsGold = { ...names, wild: 'Super Shadehog', npc: 'The Gold Kid' };

  it("calls the creature the NPC's, never wild", () => {
    expect(battleText({ kind: 'move', side: 'wild', moveId: 'bump', moveName: 'Bump' }, vsGold)).toBe("The Gold Kid's Super Shadehog used Bump!");
    expect(battleText({ kind: 'faint', side: 'wild' }, vsGold)).toBe("The Gold Kid's Super Shadehog is sleepy! 💤");
    expect(battleText({ kind: 'move', side: 'player', moveId: 'spark', moveName: 'Spark' }, vsGold)).toBe('Emberpup used Spark!');
  });

  it('cheers a win over the NPC, and on a loss says to try again instead of going home', () => {
    expect(battleText({ kind: 'won' }, vsGold)).toBe('You beat the Gold Kid! 🎉');
    expect(battleText({ kind: 'lost' }, vsGold)).toBe('Time for a nap! 💤 Good try! Talk to the Gold Kid to try again.');
    // only a leading "The " is lowered mid-sentence; other names are left alone
    expect(battleText({ kind: 'won' }, { ...vsGold, npc: 'Goldie' })).toBe('You beat Goldie! 🎉');
    expect(battleText({ kind: 'won' }, { ...vsGold, npc: 'Theo The Brave' })).toBe('You beat Theo The Brave! 🎉');
    expect(battleText({ kind: 'lost' }, names)).toBe("Time for a nap! 💤 Let's go home and rest.");
  });

  it('announces the next creature a trainer sends in (by its name, given as the current foe)', () => {
    expect(battleText({ kind: 'foeNext', creature: {} as never }, { ...vsGold, wild: 'Zappit' })).toBe('The Gold Kid sends out Zappit!');
    expect(battleText({ kind: 'foeNext', creature: {} as never }, { ...names, wild: 'Zappit' })).toBe('The trainer sends out Zappit!');
  });

  it('announces a badge with its name and icon', () => {
    expect(badgeText('Leader Marina', { name: 'Splash Badge', icon: '💧' })).toBe('Leader Marina gives you the Splash Badge! 💧');
  });

  it('introduces the NPC creature, and announces the prize (and where it went)', () => {
    expect(npcIntroText('The Gold Kid', 'Super Shadehog')).toBe('The Gold Kid sends out Super Shadehog!');
    expect(prizeText('The Gold Kid', 'Super Shadehog', 'party')).toBe('The Gold Kid gives you a Super Shadehog to keep! 🎁');
    expect(prizeText('The Gold Kid', 'Super Shadehog', 'box')).toBe(
      'The Gold Kid gives you a Super Shadehog to keep! 🎁 Your party is full, so it went to your Box at home. 📦',
    );
  });
});
