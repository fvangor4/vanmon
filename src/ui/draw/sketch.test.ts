import { afterEach, describe, expect, it, vi } from 'vitest';
import { DRAWING_KEY, loadDrawing, type StoredDrawing } from '../../logic/drawingStore';
import type { Eyes } from '../../logic/eyes';
import type { KeyValueStore } from '../../logic/save';
import { penTouch, pickColor, type Pen } from './drawTools';
import { eyesTouch } from './eyesTools';
import { Sketch } from './sketch';

const PNG_PREFIX = 'data:image/png;base64,';
const EYES: Eyes = { kind: 'happy', x: 200, y: 180, r: 30 };

function memoryStore(): KeyValueStore & { items: Record<string, string> } {
  const items: Record<string, string> = {};
  return { items, getItem: (k) => items[k] ?? null, setItem: (k, v) => void (items[k] = v), removeItem: (k) => void delete items[k] };
}

/** A pretend canvas whose picture is a list of words: what was painted on it since it was last blank. */
function pretendCanvas() {
  let picture = '';
  const ctx = {
    fillStyle: '', strokeStyle: '', lineWidth: 0, lineCap: '', lineJoin: '',
    beginPath() {}, moveTo() {}, quadraticCurveTo() {}, arc() {},
    fillRect() { picture = ''; },
    fill() { picture += ` dot:${ctx.fillStyle}`; },
    stroke() { picture += ` line:${ctx.strokeStyle}/${ctx.lineWidth}`; },
    // Read back as all white pixels. Pixels handed back changed can only be a fill.
    getImageData: () => ({ picture, data: new Uint8ClampedArray(512 * 512 * 4).fill(255) }),
    putImageData(p: { picture: string; data: Uint8ClampedArray }) {
      picture = p.picture;
      if (p.data[0] !== 255) picture += ` fill:${[...p.data.slice(0, 3)]}`;
    },
    drawImage(img: { picture: string }) { picture = img.picture; },
  };
  const canvas = { width: 0, height: 0, getContext: () => ctx, toDataURL: () => PNG_PREFIX + btoa(picture) };
  return { canvas: canvas as unknown as HTMLCanvasElement, look: () => picture };
}

const pictureOf = (png: string) => atob(png.slice(PNG_PREFIX.length));
const loadImage = (png: string) => Promise.resolve({ picture: pictureOf(png) } as unknown as CanvasImageSource);

function setUp(store = memoryStore(), load: (png: string) => Promise<CanvasImageSource> = loadImage) {
  const { canvas, look } = pretendCanvas();
  const sketch = new Sketch(store, canvas, load);
  /** One quick tap with the brush. */
  const dot = (color: string) => { sketch.startStroke({ x: 5, y: 5 }, color, 10); sketch.endStroke(); };
  return { store, sketch, look, dot, kept: () => loadDrawing(store) };
}

const keep = (store: KeyValueStore, over: Partial<StoredDrawing> = {}, picture = ' dot:old') =>
  store.setItem(DRAWING_KEY, JSON.stringify({ v: 1, type: 'fire', name: 'Bub', eyes: EYES, png: PNG_PREFIX + btoa(picture), ...over }));

afterEach(() => vi.restoreAllMocks());

describe('drawing', () => {
  it('leaves a dot for a tap, a line for a drag, and keeps the picture when the finger lifts', () => {
    const { sketch, look, kept } = setUp();
    sketch.startStroke({ x: 5, y: 5 }, 'red', 10);
    expect(look()).toBe(' dot:red');
    sketch.moveStroke({ x: 50, y: 50 });
    expect(kept()).toBeNull();
    sketch.endStroke();
    expect(look()).toBe(' dot:red line:red/10 line:red/10');
    expect(pictureOf(kept()!.png)).toBe(look());
  });

  it('ignores a second finger until the first one lifts', () => {
    const { sketch, look } = setUp();
    expect(sketch.startStroke({ x: 5, y: 5 }, 'red', 10)).toBe(true);
    expect(sketch.startStroke({ x: 90, y: 90 }, 'blue', 10)).toBe(false);
    sketch.undo();
    expect(look()).toBe(' dot:red');
  });
});

describe('filling', () => {
  it('paints, keeps the picture, and is one step for Undo', () => {
    const { sketch, look, dot, kept } = setUp();
    dot('red');
    sketch.fill({ x: 5, y: 5 }, 0x1e88e5);
    expect(look()).toBe(' dot:red fill:30,136,229');
    expect(pictureOf(kept()!.png)).toBe(look());
    sketch.undo();
    expect(look()).toBe(' dot:red');
  });

  it('that changes nothing leaves nothing to undo', () => {
    const { sketch } = setUp();
    sketch.fill({ x: 5, y: 5 }, 0xffffff);
    sketch.fill({ x: -5, y: 5 }, 0x1e88e5);
    expect(sketch.canUndo).toBe(false);
  });
});

