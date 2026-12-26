import { icons } from './icons.js';

/** Shown by CSS in portrait. Safari cannot lock the rotation. */
export function createRotateScreen() {
  const el = document.createElement('section');
  el.className = 'screen rotate';
  el.innerHTML = `${icons.rotate}<p data-i18n="rotate"></p>`;
  return el;
}
