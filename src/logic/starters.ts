// The buddies offered at the start: the first creature of each type that has one.
// Prize-only creatures ("wild": false) and rare ones ("rare": true, the shinies) are
// never offered, so a type that has only such creatures has no buddy yet.

import { GAME_WIDTH } from '../config';
import { CREATURE_TYPES, type CreatureData, type SpeciesDef } from './creatures';

export function pickStarters(data: CreatureData): SpeciesDef[] {
  return CREATURE_TYPES.flatMap((type) => data.species.find((s) => s.type === type && s.wild !== false && s.rare !== true) ?? []);
}

/**
 * The title row across the top of the "Pick your buddy!" screen (title, back and speaker buttons).
 * `shadow` is how far a button's shadow reaches below it (BigButton draws it, in src/ui/Button.ts).
 */
export const STARTER_TOP_ROW = { y: 80, height: 90, shadow: 6 };
/** The Yes! and No buttons that appear under the cards once a buddy is tapped. */
export const STARTER_CONFIRM = { y: 640, height: 100 };
/** The gold ring around the chosen card: how far outside the card it sits, and how thick its line is. */
export const STARTER_RING = { gap: 6, line: 10 };

/** Where the starter cards sit on the "Pick your buddy!" screen, and how big they are. */
export interface StarterLayout {
  /** Centre of each card, in reading order (the top row first). */
  xs: number[];
  /** Top edge of each card. */
  tops: number[];
  cardWidth: number;
  cardHeight: number;
  imageSize: number;
  /** Centre of the picture, measured down from the card's top. */
  imageOffset: number;
  /** Centre of the name, measured down from the card's top. */
  nameOffset: number;
  fontSize: number;
  /** How far the picture hops up when its card is tapped. */
  bounce: number;
}

/** The roomy cards the screen has always had: up to three fit side by side. */
const ROOMY_SPACING = 320;
const SIDE_MARGIN = 24;
/** One row holds up to four cards. More than that go in two rows, three on top. */
const MOST_IN_ONE_ROW = 4;
const TOP_ROW_OF_TWO = 3;

/** Centres of `count` things in one row, `spacing` apart, centred on the screen. */
function centres(count: number, spacing: number): number[] {
  return Array.from({ length: count }, (_, i) => GAME_WIDTH / 2 + (i - (count - 1) / 2) * spacing);
}

/** Centres of one row of cards, and the distance between them: four share the width, fewer sit roomy. */
function row(count: number): { xs: number[]; spacing: number } {
  const spacing = Math.min(ROOMY_SPACING, Math.floor((GAME_WIDTH - 2 * SIDE_MARGIN) / count));
  return { xs: centres(count, spacing), spacing };
}

export function starterLayout(count: number): StarterLayout {
  if (count > MOST_IN_ONE_ROW) {
    // Two short rows of roomy-width cards between the title row and Yes!/No. There is one starter
    // per type at most, so the second row has two or three cards; it is centred under the first.
    const below = count - TOP_ROW_OF_TWO;
    return {
      xs: [...row(TOP_ROW_OF_TWO).xs, ...row(below).xs],
      tops: [...Array(TOP_ROW_OF_TWO).fill(145), ...Array(below).fill(367)],
      cardWidth: ROOMY_SPACING - 40,
      cardHeight: 206,
      imageSize: 150,
      imageOffset: 90,
      nameOffset: 185,
      fontSize: 28,
      bounce: 12,
    };
  }
  const { xs, spacing } = row(count);
  const roomy = spacing === ROOMY_SPACING;
  const cardWidth = spacing - (roomy ? 40 : 28);
  return {
    xs,
    tops: Array(count).fill(170),
    cardWidth,
    cardHeight: 340,
    imageSize: cardWidth - (roomy ? 50 : 30),
    imageOffset: 150,
    nameOffset: 300,
    fontSize: roomy ? 36 : 30,
    bounce: 30,
  };
}

/** The buddies bobbing in one row on the title screen: the centre of each picture, and its size. */
export interface TitleRow {
  xs: number[];
  size: number;
}

/** Up to four keep the big pictures the title has always had. Five or six share the width, a little smaller. */
export function titleRow(count: number): TitleRow {
  if (count <= MOST_IN_ONE_ROW) return { xs: centres(count, 260), size: 190 };
  const spacing = Math.floor((GAME_WIDTH - 2 * SIDE_MARGIN) / count);
  return { xs: centres(count, spacing), size: spacing - 20 };
}
