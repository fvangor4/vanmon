// The creature being drawn: its picture, eyes, name and type, with Undo and Redo. It
// outlives the drawing screen, so closing and opening the screen changes nothing, and
// every change is kept on this iPad (logic/drawingStore), apart from the saved game.

import { PAPER_SIZE } from '../../logic/crayons';
import type { CreatureType } from '../../logic/creatures';
import { clearDrawing, loadDrawing, saveDrawing } from '../../logic/drawingStore';
import type { Eyes } from '../../logic/eyes';
import { FILL_TOLERANCE, floodFill } from '../../logic/fill';
import type { KeyValueStore } from '../../logic/save';
import { SmoothStroke, type Curve, type Point } from '../../logic/stroke';
import { UndoHistory } from '../../logic/undo';

export const PAPER_COLOR = '#ffffff';

/** How everything looked at one moment. */
interface Moment {
  picture: ImageData;
  eyes: Eyes | null;
  name: string;
  type: CreatureType | null;
  /**
   * True on both sides of a Clear: going there also puts back the name and type. Any
   * other step leaves them, so undoing a line never takes back a name picked since.
   */
  otherCreature: boolean;
}

export class Sketch {
  eyes: Eyes | null = null;
  name = '';
  type: CreatureType | null = null;
  /** Called after every change, for the screen to show it. */
  onChange: () => void = () => {};

  private readonly ctx: CanvasRenderingContext2D;
  /** In memory only, never stored. */
  private readonly history = new UndoHistory<Moment>();
  private stroke: { path: SmoothStroke; color: string; width: number } | null = null;
  private dragging = false;
  /** The kept picture is still loading. Drawing waits, so it is never painted over. */
  private loading = false;
  /** The name, type or eyes changed while loading: to be kept once the picture is there. */
  private changedWhileLoading = false;
  /** The picture as last turned into a PNG; null once it has changed. Saves doing it for every letter of a name. */
  private png: string | null = null;

  constructor(
    private readonly store: KeyValueStore,
    readonly canvas: HTMLCanvasElement,
    loadImage: (png: string) => Promise<CanvasImageSource>,
  ) {
    canvas.width = canvas.height = PAPER_SIZE;
    // Undo and the fill bucket read the picture back all the time.
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.wipe();
    void this.restore(loadImage);
  }

  private async restore(loadImage: (png: string) => Promise<CanvasImageSource>): Promise<void> {
    const kept = loadDrawing(this.store);
    if (!kept) return;
    this.eyes = kept.eyes;
    this.name = kept.name;
    this.type = kept.type;
    this.loading = true;
    try {
      const picture = await loadImage(kept.png);
      this.ctx.drawImage(picture, 0, 0, PAPER_SIZE, PAPER_SIZE);
      this.png = null;
    } catch {
      console.warn('VanMon: the kept drawing could not be shown; starting with blank paper');
      this.eyes = null;
      this.name = '';
      this.type = null;
      this.changedWhileLoading = false;
    }
    this.loading = false;
    if (this.changedWhileLoading) this.keep();
    this.onChange();
  }

  get canUndo(): boolean {
    return this.history.canUndo;
  }

  get canRedo(): boolean {
    return this.history.canRedo;
  }

  /** A finger touched the paper. False if it can't draw now: another finger is, or the picture is still loading. */
  startStroke(at: Point, color: string, width: number): boolean {
    if (this.busy) return false;
    this.remember();
    this.stroke = { path: new SmoothStroke(at), color, width };
    // A dot, so a tap leaves a mark.
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.arc(at.x, at.y, width / 2, 0, Math.PI * 2);
    this.ctx.fill();
    this.png = null;
    return true;
  }

  moveStroke(to: Point): void {
    if (this.stroke) this.paint(this.stroke.path.add(to));
  }

  /** Draws the line up to the finger and keeps the picture. Does nothing if no finger is drawing. */
  endStroke(): void {
    if (!this.stroke) return;
    this.paint(this.stroke.path.finish());
    this.stroke = null;
    this.changed();
  }

