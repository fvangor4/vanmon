import { describe, expect, it } from 'vitest';
import type { Eyes } from '../../logic/eyes';
import { drawCard } from './card';

/** What drawCard writes, what it paints on, and the color it starts with. */
function cardOf(over: Partial<Parameters<typeof drawCard>[1]>) {
  const words: string[] = [];
  const fills: string[] = [];
  let pictures = 0;
  let arcs = 0;
  const known: Record<string, unknown> = {
    fillText: (text: string) => void words.push(text),
    fillRect: () => void fills.push(c.fillStyle),
    drawImage: () => void pictures++,
    arc: () => void arcs++,
  };
  const c = new Proxy(known, { get: (t, k: string) => (k in t ? t[k] : () => {}) }) as unknown as CanvasRenderingContext2D & { fillStyle: string };
  drawCard(c, { canvas: {} as HTMLCanvasElement, eyes: null, name: '', type: null, ...over });
  return { words, background: fills[0], pictures, arcs };
}

describe('drawCard', () => {
  it('shows the name and the type, on the type\'s color', () => {
    const card = cardOf({ name: '  Sparkle Kitty ', type: 'fire' });
    expect(card.words).toEqual(['Sparkle Kitty', '🔥 Fire']);
    expect(card.background).toBe('#f26b3a');
    expect(card.pictures).toBe(1);
  });

  it('says "My creature" and "VanMon" when there is no name or type, which the guides rely on', () => {
    expect(cardOf({}).words).toEqual(['My creature', 'VanMon']);
    expect(cardOf({ name: '   ' }).words[0]).toBe('My creature');
  });

  it('puts the eyes on the drawing', () => {
    const eyes: Eyes = { kind: 'round', x: 200, y: 180, r: 30 };
    expect(cardOf({ eyes }).arcs).toBeGreaterThan(0);
    expect(cardOf({}).arcs).toBe(0);
  });
});
