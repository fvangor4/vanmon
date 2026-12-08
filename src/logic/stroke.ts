// The drawing screen's smooth lines. A finger's position arrives as a handful of
// points; joining them with straight lines makes a fast curve look jagged. Here each
// point becomes the bend of a curve that runs between the midpoints on either side
// of it, so the line turns gently and still follows the finger closely.

export interface Point {
  x: number;
  y: number;
}

/** One piece of a stroke: a curve from `from` to `to`, bending toward `control`. */
export interface Curve {
  from: Point;
  control: Point;
  to: Point;
}

const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;

/** One finger stroke, from touch to lift. The pieces it hands back join end to end. */
export class SmoothStroke {
  /** The finger's newest position. */
  private finger: Point;
  /** Where the line drawn so far ends: at most half a move behind the finger. */
  private drawnTo: Point;

  constructor(start: Point) {
    this.finger = { ...start };
    this.drawnTo = { ...start };
  }

  /** The finger moved: the next piece to draw, or null if it is still in the same place. */
  add(point: Point): Curve | null {
    if (same(point, this.finger)) return null;
    const halfway = { x: (this.finger.x + point.x) / 2, y: (this.finger.y + point.y) / 2 };
    const piece = { from: this.drawnTo, control: this.finger, to: halfway };
    this.drawnTo = halfway;
    this.finger = { ...point };
    return piece;
  }

  /** The finger lifted: the last piece, which reaches the finger; null when the line is already there. */
  finish(): Curve | null {
    if (same(this.drawnTo, this.finger)) return null;
    const piece = { from: this.drawnTo, control: this.finger, to: this.finger };
    this.drawnTo = this.finger;
    return piece;
  }
}
