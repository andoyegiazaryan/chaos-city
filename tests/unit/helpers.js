import { city } from '../../src/data/city.js';
import { buildWorld } from '../../src/sim/world.js';
import { createInput, createState } from '../../src/state.js';
import { step } from '../../src/sim/step.js';

export function newGame(seed) {
  const world = buildWorld(city);
  const state = createState(world, seed);
  const input = createInput();
  const car = state.cars[0];
  return {
    world, state, input, car,
    run(seconds, each) {
      for (let i = 0; i < Math.round(seconds * 60); i++) {
        state.eventCount = 0;
        step(state, world, [input]);
        each?.(i);
      }
    },
    place(x, z, heading = 0) {
      Object.assign(car, { x, z, heading, lastX: x, lastZ: z, lastHeading: heading, stuckX: x, stuckZ: z, y: 0, lastY: 0, vx: 0, vy: 0, vz: 0, speed: 0, side: 0, steer: 0, stuckTime: 0, onGround: true });
    },
  };
}
