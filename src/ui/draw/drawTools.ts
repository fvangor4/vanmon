// Step 1, Draw: the crayon colors, the brush, fill bucket and eraser, and the six sizes.

import { BRUSH_SIZES, CRAYONS, FIRST_BRUSH, FIRST_COLOR } from '../../logic/crayons';
import { button, css, el, press } from './dom';
import type { PaperTouch } from './finger';
import type { Step } from './screen';
import { PAPER_COLOR, type Sketch } from './sketch';

const TOOLS = [
  { tool: 'brush', text: 'Brush' },
  { tool: 'fill', text: 'Fill' },
  { tool: 'eraser', text: 'Eraser' },
] as const;
type Tool = (typeof TOOLS)[number]['tool'];

/** What the next touch on the paper does. */
export interface Pen {
  tool: Tool;
  color: number;
  width: number;
}

export function penTouch(sketch: Sketch, pen: Pen): PaperTouch {
  return {
    down(at) {
      if (pen.tool === 'fill') {
        sketch.fill(at, pen.color);
        return false;
      }
      return sketch.startStroke(at, pen.tool === 'eraser' ? PAPER_COLOR : css(pen.color), pen.width);
    },
    move: (to) => sketch.moveStroke(to),
    up: () => sketch.endStroke(),
  };
}

/** Picks up a crayon: that means drawing again after erasing, but the fill bucket stays, to fill with the new color. */
export function pickColor(pen: Pen, color: number): void {
  pen.color = color;
  if (pen.tool === 'eraser') pen.tool = 'brush';
}

/** Across the dots on the size buttons, in screen pixels: smaller steps than the real brushes, to fit the buttons. */
const DOTS = [5, 10, 16, 23, 31, 40];

export function drawTools(sketch: Sketch, onColor: () => void): { step: Step; colors: HTMLElement; touch: PaperTouch } {
  const pen: Pen = { tool: 'brush', color: FIRST_COLOR, width: FIRST_BRUSH };

  const swatches = CRAYONS.map((crayon) => {
    const b = button({ className: 'ds-swatch', label: crayon.name }, () => {
      pickColor(pen, crayon.color);
      refresh();
      onColor();
    });
    b.style.background = css(crayon.color);
    return b;
  });
  const toolButtons = TOOLS.map((t) =>
    button({ className: 'ds-tool', icon: t.tool, text: t.text }, () => {
      pen.tool = t.tool;
      refresh();
    }),
  );
  const sizeButtons = BRUSH_SIZES.map((size, i) => {
    const b = button({ className: 'ds-tool', label: `${size.name} brush` }, () => {
      pen.width = size.width;
      refresh();
    });
    const dot = el('i', 'ds-dot');
    dot.style.width = dot.style.height = `${DOTS[i]}px`;
    b.append(dot);
    return b;
  });

  const refresh = () => {
    swatches.forEach((b, i) => press(b, CRAYONS[i].color === pen.color && pen.tool !== 'eraser'));
    toolButtons.forEach((b, i) => press(b, TOOLS[i].tool === pen.tool));
    sizeButtons.forEach((b, i) => press(b, BRUSH_SIZES[i].width === pen.width));
  };

  return {
    step: {
      title: 'Draw',
      help: 'Draw your creature! Pick a color on the left, and a tool on the right.',
      panel: el(
        'div',
        'ds-group',
        {},
        el('h2', '', {}, 'Tools'),
        ...toolButtons,
        el('h2', '', {}, 'Brush size'),
        el('div', 'ds-sizes', {}, ...sizeButtons),
      ),
      refresh,
    },
    colors: el('section', 'ds-card ds-colors', { 'aria-label': 'Colors' }, el('h2', '', {}, 'Colors'), el('div', 'ds-swatches', {}, ...swatches)),
    touch: penTouch(sketch, pen),
  };
}
