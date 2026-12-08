// Where every control of the drawing screen's tool panel sits.
// Worked out here (not in the scene) so a test can check that nothing overlaps
// and nothing falls off the panel, however many creature types there are.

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
  /** One per creature type, three to a row. */
  types: Box[];
  /** The speaker button, beside the first row of types. */
  help: Box;
  done: Box;
}

/** The crayon colours, in the order of their buttons. */
export const CRAYONS: readonly number[] = [0x222222, 0xe53935, 0xfb8c00, 0xfdd835, 0x43a047, 0x1e88e5, 0x8e24aa, 0xf06292];

/** Centres of the four tool columns on the right. */
const COLS = [700, 780, 860, 940];
/** Side of a square tool button. */
export const SWATCH = 68;
const TYPES_PER_ROW = 3;
const MAX_TYPE_ROWS = 2;
const MAX_TYPES = TYPES_PER_ROW * MAX_TYPE_ROWS;
/** Two rows of colours, one in every column. */
const MAX_COLORS = 2 * COLS.length;

/** Row centres, top to bottom: two colour rows, brushes, actions, then one row of types per entry. */
interface Rows {
  colors: [number, number];
  brushes: number;
  actions: number;
  types: number[];
  done: { y: number; height: number };
}

/** One row of types: the layout the screen has always had. */
const ONE_TYPE_ROW: Rows = { colors: [185, 269], brushes: 355, actions: 440, types: [525], done: { y: 640, height: 104 } };
/** Two rows of types: every row moves up a little, and Done gets shorter to make room. */
const TWO_TYPE_ROWS: Rows = { colors: [176, 260], brushes: 344, actions: 428, types: [512, 596], done: { y: 680, height: 72 } };

/**
 * Throws when asked for more buttons than fit. A test asks for every crayon and
 * every type in the game, so one too many fails the build, not the screen.
 */
export function drawLayout(typeCount: number, colorCount: number): DrawLayout {
  if (!Number.isInteger(typeCount) || typeCount < 0 || typeCount > MAX_TYPES) {
    throw new RangeError(`the drawing screen has room for 0 to ${MAX_TYPES} types, got ${typeCount}`);
  }
  if (!Number.isInteger(colorCount) || colorCount < 0 || colorCount > MAX_COLORS) {
    throw new RangeError(`the drawing screen has room for 0 to ${MAX_COLORS} colors, got ${colorCount}`);
  }
  const rows = typeCount > TYPES_PER_ROW ? TWO_TYPE_ROWS : ONE_TYPE_ROW;
  const square = (col: number, y: number): Box => ({ x: COLS[col], y, width: SWATCH, height: SWATCH });
  const span = (from: number, to: number, y: number, height: number): Box => ({
    x: (COLS[from] + COLS[to]) / 2,
    y,
    width: COLS[to] - COLS[from] + SWATCH,
    height,
  });
  return {
    colors: Array.from({ length: colorCount }, (_, i) => square(i % COLS.length, rows.colors[Math.floor(i / COLS.length)])),
    thin: square(0, rows.brushes),
    thick: square(1, rows.brushes),
    crayon: square(2, rows.brushes),
    eraser: square(3, rows.brushes),
    bucket: square(0, rows.actions),
    undo: square(1, rows.actions),
    clear: span(2, 3, rows.actions, SWATCH),
    types: Array.from({ length: typeCount }, (_, i) => square(i % TYPES_PER_ROW, rows.types[Math.floor(i / TYPES_PER_ROW)])),
    help: square(3, rows.types[0]),
    done: span(0, 3, rows.done.y, rows.done.height),
  };
}

/** "fire, water or leaf": the words as a kid would hear them listed. */
function spokenList(words: readonly string[]): string {
  return words.length > 1 ? `${words.slice(0, -1).join(', ')} or ${words[words.length - 1]}` : words.join('');
}

/** What the speaker button reads out; it names the types in the order of their buttons (and skips that part when there are none). */
export function drawHelp(typeWords: readonly string[]): string {
  const pickType = typeWords.length > 0 ? ` Tap ${spokenList(typeWords)} to pick its type.` : '';
  return `Draw a new creature! Pick a color and draw with your finger.${pickType} Then tap Done.`;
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

/** What is read out when the type buttons appear; it names the types in the order of their buttons. */
export function typeQuestion(typeWords: readonly string[]): string {
  return typeWords.length > 0 ? `What type is it? Tap ${spokenList(typeWords)}.` : '';
}
