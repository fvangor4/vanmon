// Tile and player pictures drawn in code (no art files needed for the world).

import Phaser from 'phaser';
import { TILE } from '../config';
import type { TileKind } from '../logic/map';
import type { Season } from '../logic/season';

export { TILE };

/** Tile pictures: every tile kind, plus the roof (top row of a house) and a tree with a bat. */
export type TilePicture = TileKind | 'roof' | 'batTree';

export function tileTexture(kind: TilePicture): string {
  return `tile:${kind}`;
}

export const PLAYER_TEXTURE = 'player';

type Draw = (g: Phaser.GameObjects.Graphics) => void;

const GROUND = 0x8fd16a;

const ground: Draw = (g) => {
  g.fillStyle(GROUND).fillRect(0, 0, TILE, TILE);
  g.fillStyle(0x7fc45c);
  for (const [x, y] of [[10, 12], [40, 20], [24, 44], [52, 52], [6, 54]]) g.fillRect(x, y, 4, 4);
};

/** Indoor floor: big square tiles with light grout lines. */
function tiles(g: Phaser.GameObjects.Graphics, fill: number, grout: number, shine: number): void {
  g.fillStyle(fill).fillRect(0, 0, TILE, TILE);
  g.lineStyle(2, grout).lineBetween(0, TILE / 2, TILE, TILE / 2).lineBetween(TILE / 2, 0, TILE / 2, TILE);
  g.strokeRect(1, 1, TILE - 2, TILE - 2);
  g.fillStyle(shine, 0.7).fillRect(6, 6, 8, 3).fillRect(38, 38, 8, 3);
}

/** Indoor wall: bricks under a trim along the top. */
function wall(g: Phaser.GameObjects.Graphics, brick: number, mortar: number, trim: number): void {
  g.fillStyle(brick).fillRect(0, 0, TILE, TILE);
  g.lineStyle(2, mortar);
  for (let y = 16; y < TILE; y += 16) g.lineBetween(0, y, TILE, y);
  for (let row = 0; row < 4; row++) {
    const off = row % 2 === 0 ? 0 : 16;
    for (let x = off; x < TILE; x += 32) g.lineBetween(x, row * 16, x, row * 16 + 16);
  }
  g.fillStyle(trim).fillRect(0, 0, TILE, 6);
}

/** Lava: glowing streams between darker crusts, with a few bubbles. */
function lava(g: Phaser.GameObjects.Graphics, glow: number, crust: number, bubble: number): void {
  g.fillStyle(glow).fillRect(0, 0, TILE, TILE);
  g.fillStyle(crust);
  for (const [x, y, w, h] of [[15, 14, 22, 13], [47, 25, 24, 14], [20, 45, 26, 15], [51, 54, 16, 10]]) g.fillEllipse(x, y, w, h);
  g.fillStyle(bubble);
  for (const [x, y, r] of [[34, 12, 4], [36, 33, 3], [6, 32, 3], [38, 57, 4], [58, 8, 3]]) g.fillCircle(x, y, r);
}