describe('while a finger is drawing', () => {
  it('nothing else can change the picture or the eyes', () => {
    const { sketch, look } = setUp();
    sketch.setEyes(EYES);
    sketch.startStroke({ x: 5, y: 5 }, 'red', 10);
    sketch.fill({ x: 5, y: 5 }, 0x1e88e5);
    sketch.setEyes(null);
    sketch.dragEyes({ ...EYES, x: 1 });
    sketch.endStroke();
    expect([look(), sketch.eyes]).toEqual([' dot:red', EYES]);
  });

  it('a clear finishes the line first, so Undo brings back all of it', () => {
    const { sketch, look } = setUp();
    sketch.startStroke({ x: 5, y: 5 }, 'red', 10);
    sketch.moveStroke({ x: 50, y: 50 });
    sketch.clear();
    sketch.moveStroke({ x: 90, y: 90 });
    expect(look()).toBe('');
    sketch.undo();
    expect(look()).toBe(' dot:red line:red/10 line:red/10');
  });

  it('eyes being dragged have to be put down before Undo works', () => {
    const { sketch } = setUp();
    sketch.setEyes(EYES);
    sketch.dragEyes({ ...EYES, x: 300 });
    sketch.undo();
    expect(sketch.eyes?.x).toBe(300);
    sketch.endDrag();
    sketch.undo();
    expect(sketch.eyes).toEqual(EYES);
  });
});

describe('the screen', () => {
  it('is told about every change, so it always shows how things are', () => {
    const { sketch, dot } = setUp();
    const changed = vi.fn();
    sketch.onChange = changed;
    const changes: [string, () => void][] = [
      ['stroke', () => dot('red')],
      ['fill', () => sketch.fill({ x: 1, y: 1 }, 0)],
      ['eyes', () => sketch.setEyes(EYES)],
      ['drag', () => sketch.dragEyes({ ...EYES, x: 1 })],
      ['drop', () => sketch.endDrag()],
      ['name', () => sketch.setName('Bub')],
      ['type', () => sketch.setType('leaf')],
      ['undo', () => sketch.undo()],
      ['redo', () => sketch.redo()],
      ['clear', () => sketch.clear()],
    ];
    for (const [what, change] of changes) {
      changed.mockClear();
      change();
      expect(changed, what).toHaveBeenCalledTimes(1);
    }
  });
});

describe('a touch on the paper', () => {
  const at = { x: 5, y: 5 };
  const pen = (over: Partial<Pen> = {}): Pen => ({ tool: 'brush', color: 0x1e88e5, width: 31, ...over });

  it('draws with the color and size chosen now, not when the screen opened', () => {
    const { sketch, look } = setUp();
    const p = pen();
    const touch = penTouch(sketch, p);
    pickColor(p, 0xe53935);
    p.width = 4;
    expect(touch.down(at)).toBe(true);
    touch.move({ x: 50, y: 50 });
    touch.up();
    expect(look()).toBe(' dot:#e53935 line:#e53935/4 line:#e53935/4');
  });

  it('with the eraser draws in the color of the paper', () => {
    const { sketch, look } = setUp();
    penTouch(sketch, pen({ tool: 'eraser' })).down(at);
    expect(look()).toBe(' dot:#ffffff');
  });

  it('with the fill bucket fills once, and draws no line', () => {
    const { sketch, look } = setUp();
    expect(penTouch(sketch, pen({ tool: 'fill' })).down(at)).toBe(false);
    expect(look()).toBe(' fill:30,136,229');
  });

  it('after the eraser, a color means the brush again; the fill bucket stays', () => {
    const p = pen({ tool: 'eraser' });
    pickColor(p, 0);
    expect(p).toEqual(pen({ tool: 'brush', color: 0 }));
    p.tool = 'fill';
    pickColor(p, 1);
    expect(p.tool).toBe('fill');
  });

  it('drags the eyes by where they were picked up, without a jump, and only when it lands on them', () => {
    const { sketch, kept } = setUp();
    const touch = eyesTouch(sketch);
    expect(touch.down(at)).toBe(false);
    sketch.setEyes(EYES);
    expect(touch.down({ x: 500, y: 500 })).toBe(false);
    expect(touch.down({ x: EYES.x + 20, y: EYES.y - 5 })).toBe(true);
    touch.move({ x: EYES.x + 50, y: EYES.y + 5 });
    touch.up();
    expect(kept()?.eyes).toEqual({ ...EYES, x: EYES.x + 30, y: EYES.y + 10 });
  });
});

