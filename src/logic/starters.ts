// The buddies offered at the start: the first creature of each type that has one.
// Prize-only creatures ("wild": false) and rare ones ("rare": true, the shinies) are
// never offered, so a type whose only creatures are rare has no buddy yet.

import { GAME_WIDTH } from '../config';
import { CREATURE_TYPES, type CreatureData, type SpeciesDef } from './creatures';

export function pickStarters(data: CreatureData): SpeciesDef[] {
  return CREATURE_TYPES.flatMap((type) => data.species.find((s) => s.type === type && s.wild !== false && s.rare !== true) ?? []);
}

/** Where the starter cards sit on the "Pick your buddy!" screen, and how big they are. */
export interface StarterLayout {
  /** Centre of each card, left to right. */
  xs: number[];
  cardWidth: number;
  imageSize: number;
  fontSize: number;
}

/** The roomy cards the screen has always had: up to three fit side by side. */
const ROOMY_SPACING = 320;
const SIDE_MARGIN = 24;

/** One row of cards. More than three share the width, so each gets smaller. */
export function starterLayout(count: number): StarterLayout {
  const spacing = Math.min(ROOMY_SPACING, Math.floor((GAME_WIDTH - 2 * SIDE_MARGIN) / count));
  const roomy = spacing === ROOMY_SPACING;
  const cardWidth = spacing - (roomy ? 40 : 28);
  return {
    xs: Array.from({ length: count }, (_, i) => GAME_WIDTH / 2 + (i - (count - 1) / 2) * spacing),
    cardWidth,
    imageSize: cardWidth - (roomy ? 50 : 30),
    fontSize: roomy ? 36 : cardWidth >= 200 ? 30 : 24,
  };
}
