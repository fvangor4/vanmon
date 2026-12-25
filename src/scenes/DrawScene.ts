// The drawing screen: draw a new creature with a finger. Kids take an iPad
// screenshot and send it to a grown-up, who adds it to the game.
// The latest drawing is kept on this iPad (logic/drawingStore), apart from the saved game.

import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { GoBackTaps } from '../logic/afterDone';
import { TYPE_ICON } from '../logic/battleText';
import { CREATURE_TYPES, type CreatureType } from '../logic/creatures';
import { CRAYONS, drawHelp, drawLayout, FINISHED, needsOutline, typeQuestion, typeStepLayout, type Box } from '../logic/drawLayout';
import { clearDrawing, loadDrawing, saveDrawing } from '../logic/drawingStore';
import { FILL_TOLERANCE, floodFill } from '../logic/fill';
import { browserStore, type KeyValueStore } from '../logic/save';
import { SmoothStroke, type Curve } from '../logic/stroke';
import { UndoHistory } from '../logic/undo';
import { BigButton, COLORS, FONT, type ButtonOptions } from '../ui/Button';
import { HoldButton } from '../ui/HoldButton';
import { speaker } from '../ui/speech';
import { MenuScene } from './menuBase';

/** Pixel size of the drawing (the same as creature art), whatever size it is shown at. */
const SIZE = 512;
const TEXTURE = 'drawing';
/** Where the drawing sits on screen. */
const CANVAS_X = 56;
const CANVAS_Y = 150;
const SHOWN = 576;
const SCALE = SHOWN / SIZE;

const PAPER = '#ffffff';
const BRUSH = { thin: 10, thick: 28 } as const;

/** The types as a plain list, so "no types at all" stays a case the screen handles. */
const TYPES: readonly CreatureType[] = CREATURE_TYPES;
const HELP = drawHelp(TYPES.length > 0);
const TYPE_QUESTION = typeQuestion(TYPES);
const SCREENSHOT_HINT = 'Take a picture! Press the top button and the volume up button together.';
/** How long the screenshot hint stays before fading, so it's gone from the picture. */
const HINT_MS = 3500;

type Tool = 'crayon' | 'eraser' | 'fill';

let store: KeyValueStore | null = null;
/** One store for every visit, so a blocked-storage fallback still remembers within a session. */
const drawingStore = (): KeyValueStore => (store ??= browserStore());
/**
 * True while the stored drawing is still loading into the texture. Drawing waits so
 * it isn't painted over. It belongs to the texture, not one visit, so it survives a
 * close and reopen during the load.
 */
let restoring = false;
/** Bumped to cancel a restore still loading (Clear wins over a late-arriving old drawing). */
let restoreId = 0;
/** Something changed (a type was picked after Done) while restoring, so it must be kept once the load ends. */
let changedWhileRestoring = false;
/** The creature's type, if one was picked (after Done). Kept with the drawing. */
let drawingType: CreatureType | null = null;
/** How the drawing looked before each stroke or fill. Kept in memory with the texture, never stored. */
let history = new UndoHistory<ImageData>();

const css = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

export class DrawScene extends MenuScene {
  private texture!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private color = CRAYONS[0];
  private size: number = BRUSH.thick;
  private tool: Tool = 'crayon';
  /** The finger currently drawing, and its path so far (in drawing pixels). */
  private stroke: { pointerId: number; path: SmoothStroke } | null = null;
  /** The texture changed since the last frame (uploaded once per frame, not per finger move). */
  private dirty = false;
  private undoButton!: BigButton;
  /** True while the after-Done view is up: Done! can't open a second one on top of it. */
  private finishedOpen = false;
  /** Redraws the ring on the type buttons while they are showing (after Done); null otherwise. */
  private refreshTypeStep: (() => void) | null = null;
  /** What the Undo button last showed, so it's only redrawn on a change (a redraw cancels a press). */
  private undoShown: boolean | null = null;

  constructor() {
    super('Draw');
  }

  create(): void {
    this.color = CRAYONS[0];
    this.size = BRUSH.thick;
    this.tool = 'crayon';
    this.stroke = null;
    this.dirty = false;
    this.refreshTypeStep = null;
    this.frame('🎨 Draw a Creature');
    this.setUpCanvas();
    this.drawTools();
  }

  private setUpCanvas(): void {
    // The texture outlives the screen, so coming back shows the drawing straight away.
    if (this.textures.exists(TEXTURE)) {
      this.texture = this.textures.get(TEXTURE) as Phaser.Textures.CanvasTexture;
      this.ctx = this.texture.getContext();
    } else {
      this.texture = this.textures.createCanvas(TEXTURE, SIZE, SIZE)!;
      this.ctx = this.texture.getContext();
      this.fillPaper();
      this.restore();
    }

    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.2).fillRoundedRect(CANVAS_X - 4, CANVAS_Y + 2, SHOWN + 8, SHOWN + 8, 12);
    const image = this.add.image(CANVAS_X, CANVAS_Y, TEXTURE).setOrigin(0).setDisplaySize(SHOWN, SHOWN).setInteractive();
    g.lineStyle(4, COLORS.ink).strokeRect(CANVAS_X, CANVAS_Y, SHOWN, SHOWN);

