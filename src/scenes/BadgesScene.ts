// The Badges screen: one slot for every gym badge in trainers.json. A badge you've
// won is a bright gold medal with its name; one you haven't is a grey ❓. Tap a
// slot to hear its name and who gave it (or who to beat for it).

import Phaser from 'phaser';
import { GAME_WIDTH } from '../config';
import { badgeGrid, badgeSlotView, fitScale } from '../logic/menus';
import { badgeList, TRAINERS } from '../logic/trainers';
import { session } from '../session';
import { FONT } from '../ui/Button';
import { speaker } from '../ui/speech';
import { MenuScene, onTap } from './menuBase';

const SLOT = { w: 200, h: 240, gapX: 228, gapY: 270 };
/** Below the title and ❌, above the panel's bottom edge. More than two rows shrink to fit (badgeGrid). */
const AREA = { left: 40, right: GAME_WIDTH - 40, top: 140, bottom: 730 };
/** Room for a badge's name under its medal. */
const LABEL = { w: SLOT.w - 20, h: 64 };

export class BadgesScene extends MenuScene {
  constructor() {
    super('Badges');
  }

  create(): void {
    const badges = badgeList(Object.values(TRAINERS), session().state.npcsBeaten);
    const won = badges.filter((b) => b.earned).length;
    this.frame(`🏅 Badges  ${won}/${badges.length}`);
    if (badges.length === 0) {
      this.content.add(
        this.add.text(GAME_WIDTH / 2, 380, 'No gyms yet!', { fontFamily: FONT, fontSize: '40px', color: '#1d2b3a' }).setOrigin(0.5),
      );
    }
    const spots = badgeGrid(badges.length, AREA, SLOT);
    badges.forEach((b, i) => {
      const { x, y, scale } = spots[i];
      const view = badgeSlotView(b, TRAINERS[b.trainerId].name);
      this.content.add(this.slot(x, y, scale, view, b.earned));
    });
  }

  private slot(x: number, y: number, size: number, view: ReturnType<typeof badgeSlotView>, earned: boolean): Phaser.GameObjects.Container {
    const t = this.add.container(x, y).setScale(size);
    const bg = this.add.graphics();
    bg.fillStyle(0xffffff).fillRoundedRect(-SLOT.w / 2, -SLOT.h / 2, SLOT.w, SLOT.h, 24);
    bg.lineStyle(4, earned ? 0xd4a017 : 0xb0bec5).strokeRoundedRect(-SLOT.w / 2, -SLOT.h / 2, SLOT.w, SLOT.h, 24);
    const medal = this.add.graphics();
    if (earned) {
      medal.fillStyle(0xb8860b).fillCircle(0, -26, 72);
      medal.fillStyle(0xffd23f).fillCircle(0, -30, 70);
      medal.lineStyle(5, 0xfff3b0).strokeCircle(0, -30, 56);
    } else {
      medal.fillStyle(0xe3e8ec).fillCircle(0, -30, 70);
      medal.lineStyle(5, 0xb0bec5).strokeCircle(0, -30, 56);
    }
    const icon = this.add.text(0, -30, view.icon, { fontFamily: FONT, fontSize: '72px' }).setOrigin(0.5);
    const label = this.add
      .text(0, 82, view.label, { fontFamily: FONT, fontSize: '26px', fontStyle: 'bold', color: '#1d2b3a', align: 'center', wordWrap: { width: LABEL.w } })
      .setOrigin(0.5);
    // A long name (or one long word, which never wraps): shrink to stay under the medal and inside the slot.
    label.setScale(Math.min(fitScale(label.height, LABEL.h), fitScale(label.width, LABEL.w)));
    t.add([bg, medal, icon, label]);
    t.setSize(SLOT.w, SLOT.h).setInteractive({ useHandCursor: true });
    onTap(t, () => {
      speaker.say(view.say);
      // Restart the bounce from the slot's own size, so quick taps never leave it big.
      this.tweens.killTweensOf(t);
      t.setScale(size);
      this.tweens.add({ targets: t, scale: size * 1.08, yoyo: true, duration: 140 });
    });
    if (earned) this.tweens.add({ targets: icon, angle: { from: -6, to: 6 }, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.InOut' });
    return t;
  }

  protected close(): void {
    speaker.stop();
    super.close();
  }
}
