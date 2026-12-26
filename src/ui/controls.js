import { LOOK, TOUCH } from '../config.js';
import { icons } from './icons.js';

/** Turns fingers into the `input` object. Every finger is followed by its pointerId. */
export function createControls(input) {
  const el = document.createElement('div');
  el.className = 'controls';
  el.innerHTML = `
    <div class="stick hint">${icons.steer}<i></i></div>
    <div class="pedal brake">${icons.brake}</div>
    <div class="pedal gas">${icons.gas}</div>`;
  const stick = el.querySelector('.stick');
  const knob = stick.querySelector('i');
  const pedals = { gas: el.querySelector('.gas'), brake: el.querySelector('.brake') };
  const fingers = new Map();
  const keys = new Set();

  const showPedals = () => {
    let gas = keys.has('ArrowUp') || keys.has('KeyW');
    let brake = keys.has('ArrowDown') || keys.has('KeyS') || keys.has('Space');
    for (const f of fingers.values()) {
      if (f.role === 'gas') gas = true;
      if (f.role === 'brake') brake = true;
    }
    input.gas = gas;
    input.brake = brake;
    pedals.gas.classList.toggle('down', gas);
    pedals.brake.classList.toggle('down', brake);
  };

  const pedalAt = (x, y) => {
    let best = null;
    let nearest = TOUCH.slideReach;
    for (const [role, pedal] of Object.entries(pedals)) {
      const r = pedal.getBoundingClientRect();
      const gap = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) - r.width / 2;
      if (gap < nearest) { nearest = gap; best = role; }
    }
    return best;
  };

  const steerTo = (dx) => {
    const v = Math.max(-1, Math.min(1, dx / TOUCH.steerRange));
    input.steer = Math.abs(v) < TOUCH.deadZone ? 0 : Math.sign(v) * Math.abs(v) ** 1.25;
    knob.style.transform = `translateX(${v * TOUCH.steerRange * 0.75}px)`;
  };

  const holds = (role) => [...fingers.values()].some((f) => f.role === role);

  function down(e) {
    const f = { role: null, x: e.clientX, y: e.clientY, look: input.look };
    if (e.clientX < window.innerWidth / 2) {
      if (holds('steer')) return;
      f.role = 'steer';
      stick.classList.remove('hint');
      stick.classList.add('down');
      stick.style.left = `${e.clientX}px`;
      stick.style.top = `${e.clientY}px`;
      steerTo(0);
    } else {
      f.role = pedalAt(e.clientX, e.clientY);
      if (!f.role) {
        if (holds('look')) return;
        f.role = 'look';
        input.look = 0;
        f.look = 0;
        input.looking = true;
      }
    }
    fingers.set(e.pointerId, f);
    try { el.setPointerCapture(e.pointerId); } catch { /* The finger is already gone. */ }
    showPedals();
  }

  function move(e) {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    if (f.role === 'steer') {
      // When the thumb goes too far, the middle comes along, so the way back is short.
      const max = TOUCH.steerRange * 1.25;
      if (e.clientX - f.x > max) f.x = e.clientX - max;
      if (e.clientX - f.x < -max) f.x = e.clientX + max;
      stick.style.left = `${f.x}px`;
      steerTo(e.clientX - f.x);
    } else if (f.role === 'look') {
      input.look = Math.max(-Math.PI, Math.min(Math.PI, f.look - (e.clientX - f.x) * LOOK.perPixel));
    } else {
      // The thumb can slide from one pedal to the other.
      f.role = pedalAt(e.clientX, e.clientY) ?? f.role;
      showPedals();
    }
  }

  function up(e) {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    fingers.delete(e.pointerId);
    if (f.role === 'steer') { steerTo(0); stick.classList.remove('down'); }
    if (f.role === 'look') input.looking = false;
    showPedals();
  }

  /** No button may stay pressed after a phone call, an app switch or the pause menu. */
  function releaseAll() {
    fingers.clear();
    keys.clear();
    input.looking = false;
    input.steer = 0;
    steerTo(0);
    stick.classList.remove('down');
    showPedals();
  }

  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(type, up);
  addEventListener('blur', releaseAll);
  addEventListener('pagehide', releaseAll);
  document.addEventListener('visibilitychange', releaseAll);

  // Arrow keys or WASD, for trying the game on a computer.
  const key = (e, pressed) => {
    if (e.repeat) return;
    if (pressed) keys.add(e.code); else keys.delete(e.code);
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    if (!holds('steer')) input.steer = Number(right) - Number(left);
    showPedals();
  };
  addEventListener('keydown', (e) => key(e, true));
  addEventListener('keyup', (e) => key(e, false));

  return { el, releaseAll };
}
