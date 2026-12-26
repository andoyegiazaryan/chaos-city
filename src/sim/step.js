import { LOOK, LOOP } from '../config.js';
import { stepCar } from './car.js';
import { stepProps } from './props.js';

const dt = 1 / LOOP.stepsPerSecond;

/** One fixed step of the whole game. inputs[i] belongs to state.players[i]. */
export function step(state, world, inputs) {
  state.time += dt;
  for (let i = 0; i < state.players.length; i++) {
    const player = state.players[i];
    const input = inputs[i];
    stepCar(state, world, state.cars[player.car], input, dt);
    if (input.looking) {
      player.look = input.look;
      player.lookIdle = 0;
    } else {
      player.lookIdle += dt;
      if (player.lookIdle > LOOK.returnAfter) player.look -= player.look * Math.min(1, LOOK.returnSpeed * dt);
    }
  }
  stepProps(state, world, dt);
}
