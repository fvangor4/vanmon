import { describe, expect, it } from 'vitest';
import { makeQuiz, mathWords, QUIZ_KINDS } from './mathQuiz';

/** Small seeded generator so every run checks the same many quizzes. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('makeQuiz', () => {
  it('asks three different gentle sums, each with three different choices from 0 to 10 including the answer', () => {
    for (let seed = 1; seed <= 2000; seed++) {
      const quiz = makeQuiz(seeded(seed));
      expect(quiz).toHaveLength(3);
      // 3 + 4 and 4 + 3 count as the same question
      expect(new Set(quiz.map((p) => `${Math.min(p.a, p.b)}+${Math.max(p.a, p.b)}`)).size, `seed ${seed}`).toBe(3);
      for (const p of quiz) {
        expect(p.a).toBeGreaterThanOrEqual(1);
        expect(p.b).toBeGreaterThanOrEqual(1);
        expect(p.answer).toBe(p.a + p.b);
        expect(p.answer).toBeLessThanOrEqual(10);
        expect(p.choices).toHaveLength(3);
        expect(new Set(p.choices).size).toBe(3);
        expect(p.choices).toContain(p.answer);
        for (const c of p.choices) {
          expect(Number.isInteger(c)).toBe(true);
          expect(c).toBeGreaterThanOrEqual(0);
          expect(c).toBeLessThanOrEqual(10);
        }
      }
    }
  });

  it('uses every sum and puts the answer in every button position', () => {
    const sums = new Set<string>();
    const answerSlots = [0, 0, 0];
    for (let seed = 1; seed <= 2000; seed++) {
      for (const p of makeQuiz(seeded(seed))) {
        sums.add(`${p.a}+${p.b}`);
        answerSlots[p.choices.indexOf(p.answer)]++;
      }
    }
    expect(sums.size).toBe(45); // a, b ≥ 1 with a + b ≤ 10
    for (const n of answerSlots) expect(n / 6000).toBeGreaterThan(0.28);
  });

  it('does not let "always tap the biggest, smallest or middle number" win more than about a third of the time', () => {
    const wins = { biggest: 0, middle: 0, smallest: 0 };
    let total = 0;
    for (let seed = 1; seed <= 2000; seed++) {
      for (const p of makeQuiz(seeded(seed))) {
        total++;
        const sorted = [...p.choices].sort((x, y) => x - y);
        if (p.answer === sorted[2]) wins.biggest++;
        else if (p.answer === sorted[1]) wins.middle++;
        else wins.smallest++;
      }
    }
    for (const [habit, n] of Object.entries(wins)) {
      expect(n / total, habit).toBeGreaterThan(0.29);
      expect(n / total, habit).toBeLessThan(0.38);
    }
  });

  it('works even with an rng that always returns the same number', () => {
    for (const r of [0, 0.5, 0.999999]) {
      const quiz = makeQuiz(() => r);
      expect(new Set(quiz.map((p) => `${Math.min(p.a, p.b)}+${Math.max(p.a, p.b)}`)).size).toBe(3);
      for (const p of quiz) expect(new Set(p.choices).size).toBe(3);
    }
  });

  it('refuses an rng outside [0, 1)', () => {
    expect(() => makeQuiz(() => 1)).toThrow(RangeError);
    expect(() => makeQuiz(() => -0.1)).toThrow(RangeError);
    expect(() => makeQuiz(() => Number.NaN)).toThrow(RangeError);
  });
});

describe('makeQuiz subtraction', () => {
  const key = (p: { a: number; b: number }) => `${p.a}-${p.b}`;

  it('asks three different take-aways from 10 or less that never go below zero, each with three choices from 0 to 10', () => {
    for (let seed = 1; seed <= 2000; seed++) {
      const quiz = makeQuiz(seeded(seed), 'subtraction');
      expect(quiz).toHaveLength(3);
      expect(new Set(quiz.map(key)).size, `seed ${seed}`).toBe(3);
      for (const p of quiz) {
        expect(p.a).toBeLessThanOrEqual(10);
        expect(p.b).toBeGreaterThanOrEqual(1);
        expect(p.answer).toBe(p.a - p.b);
        expect(p.answer).toBeGreaterThanOrEqual(0);
        expect(p.choices).toHaveLength(3);
        expect(new Set(p.choices).size).toBe(3);
        expect(p.choices).toContain(p.answer);
        for (const c of p.choices) {
          expect(Number.isInteger(c)).toBe(true);
          expect(c).toBeGreaterThanOrEqual(0);
          expect(c).toBeLessThanOrEqual(10);
        }
      }
    }
  });

  it('uses every take-away and every answer from 0 to 9', () => {
    const seen = new Set<string>();
    const answers = new Set<number>();
    for (let seed = 1; seed <= 2000; seed++) {
      for (const p of makeQuiz(seeded(seed), 'subtraction')) {
        seen.add(key(p));
        answers.add(p.answer);
      }
    }
    expect(seen.size).toBe(55); // b ≥ 1, a ≤ 10, a − b ≥ 0
    expect([...answers].sort((x, y) => x - y)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('does not let "always tap the biggest, smallest or middle number" win more than about a third of the time', () => {
    const wins = { biggest: 0, middle: 0, smallest: 0 };
    let total = 0;
    for (let seed = 1; seed <= 2000; seed++) {
      for (const p of makeQuiz(seeded(seed), 'subtraction')) {
        total++;
        const sorted = [...p.choices].sort((x, y) => x - y);
        if (p.answer === sorted[2]) wins.biggest++;
        else if (p.answer === sorted[1]) wins.middle++;
        else wins.smallest++;
      }
    }
    for (const [habit, n] of Object.entries(wins)) {
      expect(n / total, habit).toBeGreaterThan(0.29);
      expect(n / total, habit).toBeLessThan(0.38);
    }
  });

  it('works even with an rng that always returns the same number', () => {
    for (const r of [0, 0.5, 0.999999]) {
      const quiz = makeQuiz(() => r, 'subtraction');
      expect(new Set(quiz.map(key)).size).toBe(3);
      for (const p of quiz) expect(new Set(p.choices).size).toBe(3);
    }
  });

  it('marks every question with its kind, so a take-away is never shown as a sum', () => {
    for (let seed = 1; seed <= 50; seed++) {
      for (const p of makeQuiz(seeded(seed), 'subtraction')) expect(p.kind).toBe('subtraction');
      for (const p of makeQuiz(seeded(seed))) expect(p.kind).toBe('addition');
    }
  });

  it('refuses an rng outside [0, 1)', () => {
    expect(() => makeQuiz(() => 1, 'subtraction')).toThrow(RangeError);
    expect(() => makeQuiz(() => Number.NaN, 'subtraction')).toThrow(RangeError);
  });
});

describe('makeQuiz sums up to 20 (addition20)', () => {
  const key = (p: { a: number; b: number }) => `${Math.min(p.a, p.b)}+${Math.max(p.a, p.b)}`;

  it('asks three different sums from 11 to 20 of numbers up to 10, each with three close choices up to 20', () => {
    for (let seed = 1; seed <= 2000; seed++) {
      const quiz = makeQuiz(seeded(seed), 'addition20');
      expect(quiz).toHaveLength(3);
      expect(new Set(quiz.map(key)).size, `seed ${seed}`).toBe(3);
      for (const p of quiz) {
        expect(p.kind).toBe('addition20');
        for (const n of [p.a, p.b]) {
          expect(n).toBeGreaterThanOrEqual(1);
          expect(n).toBeLessThanOrEqual(10);
        }
        expect(p.answer).toBe(p.a + p.b);
        expect(p.answer).toBeGreaterThanOrEqual(11);
        expect(p.answer).toBeLessThanOrEqual(20);
        expect(new Set(p.choices).size).toBe(3);
        expect(p.choices).toHaveLength(3);
        expect(p.choices).toContain(p.answer);
        for (const c of p.choices) {
          expect(Number.isInteger(c)).toBe(true);
          expect(c).toBeLessThanOrEqual(20);
          expect(Math.abs(c - p.answer)).toBeLessThanOrEqual(3);
        }
      }
    }
  });

  it('uses every sum, every total and every button position', () => {
    const sums = new Set<string>();
    const totals = new Set<number>();
    const answerSlots = [0, 0, 0];
    for (let seed = 1; seed <= 2000; seed++) {
      for (const p of makeQuiz(seeded(seed), 'addition20')) {
        sums.add(`${p.a}+${p.b}`);
        totals.add(p.answer);
        answerSlots[p.choices.indexOf(p.answer)]++;
      }
    }
    expect(sums.size).toBe(55); // a, b from 1 to 10 with a + b from 11 to 20
    expect(totals.size).toBe(10);
    for (const n of answerSlots) expect(n / 6000).toBeGreaterThan(0.28);
  });

  it('does not let "always tap the biggest, smallest or middle number" win more than about a third of the time', () => {
    const wins = { smallest: 0, middle: 0, biggest: 0 };
    for (let seed = 1; seed <= 2000; seed++) {
      for (const p of makeQuiz(seeded(seed), 'addition20')) {
        const at = [...p.choices].sort((x, y) => x - y).indexOf(p.answer);
        wins[(['smallest', 'middle', 'biggest'] as const)[at]]++;
      }
    }
    for (const [habit, n] of Object.entries(wins)) {
      expect(n / 6000, habit).toBeGreaterThan(0.29);
      expect(n / 6000, habit).toBeLessThan(0.38);
    }
  });

  it('works even with an rng that always returns the same number', () => {
    for (const r of [0, 0.5, 0.999999]) {
      const quiz = makeQuiz(() => r, 'addition20');
      expect(new Set(quiz.map(key)).size).toBe(3);
      for (const p of quiz) expect(new Set(p.choices).size).toBe(3);
    }
  });
});

/** Addition-only version (00d75ac) gives this too. */
const FINGERPRINT = 2390040838;