    image.on('pointerdown', (p: Phaser.Input.Pointer) => this.startStroke(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.continueStroke(p));
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.endStroke(p));
    this.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => this.endStroke(p));
    // Closing mid-stroke (another finger on ❌) still keeps what was drawn.
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.finishStroke();
      if (this.dirty) this.texture.refresh();
    });
  }

  update(): void {
    if (!this.dirty) return;
    this.dirty = false;
    this.texture.refresh();
  }

  private fillPaper(): void {
    this.ctx.fillStyle = PAPER;
    this.ctx.fillRect(0, 0, SIZE, SIZE);
    this.texture.refresh();
  }

  /** Puts back the drawing kept on this iPad, if there is one. */
  private restore(): void {
    const saved = loadDrawing(drawingStore());
    if (!saved) return;
    drawingType = saved.type;
    restoring = true;
    changedWhileRestoring = false;
    const id = ++restoreId;
    const img = new Image();
    const finish = () => {
      restoring = false;
      if (changedWhileRestoring) this.keep();
      changedWhileRestoring = false;
    };
    img.onload = () => {
      if (id !== restoreId) return;
      this.ctx.drawImage(img, 0, 0, SIZE, SIZE);
      this.texture.refresh();
      finish();
    };
    img.onerror = () => {
      if (id !== restoreId) return;
      console.warn('VanMon: the kept drawing could not be shown; starting with blank paper');
      // Blank paper starts a new creature, unless the kid already picked a type for it.
      if (!changedWhileRestoring) {
        drawingType = null;
        if (this.sys.isActive()) this.refreshTypeStep?.();
      }
      finish();
    };
    img.src = saved.png;
  }

  private button(spot: Box, opts: Omit<ButtonOptions, 'width' | 'height'>): BigButton {
    return new BigButton(this, spot.x, spot.y, { ...opts, width: spot.width, height: spot.height });
  }

  private drawTools(): void {
    // Where everything sits is worked out (and tested) in logic/drawLayout.
    const spots = drawLayout(CRAYONS.length);

    const colorRing = this.add.graphics();
    // Drawn over the buttons: a thin dark line round a crayon too pale to show on the screen behind it (white).
    const paleEdges = this.add.graphics().setDepth(1);
    CRAYONS.forEach((color, i) => {
      if (needsOutline(color)) {
        const { x, y, width, height } = spots.colors[i];
        paleEdges.lineStyle(3, COLORS.ink, 0.7).strokeRoundedRect(x - width / 2 + 1.5, y - height / 2 + 1.5, width - 3, height - 3, 23);
      }
      this.button(spots.colors[i], {
        icon: '',
        color,
        onTap: () => {
          this.color = color;
          ring(colorRing, spots.colors[i]);
          // A color means drawing again after erasing; the fill bucket stays, to fill with the new color.
          if (this.tool === 'eraser') {
            this.tool = 'crayon';
            ring(toolRing, spots.crayon);
          }
        },
      });
    });
    if (spots.colors.length > 0) ring(colorRing, spots.colors[0]);

    const sizeRing = this.add.graphics();
    this.button(spots.thin, { icon: '•', color: COLORS.ink, onTap: () => { this.size = BRUSH.thin; ring(sizeRing, spots.thin); } });
    this.button(spots.thick, { icon: '⬤', color: COLORS.ink, onTap: () => { this.size = BRUSH.thick; ring(sizeRing, spots.thick); } });
    ring(sizeRing, spots.thick);

    const toolRing = this.add.graphics();
    this.button(spots.crayon, { icon: '🖍️', color: COLORS.sunny, onTap: () => { this.tool = 'crayon'; ring(toolRing, spots.crayon); } });
    this.button(spots.eraser, { icon: '🧽', color: COLORS.sky, onTap: () => { this.tool = 'eraser'; ring(toolRing, spots.eraser); } });
    this.button(spots.bucket, { icon: '🪣', color: COLORS.sunny, onTap: () => { this.tool = 'fill'; ring(toolRing, spots.bucket); } });
    ring(toolRing, spots.crayon);

    this.undoShown = null;
    this.undoButton = this.button(spots.undo, { icon: '↩️', color: COLORS.sky, onTap: () => this.undo() });
    this.updateUndo();
    // Clearing everything needs a long press, so a stray tap can't wipe a drawing.
    new HoldButton(this, spots.clear.x, spots.clear.y, { icon: '🗑️', label: 'Clear', color: COLORS.stop, width: spots.clear.width, height: spots.clear.height, onTap: () => this.clearAll() });

    this.button(spots.done, { icon: '✅', label: 'Done!', color: COLORS.go, onTap: () => this.showFinished() });
    this.button(spots.help, { icon: '🔊', color: COLORS.sky, onTap: () => speaker.say(HELP) });
  }

  /**
   * After Done!: first the type buttons beside the picture ("What type is it?"),
   * then the picture to screenshot: just the drawing and its type, as big as fits.
   * A short spoken hint says how to take the screenshot, then fades away.
   * A tap on the picture goes back to drawing at either step; once the type is picked,
   * so does a tap anywhere. Double taps and near misses don't (logic/afterDone).
   */
  private showFinished(): void {
    // Phaser decides what a tap lands on from the last frame it drew, so until this view has
    // been drawn once (about 1/60 s) a tap still goes to the tool underneath, Done! included.
    if (this.finishedOpen) return;
    this.finishedOpen = true;
    this.finishStroke();
    const view = this.add.container(0, 0).setDepth(1000);
    const bg = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, COLORS.panel).setOrigin(0).setInteractive();
    const picture = this.add.image(FINISHED.x, FINISHED.y, TEXTURE).setOrigin(0).setDisplaySize(FINISHED.size, FINISHED.size);
    view.add([bg, picture]);
    let fade: Phaser.Tweens.Tween | null = null;

    // Which taps on the background mean "go back to drawing" is worked out (and tested) in logic/afterDone.
    const taps = new GoBackTaps();
    const release = (p: Phaser.Input.Pointer) => taps.release(p.id);
    bg.on('pointerdown', (p: Phaser.Input.Pointer) => taps.press(p.id, p.x, this.time.now));
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!taps.lift(p.id, p.wasCanceled)) return;
      speaker.stop();
      fade?.remove();
      this.refreshTypeStep = null;
      view.destroy();
    });
    // A finger that lifts anywhere else (the scene hears every lift, after the background does) no longer counts.
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);
    view.once(Phaser.GameObjects.Events.DESTROY, () => {
      this.finishedOpen = false;
      this.input.off('pointerup', release);
      this.input.off('pointerupoutside', release);
    });

    const showPicture = () => {
      taps.show(false, this.time.now);
      if (drawingType) {
        const right = FINISHED.x + FINISHED.size;
        view.add(this.add.text((right + GAME_WIDTH) / 2, GAME_HEIGHT / 2, TYPE_ICON[drawingType], { fontFamily: FONT, fontSize: '150px' }).setOrigin(0.5));
      } else {
        picture.setX((GAME_WIDTH - FINISHED.size) / 2);
      }
      const hint = this.add
        .text(GAME_WIDTH / 2, GAME_HEIGHT - 70, `📸 ${SCREENSHOT_HINT}`, {
          fontFamily: FONT,
          fontSize: '30px',
          fontStyle: 'bold',
          color: '#1d2b3a',
          backgroundColor: '#ffc83d',
          padding: { x: 20, y: 14 },
          align: 'center',
          wordWrap: { width: GAME_WIDTH - 120 },
        })
        .setOrigin(0.5);
      view.add(hint);
      fade = this.tweens.add({ targets: hint, alpha: 0, delay: HINT_MS, duration: 600 });
      speaker.say(SCREENSHOT_HINT);
    };

    if (TYPES.length === 0) {
      showPicture();
      return;
    }

    // Its type: asked every time, with the last pick ringed.
    const spots = typeStepLayout(TYPES.length);
    const typeRing = this.add.graphics();
    const buttons = this.add.container(0, 0, [typeRing]);
    view.add(buttons);
    taps.show(true, this.time.now);
    const showPick = () => {
      const i = drawingType ? TYPES.indexOf(drawingType) : -1;
      if (i >= 0) ring(typeRing, spots.types[i]);
      else typeRing.clear();
    };
    const pick = (type: CreatureType | null) => {
      drawingType = type;
      this.keep();
      this.refreshTypeStep = null;
      buttons.destroy();
      showPicture();
    };
    TYPES.forEach((type, i) => {
      buttons.add(this.button(spots.types[i], { icon: TYPE_ICON[type], color: COLORS[type], onTap: () => pick(type) }));
    });
    buttons.add(this.button(spots.none, { icon: '🚫', label: 'No type', color: COLORS.sky, onTap: () => pick(null) }));
    showPick();
    this.refreshTypeStep = showPick;
    speaker.say(TYPE_QUESTION);
  }

  private updateUndo(): void {
    if (this.undoShown === history.canUndo) return;
    this.undoShown = history.canUndo;
    this.undoButton.setEnabled(history.canUndo);
  }

  /** Remembers how the drawing looks now, so Undo can come back to it. */
  private snapshot(): void {
    history.push(this.ctx.getImageData(0, 0, SIZE, SIZE));
    this.updateUndo();
  }

  private undo(): void {
    if (this.stroke || restoring) return;
    const before = history.undo(this.ctx.getImageData(0, 0, SIZE, SIZE));
    this.updateUndo();
    if (!before) return;
    this.ctx.putImageData(before, 0, 0);
    this.dirty = true;
    this.keep();
  }

  /** Blank paper, on screen and on this iPad. Undo can't bring it back. */
  private clearAll(): void {
    // A drawing still loading is cancelled, so it can't reappear over the blank paper.
    restoreId++;
    restoring = false;
    changedWhileRestoring = false;
    this.stroke = null;
    this.ctx.fillStyle = PAPER;
    this.ctx.fillRect(0, 0, SIZE, SIZE);
    this.dirty = true;
    history = new UndoHistory();
    drawingType = null;
    this.refreshTypeStep?.();
    this.updateUndo();
    if (!clearDrawing(drawingStore())) console.warn('VanMon: could not forget the kept drawing (storage blocked)');
  }

  private fill(x: number, y: number): void {
    const image = this.ctx.getImageData(0, 0, SIZE, SIZE);
    const c = this.color;
    if (!floodFill(image.data, SIZE, SIZE, x, y, [(c >> 16) & 0xff, (c >> 8) & 0xff, c & 0xff, 255], FILL_TOLERANCE)) return;
    this.snapshot();
    this.ctx.putImageData(image, 0, 0);
    this.dirty = true;
    this.keep();
  }

  /** Converts a screen position to drawing pixels. */
  private toCanvas(p: Phaser.Input.Pointer): { x: number; y: number } {
    return { x: (p.x - CANVAS_X) / SCALE, y: (p.y - CANVAS_Y) / SCALE };
  }

  private paintColor(): string {
    return this.tool === 'eraser' ? PAPER : css(this.color);
  }

  private startStroke(p: Phaser.Input.Pointer): void {
    if (this.stroke || restoring) return; // one finger draws at a time
    const { x, y } = this.toCanvas(p);
    if (this.tool === 'fill') {
      this.fill(x, y);
      return;
    }
    this.snapshot();
    this.stroke = { pointerId: p.id, path: new SmoothStroke({ x, y }) };
    // A dot, so a tap leaves a mark.
    this.ctx.fillStyle = this.paintColor();
    this.ctx.beginPath();
    this.ctx.arc(x, y, this.size / 2, 0, Math.PI * 2);
    this.ctx.fill();
    this.dirty = true;
  }

  private continueStroke(p: Phaser.Input.Pointer): void {
    if (!this.stroke || p.id !== this.stroke.pointerId || !p.isDown) return;
    this.paint(this.stroke.path.add(this.toCanvas(p)));
  }

  private endStroke(p: Phaser.Input.Pointer): void {
    if (!this.stroke || p.id !== this.stroke.pointerId) return;
    // The lift can be a little past the last move.
    this.paint(this.stroke.path.add(this.toCanvas(p)));
    this.finishStroke();
  }

  /** Ends the stroke in progress, if there is one: draws the line up to the finger and keeps the drawing. */
  private finishStroke(): void {
    if (!this.stroke) return;
    this.paint(this.stroke.path.finish());
    this.stroke = null;
    this.keep();
  }

  /** Paints one piece of a stroke (worked out in logic/stroke) with the crayon or eraser. */
  private paint(piece: Curve | null): void {
    if (!piece) return;
    const ctx = this.ctx;
    ctx.strokeStyle = this.paintColor();
    ctx.lineWidth = this.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(piece.from.x, piece.from.y);
    ctx.quadraticCurveTo(piece.control.x, piece.control.y, piece.to.x, piece.to.y);
    ctx.stroke();
    this.dirty = true;
  }

  /** Saves the drawing on this iPad. A failure only costs the drawing after a restart. */
  private keep(): void {
    if (restoring) {
      // The canvas is still blank paper; don't store that over the drawing. Keep it once loaded.
      changedWhileRestoring = true;
      return;
    }
    const png = this.texture.getCanvas().toDataURL('image/png');
    if (!saveDrawing(drawingStore(), { type: drawingType, name: '', eyes: null, png })) console.warn('VanMon: could not keep the drawing (too big, or storage full or blocked)');
  }
}

/** Marks the chosen button with a dark ring around its spot. */
function ring(g: Phaser.GameObjects.Graphics, spot: Box): void {
  g.clear()
    .lineStyle(6, COLORS.ink)
    .strokeRoundedRect(spot.x - spot.width / 2 - 8, spot.y - spot.height / 2 - 8, spot.width + 16, spot.height + 16, 28);
}
