import { describe, expect, it } from 'vitest';
import { NAME_LENGTH } from '../../logic/drawingStore';
import { FIRST_HALVES, randomName, SECOND_HALVES } from './names';

describe('randomName', () => {
  it('always fits in the name box, whichever two halves come up', () => {
    for (const a of FIRST_HALVES) for (const b of SECOND_HALVES) expect((a + b).length, a + b).toBeLessThanOrEqual(NAME_LENGTH);
  });

  it('puts two halves together, up to the last of each', () => {
    expect(randomName('', () => 0)).toBe('Bubblebug');
    expect(randomName('', () => 0.999)).toBe('Pebbletoes');
  });

  it('never gives the same name twice in a row, so a tap always does something', () => {
    const rolls = [0, 0, 0, 0, 0.999, 0.999];
    expect(randomName('Bubblebug', () => rolls.shift()!)).toBe('Pebbletoes');
  });
});
