import { describe, expect, it } from 'vitest';
import { clearDrawing, DRAWING_KEY, loadDrawing, MAX_DRAWING_CHARS, NAME_LENGTH, saveDrawing, type StoredDrawing } from './drawingStore';
import type { Eyes } from './eyes';
import { SAVE_KEY, type KeyValueStore } from './save';

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

function memoryStore(initial: Record<string, string> = {}): KeyValueStore & { items: Record<string, string> } {
  const items = { ...initial };
  return {
    items,
    getItem: (k) => (k in items ? items[k] : null),
    setItem: (k, v) => void (items[k] = v),
    removeItem: (k) => void delete items[k],
  };
}

/** A whole drawing: just the picture, except for what the test is about. */
const drawing = (over: Partial<StoredDrawing> = {}): StoredDrawing => ({ type: null, name: '', eyes: null, png: PNG, ...over });
const EYES: Eyes = { kind: 'happy', x: 200, y: 180, r: 30 };

/** A PNG data URL padded to exactly `length` characters. */
const pngOfLength = (length: number) => PNG.padEnd(length, 'A');

const throwing: KeyValueStore = {
  getItem: () => { throw new Error('SecurityError'); },
  setItem: () => { throw new Error('QuotaExceededError'); },
  removeItem: () => { throw new Error('SecurityError'); },
};

