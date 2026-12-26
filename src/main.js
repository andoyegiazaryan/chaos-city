import { catchErrors } from './log.js';
import { getSaved, save } from './save.js';
import { pickLanguage, setLanguage } from './i18n/index.js';
import { guardPage } from './ui/page-guards.js';
import { createStartScreen } from './ui/start-screen.js';
import { createRotateScreen } from './ui/rotate-screen.js';
import { createUpdateButton } from './ui/update.js';

catchErrors();
guardPage();

const app = document.getElementById('app');
app.append(
  createStartScreen({ onPlay: () => {} }),
  createUpdateButton(),
  createRotateScreen(),
);

const { code, fromLink } = pickLanguage({
  search: location.search,
  saved: getSaved('lang'),
  languages: navigator.languages,
});
if (fromLink) {
  save('lang', code);
  // Otherwise a later reload would undo the player's own choice.
  const url = new URL(location.href);
  url.searchParams.delete('lang');
  history.replaceState(null, '', url);
}
setLanguage(code);

try { sessionStorage.removeItem('chaos-city-retry'); } catch { /* storage is off */ }