const NORMAL: Record<TilePicture, Draw> = {
  path: (g) => {
    g.fillStyle(0xf2d9a0).fillRect(0, 0, TILE, TILE);
    g.fillStyle(0xe6c785);
    for (const [x, y] of [[12, 10], [44, 24], [20, 46], [50, 50]]) g.fillCircle(x, y, 3);
  },
  grass: ground,
  tallGrass: (g) => {
    g.fillStyle(0x5aa83c).fillRect(0, 0, TILE, TILE);
    g.fillStyle(0x3f8a2a);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 2; j++) {
        const x = 4 + i * 16;
        const y = 12 + j * 30;
        g.fillTriangle(x, y + 22, x + 6, y, x + 12, y + 22);
      }
    }
  },
  flowers: (g) => {
    ground(g);
    for (const [x, y, c] of [[16, 18, 0xff6f91], [44, 14, 0xffd84a], [30, 42, 0xffffff], [52, 46, 0xff6f91]] as const) {
      g.fillStyle(c).fillCircle(x, y, 6);
      g.fillStyle(0xffb400).fillCircle(x, y, 2);
    }
  },
  tree: (g) => {
    ground(g);
    g.fillStyle(0x7a4a23).fillRect(26, 40, 12, 20);
    g.fillStyle(0x2f7d32).fillCircle(32, 28, 24);
    g.fillStyle(0x43a047).fillCircle(26, 22, 12);
  },
  batTree: (g) => NORMAL.tree(g), // bats only come out for Halloween
  water: (g) => {
    g.fillStyle(0x4fa8e8).fillRect(0, 0, TILE, TILE);
    g.lineStyle(3, 0xbfe6ff, 0.9);
    g.beginPath();
    g.arc(18, 22, 8, Math.PI * 1.1, Math.PI * 1.9);
    g.strokePath();
    g.beginPath();
    g.arc(44, 44, 8, Math.PI * 1.1, Math.PI * 1.9);
    g.strokePath();
  },
  house: (g) => {
    g.fillStyle(0xfff3d6).fillRect(0, 0, TILE, TILE);
    g.lineStyle(2, 0xd8c9a3).strokeRect(1, 1, TILE - 2, TILE - 2);
    g.fillStyle(0x7fd0ff).fillRect(18, 18, 28, 24);
    g.lineStyle(3, 0x8a5a2b).strokeRect(18, 18, 28, 24);
  },
  roof: (g) => {
    g.fillStyle(0xe0524a).fillRect(0, 0, TILE, TILE);
    g.fillStyle(0xc23f38);
    for (let y = 8; y < TILE; y += 16) g.fillRect(0, y, TILE, 4);
  },
  door: (g) => {
    g.fillStyle(0xfff3d6).fillRect(0, 0, TILE, TILE);
    g.fillStyle(0x8a5a2b).fillRoundedRect(14, 8, 36, 56, { tl: 16, tr: 16, bl: 0, br: 0 });
    g.fillStyle(0xffd84a).fillCircle(42, 38, 4);
    g.fillStyle(0xff6f91).fillCircle(32, 22, 6);
  },
  fence: (g) => {
    ground(g);
    g.fillStyle(0xd9a066);
    g.fillRect(4, 18, 8, 40).fillRect(52, 18, 8, 40);
    g.fillRect(0, 26, TILE, 8).fillRect(0, 44, TILE, 8);
  },
  floor: (g) => tiles(g, 0xe3f4fb, 0xb9dcea, 0xffffff),
  wall: (g) => wall(g, 0x3f86c6, 0x2f6aa3, 0x9fd6f5),
  emberFloor: (g) => tiles(g, 0xfdebd3, 0xf0cfa6, 0xffffff),
  emberWall: (g) => wall(g, 0xc65b3f, 0x9c4029, 0xffc27a),
  lava: (g) => lava(g, 0xff8a2b, 0xe0481f, 0xffd84a),
};

// Halloween: a cosy sunset (still bright for little eyes), fallen leaves, glowing
// jack-o'-lanterns, bare spooky trees and a purple roof.

const DUSK_GROUND = 0x9aa95c;

const duskGround: Draw = (g) => {
  g.fillStyle(DUSK_GROUND).fillRect(0, 0, TILE, TILE);
  for (const [x, y, c] of [[10, 12, 0xe8862a], [40, 20, 0xc9542b], [24, 44, 0xf2b33d], [52, 52, 0xe8862a], [6, 54, 0x98a856]] as const) {
    g.fillStyle(c).fillEllipse(x, y, 7, 4);
  }
};

/** A smiling carved pumpkin, glowing from inside. */
function jackOLantern(g: Phaser.GameObjects.Graphics, cx: number, cy: number, r: number): void {
  g.fillStyle(0x000000, 0.18).fillEllipse(cx, cy + r * 0.9, r * 2, r * 0.5);
  g.fillStyle(0x4a7a2a).fillRect(cx - r * 0.12, cy - r * 1.05, r * 0.24, r * 0.4); // stem
  g.fillStyle(0xe8741a).fillEllipse(cx - r * 0.45, cy, r * 1.1, r * 1.7);
  g.fillStyle(0xe8741a).fillEllipse(cx + r * 0.45, cy, r * 1.1, r * 1.7);
  g.fillStyle(0xff8f1f).fillEllipse(cx, cy, r * 1.2, r * 1.8);
  const glow = 0xffe066;
  const e = r * 0.28;
  g.fillStyle(glow).fillTriangle(cx - r * 0.5, cy - r * 0.05, cx - r * 0.5 + e, cy - r * 0.05, cx - r * 0.5 + e / 2, cy - r * 0.4); // eyes
  g.fillStyle(glow).fillTriangle(cx + r * 0.5 - e, cy - r * 0.05, cx + r * 0.5, cy - r * 0.05, cx + r * 0.5 - e / 2, cy - r * 0.4);
  g.fillStyle(glow).fillEllipse(cx, cy + r * 0.3, r * 1.1, r * 0.55); // smile: a glowing crescent
  g.fillStyle(0xff8f1f).fillEllipse(cx, cy + r * 0.18, r * 1.1, r * 0.4);
}