describe('drawing storage', () => {
  it('gives back the saved drawing and its type', () => {
    const store = memoryStore();
    expect(saveDrawing(store, drawing({ type: 'water', png: PNG }))).toBe(true);
    expect(loadDrawing(store)).toEqual(drawing({ type: 'water', png: PNG }));

    expect(saveDrawing(store, drawing({ type: null, png: PNG }))).toBe(true);
    expect(loadDrawing(store)).toEqual(drawing({ type: null, png: PNG }));
  });

  it('stores the drawing as { v: 1, type, name, eyes, png }', () => {
    const store = memoryStore();
    saveDrawing(store, drawing({ type: 'water', png: PNG }));
    expect(JSON.parse(store.items[DRAWING_KEY])).toEqual({ v: 1, type: 'water', name: '', eyes: null, png: PNG });
    saveDrawing(store, drawing({ type: null, png: PNG }));
    expect(JSON.parse(store.items[DRAWING_KEY])).toEqual({ v: 1, type: null, name: '', eyes: null, png: PNG });
  });

  it('keeps only the latest drawing, under its own key, leaving the saved game alone', () => {
    const store = memoryStore({ [SAVE_KEY]: '{"version":1}' });
    saveDrawing(store, drawing({ type: 'fire', png: PNG }));
    saveDrawing(store, drawing({ type: 'leaf', png: PNG }));
    expect(Object.keys(store.items).sort()).toEqual([DRAWING_KEY, SAVE_KEY].sort());
    expect(store.items[SAVE_KEY]).toBe('{"version":1}');
    expect(loadDrawing(store)?.type).toBe('leaf');
  });

  it('starts blank when nothing has been drawn yet', () => {
    expect(loadDrawing(memoryStore())).toBeNull();
  });

  it('starts blank instead of breaking when the stored drawing is damaged', () => {
    const bad = [
      '{oops',
      'null',
      '"just a string"',
      JSON.stringify({ v: 2, type: 'fire', png: PNG }),
      JSON.stringify({ type: 'fire', png: PNG }),
      JSON.stringify({ v: 1, type: 'fire' }),
      JSON.stringify({ v: 1, type: 'fire', png: 42 }),
      JSON.stringify({ v: 1, type: 'fire', png: 'data:text/html;base64,PGgxPg==' }),
      JSON.stringify({ v: 1, type: 'fire', png: pngOfLength(MAX_DRAWING_CHARS + 1) }),
    ];
    for (const raw of bad) {
      expect(loadDrawing(memoryStore({ [DRAWING_KEY]: raw })), raw.slice(0, 60)).toBeNull();
    }
  });

  it.each(['rock', 'electric', 'wind'] as const)('keeps a %s type with the drawing', (type) => {
    const store = memoryStore();
    expect(saveDrawing(store, drawing({ type }))).toBe(true);
    expect(JSON.parse(store.items[DRAWING_KEY])).toEqual({ v: 1, type, name: '', eyes: null, png: PNG });
    expect(loadDrawing(store)).toEqual(drawing({ type, png: PNG }));
  });

  it('still loads a drawing kept before the new types existed', () => {
    const store = memoryStore({ [DRAWING_KEY]: JSON.stringify({ v: 1, type: 'fire', png: PNG }) });
    expect(loadDrawing(store)).toEqual(drawing({ type: 'fire', png: PNG }));
  });

  it('opens a drawing kept before eyes and names, exactly as today\'s game stores it', () => {
    const store = memoryStore({ [DRAWING_KEY]: `{"v":1,"type":"leaf","png":"${PNG}"}` });
    expect(loadDrawing(store)).toEqual({ type: 'leaf', name: '', eyes: null, png: PNG });
  });

  it('gives back the eyes and the name', () => {
    const store = memoryStore();
    const kept = drawing({ type: 'wind', name: 'Sparkle Kitty', eyes: EYES });
    expect(saveDrawing(store, kept)).toBe(true);
    expect(loadDrawing(store)).toEqual(kept);
  });

  it('keeps the picture when only the eyes or the name are damaged', () => {
    const load = (over: object) => loadDrawing(memoryStore({ [DRAWING_KEY]: JSON.stringify({ v: 1, type: 'fire', name: 'Bub', eyes: EYES, png: PNG, ...over }) }));
    expect(load({ eyes: { kind: 'laser', x: 1, y: 1, r: 30 } })).toEqual(drawing({ type: 'fire', name: 'Bub' }));
    expect(load({ eyes: 'happy' })).toEqual(drawing({ type: 'fire', name: 'Bub' }));
    expect(load({ name: 42 })).toEqual(drawing({ type: 'fire', eyes: EYES }));
  });

  it('cuts a kept name that is too long down to what the name box allows', () => {
    const store = memoryStore({ [DRAWING_KEY]: JSON.stringify({ v: 1, type: null, name: 'x'.repeat(500), eyes: null, png: PNG }) });
    expect(loadDrawing(store)?.name).toBe('x'.repeat(NAME_LENGTH));
  });

  it('keeps the picture but forgets a type it does not know', () => {
    const store = memoryStore({ [DRAWING_KEY]: JSON.stringify({ v: 1, type: 'lightning', png: PNG }) });
    expect(loadDrawing(store)).toEqual(drawing({ type: null, png: PNG }));
  });

  it('refuses a drawing too big to store, so the saved game always has room', () => {
    const store = memoryStore();
    expect(saveDrawing(store, drawing({ type: 'fire', png: pngOfLength(MAX_DRAWING_CHARS + 1) }))).toBe(false);
    expect(store.items).toEqual({});

    const biggest = pngOfLength(MAX_DRAWING_CHARS);
    expect(saveDrawing(store, drawing({ type: 'fire', png: biggest }))).toBe(true);
    expect(loadDrawing(store)?.png).toBe(biggest);
  });

  it('refuses a picture that is not a PNG, leaving the earlier drawing in place', () => {
    const store = memoryStore();
    saveDrawing(store, drawing({ type: 'fire', png: PNG }));
    // What Safari gives back for a canvas it can't export.
    expect(saveDrawing(store, drawing({ type: 'leaf', png: 'data:,' }))).toBe(false);
    expect(loadDrawing(store)).toEqual(drawing({ type: 'fire', png: PNG }));
  });

  it('reports failure instead of throwing when the iPad will not store anything', () => {
    expect(saveDrawing(throwing, drawing({ type: 'fire', png: PNG }))).toBe(false);
    expect(loadDrawing(throwing)).toBeNull();
    expect(clearDrawing(throwing)).toBe(false);
  });

  it('forgets the drawing when cleared', () => {
    const store = memoryStore({ [SAVE_KEY]: 'game' });
    saveDrawing(store, drawing({ type: 'fire', png: PNG }));
    expect(clearDrawing(store)).toBe(true);
    expect(loadDrawing(store)).toBeNull();
    expect(store.items).toEqual({ [SAVE_KEY]: 'game' });
  });
});
