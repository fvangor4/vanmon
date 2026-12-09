// Data for the Party, Box and Creature Book screens.

import { creatureKind, TYPE_ICON } from './battleText';
import type { CreatureData, SpeciesDef } from './creatures';
import type { BookEntry } from './gameState';

export type BookStatus = BookEntry | 'unknown';

export interface BookRow {
  species: SpeciesDef;
  status: BookStatus;
}

/** Every species, in creatures.json order, with what the player knows about it. */
export function bookEntries(data: CreatureData, book: Record<string, BookEntry>): BookRow[] {
  return data.species.map((species) => ({ species, status: book[species.id] ?? 'unknown' }));
}

export function bookProgress(data: CreatureData, book: Record<string, BookEntry>): { caught: number; seen: number; total: number } {
  const rows = bookEntries(data, book);
  return {
    caught: rows.filter((r) => r.status === 'caught').length,
    seen: rows.filter((r) => r.status !== 'unknown').length,
    total: rows.length,
  };
}

/**
 * The words under the big picture you get by tapping a Book tile, and the words
 * read aloud with it. `where` is the "Lives at ..." line (see whereFound.ts). A
 * creature never met keeps its name and type secret: only where to look is told.
 */
export function bookBigView(row: BookRow, where: string): { label: string; say: string } {
  const { species: sp, status } = row;
  const [label, hello] =
    status === 'caught'
      ? [`${TYPE_ICON[sp.type]} ${sp.name}`, `${sp.name}! ${creatureKind(sp.type)}`]
      : status === 'seen'
        ? [`${sp.name}?`, `You saw ${sp.name}. Can you catch one?`]
        : ['???', 'A mystery creature!'];
  return { label, say: `${hello} ${where}`.trim() };
}

/** How much to scale something `size` big so it fits in `room`: 1 when it already fits. */
export function fitScale(size: number, room: number): number {
  return size > room ? room / size : 1;
}

export function pageCount(items: readonly unknown[], size: number): number {
  return Math.max(1, Math.ceil(items.length / size));
}

export function pageOf<T>(items: readonly T[], page: number, size: number): T[] {
  const p = Math.min(Math.max(0, page), pageCount(items, size) - 1);
  return items.slice(p * size, p * size + size);
}
