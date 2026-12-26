import { icons } from './icons.js';
import { logError } from '../log.js';

// The deploy workflow puts the code in a folder named v-<commit>.
export const VERSION = import.meta.url.match(/\/v-([0-9a-f]+)\//)?.[1] ?? 'dev';

/** An icon that appears when a newer version is online. It never reloads by itself. */
export function createUpdateButton({ beforeReload = () => {} } = {}) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'update';
  el.hidden = true;
  el.innerHTML = `${icons.update}<span data-i18n="update"></span>`;
  el.addEventListener('click', async () => {
    el.disabled = true;
    beforeReload();
    try {
      // Replace the copy of the page that the phone keeps, or the reload could show the old one.
      await fetch('./index.html', { cache: 'reload' });
    } catch (e) {
      logError(e.message);
    }
    location.reload();
  });

  const check = async () => {
    try {
      const response = await fetch('./version.json', { cache: 'no-store' });
      if (!response.ok) return;
      const { version } = await response.json();
      el.hidden = !version || version === VERSION;
    } catch {
      // Offline is normal. Try again on the next return to the game.
    }
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  addEventListener('pageshow', (e) => { if (e.persisted) check(); });
  check();
  return el;
}
