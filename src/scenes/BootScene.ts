import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { validateCreatureData, type CreatureData } from '../logic/creatures';
import { validateAreas } from '../logic/encounters';
import { browserStore, loadGame, requestPersistentStorage } from '../logic/save';
import { seasonFor } from '../logic/season';
import { AREAS, MAPS } from '../data/maps';
import { TRAINERS, validateTrainers } from '../logic/trainers';
import trainersFile from '../data/trainers.json';
import { creatureTexture, publicUrl, trainerTexture, type BootResult } from '../session';
import { FONT } from '../ui/Button';
import { makeTextures } from './textures';

/** Loads creatures.json and every creature and trainer picture, checks the game data, then starts the game. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'VanMon', {
        fontFamily: FONT,
        fontSize: '96px',
        fontStyle: 'bold',
        color: '#ffd84a',
        stroke: '#1d2b3a',
        strokeThickness: 10,
      })
      .setOrigin(0.5);
    this.load.json('creatures', publicUrl('data/creatures.json'));
  }

  create(): void {
    const raw: unknown = this.cache.json.get('creatures');
    if (raw === undefined) {
      this.showProblem("Couldn't load creatures.json. If this is the first visit, check the internet connection and reload.", false);
      return;
    }
    let data: CreatureData;
    try {
      data = validateCreatureData(raw);
      validateAreas(AREAS, data, MAPS);
      validateTrainers(trainersFile, data, MAPS);
    } catch (err) {
      this.showProblem(err instanceof Error ? err.message : String(err));
      return;
    }

    for (const s of data.species) {
      const url = publicUrl(`creatures/${s.image}`);
      if (s.image.toLowerCase().endsWith('.svg')) this.load.svg(creatureTexture(s.id), url, { width: 256, height: 256 });
      else this.load.image(creatureTexture(s.id), url);
    }
    // Trainer pictures: drawn big enough for the math screen, shrunk to a tile on the map.
    for (const t of Object.values(TRAINERS)) {
      const url = publicUrl(`trainers/${t.image}`);
      if (t.image.toLowerCase().endsWith('.svg')) this.load.svg(trainerTexture(t.id), url, { width: 256, height: 256 });
      else this.load.image(trainerTexture(t.id), url);
    }
    const missing: string[] = [];
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => missing.push(String(file.url)));
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      if (missing.length > 0) this.showProblem(`These pictures are missing (from public/creatures/ or public/trainers/):\n${missing.join('\n')}`);
      else this.start(data);
    });
    this.load.start();
  }

  private start(data: CreatureData): void {
    const season = seasonFor(new Date(), window.location.search);
    makeTextures(this, season);
    void requestPersistentStorage();
    const store = browserStore();
    const loaded = loadGame(store, data);
    if (loaded.problem) console.warn(`VanMon: ${loaded.problem}`);
    const boot: BootResult = { data, store, loaded, season };
    this.registry.set('boot', boot);
    this.scene.start('Title');
  }

  /** For a parent who edited creatures.json: say what's wrong instead of a blank screen. */
  private showProblem(message: string, dataProblem = true): void {
    this.children.removeAll();
    const title = dataProblem ? 'Grown-ups: the game data needs fixing' : 'Grown-ups: VanMon could not start';
    this.add
      .text(40, 40, `${title}\n\n${message}`, {
        fontFamily: FONT,
        fontSize: '24px',
        color: '#ffffff',
        wordWrap: { width: GAME_WIDTH - 80 },
      })
      .setOrigin(0);
  }
}
