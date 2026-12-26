import { LANGUAGES, getLanguage, setLanguage, onLanguageChange } from '../i18n/index.js';
import { save } from '../save.js';

export function createLanguageSwitch() {
  const el = document.createElement('div');
  el.className = 'languages';
  el.setAttribute('role', 'group');
  el.dataset.i18nLabel = 'language';
  el.innerHTML = LANGUAGES
    .map(({ code, name }) => `<button type="button" lang="${code}" data-lang="${code}">${name}</button>`)
    .join('');

  const showCurrent = () => {
    for (const button of el.children) {
      button.setAttribute('aria-pressed', String(button.dataset.lang === getLanguage()));
    }
  };
  el.addEventListener('click', (e) => {
    const code = e.target.closest('button')?.dataset.lang;
    if (!code) return;
    save('lang', code);
    setLanguage(code);
  });
  onLanguageChange(showCurrent);
  showCurrent();
  return el;
}
