// Step 1, Draw: the crayon colors, the brush, fill bucket and eraser, and the six sizes.

import { BRUSH_SIZES, CRAYONS, FIRST_BRUSH, FIRST_COLOR } from '../../logic/crayons';
import { button, css, el, press } from './dom';
import type { PaperTouch, Step } from './screen';
import { PAPER_COLOR, type Sketch } from './sketch';

const TOOLS = [
  { tool: 'brush', text: 'Brush' },
  { tool: 'fill', text: 'Fill' },
  { tool: 'eraser', text: 'Eraser' },
] as const;
type Tool = (typeof TOOLS)[number]['tool'];

/** Across the dots on the size buttons, in screen pixels: smaller steps than the real brushes, to fit the buttons. */
const DOTS = [5, 10, 16, 23, 31, 40];

export function drawTools(sketch: Sketch, onColor: () => void = () => {}): { step: Step; colors: HTMLElement; touch: PaperTouch } {
  let tool: Tool = 'brush';
  let color = FIRST_COLOR;
  let width = FIRST_BRUSH;

  const swatches = CRAYONS.map((crayon) => {
    const b = button({ className: 'ds-swatch', label: crayon.name }, () => {
      color = crayon.color;
      // A color means drawing again after erasing; the fill bucket stays, to fill with the new color.
      if (tool === 'eraser') tool = 'brush';
      refresh();
      onColor();
    });
    b.style.background = css(crayon.color);
    return b;
  });
  const toolButtons = TOOLS.map((t) =>
    button({ className: 'ds-tool', icon: t.tool, text: t.text }, () => {
      tool = t.tool;
      refresh();
    }),
  );
  const sizeButtons = BRUSH_SIZES.map((size, i) => {
    const b = button({ className: 'ds-tool', label: `${size.name} brush` }, () => {
      width = size.width;
      refresh();
    });
    const dot = el('i', 'ds-dot');
    dot.style.width = dot.style.height = `${DOTS[i]}px`;
    b.append(dot);
    return b;
  });

  const refresh = () => {
    swatches.forEach((b, i) => press(b, CRAYONS[i].color === color && tool !== 'eraser'));
    toolButtons.forEach((b, i) => press(b, TOOLS[i].tool === tool));
    sizeButtons.forEach((b, i) => press(b, BRUSH_SIZES[i].width === width));
  };

  return {
    step: {
      title: 'Draw',
      help: 'Draw your creature! Pick a color on the left, and a tool on the right.',
      tools: el(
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
    touch: {
      down(at) {
        if (tool === 'fill') {
          sketch.fill(at, color);
          return false;
        }
        return sketch.startStroke(at, tool === 'eraser' ? PAPER_COLOR : css(color), width);
      },
      move: (to) => sketch.moveStroke(to),
      up: () => sketch.endStroke(),
    },
  };
}
