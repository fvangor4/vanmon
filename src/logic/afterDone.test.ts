import { describe, expect, it } from 'vitest';
import { DOUBLE_TAP_MS, GoBackTaps, NEAR_MISS } from './afterDone';
import { FINISHED, typeStepLayout } from './drawLayout';

const PICTURE_RIGHT = FINISHED.x + FINISHED.size;
const onPicture = FINISHED.x + FINISHED.size / 2;
const types = typeStepLayout(6).types;
/** The space between the two columns of type buttons. */
const betweenButtons = (types[0].x + types[1].x) / 2;
/** Just left of the left column: a miss beside fire, leaf or rock. */
const besideButtons = types[0].x - types[0].width / 2 - 20;
const LATER = DOUBLE_TAP_MS;

/** One quick tap by one finger: true when it goes back to drawing. */
function tap(taps: GoBackTaps, x: number, now: number, finger = 1): boolean {
  taps.press(finger, x, now);
  const back = taps.lift(finger);
  taps.release(finger);
  return back;
}

describe('GoBackTaps (which taps beside the buttons, after Done, go back to drawing)', () => {
  it('goes back from the question for a tap on the picture', () => {
    const taps = new GoBackTaps();
    taps.show(true, 1000);
    expect(tap(taps, onPicture, 1000 + LATER)).toBe(true);
  });

  it('stays on the question for a near miss: between the type buttons, or just beside them', () => {
    const taps = new GoBackTaps();
    taps.show(true, 1000);
    expect(tap(taps, betweenButtons, 1000 + LATER)).toBe(false);
    expect(tap(taps, besideButtons, 1000 + LATER)).toBe(false);
    expect(besideButtons).toBeLessThan(PICTURE_RIGHT); // a miss can land on the picture's edge
    expect(tap(taps, PICTURE_RIGHT - NEAR_MISS + 1, 1000 + LATER)).toBe(false);
    expect(tap(taps, PICTURE_RIGHT - NEAR_MISS, 1000 + LATER)).toBe(true);
  });

  it('keeps a near miss well clear of the buttons, and most of the picture for going back', () => {
    expect(types[0].x - types[0].width / 2 - (PICTURE_RIGHT - NEAR_MISS)).toBeGreaterThanOrEqual(64);
    expect(NEAR_MISS).toBeLessThan(FINISHED.size / 4);
  });

  it('ignores the second tap of a double tap on Done!, so the question stays', () => {
    const taps = new GoBackTaps();
    taps.show(true, 1000);
    expect(tap(taps, onPicture, 1000)).toBe(false);
    expect(tap(taps, onPicture, 1000 + DOUBLE_TAP_MS - 1)).toBe(false);
    expect(tap(taps, onPicture, 1000 + DOUBLE_TAP_MS)).toBe(true);
  });

  it('ignores the second tap of a double tap on a type button, so the picture to screenshot stays', () => {
    const taps = new GoBackTaps();
    taps.show(true, 1000);
    taps.show(false, 5000); // a type was picked
    expect(tap(taps, betweenButtons, 5000)).toBe(false);
    expect(tap(taps, onPicture, 5000 + DOUBLE_TAP_MS - 1)).toBe(false);
  });

  it('goes back for a tap anywhere once the picture to screenshot has been up a moment', () => {
    const taps = new GoBackTaps();
    taps.show(false, 5000);
    expect(tap(taps, betweenButtons, 5000 + LATER)).toBe(true);
    taps.show(false, 5000);
    expect(tap(taps, onPicture, 9000)).toBe(true);
  });

  it('needs the press as well as the lift: a finger already down when the step appeared does not go back', () => {
    const taps = new GoBackTaps();
    taps.show(false, 5000);
    expect(taps.lift(1)).toBe(false);
  });

  it('forgets a resting thumb when the other hand picks a type', () => {
    const taps = new GoBackTaps();
    taps.show(true, 1000);
    taps.press(1, onPicture, 1000 + LATER); // thumb rests on the picture
    taps.show(false, 9000); // the other hand picks a type
    expect(taps.lift(1)).toBe(false);
  });

  it('forgets a press that slid away and lifted somewhere else', () => {
    const taps = new GoBackTaps();
    taps.show(true, 1000);
    taps.press(1, onPicture, 1000 + LATER);
    taps.release(1); // lifted on a button, not on the background
    expect(taps.lift(1)).toBe(false);
  });

  it('tells two fingers apart: only the finger that pressed to go back does', () => {
    const taps = new GoBackTaps();
    taps.show(true, 1000);
    taps.press(1, onPicture, 1000 + LATER);
    taps.press(2, betweenButtons, 1000 + LATER);
    expect(taps.lift(2)).toBe(false);
    expect(taps.lift(1)).toBe(true);
  });

  it('goes by the newest press when two fingers both press to go back', () => {
    const taps = new GoBackTaps();
    taps.show(true, 1000);
    taps.press(1, onPicture, 1000 + LATER); // a thumb resting on the picture
    taps.press(2, onPicture, 1000 + LATER); // a tap by the other hand
    expect(taps.lift(1)).toBe(false);
    expect(taps.lift(2)).toBe(true);
  });

  it('does not go back for a touch the iPad took away (a cancelled touch), and forgets that finger', () => {
    const taps = new GoBackTaps();
    taps.show(false, 0);
    taps.press(1, onPicture, LATER);
    expect(taps.lift(1, true)).toBe(false);
    expect(taps.lift(1)).toBe(false);
  });

  it('keeps the pressing finger when a different finger\'s touch is cancelled', () => {
    const taps = new GoBackTaps();
    taps.show(false, 0);
    taps.press(1, onPicture, LATER);
    expect(taps.lift(2, true)).toBe(false);
    expect(taps.lift(1)).toBe(true);
  });

  it('goes back only once for one tap', () => {
    const taps = new GoBackTaps();
    taps.show(false, 0);
    taps.press(1, onPicture, LATER);
    expect(taps.lift(1)).toBe(true);
    expect(taps.lift(1)).toBe(false);
  });

  it('waits long enough for a kid\'s double tap, but not so long that going back feels stuck', () => {
    expect(DOUBLE_TAP_MS).toBeGreaterThanOrEqual(400);
    expect(DOUBLE_TAP_MS).toBeLessThanOrEqual(1000);
  });
});
