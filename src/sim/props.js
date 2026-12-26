import { CAR, PROPS, PROP_PHYSICS as P } from '../config.js';
import { insideSolid } from './collision.js';
import { random } from './random.js';
import { emit } from '../state.js';

const QUARTER = Math.PI / 2;

export function stepProps(state, world, dt) {
  const { props, cars } = state;
  for (let c = 0; c < cars.length; c++) hitWithCar(state, cars[c]);
  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    if (p.mode === 0) continue;
    p.hitAgo += dt;
    if (p.mode === 1) fly(world, p, dt);
    if (p.hitAgo > P.returnAfter && hidden(state, p.x, p.z) && hidden(state, p.homeX, p.homeZ)) goHome(p);
  }
}

function hitWithCar(state, car) {
  const pace = Math.hypot(car.vx, car.vz);
  if (pace < 0.5) return;
  const { props } = state;
  const sin = Math.sin(car.heading);
  const cos = Math.cos(car.heading);
  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    const dx = p.x - car.x;
    const dz = p.z - car.z;
    if (dx * dx + dz * dz > 20) continue;
    if (p.mode !== 0 && p.hitAgo < P.hitPause) continue;
    const type = PROPS[p.type];
    const half = p.tilt === 0 ? type.h / 2 : type.r;
    if (p.y - half > car.y + CAR.height || p.y + half < car.y) continue;
    // The car as a line from its back to its front circle.
    const end = CAR.circles[0];
    const along = Math.max(-end, Math.min(end, dx * sin + dz * cos));
    const gapX = dx - sin * along;
    const gapZ = dz - cos * along;
    const touch = CAR.radius + type.r;
    if (gapX * gapX + gapZ * gapZ > touch * touch) continue;
    launch(state, p, car.vx, car.vz, pace, gapX, gapZ);
    car.vx *= 1 - type.slow;
    car.vz *= 1 - type.slow;
    knockStack(state, p, car, pace);
  }
}

/** Boxes above a missing box must not float in the air. */
function knockStack(state, below, car, pace) {
  const { props } = state;
  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    if (p.mode !== 0 || p.homeY <= below.homeY || p.type !== below.type) continue;
    const dx = p.x - below.homeX;
    const dz = p.z - below.homeZ;
    if (dx * dx + dz * dz < P.stackReach * P.stackReach) launch(state, p, car.vx * 0.7, car.vz * 0.7, pace * 0.7, dx, dz);
  }
}

function launch(state, p, vx, vz, pace, awayX, awayZ) {
  const type = PROPS[p.type];
  const away = Math.hypot(awayX, awayZ) || 1;
  const force = Math.min(1, pace / 18);
  const spread = pace * 0.3;
  p.vx = vx * P.push + (awayX / away) * spread + (random(state) - 0.5) * 3;
  p.vz = vz * P.push + (awayZ / away) * spread + (random(state) - 0.5) * 3;
  p.vy = type.lift * (0.35 + 0.65 * force) * (0.8 + 0.4 * random(state));
  p.spin = (random(state) < 0.5 ? -1 : 1) * P.spin * (0.3 + 0.7 * force) * (0.6 + 0.6 * random(state));
  p.twist = (random(state) - 0.5) * P.spin;
  p.mode = 1;
  p.hitAgo = 0;
  emit(state, 'smash', p.x, p.y, p.z, pace, p.type);
}

function fly(world, p, dt) {
  const type = PROPS[p.type];
  p.vy -= P.gravity * dt;
  const x = p.x + p.vx * dt;
  const z = p.z + p.vz * dt;
  if (insideSolid(world.grid, x, z, p.y)) {
    p.vx *= -0.4;
    p.vz *= -0.4;
  } else {
    p.x = x;
    p.z = z;
  }
  p.y += p.vy * dt;
  p.tilt += p.spin * dt;
  p.turn += p.twist * dt;

  const floor = Math.abs(Math.cos(p.tilt)) * type.h / 2 + Math.abs(Math.sin(p.tilt)) * type.r;
  if (p.y > floor) return;
  p.y = floor;
  p.vx *= P.groundFriction;
  p.vz *= P.groundFriction;
  p.spin *= 0.6;
  p.twist *= 0.6;
  if (p.vy < -2) {
    p.vy *= -P.bounce;
    return;
  }
  // Slow now: lie down flat.
  p.vy = 0;
  p.spin = 0;
  const flat = Math.round(p.tilt / QUARTER) * QUARTER;
  p.tilt += (flat - p.tilt) * Math.min(1, 14 * dt);
  if (Math.abs(p.vx) + Math.abs(p.vz) < 0.1 && Math.abs(flat - p.tilt) < 0.01) {
    p.tilt = flat;
    p.y = Math.abs(Math.cos(flat)) * type.h / 2 + Math.abs(Math.sin(flat)) * type.r;
    p.vx = p.vz = p.twist = 0;
    p.mode = 2;
  }
}

/** Far away, or behind the camera of every player. */
function hidden(state, x, z) {
  for (let i = 0; i < state.players.length; i++) {
    const player = state.players[i];
    const car = state.cars[player.car];
    const angle = car.heading + player.look;
    const dx = x - car.x;
    const dz = z - car.z;
    const ahead = dx * Math.sin(angle) + dz * Math.cos(angle);
    if (ahead > -P.hiddenBehind && dx * dx + dz * dz < P.hiddenDistance ** 2) return false;
  }
  return true;
}

function goHome(p) {
  p.x = p.homeX;
  p.y = p.homeY;
  p.z = p.homeZ;
  p.turn = p.homeTurn;
  p.tilt = p.vx = p.vy = p.vz = p.spin = p.twist = 0;
  p.mode = 0;
}
