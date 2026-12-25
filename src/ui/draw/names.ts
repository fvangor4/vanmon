// Names for a kid who can't think of one, or can't type yet.

export const FIRST_HALVES = ['Bubble', 'Zippy', 'Fuzzy', 'Sparkle', 'Wobble', 'Thunder', 'Mossy', 'Pebble'];
export const SECOND_HALVES = ['bug', 'paw', 'fin', 'tail', 'puff', 'wing', 'horn', 'toes'];

/** Any name but `now`. */
export function randomName(now: string, rng: () => number = Math.random): string {
  const pick = (list: string[]) => list[Math.floor(rng() * list.length)];
  let name: string;
  do name = pick(FIRST_HALVES) + pick(SECOND_HALVES);
  while (name === now);
  return name;
}
