// Step 3, Show it: the finished picture, its name and type, and the Share button.

import { TYPE_COLOR, typeLabel } from '../../logic/battleText';
import { CREATURE_TYPES } from '../../logic/creatures';
import { NAME_LENGTH } from '../../logic/drawingStore';
import { shareOrHelp } from '../../logic/share';
import { speaker } from '../speech';
import { CARD, drawCard, loadCardFont } from './card';
import { button, css, el, press } from './dom';
import { randomName } from './names';
import type { Step } from './screen';
import type { Sketch } from './sketch';

const SCREENSHOT_HELP =
  'Sharing isn’t working here, so take a picture of the screen instead. Tap OK. Then press the top button and the volume up button together. If your iPad has a Home button, press the top button and Home. The picture is in Photos, ready to send.';

export function showStep(sketch: Sketch): Step {
  const card = el('canvas', 'ds-shot', { width: String(CARD.width), height: String(CARD.height), role: 'img', 'aria-label': 'The finished picture' });
  const c = card.getContext('2d')!;

  const name = el('input', 'ds-name', {
    id: 'ds-name',
    maxlength: String(NAME_LENGTH),
    placeholder: 'Name your creature',
    autocomplete: 'off',
    autocorrect: 'off',
    autocapitalize: 'words',
    spellcheck: 'false',
    enterkeyhint: 'done',
  });
  name.addEventListener('input', () => sketch.setName(name.value));
  name.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') name.blur();
  });
  // An iPad pushes the page up to make room for its keyboard, and doesn't always put it back.
  name.addEventListener('blur', () => window.scrollTo(0, 0));

  const types = CREATURE_TYPES.map((type) => {
    // The chosen type tapped again: no type.
    const b = button({ className: 'ds-type', text: typeLabel(type) }, () => sketch.setType(sketch.type === type ? null : type));
    b.style.background = css(TYPE_COLOR[type]);
    return b;
  });

  // Not the browser's own dialog: that lies on top of everything, "Turn your iPad sideways!" included.
  const ok = button({ className: 'ds-next', text: 'OK' }, () => showHelp(false));
  const help = el(
    'div',
    'ds-help',
    { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ds-help-title', hidden: '' },
    el('div', '', {}, el('h2', '', { id: 'ds-help-title' }, '📸 Take a picture!'), el('p', '', {}, SCREENSHOT_HELP), ok),
  );
  const showHelp = (open: boolean) => {
    help.hidden = !open;
    if (open) {
      ok.focus();
      speaker.say(SCREENSHOT_HELP);
    } else {
      speaker.stop();
    }
  };
  help.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') showHelp(false);
  });

  const share = button({ className: 'ds-share', icon: 'share', text: 'Share' }, () => {
    void shareOrHelp(navigator, card.toDataURL('image/png'), sketch.name, () => {
      // Sharing can fail late, when the kid is already back at drawing, or on the map.
      if (panel.isConnected && !panel.hidden) showHelp(true);
    });
  });

  const refresh = () => {
    drawCard(c, sketch);
    if (name.value !== sketch.name) name.value = sketch.name;
    types.forEach((b, i) => press(b, CREATURE_TYPES[i] === sketch.type));
  };
  // A card drawn before the lettering was there is drawn again with it.
  void loadCardFont().then(() => card.isConnected && refresh());

  const panel = el(
    'section',
    'ds-finish',
    { 'aria-label': 'Show it' },
    el('div', 'ds-frame', {}, card),
    el(
      'div',
      'ds-card ds-form',
      {},
      el('h2', '', {}, el('label', '', { for: 'ds-name' }, 'What is its name?')),
      el('div', 'ds-naming', {}, name, button({ className: 'ds-random', text: 'Random' }, () => sketch.setName(randomName(sketch.name)))),
      el('h2', '', {}, 'What type is it?'),
      el('div', 'ds-types', {}, ...types),
      share,
    ),
    help,
  );

  return {
    title: 'Show it',
    help: 'Give it a name and a type. Then tap Share to send your picture.',
    panel,
    refresh,
  };
}
