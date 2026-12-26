import hy from './hy.js';
import ru from './ru.js';
import en from './en.js';
import { logError } from '../log.js';

export const GAME_NAME = 'Chaos City';

export const LANGUAGES = [
  { code: 'hy', name: 'Հայերեն' },
  { code: 'ru', name: 'Русский' },
  { code: 'en', name: 'English' },
];

const TEXTS = { hy, ru, en };
const listeners = new Set();
let current = 'en';

const isSupported = (code) => LANGUAGES.some((l) => l.code === code);

/** Order: link, saved, phone languages, English. */
export function pickLanguage({ search = '', saved = null, languages = [] }) {
  const fromLink = new URLSearchParams(search).get('lang');
  if (isSupported(fromLink)) return { code: fromLink, fromLink: true };
  if (isSupported(saved)) return { code: saved, fromLink: false };
  const fromPhone = languages.map((l) => l.toLowerCase().split('-')[0]).find(isSupported);
  return { code: fromPhone ?? 'en', fromLink: false };
}

export function lookup(texts, code, key) {
  const text = texts[code]?.[key];
  if (text) return text;
  logError(`Missing text: ${code}.${key}`);
  return texts.en[key] ?? key;
}

export const t = (key) => lookup(TEXTS, current, key);
export const getLanguage = () => current;
export const onLanguageChange = (fn) => listeners.add(fn);

/** Fills every element that has data-i18n (text) or data-i18n-label (name for screen readers). */
export function applyTexts(root = document) {
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(el.dataset.i18nLabel));
}

export function setLanguage(code) {
  if (!isSupported(code)) return;
  current = code;
  document.documentElement.lang = code;
  applyTexts();
  for (const fn of listeners) fn(code);
}
