// Walking around: tap where to go, step into tall grass to meet creatures,
// step on the home door to heal, walk off the edge to change area.

import Phaser from 'phaser';
import { GAME_WIDTH } from '../config';
import { createCreature, type Creature } from '../logic/creatures';
import { rollEncounter, speciesForArea } from '../logic/encounters';
import { healAll, markSeen } from '../logic/gameState';
import { findPath, isBeside, parseMap, placeNpcs, type GameMap, type NpcSpot, type Point } from '../logic/map';
import { afterGreeting, TRAINERS, trainerGreeting, trainerTeam } from '../logic/trainers';
import { hasBat } from '../logic/season';
import { AREAS, MAPS } from '../data/maps';
import { session, trainerTexture } from '../session';
import { BigButton, COLORS, FONT, pinToScreen } from '../ui/Button';
import { DialogBox } from '../ui/DialogBox';
import { openMenu } from './menuBase';
import type { MathLaunch } from './MathScene';
import { PLAYER_TEXTURE, TILE, tileTexture } from './textures';

const STEP_MS = 160;

export interface BattleLaunch {
  /** One wild creature, or a trainer's team in order (when `npc` is set). */
  wild: Creature | Creature[];
  /** Trainer id (src/data/trainers.json) for a trainer battle: no catching, and a prize the first win. */
  npc?: string;
}

export class OverworldScene extends Phaser.Scene {
  private map!: GameMap;
  private player!: Phaser.GameObjects.Image;
  private dialog!: DialogBox;
  private path: Point[] = [];
  /** The tile the current step is heading to (null when standing still). */
  private stepTarget: Point | null = null;
  private walking = false;
  private busy = false;
  /** A menu tapped mid-step opens once the step finishes. */
  private pendingMenu: string | null = null;
  /** An NPC tapped from afar: talk once the walk ends next to it. */
  private pendingTalk: NpcSpot | null = null;

  constructor() {
    super('Overworld');
  }

  create(): void {
    const s = session();
    // Beaten trainers with a beatenAt stand aside (drawing, tapping and walking all use this map).
    this.map = parseMap(placeNpcs(MAPS[s.state.position.map], s.state.npcsBeaten));
    this.path = [];
    this.stepTarget = null;
    this.walking = false;
    this.busy = false;
    this.pendingMenu = null;
    this.pendingTalk = null;
    this.drawMap();
    this.drawSigns();
    this.drawNpcs();
    // Menus pause this scene; it is ready for taps again when they close.
    this.events.on(Phaser.Scenes.Events.RESUME, () => (this.busy = false));

    const { x, y } = s.state.position;
    this.player = this.add.image(x * TILE + TILE / 2, y * TILE + TILE / 2, PLAYER_TEXTURE).setDepth(10);
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.map.width * TILE, this.map.height * TILE);
    cam.startFollow(this.player, true, 0.2, 0.2);
    cam.fadeIn(250);

    this.drawAreaName();
    this.drawHud();
    this.dialog = pinToScreen(new DialogBox(this));

