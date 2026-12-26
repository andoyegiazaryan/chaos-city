import { GAME_NAME } from '../i18n/index.js';
import { icons } from './icons.js';
import { createLanguageSwitch } from './language-switch.js';

export function createStartScreen({ onPlay }) {
  const el = document.createElement('section');
  el.className = 'screen start';
  el.innerHTML = `
    <div class="sun"></div>
    <div class="skyline skyline-far"></div>
    <div class="skyline skyline-near"></div>
    <div class="start-content">
      <h1>${GAME_NAME}</h1>
      <button type="button" class="play">${icons.play}<span data-i18n="play"></span></button>
    </div>`;
  el.querySelector('.start-content').append(createLanguageSwitch());
  el.querySelector('.play').addEventListener('click', onPlay);
  return el;
}
