import { catchErrors, logError } from './log.js';
import { getSaved, save } from './save.js';
import { pickLanguage, setLanguage } from './i18n/index.js';
import { guardPage } from './ui/page-guards.js';
import { createStartScreen } from './ui/start-screen.js';
import { createRotateScreen } from './ui/rotate-screen.js';
import { createUpdateButton } from './ui/update.js';

catchErrors();
guardPage();

const app = document.getElementById('app');
const updateButton = createUpdateButton();
let game = null;
let wantsToPlay = false;

const startScreen = createStartScreen({
  onPlay() {
    wantsToPlay = true;
    startScreen.classList.add('waiting');
    play();
  },
});
app.append(startScreen, updateButton, createRotateScreen());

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

function play() {
  if (!game || !wantsToPlay) return;
  startScreen.remove();
  document.body.classList.add('playing');
  game.start();
}

// The start screen is small and shows at once. The 3D part loads behind it.
try {
  const { createGame } = await import('./game.js');
  game = createGame(app);
  startScreen.classList.add('ready');
  play();
  try { sessionStorage.removeItem('chaos-city-retry'); } catch { /* storage is off */ }
} catch (e) {
  logError(e.message);
  console.error(e);
  window.codeFailedToLoad();
}