    this.input.on(Phaser.Input.Events.POINTER_UP, (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (this.busy || over.length > 0) return; // taps on buttons/dialogs aren't walking
      const tapped = { x: Math.floor(p.worldX / TILE), y: Math.floor(p.worldY / TILE) };
      const npc = this.map.npcAt(tapped.x, tapped.y);
      if (npc) {
        this.approach(npc);
        return;
      }
      this.pendingTalk = null;
      this.walkTo(tapped);
    });
  }

  private drawMap(): void {
    for (let y = 0; y < this.map.height; y++) {
      for (let x = 0; x < this.map.width; x++) {
        const kind = this.map.tileAt(x, y)!;
        const isRoof = kind === 'house' && this.map.tileAt(x, y - 1) !== 'house';
        const picture = isRoof ? 'roof' : kind === 'tree' && hasBat(x, y) ? 'batTree' : kind;
        this.add.image(x * TILE + TILE / 2, y * TILE + TILE / 2, tileTexture(picture));
      }
    }
  }

  /** A blue board in the middle of each sign's stretch of building, as wide as its word needs. */
  private drawSigns(): void {
    for (const s of this.map.def.signs ?? []) {
      const label = this.add
        .text(0, 0, `${s.icon} ${s.word}`, { fontFamily: FONT, fontSize: '34px', fontStyle: 'bold', color: '#ffffff' })
        .setOrigin(0.5);
      const w = label.width + 56;
      const h = 54;
      const board = this.add.graphics();
      board.fillStyle(0x000000, 0.25).fillRoundedRect(-w / 2, -h / 2 + 5, w, h, 14);
      board.fillStyle(COLORS.water).fillRoundedRect(-w / 2, -h / 2, w, h, 14);
      board.lineStyle(4, COLORS.panel).strokeRoundedRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, 12);
      const room = s.width * TILE;
      // Under the player (10) and trainers (9), over the building. A long word shrinks to fit.
      this.add.container(s.x * TILE + room / 2, s.y * TILE + TILE / 2, [board, label]).setDepth(5).setScale(Math.min(1, room / w));
    }
  }

  /** NPCs stand on their tiles with a bobbing speech bubble, so kids know to tap them. */
  private drawNpcs(): void {
    for (const n of this.map.def.npcs ?? []) {
      // Every map NPC is a trainer in trainers.json, and boot loaded their picture (both checked at boot).
      const cx = n.x * TILE + TILE / 2;
      const cy = n.y * TILE + TILE / 2;
      const sprite = this.add.image(cx, cy, trainerTexture(n.id)).setDisplaySize(TILE, TILE).setDepth(9);
      const bubble = this.add.text(cx + 18, cy - 44, '💬', { fontFamily: FONT, fontSize: '28px' }).setOrigin(0.5).setDepth(11);
      this.tweens.add({ targets: bubble, y: cy - 52, yoyo: true, repeat: -1, duration: 600, ease: 'Sine.InOut' });
      // The sprite and its bubble are both "tap me" targets (the bubble pokes into the tile above).
      for (const target of [sprite, bubble]) {
        target.setInteractive({ useHandCursor: true }).on('pointerup', () => {
          if (!this.busy) this.approach(n);
        });
      }
    }
  }

  private drawAreaName(): void {
    const label = this.add
      .text(24, 20, this.map.def.name, {
        fontFamily: FONT,
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#1d2b3a',
        backgroundColor: '#fffbea',
        padding: { x: 18, y: 10 },
      })
      .setScrollFactor(0)
      .setDepth(500);
    this.tweens.add({ targets: label, alpha: 0.85, delay: 2500, duration: 600 });
  }

  /** Menu buttons in the top-right corner. The Box lives at home, in Home Town. */
  private drawHud(): void {
    const buttons: [string, string][] = [['🎒', 'Party'], ['📖', 'Book'], ['🏅', 'Badges'], ['🎨', 'Draw']];
    if (this.map.def.home) buttons.push(['📦', 'Box']);
    buttons.forEach(([icon, key], i) => {
      const b = new BigButton(this, GAME_WIDTH - 70 - i * 116, 60, {
        icon,
        color: COLORS.panel,
        width: 100,
        height: 88,
        onTap: () => {
          if (this.busy || this.pendingMenu) return;
          this.pendingTalk = null; // the last tap wins
          this.stop();
          if (this.walking) this.pendingMenu = key;
          else this.openMenuNow(key);
        },
      });
      pinToScreen(b).setDepth(500);
    });
  }

  private openMenuNow(key: string): void {
    this.busy = true; // one menu at a time, even with two fingers
    this.pendingMenu = null;
    openMenu(this, key);
  }

  private walkTo(tapped: Point): void {
    // Mid-step, plan from where this step lands so the new route joins up smoothly.
    const from = this.stepTarget ?? session().state.position;
    this.path = findPath(this.map, from, tapped);
    if (this.path.length === 0) return;
    const end = this.path[this.path.length - 1];
    const marker = this.add.circle(end.x * TILE + TILE / 2, end.y * TILE + TILE / 2, 14, COLORS.sunny).setDepth(5);
    this.tweens.add({ targets: marker, scale: 2, alpha: 0, duration: 500, onComplete: () => marker.destroy() });
    if (!this.walking) this.nextStep();
  }

  private nextStep(): void {
    const step = this.path.shift();
    if (!step || this.busy) {
      this.walking = false;
      this.stepTarget = null;
      if (!this.busy) session().save(); // stopped walking: remember where we are
      if (this.pendingMenu && !this.busy) this.openMenuNow(this.pendingMenu);
      else this.pendingMenu = null;
      const talk = this.pendingTalk;
      this.pendingTalk = null;
      if (talk && !this.busy && this.isNextTo(talk)) void this.talk(talk);
      return;
    }
    this.walking = true;
    this.stepTarget = step;
    const pos = session().state.position;
    if (step.x !== pos.x) this.player.setFlipX(step.x < pos.x);
    this.tweens.add({
      targets: this.player,
      x: step.x * TILE + TILE / 2,
      y: step.y * TILE + TILE / 2,
      duration: STEP_MS,
      onComplete: () => {
        this.arrive(step);
        this.nextStep();
      },
    });
  }

  /** Everything that can happen when you finish a step onto a tile. */
  private arrive(at: Point): void {
    const s = session();
    s.state = { ...s.state, position: { map: this.map.def.id, x: at.x, y: at.y } };

    const warp = this.map.warpAt(at.x, at.y);
    if (warp) {
      this.stop();
      this.busy = true; // no taps during the fade; the scene restarts on the new map
      s.state = { ...s.state, position: { map: warp.to, x: warp.toX, y: warp.toY } };
      s.save();
      this.cameras.main.fadeOut(250);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.restart());
      return;
    }

    const home = this.map.def.home;
    if (home && home.x === at.x && home.y === at.y) {
      this.stop();
      s.state = healAll(s.state);
      s.save();
      void this.say('🏠 Home sweet home!\nEveryone feels great! 💖');
      return;
    }

    if (this.map.tileAt(at.x, at.y) === 'tallGrass') this.grassStep();
  }

  private grassStep(): void {
    const s = session();
    const area = AREAS[this.map.def.id];
    if (!area) return;
    const met = rollEncounter(area, speciesForArea(s.data, this.map.def.id), s.rng, s.stepsSinceBattle);
    s.stepsSinceBattle++;
    if (!met) return;
    this.stop();
    s.stepsSinceBattle = 0;
    const species = s.speciesById(met.speciesId);
    s.state = markSeen(s.state, species.id);
    s.save();
    const launch: BattleLaunch = { wild: createCreature(species, met.level) };
    this.busy = true;
    this.cameras.main.flash(300, 255, 255, 255);
    this.time.delayedCall(350, () => {
      if (this.scene.manager.keys['Battle']) {
        this.scene.start('Battle', launch);
      } else {
        // Battle screen arrives in task 14.
        void this.say(`A wild ${species.name} appeared!`);
      }
    });
  }

  private stop(): void {
    this.path = [];
  }

  private isNextTo(npc: NpcSpot): boolean {
    return isBeside(session().state.position, npc);
  }

  /** Tapped an NPC: talk now if right next to it, otherwise walk over first. */
  private approach(npc: NpcSpot): void {
    this.pendingMenu = null; // the last tap wins
    this.pendingTalk = npc;
    if (this.walking) {
      this.walkTo(npc); // the walk's end picks up pendingTalk
      return;
    }
    if (this.isNextTo(npc)) {
      this.pendingTalk = null;
      void this.talk(npc);
      return;
    }
    this.walkTo(npc);
    if (!this.walking) this.pendingTalk = null; // can't get there
  }

  private async talk(spot: NpcSpot): Promise<void> {
    if (!Object.hasOwn(TRAINERS, spot.id)) {
      console.error(`VanMon: unknown trainer "${spot.id}" on map ${this.map.def.id}`);
      return;
    }
    const npc = TRAINERS[spot.id];
    this.stop();
    this.busy = true;
    const pos = session().state.position;
    if (spot.x !== pos.x) this.player.setFlipX(spot.x < pos.x);
    const beaten = session().state.npcsBeaten.includes(npc.id);
    await this.dialog.show(trainerGreeting(npc, beaten), { speak: true });
    this.dialog.hide();
    const next = afterGreeting(npc, beaten);
    if (next === 'talk') {
      this.busy = false;
      return;
    }
    if (next === 'quiz') {
      const launch: MathLaunch = { npc: npc.id };
      this.cameras.main.fadeOut(250);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Math', launch));
      return;
    }
    // No quiz: straight into the battle.
    let launch: BattleLaunch;
    try {
      launch = { wild: trainerTeam(npc, session().data), npc: npc.id };
    } catch (err) {
      // A data bug (boot's check should have caught it): say so kindly, like the math screen.
      console.error('VanMon trainer error', err);
      await this.say("Oops! Let's battle another time.");
      return;
    }
    this.cameras.main.fadeOut(250);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Battle', launch));
  }

  private async say(text: string): Promise<void> {
    this.busy = true;
    await this.dialog.show(text, { speak: true });
    this.dialog.hide();
    this.busy = false;
  }
}
