// What the kids draw with: the paper's size, the crayon colors and the brush sizes.

/** Width and height of the drawing in pixels (the same as creature art), whatever size it is shown at. */
export const PAPER_SIZE = 512;

export interface Crayon {
  /** Read out by a screen reader. */
  name: string;
  color: number;
}

/**
 * The crayons in the order of their buttons: nine families, three to a row, mostly
 * dark to light. A test keeps every pair far enough apart to tell.
 */
export const CRAYONS: readonly Crayon[] = [
  { name: 'dark red', color: 0x8f0d10 }, { name: 'red', color: 0xe53935 }, { name: 'peach', color: 0xff9566 },
  { name: 'dark orange', color: 0xb84400 }, { name: 'orange', color: 0xfb8c00 }, { name: 'light orange', color: 0xffcf80 },
  { name: 'gold', color: 0xa88200 }, { name: 'yellow', color: 0xfdd835 }, { name: 'light yellow', color: 0xfffbb4 },
  { name: 'dark green', color: 0x1b6013 }, { name: 'green', color: 0x43a047 }, { name: 'light green', color: 0x9ccc65 },
  { name: 'dark teal', color: 0x00796b }, { name: 'teal', color: 0x26c6c6 }, { name: 'light teal', color: 0xa8f0e0 },
  { name: 'navy', color: 0x1a3a8a }, { name: 'blue', color: 0x1e88e5 }, { name: 'light blue', color: 0x75c4ff },
  { name: 'purple', color: 0x8e24aa }, { name: 'light purple', color: 0xc48af0 }, { name: 'pink', color: 0xf06292 },
  { name: 'dark brown', color: 0x5c340d }, { name: 'brown', color: 0x9c6240 }, { name: 'tan', color: 0xcdab82 },
  { name: 'black', color: 0x222222 }, { name: 'gray', color: 0x8f8f8f }, { name: 'white', color: 0xffffff },
];

/** The crayon a new drawing starts with: black, for outlines. */
export const FIRST_COLOR = 0x222222;

/**
 * How far apart two colors must be to tell them apart at a glance: the straight-line
 * distance between their red, green and blue. A test holds every pair of crayons to it.
 */
export const TELL_APART = 60;

export interface BrushSize {
  name: string;
  /** Width of the line, in drawing pixels. The eraser uses it too. */
  width: number;
}

export const BRUSH_SIZES: readonly BrushSize[] = [
  { name: 'Tiny', width: 4 },
  { name: 'Thin', width: 10 },
  { name: 'Medium', width: 19 },
  { name: 'Thick', width: 31 },
  { name: 'Big', width: 47 },
  { name: 'Huge', width: 73 },
];

export const FIRST_BRUSH = 19;
