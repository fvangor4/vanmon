// After Done! on the drawing screen: which taps on the space around the buttons
// mean "go back to drawing". Worked out here (not in the scene) so the awkward
// cases can be tested: double taps, near misses, a resting thumb, two fingers.

import { FINISHED } from './drawLayout';

/** A tap this soon after a step appears is the second tap of a double tap (on Done!, or on a type), not "go back". */
export const DOUBLE_TAP_MS = 600;

/**
 * While the type is asked, a tap this close to the picture's right edge (or past
 * it) is a miss at a type button, not a tap on the picture.
 */
export const NEAR_MISS = 56;

export class GoBackTaps {
  private asking = false;
  private shownAt = 0;
  /** The finger whose press means "go back", until it lifts: the newest, if two press. */
  private finger: number | null = null;

  /** A step appeared: the type question (`asking`), or the picture to screenshot. Presses made before it don't count. */
  show(asking: boolean, now: number): void {
    this.asking = asking;
    this.shownAt = now;
    this.finger = null;
  }

  /**
   * A finger pressed the background at `x` (screen pixels). While the type is asked
   * only the picture counts, away from the buttons (how far up or down doesn't matter);
   * on the picture to screenshot, anywhere does.
   */
  press(finger: number, x: number, now: number): void {
    const settled = now - this.shownAt >= DOUBLE_TAP_MS;
    const inPlace = !this.asking || x <= FINISHED.x + FINISHED.size - NEAR_MISS;
    if (settled && inPlace) this.finger = finger;
  }

  /**
   * A finger lifted on the background: true when that completes a tap that goes back.
   * A touch the iPad took away (`cancelled`, e.g. by a system gesture) never does.
   */
  lift(finger: number, cancelled = false): boolean {
    if (finger !== this.finger) return false;
    this.finger = null;
    return !cancelled;
  }

  /** A finger lifted anywhere, the background or not: a press that slid away is forgotten. */
  release(finger: number): void {
    if (finger === this.finger) this.finger = null;
  }
}
