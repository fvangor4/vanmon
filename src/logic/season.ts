// Seasonal looks for the world. Halloween runs Oct 20 – Nov 1 by the device's own date.
// `?season=halloween` or `?season=normal` in the URL forces a look (for checking it any day).

export type Season = 'normal' | 'halloween';

const SEASONS: readonly Season[] = ['normal', 'halloween'];

export function seasonFor(now: Date, search = ''): Season {
  const forced = new URLSearchParams(search).get('season');
  if (SEASONS.includes(forced as Season)) return forced as Season;
  const month = now.getMonth() + 1;
  const day = now.getDate();
  return (month === 10 && day >= 20) || (month === 11 && day === 1) ? 'halloween' : 'normal';
}

/** Halloween trees with a bat: about 1 in 8, picked by position so they stay put. */
export function hasBat(x: number, y: number): boolean {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) % 8 === 0;
}
