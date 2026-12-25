// The drawing screen's Undo and Redo: remembers how the picture looked before each change.

export const UNDO_LIMIT = 20;

/** The most recent saved states, newest last. Past the limit, the oldest is forgotten. */
export class UndoHistory<T> {
  private past: T[] = [];
  /** What was undone, the next to redo last. */
  private undone: T[] = [];

  constructor(private readonly limit = UNDO_LIMIT) {}

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.undone.length > 0;
  }

  /** Something is about to change: remember how things are, to go back to. What was undone before is forgotten. */
  push(state: T): void {
    this.past.push(state);
    if (this.past.length > this.limit) this.past.shift();
    this.undone = [];
  }

  /** The state to go back to, or undefined when there is none. `now` is how things are, for Redo. */
  undo(now: T): T | undefined {
    return UndoHistory.step(this.past, this.undone, now);
  }

  /** The state that was undone last, or undefined when there is none. `now` is how things are, for Undo. */
  redo(now: T): T | undefined {
    return UndoHistory.step(this.undone, this.past, now);
  }

  private static step<T>(from: T[], to: T[], now: T): T | undefined {
    if (from.length === 0) return undefined;
    to.push(now);
    return from.pop();
  }
}