describe('makeQuiz addition stays as it was', () => {
  it('asks the same questions with the same buttons for the same seed as before take-aways existed', () => {
    // Recorded from the addition-only version (identical over 2000+ seeds when take-aways were added).
    const before = [
      [[1, 6, [7, 10, 6]], [4, 1, [3, 5, 6]], [1, 5, [6, 9, 7]]],
      [[3, 5, [10, 8, 9]], [1, 8, [8, 10, 9]], [2, 1, [4, 3, 6]]],
      [[1, 7, [5, 8, 10]], [2, 2, [5, 7, 4]], [3, 1, [6, 7, 4]]],
      [[3, 7, [10, 8, 7]], [6, 4, [9, 8, 10]], [4, 2, [9, 8, 6]]],
    ];
    const now = [1, 2, 3, 4].map((s) => makeQuiz(seeded(s)).map((p) => [p.a, p.b, p.choices]));
    expect(now).toEqual(before);
  });

  it('gives exactly the same 2000 quizzes as before take-aways existed (fingerprint)', () => {
    // FNV-1a over every question and its buttons for seeds 1-2000; recorded from the addition-only version.
    let h = 0x811c9dc5;
    for (let seed = 1; seed <= 2000; seed++) {
      for (const p of makeQuiz(seeded(seed))) {
        for (const ch of `${p.a}+${p.b}:${p.choices.join(',')};`) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
      }
    }
    expect(h).toBe(FINGERPRINT);
  });

  it('gives exactly the same 2000 take-away quizzes as before sums to 20 existed (fingerprint)', () => {
    // Recorded from the version without addition20 (01cf357).
    let h = 0x811c9dc5;
    for (let seed = 1; seed <= 2000; seed++) {
      for (const p of makeQuiz(seeded(seed), 'subtraction')) {
        for (const ch of `${p.a}-${p.b}:${p.choices.join(',')};`) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
      }
    }
    expect(h).toBe(3082946929);
  });
});

describe('mathWords', () => {
  it('says plus and + for addition, minus and − for subtraction', () => {
    expect(mathWords('addition')).toEqual({ sign: '+', word: 'plus' });
    expect(mathWords('addition20')).toEqual({ sign: '+', word: 'plus' });
    expect(mathWords('subtraction')).toEqual({ sign: '−', word: 'minus' });
  });

  it("gives each question's own sign the right answer (what the math screen shows)", () => {
    for (let seed = 1; seed <= 200; seed++) {
      for (const kind of QUIZ_KINDS) {
        for (const p of makeQuiz(seeded(seed), kind)) {
          const { sign } = mathWords(p.kind);
          const worked: Record<string, number> = { '+': p.a + p.b, '−': p.a - p.b };
          expect(worked[sign], `${p.a} ${sign} ${p.b}`).toBe(p.answer);
        }
      }
    }
  });
});
