import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { followFinger, keepTouchesFromGame, onHold, type PaperTouch } from './finger';

/** Stands in for an element: takes listeners, sits at (100, 50), and is 1024 wide, twice the paper's 512. */
class PretendElement extends EventTarget {
  classes = new Set<string>();
  classList = { add: (c: string) => this.classes.add(c), remove: (c: string) => this.classes.delete(c) };
  captured = new Set<number>();
  getBoundingClientRect = () => ({ left: 100, top: 50, width: 1024, height: 1024 });
  setPointerCapture = (id: number) => void this.captured.add(id);
  hasPointerCapture = (id: number) => this.captured.has(id);
  releasePointerCapture = (id: number) => void this.captured.delete(id);
  /** Something happens here, with the details a browser would give. */
  fire(type: string, details: object = {}) {
    this.dispatchEvent(Object.assign(new Event(type), { pointerId: 1, button: 0, clientX: 100, clientY: 50, ...details }));
  }
  get asElement() {
    return this as unknown as HTMLElement;
  }
}

/** A touch that writes down what it is told. */
function noted(answer = true) {
  const log: string[] = [];
  const touch: PaperTouch = {
    down: (p) => { log.push(`down ${p.x},${p.y}`); return answer; },
    move: (p) => void log.push(`move ${p.x},${p.y}`),
    up: () => void log.push('up'),
  };
  return { log, touch };
}

describe('followFinger', () => {
  it('passes a touch along in drawing pixels, whatever size the paper is shown at', () => {
    const paper = new PretendElement();
    const { log, touch } = noted();
    followFinger(paper.asElement, () => touch);
    paper.fire('pointerdown', { clientX: 300, clientY: 250 });
    paper.fire('pointermove', { clientX: 302, clientY: 250 });
    paper.fire('pointerup');
    paper.fire('pointermove', { clientX: 500, clientY: 500 });
    expect(log).toEqual(['down 100,100', 'move 101,100', 'up']);
  });

  it('uses every position an iPad joins into one event', () => {
    const paper = new PretendElement();
    const { log, touch } = noted();
    followFinger(paper.asElement, () => touch);
    paper.fire('pointerdown');
    paper.fire('pointermove', { clientX: 104, getCoalescedEvents: () => [{ clientX: 102, clientY: 50 }, { clientX: 104, clientY: 50 }] });
    expect(log.slice(1)).toEqual(['move 1,0', 'move 2,0']);
  });

  it('follows one finger at a time: a second one, and its lifting, change nothing', () => {
    const paper = new PretendElement();
    const { log, touch } = noted();
    followFinger(paper.asElement, () => touch);
    paper.fire('pointerdown');
    paper.fire('pointerdown', { pointerId: 2 });
    paper.fire('pointermove', { pointerId: 2, clientX: 400 });
    paper.fire('pointerup', { pointerId: 2 });
    paper.fire('pointermove', { clientX: 102 });
    expect(log).toEqual(['down 0,0', 'move 1,0']);
  });

  it('ends the touch when the iPad takes the finger away, and takes the next one', () => {
    const paper = new PretendElement();
    const { log, touch } = noted();
    followFinger(paper.asElement, () => touch);
    paper.fire('pointerdown');
    paper.fire('pointercancel');
    paper.fire('pointerdown', { pointerId: 2 });
    expect(log).toEqual(['down 0,0', 'up', 'down 0,0']);
  });

  it('ignores the rest of a touch that does nothing', () => {
    const paper = new PretendElement();
    const { log, touch } = noted(false);
    followFinger(paper.asElement, () => touch);
    paper.fire('pointerdown');
    paper.fire('pointermove');
    paper.fire('pointerup');
    expect(log).toEqual(['down 0,0']);
    expect(paper.captured.size).toBe(0);
  });

  it('once let go, a finger still down does nothing more, even if another kind of touch comes next', () => {
    const paper = new PretendElement();
    const eyes = noted();
    const pen = noted();
    let now = eyes.touch;
    const letGo = followFinger(paper.asElement, () => now);
    paper.fire('pointerdown');
    letGo();
    now = pen.touch;
    paper.fire('pointermove', { clientX: 900 });
    paper.fire('pointerup');
    letGo();
    expect(eyes.log).toEqual(['down 0,0', 'up']);
    expect(pen.log).toEqual([]);
  });
});

describe('onHold', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  function setUp() {
    const b = new PretendElement();
    const held = vi.fn();
    return { b, held, cancel: onHold(b.asElement, 800, held) };
  }

  it('acts once, after the whole hold, and shows it is being held until then', () => {
    const { b, held } = setUp();
    b.fire('pointerdown');
    vi.advanceTimersByTime(799);
    expect(held).not.toHaveBeenCalled();
    expect(b.classes.has('ds-held')).toBe(true);
    vi.advanceTimersByTime(5000);
    expect(held).toHaveBeenCalledTimes(1);
    expect(b.classes.has('ds-held')).toBe(false);
  });

  it.each(['pointerup', 'pointerleave', 'pointercancel', 'blur'])('does nothing after a %s', (over) => {
    const { b, held } = setUp();
    b.fire('pointerdown');
    vi.advanceTimersByTime(500);
    b.fire(over);
    vi.advanceTimersByTime(5000);
    expect(held).not.toHaveBeenCalled();
    expect(b.classes.has('ds-held')).toBe(false);
  });

  it('does nothing after it is cancelled, as when the screen closes under the finger', () => {
    const { b, held, cancel } = setUp();
    b.fire('pointerdown');
    vi.advanceTimersByTime(500);
    cancel();
    vi.advanceTimersByTime(5000);
    expect(held).not.toHaveBeenCalled();
  });

  it('frees the touch from the button, so sliding off is noticed', () => {
    const { b } = setUp();
    b.captured.add(1); // what a browser does by itself when a finger touches
    b.fire('pointerdown');
    expect(b.captured.size).toBe(0);
  });

  it('works from a keyboard too, counting a held key once', () => {
    const { b, held } = setUp();
    b.fire('keydown', { key: 'Enter' });
    vi.advanceTimersByTime(500);
    b.fire('keydown', { key: 'Enter', repeat: true });
    vi.advanceTimersByTime(300);
    expect(held).toHaveBeenCalledTimes(1);
  });
});

describe('keepTouchesFromGame', () => {
  it.each(['touchstart', 'touchend', 'touchcancel', 'mousedown', 'mouseup'])('stops a %s from reaching the window, where Phaser listens', (type) => {
    const root = new PretendElement();
    keepTouchesFromGame(root.asElement);
    const e = new Event(type, { bubbles: true });
    const stop = vi.spyOn(e, 'stopPropagation');
    root.dispatchEvent(e);
    expect(stop).toHaveBeenCalled();
  });
});
