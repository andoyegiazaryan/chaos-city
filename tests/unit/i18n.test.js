import test from 'node:test';
import assert from 'node:assert/strict';
import hy from '../../src/i18n/hy.js';
import ru from '../../src/i18n/ru.js';
import en from '../../src/i18n/en.js';
import { lookup, pickLanguage } from '../../src/i18n/index.js';
import { errors } from '../../src/log.js';

test('all languages have the same keys and no empty text', () => {
  const keys = Object.keys(en).sort();
  for (const [name, texts] of Object.entries({ hy, ru, en })) {
    assert.deepEqual(Object.keys(texts).sort(), keys, name);
    for (const [key, text] of Object.entries(texts)) assert.ok(text.trim(), `${name}.${key} is empty`);
  }
});

test('each language uses its own letters', () => {
  for (const text of Object.values(hy)) assert.match(text, /^[\u0531-\u058a\s!?.,]+$/);
  for (const text of Object.values(ru)) assert.match(text, /^[\u0400-\u04ff\s!?.,]+$/);
});

test('the language comes from the link, then the save, then the phone, then English', () => {
  const languages = ['de-DE', 'ru-RU', 'en-US'];
  assert.deepEqual(pickLanguage({ search: '?lang=hy', saved: 'en', languages }), { code: 'hy', fromLink: true });
  assert.equal(pickLanguage({ search: '?lang=xx', saved: 'en', languages }).code, 'en');
  assert.equal(pickLanguage({ languages }).code, 'ru');
  assert.equal(pickLanguage({ languages: ['HY-am'] }).code, 'hy');
  assert.equal(pickLanguage({ languages: ['de'] }).code, 'en');
});

test('a missing text shows English and is logged', () => {
  assert.equal(lookup({ ru: {}, en: { play: 'Play' } }, 'ru', 'play'), 'Play');
  assert.match(errors.at(-1), /ru\.play/);
});
