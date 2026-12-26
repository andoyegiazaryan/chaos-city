import { LOOP } from './config.js';

/** Turns real time into fixed steps. Returns how far the drawing is between two steps, 0 to 1. */
export function createClock(step) {
  const length = 1 / LOOP.stepsPerSecond;
  let waiting = 0;
  return {
    advance(seconds) {
      waiting += Math.max(0, seconds);
      let steps = 0;
      while (waiting >= length && steps < LOOP.maxStepsPerFrame) {
        step();
        waiting -= length;
        steps++;
      }
      if (waiting >= length) waiting = 0;
      return waiting / length;
    },
    reset() { waiting = 0; },
  };
}
