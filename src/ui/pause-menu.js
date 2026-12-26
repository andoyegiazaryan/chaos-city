import { TOUCH } from '../config.js';
import { icons } from './icons.js';
import { createLanguageSwitch } from './language-switch.js';
import { VERSION } from './update.js';

export function createPauseMenu({ onContinue, sound, onSound, onHoldVersion }) {
  const el = document.createElement('section');
  el.className = 'screen pause-menu';
  el.hidden = true;
  el.innerHTML = `
    <div class="panel">
      <h2 data-i18n="pause"></h2>
      <button type="button" class="play continue">${icons.play}<span data-i18n="continue"></span></button>
      <div class="row"><button type="button" class="sound"><b></b><span data-i18n="sound"></span></button></div>
    </div>
    <button type="button" class="version">${VERSION}</button>`;
  el.querySelector('.row').append(createLanguageSwitch());
  el.querySelector('.continue').addEventListener('click', onContinue);

  const soundButton = el.querySelector('.sound');
  const showSound = () => {
    soundButton.setAttribute('aria-pressed', String(sound.enabled));
    soundButton.querySelector('b').innerHTML = sound.enabled ? icons.soundOn : icons.soundOff;
  };
  soundButton.addEventListener('click', () => { onSound(!sound.enabled); showSound(); });
  showSound();

  const version = el.querySelector('.version');
  let timer = 0;
  version.addEventListener('pointerdown', () => { clearTimeout(timer); timer = setTimeout(onHoldVersion, TOUCH.debugHold * 1000); });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) version.addEventListener(type, () => clearTimeout(timer));
  return el;
}
