// The Creature Book: every creature, shown if caught, a shadow if only seen,
// and ❓ if not met yet. Every tile also shows where to find it: a little
// picture for each place. Tap one to see it big and hear its name and where
// it lives (a ❓ keeps its name secret, but still says where to look).

import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { AREAS, MAPS } from '../data/maps';
import { bookBigView, bookEntries, bookProgress, pageCount, pageOf, type BookRow } from '../logic/menus';
import type { SpeciesDef } from '../logic/creatures';
import { NPCS } from '../logic/npcs';
import { whereFound, whereIcons, whereText, type WhereFound } from '../logic/whereFound';
import { creatureTexture, session } from '../session';
import { BigButton, COLORS, FONT } from '../ui/Button';
import { speaker } from '../ui/speech';
import { MenuScene } from './menuBase';

const PER_PAGE = 8;
/** The most room a tile (200 wide) has for its row of place pictures. */
const STRIP_WIDTH = 176;
/** The room under the place pictures in the big view, down to the panel's edge. */
const BIG_LINE = { top: 574, height: 82 };

/** Where a creature can be found, read from the same maps and NPCs the game plays by. */
function findWhere(species: SpeciesDef): WhereFound {
  return whereFound(species, { maps: MAPS, areas: AREAS, npcs: NPCS });
}

/** Taps that start and end on the same object (not a slide from elsewhere, or a second finger). */
function onTap(obj: Phaser.GameObjects.GameObject, fn: () => void): void {
  let pressed = false;
  obj.on('pointerdown', () => (pressed = true));
  obj.on('pointerout', () => (pressed = false));
  obj.on('pointerup', () => {
    if (pressed) fn();
    pressed = false;
  });
}

export class BookScene extends MenuScene {
  private page = 0;

  constructor() {
    super('Book');
  }

  create(): void {
    const s = session();
    const p = bookProgress(s.data, s.state.book);
    this.page = 0;
    this.frame(`📖 Creature Book  ${p.caught}/${p.total}`);
    this.draw();
  }

  private draw(): void {
    this.content.removeAll(true);
    const s = session();
    const rows = bookEntries(s.data, s.state.book);
    pageOf(rows, this.page, PER_PAGE).forEach((row, j) => {
      const x = 170 + (j % 4) * 228;
      const y = 250 + Math.floor(j / 4) * 250;
      this.content.add(this.tile(x, y, row));
    });
    const pages = pageCount(rows, PER_PAGE);
    if (pages > 1) {
      const nav = (x: number, icon: string, delta: number) =>
        new BigButton(this, x, GAME_HEIGHT - 80, { icon, color: COLORS.sky, width: 110, height: 70, onTap: () => { this.page = (this.page + delta + pages) % pages; this.draw(); } });
      this.content.add([nav(GAME_WIDTH / 2 - 90, '◀️', -1), nav(GAME_WIDTH / 2 + 90, '▶️', 1)]);
    }
  }

  private tile(x: number, y: number, row: BookRow): Phaser.GameObjects.Container {
    const t = this.add.container(x, y);
    const bg = this.add.graphics();
    bg.fillStyle(0xffffff).fillRoundedRect(-100, -110, 200, 220, 24);
    bg.lineStyle(4, row.status === 'caught' ? COLORS[row.species.type] : 0xb0bec5).strokeRoundedRect(-100, -110, 200, 220, 24);
    t.add(bg);
    // The bottom strip is the same on every tile, met or not: where to go looking.
    const strip = this.add.text(0, 89, whereIcons(findWhere(row.species)).join(' '), { fontFamily: FONT, fontSize: '30px' }).setOrigin(0.5);
    if (strip.width > STRIP_WIDTH) strip.setScale(STRIP_WIDTH / strip.width); // many places: shrink to stay inside the tile
    t.add(strip);
    t.setSize(200, 220).setInteractive({ useHandCursor: true });
    onTap(t, () => this.showBig(row));
    if (row.status === 'unknown') {
      t.add(this.add.text(0, -22, '❓', { fontFamily: FONT, fontSize: '80px' }).setOrigin(0.5));
      return t;
    }
    const pic = this.add.image(0, -34, creatureTexture(row.species.id)).setDisplaySize(140, 140);
    if (row.status === 'seen') pic.setTintFill(0x5a6b78);
    const name = row.status === 'caught' ? row.species.name : `${row.species.name}?`;
    t.add([pic, this.add.text(0, 54, name, { fontFamily: FONT, fontSize: '26px', fontStyle: 'bold', color: '#1d2b3a' }).setOrigin(0.5)]);
    return t;
  }

  private showBig(row: BookRow): void {
    const caught = row.status === 'caught';
    const met = row.status !== 'unknown';
    const sp = row.species;
    const found = findWhere(sp);
    const where = whereText(found);
    const view = bookBigView(row, where);
    speaker.say(view.say);
    const layer = this.add.container(0, 0).setDepth(100);
    const shade = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.5).setOrigin(0).setInteractive();
    const g = this.add.graphics();
    g.fillStyle(COLORS.panel).fillRoundedRect(GAME_WIDTH / 2 - 300, 110, 600, 560, 40);
    // A creature not met yet keeps its type secret too, so its frame is plain grey.
    g.lineStyle(8, met ? COLORS[sp.type] : 0xb0bec5).strokeRoundedRect(GAME_WIDTH / 2 - 300, 110, 600, 560, 40);
    const pic = met
      ? this.add.image(GAME_WIDTH / 2, 290, creatureTexture(sp.id)).setDisplaySize(290, 290)
      : this.add.text(GAME_WIDTH / 2, 290, '❓', { fontFamily: FONT, fontSize: '200px' }).setOrigin(0.5);
    if (met && !caught) (pic as Phaser.GameObjects.Image).setTintFill(0x5a6b78);
    const label = this.add
      .text(GAME_WIDTH / 2, 478, view.label, { fontFamily: FONT, fontSize: '48px', fontStyle: 'bold', color: '#1d2b3a' })
      .setOrigin(0.5);
    // Where to find it: the same little pictures as on the tile, bigger, then the words read aloud.
    const icons = this.add.text(GAME_WIDTH / 2, 540, whereIcons(found).join(' '), { fontFamily: FONT, fontSize: '44px' }).setOrigin(0.5);
    const line = this.add
      .text(GAME_WIDTH / 2, BIG_LINE.top, where, { fontFamily: FONT, fontSize: '30px', color: '#1d2b3a', align: 'center', wordWrap: { width: 560 } })
      .setOrigin(0.5, 0);
    if (line.height > BIG_LINE.height) line.setScale(BIG_LINE.height / line.height); // a very long line: shrink to stay inside the panel
    layer.add([shade, g, pic, label, icons, line]);
    this.tweens.add({ targets: pic, scale: pic.scale * 1.06, yoyo: true, repeat: -1, duration: 500 });
    onTap(shade, () => {
      this.tweens.killTweensOf(pic);
      layer.destroy(true);
    });
  }
}