describe('undo and redo', () => {
  it('goes back and forward through strokes and eyes, keeping what it shows', () => {
    const { sketch, look, dot, kept } = setUp();
    dot('red');
    sketch.setEyes(EYES);
    dot('blue');
    sketch.undo();
    sketch.undo();
    expect([look(), sketch.eyes]).toEqual([' dot:red', null]);
    expect(kept()).toMatchObject({ eyes: null });
    expect(pictureOf(kept()!.png)).toBe(' dot:red');
    sketch.redo();
    sketch.redo();
    expect([look(), sketch.eyes]).toEqual([' dot:red dot:blue', EYES]);
    expect(pictureOf(kept()!.png)).toBe(' dot:red dot:blue');
    expect([sketch.canUndo, sketch.canRedo]).toEqual([true, false]);
  });

  it('counts a whole drag of the eyes as one step', () => {
    const { sketch, kept } = setUp();
    sketch.setEyes(EYES);
    sketch.dragEyes({ ...EYES, x: 210 });
    sketch.dragEyes({ ...EYES, x: 300 });
    sketch.endDrag();
    expect(kept()?.eyes?.x).toBe(300);
    sketch.undo();
    expect(sketch.eyes).toEqual(EYES);
  });

  it('leaves the name and type alone when a stroke is undone', () => {
    const { sketch, dot } = setUp();
    dot('red');
    sketch.setName('Zippy');
    sketch.setType('water');
    sketch.undo();
    expect([sketch.name, sketch.type]).toEqual(['Zippy', 'water']);
  });

  it('brings everything back after a clear: picture, eyes, name and type', () => {
    const { sketch, look, dot, kept } = setUp();
    dot('red');
    sketch.setEyes(EYES);
    sketch.setName('Zippy');
    sketch.setType('water');
    sketch.clear();
    expect([look(), sketch.eyes, sketch.name, sketch.type, kept()]).toEqual(['', null, '', null, null]);
    sketch.undo();
    expect([look(), sketch.eyes, sketch.name, sketch.type]).toEqual([' dot:red', EYES, 'Zippy', 'water']);
    expect(kept()).toMatchObject({ name: 'Zippy', type: 'water', eyes: EYES });
    sketch.redo();
    expect([look(), sketch.eyes, sketch.name, sketch.type]).toEqual(['', null, '', null]);
  });

  it('gives each picture its own name back when going back past a clear', () => {
    const { sketch, dot } = setUp();
    dot('red');
    sketch.setName('Old');
    sketch.clear();
    sketch.setName('New');
    sketch.undo();
    expect(sketch.name).toBe('Old');
    sketch.redo();
    expect(sketch.name).toBe('New');
  });
});

describe('the drawing kept on the iPad', () => {
  it('comes back whole, and says so when the picture has loaded', async () => {
    const store = memoryStore();
    keep(store);
    const { sketch, look } = setUp(store);
    const changed = vi.fn();
    sketch.onChange = changed;
    await vi.waitFor(() => expect(look()).toBe(' dot:old'));
    expect([sketch.eyes, sketch.name, sketch.type]).toEqual([EYES, 'Bub', 'fire']);
    expect(changed).toHaveBeenCalled();
    expect(sketch.canUndo).toBe(false);
  });

  it('is never painted over, wiped or stored blank while it is still loading', async () => {
    const store = memoryStore();
    keep(store);
    let arrive!: (img: CanvasImageSource) => void;
    const { sketch, look, dot, kept } = setUp(store, () => new Promise((r) => (arrive = r)));
    dot('red');
    sketch.clear();
    sketch.setName('Quick');
    expect(pictureOf(kept()!.png)).toBe(' dot:old');
    arrive({ picture: ' dot:old' } as unknown as CanvasImageSource);
    await vi.waitFor(() => expect(look()).toBe(' dot:old'));
    // The name typed meanwhile is kept too, with the right picture.
    expect(kept()).toMatchObject({ name: 'Quick', type: 'fire' });
    expect(pictureOf(kept()!.png)).toBe(' dot:old');
  });

  it('starts a new creature when the picture turns out to be broken, and can then be drawn on', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const store = memoryStore();
    keep(store);
    const { sketch, look, dot } = setUp(store, () => Promise.reject(new Error('broken')));
    await vi.waitFor(() => expect(sketch.name).toBe(''));
    expect([sketch.eyes, sketch.type]).toEqual([null, null]);
    dot('red');
    expect(look()).toBe(' dot:red');
  });

  it('warns, and carries on, when the iPad will not store it', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const full = { ...memoryStore(), setItem: () => { throw new Error('QuotaExceededError'); } };
    const { look, dot } = setUp(full);
    dot('red');
    expect(look()).toBe(' dot:red');
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('tries again when Safari could not turn the picture into a PNG the first time', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { store, sketch, dot, kept } = setUp();
    const good = sketch.canvas.toDataURL;
    sketch.canvas.toDataURL = () => 'data:,';
    dot('red');
    expect(store.items[DRAWING_KEY]).toBeUndefined();
    sketch.canvas.toDataURL = good;
    sketch.setName('Bub');
    expect(pictureOf(kept()!.png)).toBe(' dot:red');
  });
});
