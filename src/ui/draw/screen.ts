// The drawing screen: three steps along the top (Draw, Eyes, Show it), colors on the
// left, the paper in the middle and tools on the right. This file is the frame round
// the steps, and the paper itself. The drawing lives in sketch.ts.

import './draw.css';
import { PAPER_SIZE } from '../../logic/crayons';
import type { Point } from '../../logic/stroke';
import { speaker } from '../speech';
import { clearButton } from './clearButton';
import { button, el } from './dom';
import { drawTools } from './drawTools';
import { eyesTools } from './eyesTools';
import { showStep } from './showStep';
import type { Sketch } from './sketch';

type StepName = 'draw' | 'eyes' | 'show';

/** What one step adds to the frame. */
export interface Step {
  /** The word on its tab. */
  title: string;
  /** What the speaker button says. */
  help: string;
  /** The step's own controls, on the page only while the step is showing. */
  panel: HTMLElement;
  /** Shows how things are now: called when the step opens, and after every change while it is open. */
  refresh(): void;
}

/** A finger on the paper: where it touched, moved to and lifted. Positions are in drawing pixels. */
export interface PaperTouch {
  /** False when the touch does nothing; the rest of it is then ignored. */
  down(at: Point): boolean;
  move(to: Point): void;
  up(): void;
}

export interface DrawScreen {
  /** Takes the screen off the page, keeping a stroke still being drawn. */
  remove(): void;
}

export function openDrawScreen(sketch: Sketch, onClose: () => void): DrawScreen {
  let now: StepName = 'draw';
  // A color means drawing again, from any step.
  const draw = drawTools(sketch, () => now !== 'draw' && go('draw'));
  const eyes = eyesTools(sketch);
  const steps: Record<StepName, Step> = { draw: draw.step, eyes: eyes.step, show: showStep(sketch) };
  const names = Object.keys(steps) as StepName[];

  const tabs = names.map((name, i) => {
    const tab = button({ className: 'ds-tab', text: steps[name].title }, () => go(name));
    tab.setAttribute('role', 'tab');
    tab.prepend(el('b', '', { 'aria-hidden': 'true' }, String(i + 1)));
    return tab;
  });
  const header = el(
    'header',
    'ds-steps',
    {},
    el('div', 'ds-tabs', { role: 'tablist', 'aria-label': 'Steps' }, ...tabs),
    button({ className: 'ds-square ds-speak', icon: 'speak', label: 'Read this to me' }, () => speaker.say(steps[now].help)),
    button({ className: 'ds-square ds-close', icon: 'close', label: 'Back to the game' }, onClose),
  );

  const undo = button({ className: '', icon: 'undo', text: 'Undo' }, () => sketch.undo());
  const redo = button({ className: '', icon: 'redo', text: 'Redo' }, () => sketch.redo());
  const bar = el('div', 'ds-bar', {}, undo, redo, clearButton(() => {
    sketch.clear();
    go('draw');
  }));

  sketch.canvas.className = 'ds-art';
  sketch.canvas.setAttribute('aria-label', 'Drawing paper');
  const sheet = el('div', 'ds-sheet', {}, sketch.canvas, eyes.layer);
  followFinger(sketch.canvas, draw.touch);
  followFinger(eyes.layer, eyes.touch);

  const page = el('div', 'ds-page', {}, sheet);
  draw.step.panel.append(button({ className: 'ds-next', text: 'Add eyes' }, () => go('eyes')));
  eyes.step.panel.append(button({ className: 'ds-next', text: 'Show it' }, () => go('show')));
  const tools = el('section', 'ds-card ds-tools', { 'aria-label': 'Tools' }, draw.step.panel, eyes.step.panel);
  const root = el('main', 'ds-screen', {}, header, draw.colors, bar, page, tools, steps.show.panel);

  /** Finishes whatever a finger is still doing on the paper. */
  const letGo = () => {
    sketch.endStroke();
    sketch.endDrag();
  };

  const refresh = () => {
    undo.disabled = !sketch.canUndo;
    redo.disabled = !sketch.canRedo;
    eyes.showEyes(now === 'eyes');
    steps[now].refresh();
  };

  const go = (name: StepName) => {
    letGo();
    speaker.stop();
    now = name;
    root.dataset.step = name;
    names.forEach((n, i) => {
      steps[n].panel.hidden = n !== name;
      tabs[i].setAttribute('aria-selected', String(n === name));
    });
    // The last step has no paper to draw on: the finished picture takes its place.
    for (const part of [draw.colors, bar, page, tools]) part.hidden = name === 'show';
    refresh();
  };

  sketch.onChange = refresh;
  go('draw');
  document.body.append(root);

  return {
    remove() {
      letGo();
      speaker.stop();
      sketch.onChange = () => {};
      root.remove();
    },
  };
}

/** Passes one finger's touch on `paper` along, in drawing pixels. Other fingers wait until it lifts. */
export function followFinger(paper: HTMLElement, touch: PaperTouch): void {
  let finger: number | null = null;
  const place = (e: PointerEvent): Point => {
    const box = paper.getBoundingClientRect();
    return { x: ((e.clientX - box.left) * PAPER_SIZE) / box.width, y: ((e.clientY - box.top) * PAPER_SIZE) / box.height };
  };
  paper.addEventListener('pointerdown', (e) => {
    if (finger !== null || e.button !== 0) return;
    if (!touch.down(place(e))) return;
    finger = e.pointerId;
    paper.setPointerCapture(finger);
  });
  paper.addEventListener('pointermove', (e) => {
    if (e.pointerId !== finger) return;
    // An iPad joins several positions into one event; each one makes the line smoother.
    const all = e.getCoalescedEvents?.() ?? [];
    for (const each of all.length > 0 ? all : [e]) touch.move(place(each));
  });
  const lift = (e: PointerEvent) => {
    if (e.pointerId !== finger) return;
    finger = null;
    touch.up();
  };
  paper.addEventListener('pointerup', lift);
  paper.addEventListener('pointercancel', lift);
}
