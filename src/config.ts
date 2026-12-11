// Logical game size. Phaser scales this to fit the screen (iPad landscape is ~4:3).
export const GAME_WIDTH = 1024;
export const GAME_HEIGHT = 768;

/** One map tile, in pixels: a map needs GAME_WIDTH / TILE by GAME_HEIGHT / TILE tiles to fill the screen. */
export const TILE = 64;

/** How far below itself a button draws its shadow: what sits under a button must stay clear of it. */
export const BUTTON_SHADOW = 6;

/** The pale blue every menu screen is filled with: what a menu's buttons sit on. */
export const MENU_FILL = 0xeaf7ff;
