// The drawing screen's place in the game: opens it over the paused map, and goes back
// to the map when it closes. The screen itself is a web page part, in ui/draw.

import Phaser from 'phaser';
import { browserStore } from '../logic/save';
import { openDrawScreen } from '../ui/draw/screen';
import { Sketch } from '../ui/draw/sketch';
import { MenuScene } from './menuBase';

/** One drawing for every visit, so closing and opening the screen keeps it, with its Undo steps. */
let sketch: Sketch | null = null;

function loadImage(png: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = png;
  return img.decode().then(() => img);
}

export class DrawScene extends MenuScene {
  constructor() {
    super('Draw');
  }

  create(): void {
    sketch ??= new Sketch(browserStore(), document.createElement('canvas'), loadImage);
    const screen = openDrawScreen(sketch, () => this.close());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => screen.remove());
  }
}