const spookyTree: Draw = (g) => {
  duskGround(g);
  g.fillStyle(0x000000, 0.18).fillEllipse(32, 60, 40, 8);
  const bark = 0x5c3d52;
  g.fillStyle(bark).fillTriangle(22, 62, 42, 62, 32, 14); // trunk
  g.lineStyle(6, bark);
  g.lineBetween(30, 36, 12, 22).lineBetween(14, 24, 10, 8); // left branch
  g.lineBetween(34, 30, 54, 18).lineBetween(50, 20, 58, 6); // right branch
  g.lineStyle(4, bark);
  g.lineBetween(32, 18, 26, 4).lineBetween(32, 18, 40, 6); // crown
  g.lineBetween(20, 28, 4, 30).lineBetween(46, 24, 60, 30); // twigs
  g.fillStyle(0x3a2434).fillEllipse(32, 44, 7, 9); // knot hole
  g.fillStyle(0xe8862a).fillEllipse(10, 8, 7, 4); // last leaves
  g.fillStyle(0xc9542b).fillEllipse(60, 30, 7, 4);
};

/** A little purple cartoon bat, wings out, fluttering by a branch. */
function bat(g: Phaser.GameObjects.Graphics, cx: number, cy: number): void {
  const body = 0x8a5cc0;
  const wing = 0x6a3fa0;
  g.fillStyle(wing).fillTriangle(cx - 6, cy - 3, cx - 20, cy - 9, cx - 15, cy + 8); // wings
  g.fillStyle(wing).fillTriangle(cx + 6, cy - 3, cx + 20, cy - 9, cx + 15, cy + 8);
  g.fillStyle(body).fillEllipse(cx, cy, 17, 18);
  g.fillStyle(body).fillTriangle(cx - 8, cy - 4, cx - 6, cy - 14, cx - 1, cy - 7); // ears
  g.fillStyle(body).fillTriangle(cx + 8, cy - 4, cx + 6, cy - 14, cx + 1, cy - 7);
  g.fillStyle(0xffffff).fillCircle(cx - 4, cy - 1, 3.5).fillCircle(cx + 4, cy - 1, 3.5);
  g.fillStyle(0x222222).fillCircle(cx - 4, cy - 1, 1.8).fillCircle(cx + 4, cy - 1, 1.8);
  g.fillStyle(0xff8fa3, 0.9).fillCircle(cx - 6, cy + 4, 2).fillCircle(cx + 6, cy + 4, 2);
}

