import { PROPS } from './config.js';

const EVENT_SLOTS = 64;

export const createInput = () => ({ steer: 0, gas: false, brake: false, looking: false, look: 0 });

export function createCar(x, z, heading) {
  return {
    x, y: 0, z, heading,
    // Position in the step before, for smooth drawing between steps.
    lastX: x, lastY: 0, lastZ: z, lastHeading: heading,
    vx: 0, vy: 0, vz: 0,
    speed: 0, side: 0, steer: 0, pitch: 0,
    onGround: true, touchingWall: false, skidding: false,
    gas: false, braking: false,
    stuckTime: 0, stuckX: x, stuckZ: z,
  };
}

const createProp = ({ type, x, z, turn, level }) => {
  const y = PROPS[type].h * (level + 0.5);
  // y is the middle of the object. mode: 0 in place, 1 flying, 2 lying on the ground
  return { type, homeX: x, homeY: y, homeZ: z, homeTurn: turn, x, y, z, turn, tilt: 0, vx: 0, vy: 0, vz: 0, spin: 0, twist: 0, mode: 0, hitAgo: 0 };
};

/** Plain data only. Everything the game remembers while it runs is in here. */
export function createState(world, seed = 1) {
  const { x, z, heading } = world.spawn;
  return {
    seed,
    time: 0,
    players: [{ car: 0, look: 0, lookIdle: 0 }],
    cars: [createCar(x, z, heading)],
    props: world.props.map(createProp),
    // What happened in the last steps, for sound and effects. The drawing code reads it.
    events: Array.from({ length: EVENT_SLOTS }, () => ({ type: '', x: 0, y: 0, z: 0, power: 0, kind: '' })),
    eventCount: 0,
  };
}

export function emit(state, type, x, y, z, power, kind = '') {
  if (state.eventCount === EVENT_SLOTS) return;
  const e = state.events[state.eventCount++];
  e.type = type;
  e.x = x;
  e.y = y;
  e.z = z;
  e.power = power;
  e.kind = kind;
}
