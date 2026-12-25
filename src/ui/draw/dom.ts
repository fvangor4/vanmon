// Small helpers for the drawing screen, the one screen of the game made of web page
// parts instead of Phaser: a typed name needs a real text box, and an iPad only opens
// its share sheet from a tap on the page itself.

import { ICONS, type IconName } from './icons';

/** Makes an element with a class, attributes and children. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  attributes: Record<string, string> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const made = document.createElement(tag);
  if (className) made.className = className;
  for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, value);
  made.append(...children);
  return made;
}

export function icon(name: IconName): Element {
  const holder = document.createElement('template');
  holder.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
  return holder.content.firstElementChild!;
}

export interface ButtonLook {
  className: string;
  icon?: IconName;
  /** The word on the button. */
  text?: string;
  /** Read out by a screen reader when the button has no word, or needs more than its word. */
  label?: string;
}

export function button(look: ButtonLook, onTap: () => void): HTMLButtonElement {
  const made = el('button', look.className, { type: 'button' });
  if (look.icon) made.append(icon(look.icon));
  if (look.text) made.append(el('span', '', {}, look.text));
  if (look.label) made.setAttribute('aria-label', look.label);
  made.addEventListener('click', onTap);
  return made;
}

/** Shows a button as the chosen one of its group, or not. */
export function press(b: HTMLElement, chosen: boolean): void {
  b.setAttribute('aria-pressed', String(chosen));
}

export const css = (color: number) => `#${color.toString(16).padStart(6, '0')}`;
