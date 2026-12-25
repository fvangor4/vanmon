import { describe, expect, it } from 'vitest';
import { UndoHistory } from './undo';

/** How the picture looks at the moment of an undo, where the test doesn't care. */
const NOW = 'now';

describe('UndoHistory', () => {
  it('gives back saved states newest first', () => {
    const h = new UndoHistory<string>();
    h.push('blank');
    h.push('one line');
    expect(h.canUndo).toBe(true);
    expect(h.undo(NOW)).toBe('one line');
    expect(h.undo(NOW)).toBe('blank');
    expect(h.canUndo).toBe(false);
  });

  it('gives back nothing when there is nothing to undo', () => {
    const h = new UndoHistory<string>();
    expect(h.canUndo).toBe(false);
    expect(h.undo(NOW)).toBeUndefined();
  });

  it('keeps only the newest states, dropping the oldest past the limit', () => {
    const h = new UndoHistory<number | string>(3);
    for (let i = 1; i <= 5; i++) h.push(i);
    expect([h.undo(NOW), h.undo(NOW), h.undo(NOW), h.undo(NOW)]).toEqual([5, 4, 3, undefined]);
  });

  it('holds 20 steps by default', () => {
    const h = new UndoHistory<number | string>();
    for (let i = 1; i <= 25; i++) h.push(i);
    const undone: (number | string)[] = [];
    while (h.canUndo) undone.push(h.undo(NOW)!);
    expect(undone).toHaveLength(20);
    expect(undone[0]).toBe(25);
    expect(undone[19]).toBe(6);
  });

  it('steps back one change at a time when drawing and undoing are mixed', () => {
    const h = new UndoHistory<string>();
    h.push('blank');
    h.push('head');
    expect(h.undo(NOW)).toBe('head');
    h.push('head again');
    expect(h.undo(NOW)).toBe('head again');
    expect(h.undo(NOW)).toBe('blank');
    expect(h.undo(NOW)).toBeUndefined();
  });

  it('puts back what was undone, step by step, and undoes it again', () => {
    const h = new UndoHistory<string>();
    h.push('blank');
    h.push('head');
    // The picture now has a head and a tail.
    expect(h.canRedo).toBe(false);
    expect(h.undo('head and tail')).toBe('head');
    expect(h.undo('head')).toBe('blank');
    expect(h.canRedo).toBe(true);
    expect(h.redo('blank')).toBe('head');
    expect(h.redo('head')).toBe('head and tail');
    expect(h.canRedo).toBe(false);
    expect(h.undo('head and tail')).toBe('head');
    expect(h.undo('head')).toBe('blank');
  });

  it('gives back nothing when there is nothing to redo, and Undo then still works', () => {
    const h = new UndoHistory<string>();
    h.push('blank');
    expect(h.redo('line')).toBeUndefined();
    expect(h.undo('line')).toBe('blank');
  });

  it('has nothing to redo after an undo that had nothing to undo', () => {
    const h = new UndoHistory<string>();
    h.undo('blank');
    expect(h.canRedo).toBe(false);
  });

  it('forgets what was undone once something new is drawn', () => {
    const h = new UndoHistory<string>();
    h.push('blank');
    h.undo('line');
    h.push('blank');
    expect(h.canRedo).toBe(false);
    expect(h.redo('circle')).toBeUndefined();
  });

  it('never holds more than the limit, however much is undone and redone', () => {
    const h = new UndoHistory<number | string>(3);
    for (let i = 1; i <= 5; i++) h.push(i);
    let now: number | string = 6;
    for (let round = 0; round < 3; round++) {
      let back = 0;
      while (h.canUndo) { now = h.undo(now)!; back++; }
      expect([now, back]).toEqual([3, 3]);
      while (h.canRedo) now = h.redo(now)!;
      expect(now).toBe(6);
    }
  });
});
