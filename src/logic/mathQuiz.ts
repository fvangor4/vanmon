// A trainer's math questions: small sums (or take-aways) a 5-year-old can count
// out, each answered by tapping one of three numbers.

import type { Rng } from './damage';

export const QUIZ_LENGTH = 3;
/** The biggest number in any question or answer. */
export const MAX_SUM = 10;

/** Which kind of questions a trainer asks. */
export type QuizKind = 'addition' | 'subtraction';
export const QUIZ_KINDS: readonly QuizKind[] = ['addition', 'subtraction'];
/** Wrong choices are this close to the answer, so they look like real guesses. */
const NEAR = 3;

/** How each quiz kind is shown and read aloud: "3 + 4" / "3 plus 4". A new kind won't compile without its words. */
const WORDS: Record<QuizKind, { sign: string; word: string }> = {
  addition: { sign: '+', word: 'plus' },
  subtraction: { sign: '−', word: 'minus' },
};

export function mathWords(kind: QuizKind): { sign: string; word: string } {
  return WORDS[kind];
}

/** a + b, or a − b for subtraction. */
export interface MathProblem {
  /** Which sign goes between a and b, so a take-away is never shown as a sum. */
  kind: QuizKind;
  a: number;
  b: number;
  answer: number;
  /** Three different numbers, one of them the answer, in random order. */
  choices: number[];
}

function roll(rng: Rng): number {
  const r = rng();
  if (!(r >= 0 && r < 1)) throw new RangeError(`rng must return a number in [0, 1), got ${r}`);
  return r;
}

/** Removes and returns a random item. */
function take<T>(items: T[], rng: Rng): T {
  return items.splice(Math.floor(roll(rng) * items.length), 1)[0];
}

function shuffle<T>(items: T[], rng: Rng): T[] {
  const left = [...items];
  const out: T[] = [];
  while (left.length > 0) out.push(take(left, rng));
  return out;
}

/**
 * How many of the two guesses go below the answer, so the answer is the
 * smallest (0), middle (1) or biggest (2) of the three. Balanced so no "always
 * tap the ..." habit wins more than about a third of the time.
 *
 * Sums run 2 to 10: 10 can only be the biggest and 9 (with 10 shown) is made the
 * middle, so the other sums lean 3:2:2 toward smallest.
 *
 * Take-aways run 0 to 9: 0 can only be the smallest, 1 (with 0 shown) is made the
 * middle and 9 the biggest (two of 6, 7 and 8 shown), so the other answers are even.
 */
function guessesBelowFor(answer: number, kind: QuizKind, rng: Rng): number {
  if (kind === 'subtraction') {
    if (answer === 0) return 0;
    if (answer === 1) return 1;
    if (answer === MAX_SUM - 1) return 2;
    return Math.floor(roll(rng) * 3);
  }
  if (answer === MAX_SUM) return 2;
  if (answer === MAX_SUM - 1) return 1;
  const r = roll(rng) * 7;
  return r < 3 ? 0 : r < 5 ? 1 : 2;
}

/** The answer plus two near guesses (0 to 10), in random order. */
function choicesFor(answer: number, kind: QuizKind, rng: Rng): number[] {
  const below: number[] = [];
  const above: number[] = [];
  for (let n = Math.max(0, answer - NEAR); n < answer; n++) below.push(n);
  for (let n = answer + 1; n <= Math.min(MAX_SUM, answer + NEAR); n++) above.push(n);
  const guessesBelow = guessesBelowFor(answer, kind, rng);
  const guesses: number[] = [];
  for (let i = 0; i < guessesBelow; i++) guesses.push(take(below, rng));
  while (guesses.length < 2) guesses.push(take(above, rng));
  return shuffle([answer, ...guesses], rng);
}

/**
 * Three different questions of the trainer's kind.
 *
 * Addition: sums a + b (a, b ≥ 1, a + b ≤ 10). The total is picked first,
 * evenly, so big totals (which have the most pairs) don't crowd out small ones
 * and "tap the biggest number" isn't a winning habit. 3 + 4 and 4 + 3 count as
 * the same question.
 *
 * Subtraction: take-aways a − b (a ≤ 10, b ≥ 1, never below zero). The answer
 * is picked first, evenly among answers with a question left (9 has only
 * 10 − 1), for the same reason.
 */
export function makeQuiz(rng: Rng, kind: QuizKind = 'addition'): MathProblem[] {
  switch (kind) {
    case 'addition':
      return makeAddition(rng);
    case 'subtraction':
      return makeSubtraction(rng);
  }
}

function makeSubtraction(rng: Rng): MathProblem[] {
  const byAnswer = new Map<number, [number, number][]>();
  for (let answer = 0; answer < MAX_SUM; answer++) {
    const pairs: [number, number][] = [];
    for (let b = 1; answer + b <= MAX_SUM; b++) pairs.push([answer + b, b]);
    byAnswer.set(answer, pairs);
  }
  const quiz: MathProblem[] = [];
  for (let i = 0; i < QUIZ_LENGTH; i++) {
    const answers = [...byAnswer.keys()].filter((n) => byAnswer.get(n)!.length > 0);
    const answer = take(answers, rng);
    const [a, b] = take(byAnswer.get(answer)!, rng);
    quiz.push({ kind: 'subtraction', a, b, answer, choices: choicesFor(answer, 'subtraction', rng) });
  }
  return quiz;
}

function makeAddition(rng: Rng): MathProblem[] {
  const byTotal = new Map<number, [number, number][]>();
  for (let a = 1; a < MAX_SUM; a++) {
    for (let b = 1; a + b <= MAX_SUM; b++) {
      const pairs = byTotal.get(a + b) ?? [];
      pairs.push([a, b]);
      byTotal.set(a + b, pairs);
    }
  }
  const quiz: MathProblem[] = [];
  for (let i = 0; i < QUIZ_LENGTH; i++) {
    const totals = [...byTotal.keys()].filter((t) => byTotal.get(t)!.length > 0);
    const total = take(totals, rng);
    const pairs = byTotal.get(total)!;
    const [a, b] = take(pairs, rng);
    const mirror = pairs.findIndex(([x, y]) => x === b && y === a);
    if (mirror >= 0) pairs.splice(mirror, 1);
    quiz.push({ kind: 'addition', a, b, answer: total, choices: choicesFor(total, 'addition', rng) });
  }
  return quiz;
}
