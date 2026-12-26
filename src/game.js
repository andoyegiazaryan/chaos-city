import { city } from './data/city.js';
import { buildWorld } from './sim/world.js';
import { step } from './sim/step.js';
import { createInput, createState } from './state.js';
import { createClock } from './loop.js';
import { getSaved, save } from './save.js';
import { createView } from './render/view.js';
import { createSound } from './render/sound.js';
import { createControls } from './ui/controls.js';
import { createPauseMenu } from './ui/pause-menu.js';
import { createDebugPanel } from './ui/debug-panel.js';
import { icons } from './ui/icons.js';
import { applyTexts } from './i18n/index.js';

/** Builds the game behind the start screen. start() begins to play. */
export function createGame(app) {
  const world = buildWorld(city);
  const state = createState(world, (Math.random() * 1e9) | 0);
  const input = createInput();
  const inputs = [input];

  const canvas = document.createElement('canvas');
  app.prepend(canvas);
  const view = createView(canvas, state, world);
  const sound = createSound(getSaved('sound', true));
  const controls = createControls(input);
  const debug = createDebugPanel(view);
  const portrait = matchMedia('(orientation: portrait)');

  const hud = document.createElement('div');
  hud.className = 'hud';
  hud.hidden = true;
  hud.innerHTML = `<button type="button" class="small" data-i18n-label="pause">${icons.pause}</button>`;
  hud.prepend(controls.el);

  const menu = createPauseMenu({
    sound,
    onContinue: () => setPaused(false),
    onSound: (on) => { sound.setEnabled(on); save('sound', on); },
    onHoldVersion: debug.toggle,
  });
  canvas.after(hud, menu, debug.el);
  applyTexts();

  let started = false;
  let paused = false;
  let running = false;
  let last = 0;
  const clock = createClock(() => step(state, world, inputs));

  function drawFrame(alpha, seconds) {
    for (let i = 0; i < state.eventCount; i++) {
      view.event(state.events[i]);
      sound.event(state.events[i]);
    }
    state.eventCount = 0;
    sound.update(state.cars[state.players[0].car]);
    view.draw(alpha, seconds);
  }

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const seconds = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    view.measure(seconds);
    drawFrame(clock.advance(seconds), seconds);
  }

  /** The one place that decides if time goes on. */
  function refresh() {
    const shouldRun = started && !paused && !document.hidden && !portrait.matches;
    menu.hidden = !(started && paused);
    hud.hidden = !(started && !paused);
    if (shouldRun === running) return;
    running = shouldRun;
    sound.setPlaying(running);
    controls.releaseAll();
    if (!running) return;
    // Nothing that happened in the background is simulated.
    clock.reset();
    view.restartMeasure();
    last = performance.now();
    requestAnimationFrame(frame);
  }

  function setPaused(value) {
    paused = value;
    refresh();
  }

  hud.querySelector('.small').addEventListener('click', () => setPaused(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden && started) setPaused(true); });
  portrait.addEventListener('change', refresh);
  document.addEventListener('pointerdown', () => { if (started) sound.unlock(); }, true);
  canvas.addEventListener('webglcontextlost', () => location.reload());

  // The first picture is slow, so draw it now, while the start screen covers it.
  drawFrame(0, 0);

  if (new URLSearchParams(location.search).has('test')) {
    window.__game = {
      state, input, world, view,
      setCar(x, z, heading = 0) {
        const car = state.cars[0];
        Object.assign(car, { x, z, heading, y: 0, lastX: x, lastY: 0, lastZ: z, lastHeading: heading, stuckX: x, stuckZ: z, vx: 0, vy: 0, vz: 0 });
        view.event({ type: 'rescue' });
      },
    };
  }

  return {
    start() {
      sound.unlock();
      started = true;
      refresh();
    },
  };
}
