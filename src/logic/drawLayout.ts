// Where every control of the drawing screen sits: the tool panel, and the type
// buttons shown after Done. Worked out here (not in the scene) so a test can check
// that nothing overlaps and nothing falls off, however many crayons or creature types there are.

import { GAME_HEIGHT, GAME_WIDTH } from '../config';

/** A control's place on screen: x and y are its centre. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DrawLayout {
  /** One per crayon colour, four to a row. */
  colors: Box[];
  thin: Box;
  thick: Box;
  crayon: Box;
  eraser: Box;
  bucket: Box;
  undo: Box;
  /** Hold-to-clear, two columns wide. */
  clear: Box;
  /** Three columns wide. */
  done: Box;
  /** The speaker button, beside Done. */
  help: Box;
}

/**
 * The crayon colours, in the order of their buttons, four to a row. The first is
 * the one a new drawing starts with. A test keeps every pair far enough apart to tell.
 */
export const CRAYONS: readonly number[] = [
  // black, grey, white, brown
  0x222222, 0x9e9e9e, 0xffffff, 0x795548,
  // red, orange, yellow, gold
  0xe53935, 0xfb8c00, 0xfdd835, 0xb8860b,
  // green, light green, blue, light blue
  0x43a047, 0x9ccc65, 0x1e88e5, 0x4fc3f7,
  // navy, purple, pink, tan
  0x1a3a8a, 0x8e24aa, 0xf06292, 0xd7b28a,
];

/**
 * True for a colour so pale its button would vanish on the pale blue screen behind
 * the tools (white), so the screen draws a dark line around it. Every channel has to
 * be nearly full: yellow and light blue are bright too, but show on their own.
 */
export function needsOutline(color: number): boolean {
  return Math.min((color >> 16) & 0xff, (color >> 8) & 0xff, color & 0xff) >= 0xe0;
}

/** Centres of the four tool columns on the right. */
const COLS = [700, 780, 860, 940];
/** Side of a square tool button. */
export const SWATCH = 68;
/** Row centres, top to bottom. Done is a little taller than a square button. */
const ROWS = { colors: [176, 260, 344, 428], brushes: 512, actions: 596, done: { y: 680, height: 72 } } as const;
const MAX_COLORS = ROWS.colors.length * COLS.length;
/** The most creature types the type step has room for. */
const MAX_TYPES = 6;

/**
 * Throws when asked for more crayons than fit. A test asks for every crayon in the
 * game, so one too many fails the build, not the screen.
 */
export function drawLayout(colorCount: number): DrawLayout {
  if (!Number.isInteger(colorCount) || colorCount < 0 || colorCount > MAX_COLORS) {
    throw new RangeError(`the drawing screen has room for 0 to ${MAX_COLORS} colors, got ${colorCount}`);
  }
  const square = (col: number, y: number): Box => ({ x: COLS[col], y, width: SWATCH, height: SWATCH });
  const span = (from: number, to: number, y: number, height: number): Box => ({
    x: (COLS[from] + COLS[to]) / 2,
    y,
    width: COLS[to] - COLS[from] + SWATCH,
    height,
  });
  return {
    colors: Array.from({ length: colorCount }, (_, i) => square(i % COLS.length, ROWS.colors[Math.floor(i / COLS.length)])),
    thin: square(0, ROWS.brushes),
    thick: square(1, ROWS.brushes),
    crayon: square(2, ROWS.brushes),
    eraser: square(3, ROWS.brushes),
    bucket: square(0, ROWS.actions),
    undo: square(1, ROWS.actions),
    clear: span(2, 3, ROWS.actions, SWATCH),
    done: span(0, 2, ROWS.done.y, ROWS.done.height),
    help: square(3, ROWS.done.y),
  };
}

/** "fire, water or leaf": the words as a kid would hear them listed. */
function spokenList(words: readonly string[]): string {
  return words.length > 1 ? `${words.slice(0, -1).join(', ')} or ${words[words.length - 1]}` : words.join('');
}

/** What the speaker button reads out. The types are named later, when their buttons appear (typeQuestion). */
export function drawHelp(hasTypes: boolean): string {
  return `Draw a new creature! Pick a color and draw with your finger. Then tap Done${hasTypes ? ' and pick its type' : ''}.`;
}

/** The finished picture, shown after Done: x and y are its top-left corner, and it is as tall as fits. */
export const FINISHED = { x: 40, y: 24, size: GAME_HEIGHT - 48 } as const;

export interface TypeStepLayout {
  /** One per creature type, two to a row. */
  types: Box[];
  /** "No type", below the types and as wide as both columns. */
  none: Box;
}

/** Side of a type button beside the finished picture, the space between buttons, and how tall "no type" is. */
const TYPE_BUTTON = 104;
const TYPE_GAP = 24;
const NONE_HEIGHT = 88;
const TYPE_STEP_COLUMNS = 2;

/**
 * Where the type buttons sit after Done: in the space to the right of the finished
 * picture, centred up and down. Throws when asked for more types than fit, like drawLayout.
 * With no types there is only "no type" to place, and the screen skips the question.
 */
export function typeStepLayout(typeCount: number): TypeStepLayout {
  if (!Number.isInteger(typeCount) || typeCount < 0 || typeCount > MAX_TYPES) {
    throw new RangeError(`the type step has room for 0 to ${MAX_TYPES} types, got ${typeCount}`);
  }
  const rows = Math.ceil(typeCount / TYPE_STEP_COLUMNS);
  const pitch = TYPE_BUTTON + TYPE_GAP;
  const groupWidth = TYPE_STEP_COLUMNS * TYPE_BUTTON + (TYPE_STEP_COLUMNS - 1) * TYPE_GAP;
  const groupHeight = rows * pitch + NONE_HEIGHT;
  const centerX = (FINISHED.x + FINISHED.size + GAME_WIDTH) / 2;
  const left = centerX - groupWidth / 2;
  const top = (GAME_HEIGHT - groupHeight) / 2;
  return {
    types: Array.from({ length: typeCount }, (_, i) => ({
      x: left + TYPE_BUTTON / 2 + (i % TYPE_STEP_COLUMNS) * pitch,
      y: top + TYPE_BUTTON / 2 + Math.floor(i / TYPE_STEP_COLUMNS) * pitch,
      width: TYPE_BUTTON,
      height: TYPE_BUTTON,
    })),
    none: { x: centerX, y: top + rows * pitch + NONE_HEIGHT / 2, width: groupWidth, height: NONE_HEIGHT },
  };
}

/** A second tap this soon after picking a type is a double tap on the button, not "go back to drawing". */
export const DOUBLE_TAP_MS = 600;

/**
 * Whether a tap beside the buttons, after Done, goes back to drawing. While the type
 * is being asked only a tap on the picture does (a near miss between two type buttons
 * must not), and right after a pick nothing does, so a double tap leaves the picture up.
 * `msSincePick` is null when no type was asked for.
 */
export function tapGoesBack(tap: { x: number; asking: boolean; msSincePick: number | null }): boolean {
  if (tap.asking) return tap.x <= FINISHED.x + FINISHED.size;
  return tap.msSincePick === null || tap.msSincePick >= DOUBLE_TAP_MS;
}

/** What is read out when the type buttons appear; it names the types in the order of their buttons. */
export function typeQuestion(typeWords: readonly string[]): string {
  return typeWords.length > 0 ? `What type is it? Tap ${spokenList(typeWords)}.` : '';
}