  private paint(piece: Curve | null): void {
    if (!piece || !this.stroke) return;
    const { ctx } = this;
    ctx.strokeStyle = this.stroke.color;
    ctx.lineWidth = this.stroke.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(piece.from.x, piece.from.y);
    ctx.quadraticCurveTo(piece.control.x, piece.control.y, piece.to.x, piece.to.y);
    ctx.stroke();
    this.png = null;
  }

  fill(at: Point, color: number): void {
    if (this.busy) return;
    const image = this.ctx.getImageData(0, 0, PAPER_SIZE, PAPER_SIZE);
    const rgba = [(color >> 16) & 0xff, (color >> 8) & 0xff, color & 0xff, 255] as const;
    if (!floodFill(image.data, PAPER_SIZE, PAPER_SIZE, at.x, at.y, rgba, FILL_TOLERANCE)) return;
    this.remember();
    this.ctx.putImageData(image, 0, 0);
    this.png = null;
    this.changed();
  }

  /** Other eyes, or none: one step for Undo. */
  setEyes(eyes: Eyes | null): void {
    if (this.busy || eyes === this.eyes) return;
    this.remember();
    this.eyes = eyes;
    this.changed();
  }

  /** The eyes follow a finger. The whole drag, up to endDrag, is one step for Undo. */
  dragEyes(eyes: Eyes): void {
    if (this.busy) return;
    if (!this.dragging) this.remember();
    this.dragging = true;
    this.eyes = eyes;
    this.onChange();
  }

  endDrag(): void {
    if (!this.dragging) return;
    this.dragging = false;
    this.changed();
  }

  setName(name: string): void {
    this.name = name;
    this.changed();
  }

  setType(type: CreatureType | null): void {
    this.type = type;
    this.changed();
  }

  /** Blank paper for a new creature. Undo brings the old one back, while the game stays open and it is within the last 20 steps. */
  clear(): void {
    this.endStroke();
    this.endDrag();
    if (this.busy) return;
    this.history.push(this.moment(true));
    this.wipe();
    this.eyes = null;
    this.name = '';
    this.type = null;
    if (!clearDrawing(this.store)) console.warn('VanMon: could not forget the kept drawing (storage blocked)');
    this.onChange();
  }

  undo(): void {
    this.step((now) => this.history.undo(now));
  }

  redo(): void {
    this.step((now) => this.history.redo(now));
  }

  private step(go: (now: Moment) => Moment | undefined): void {
    if (this.busy || this.dragging) return;
    const now = this.moment(false);
    const then = go(now);
    if (!then) return;
    // Coming back this way has to change the name and type exactly when going did.
    now.otherCreature = then.otherCreature;
    this.ctx.putImageData(then.picture, 0, 0);
    this.png = null;
    this.eyes = then.eyes;
    if (then.otherCreature) {
      this.name = then.name;
      this.type = then.type;
    }
    this.changed();
  }

  private get busy(): boolean {
    return this.stroke !== null || this.loading;
  }

  private remember(): void {
    this.history.push(this.moment(false));
  }

  private moment(otherCreature: boolean): Moment {
    const { eyes, name, type } = this;
    return { picture: this.ctx.getImageData(0, 0, PAPER_SIZE, PAPER_SIZE), eyes, name, type, otherCreature };
  }

  private wipe(): void {
    this.ctx.fillStyle = PAPER_COLOR;
    this.ctx.fillRect(0, 0, PAPER_SIZE, PAPER_SIZE);
    this.png = null;
  }

  private changed(): void {
    this.keep();
    this.onChange();
  }

  /** Saves the drawing on this iPad. A failure only costs the drawing after a restart. */
  private keep(): void {
    if (this.loading) {
      // The paper is still blank; storing that would lose the drawing.
      this.changedWhileLoading = true;
      return;
    }
    const png = this.png ?? this.canvas.toDataURL('image/png');
    const { type, name, eyes } = this;
    // Only a picture that could be stored is used again: Safari sometimes can't make one, and may the next time.
    if (saveDrawing(this.store, { type, name, eyes, png })) this.png = png;
    else console.warn('VanMon: could not keep the drawing (too big, or storage full or blocked)');
  }
}
