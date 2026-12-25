// The drawing screen's line icons (24 by 24, drawn in the button's own text color).

export const ICONS = {
  speak: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" stroke-width="4"/>',
  undo: '<path d="M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10H9"/>',
  redo: '<path d="M16 5l4 4-4 4M20 9H10a5 5 0 0 0 0 10h5"/>',
  bin: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  brush: '<path d="M20 4L10.5 13.5M20 4c-4 .5-8.5 4-11 7.5l3 3C15.5 12 19.5 8 20 4z" fill="currentColor"/><path d="M8.5 13c-3 0-2.5 4-5 5 3 2.5 8 1 7.5-2.5z" fill="currentColor"/>',
  fill: '<path d="M11 4l8 8-7.5 7.5a2 2 0 0 1-3 0L4 15a2 2 0 0 1 0-3z"/><path d="M4 13h14l-6.5 6.5a2 2 0 0 1-3 0z" fill="currentColor"/><path d="M21 15.5c1.200 2 1.200 4 0 4s-1.200-2 0-4z" fill="currentColor"/>',
  eraser: '<path d="M9 19l-5-5a1.5 1.5 0 0 1 0-2l7.5-7.5a1.5 1.5 0 0 1 2 0l5.5 5.5a1.5 1.5 0 0 1 0 2L12.5 19zM8 19h12"/><path d="M8 8l8.5 8.5 3.5-3.5a1.5 1.5 0 0 0 0-2.5l-6-6a1.5 1.5 0 0 0-2.5 0z" fill="currentColor"/>',
  minus: '<path d="M5 12h14" stroke-width="4"/>',
  plus: '<path d="M5 12h14M12 5v14" stroke-width="4"/>',
  share: '<path d="M12 15V3M7.5 7L12 2.5 16.5 7M7 11H5v10h14V11h-2"/>',
} as const;

export type IconName = keyof typeof ICONS;