const HALLOWEEN: Record<TilePicture, Draw> = {
  path: (g) => {
    g.fillStyle(0xeab07e).fillRect(0, 0, TILE, TILE);
    g.fillStyle(0xd09062);
    for (const [x, y] of [[12, 10], [44, 24], [20, 46], [50, 50]]) g.fillCircle(x, y, 3);
  },
  grass: duskGround,
  tallGrass: (g) => {
    g.fillStyle(0x4a7536).fillRect(0, 0, TILE, TILE);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 2; j++) {
        const x = 4 + i * 16;
        const y = 12 + j * 30;
        g.fillStyle(0x34592a).fillTriangle(x, y + 22, x + 6, y, x + 12, y + 22);
        g.fillStyle(0xd98a3a).fillTriangle(x + 4, y + 6, x + 6, y, x + 8, y + 6); // sunset on the tips
      }
    }
  },
  flowers: (g) => {
    duskGround(g);
    jackOLantern(g, 22, 26, 13);
    jackOLantern(g, 46, 46, 9);
  },
  tree: spookyTree,
  batTree: (g) => {
    spookyTree(g);
    bat(g, 42, 38);
  },
  water: (g) => {
    g.fillStyle(0x6a72c9).fillRect(0, 0, TILE, TILE);
    g.lineStyle(3, 0xffc59a, 0.9);
    g.beginPath();
    g.arc(18, 22, 8, Math.PI * 1.1, Math.PI * 1.9);
    g.strokePath();
    g.beginPath();
    g.arc(44, 44, 8, Math.PI * 1.1, Math.PI * 1.9);
    g.strokePath();
  },
  house: (g) => {
    g.fillStyle(0xf5e2c0).fillRect(0, 0, TILE, TILE);
    g.lineStyle(2, 0xd8c09a).strokeRect(1, 1, TILE - 2, TILE - 2);
    g.fillStyle(0xffd966).fillRect(18, 18, 28, 24); // a warm lit window
    g.lineStyle(3, 0x8a5a2b).strokeRect(18, 18, 28, 24);
    g.lineStyle(1, 0xffffff, 0.9); // a cobweb in the corner
    g.lineBetween(20, 20, 32, 20).lineBetween(20, 20, 20, 32).lineBetween(20, 20, 30, 30);
    g.lineBetween(26, 20, 20, 26).lineBetween(31, 20, 20, 31);
  },
  roof: (g) => {
    g.fillStyle(0x7a4f9a).fillRect(0, 0, TILE, TILE);
    g.fillStyle(0x623d80);
    for (let y = 8; y < TILE; y += 16) g.fillRect(0, y, TILE, 4);
  },
  door: (g) => {
    g.fillStyle(0xf5e2c0).fillRect(0, 0, TILE, TILE);
    g.fillStyle(0x8a5a2b).fillRoundedRect(22, 8, 34, 56, { tl: 16, tr: 16, bl: 0, br: 0 });
    g.fillStyle(0xffd84a).fillCircle(48, 38, 4);
    g.fillStyle(0xff8f1f).fillCircle(39, 22, 6);
    jackOLantern(g, 12, 50, 12); // the pumpkin on the doorstep
  },
  fence: (g) => {
    duskGround(g);
    g.fillStyle(0xb88a5a);
    g.fillRect(4, 18, 8, 40).fillRect(52, 18, 8, 40);
    g.fillRect(0, 26, TILE, 8).fillRect(0, 44, TILE, 8);
  },
  floor: (g) => {
    tiles(g, 0xeedcc0, 0xd4b896, 0xfff4e0);
    g.fillStyle(0xe8862a).fillEllipse(48, 16, 7, 4); // a leaf blew in
  },
  wall: (g) => {
    wall(g, 0x6a5aa8, 0x52448a, 0xff9f43); // purple bricks, an orange trim
  },
  emberFloor: (g) => {
    tiles(g, 0xf3d9b8, 0xdcb68c, 0xfff0d8);
    g.fillStyle(0xe8862a).fillEllipse(16, 48, 7, 4); // a leaf blew in
  },
  emberWall: (g) => wall(g, 0x8a3f5c, 0x6b2d46, 0xff9f43), // wine-red bricks, an orange trim
  lava: (g) => lava(g, 0xff7a1f, 0xb8324a, 0xffe066),
};

const TILES: Record<Season, Record<TilePicture, Draw>> = { normal: NORMAL, halloween: HALLOWEEN };

interface KidColors {
  shirt: number;
  face: number;
  cap: number;
  eyes: number;
  cheeks: number;
}

const PLAYER_COLORS: KidColors = { shirt: 0x3b8fe0, face: 0xffd9b3, cap: 0xffc83d, eyes: 0x222222, cheeks: 0xff8fa3 };

function drawKid(g: Phaser.GameObjects.Graphics, c: KidColors): void {
  // A kid with a cap, sized to one tile.
  g.fillStyle(0x000000, 0.2).fillEllipse(32, 60, 36, 10);
  g.fillStyle(c.shirt).fillRoundedRect(18, 34, 28, 24, 10); // shirt
  g.fillStyle(c.face).fillCircle(32, 26, 15); // face
  g.fillStyle(c.cap).fillRoundedRect(15, 8, 34, 14, 8); // cap
  g.fillStyle(c.cap).fillRect(30, 16, 22, 6); // brim
  g.fillStyle(c.eyes).fillCircle(26, 28, 3).fillCircle(38, 28, 3); // eyes
  g.fillStyle(c.cheeks, 0.8).fillCircle(22, 33, 3).fillCircle(42, 33, 3); // cheeks
}

/** Draws every picture once, at boot. The season picks which tile set the world uses. */
export function makeTextures(scene: Phaser.Scene, season: Season): void {
  const g = scene.make.graphics({}, false);
  for (const [kind, draw] of Object.entries(TILES[season])) {
    const key = tileTexture(kind as TilePicture);
    if (scene.textures.exists(key)) continue;
    g.clear();
    draw(g);
    g.generateTexture(key, TILE, TILE);
  }
  if (!scene.textures.exists(PLAYER_TEXTURE)) {
    g.clear();
    drawKid(g, PLAYER_COLORS);
    g.generateTexture(PLAYER_TEXTURE, TILE, TILE);
  }
  g.destroy();
}
