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

/**
 * One slot on the Badges screen: a won badge shows its icon and name and says who
 * gave it; one not won yet is a ❓ that still says who to beat.
 */
export function badgeSlotView(
  badge: { name: string; icon: string; earned: boolean },
  from: string,
): { icon: string; label: string; say: string } {
  return badge.earned
    ? { icon: badge.icon, label: badge.name, say: `The ${badge.name}! You won it from ${from}.` }
    : { icon: '❓', label: '???', say: `A badge you have not won yet. Beat ${from} to win it!` };
}

/** Badges per row on the Badges screen. */
export const BADGES_PER_ROW = 4;

/**
 * Where each of `count` badge slots sits: rows of 4, each row (and the rows
 * together) centred in `area`. When they don't fit, every slot and the gaps
 * between them shrink by the same `scale`, so a slot never covers the title or ❌.
 */
export function badgeGrid(
  count: number,
  area: { left: number; right: number; top: number; bottom: number },
  slot: { w: number; h: number; gapX: number; gapY: number },
): { x: number; y: number; scale: number }[] {
  const rows = Math.ceil(count / BADGES_PER_ROW);
  const cols = Math.min(BADGES_PER_ROW, count);
  const scale = Math.min(
    1,
    (area.bottom - area.top) / ((rows - 1) * slot.gapY + slot.h),
    (area.right - area.left) / ((cols - 1) * slot.gapX + slot.w),
  );
  const middle = (area.top + area.bottom) / 2;
  const centerX = (area.left + area.right) / 2;
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / BADGES_PER_ROW);
    const inRow = Math.min(BADGES_PER_ROW, count - row * BADGES_PER_ROW);
    return {
      x: centerX + ((i % BADGES_PER_ROW) - (inRow - 1) / 2) * slot.gapX * scale,
      y: middle + (row - (rows - 1) / 2) * slot.gapY * scale,
      scale,
    };
  });
}

/** How much to scale something so it fits in `room` both across and down: 1 when it already fits. */
export function fitInside(size: { w: number; h: number }, room: { w: number; h: number }): number {
  return Math.min(fitScale(size.w, room.w), fitScale(size.h, room.h));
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
