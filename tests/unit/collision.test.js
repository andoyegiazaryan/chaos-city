import test from 'node:test';
import assert from 'node:assert/strict';
import { CAR } from '../../src/config.js';
import { overlap } from '../../src/sim/car.js';
import { insideSolid } from '../../src/sim/collision.js';
import { random } from '../../src/sim/random.js';
import { newGame } from './helpers.js';

function checkPlace(g, text) {
  const { car, world } = g;
  assert.ok(Number.isFinite(car.x + car.y + car.z + car.heading), text);
  assert.ok(overlap(world, car) < 0.05, `${text}: in a wall at ${car.x}, ${car.z}`);
  assert.ok(Math.abs(car.x) <= world.limitX && Math.abs(car.z) <= world.limitZ, `${text}: outside`);
}

test('no angle and no speed gets the car through a wall', () => {
  const g = newGame();
  g.state.props.length = 0;
  const tower = g.world.blocks[0].buildings[5];
  const { x, z } = g.world.blocks[0];
  for (let angle = 0; angle < 360; angle += 5) {
    for (const speed of [3, 12, CAR.topSpeed]) {
      const heading = (angle * Math.PI) / 180;
      const from = 34;
      const sx = x + tower.x - Math.sin(heading) * from;
      const sz = z + tower.z - Math.cos(heading) * from;
      g.place(sx, sz, heading);
      if (overlap(g.world, g.car) > 0) continue;
      g.car.vx = Math.sin(heading) * speed;
      g.car.vz = Math.cos(heading) * speed;
      g.input.gas = true;
      g.run(2.5, () => checkPlace(g, `angle ${angle} speed ${speed}`));
    }
  }
});

for (const seed of [1, 2, 3, 4]) {
  test(`10 minutes of wild driving, run ${seed}`, () => {
    const g = newGame(seed);
    const dice = { seed: seed * 1000 };
    let still = 0;
    let longest = 0;
    let lastX = g.car.x;
    let lastZ = g.car.z;
    g.run(600, (i) => {
      if (i % 25 === 0) {
        g.input.steer = random(dice) < 0.35 ? 0 : random(dice) * 2 - 1;
        g.input.gas = random(dice) < 0.85;
        g.input.brake = random(dice) < 0.12;
      }
      checkPlace(g, `step ${i}`);
      still = Math.hypot(g.car.x - lastX, g.car.z - lastZ) > 1 ? 0 : still + 1;
      if (still === 0) { lastX = g.car.x; lastZ = g.car.z; }
      longest = Math.max(longest, still);
    });
    assert.ok(longest < 60 * 12, `the car stood still for ${longest / 60} s`);
  });
}

test('a car that is stuck goes back to a road after 3 seconds', () => {
  const g = newGame();
  g.state.props.length = 0;
  const { x, z, buildings } = g.world.blocks[0];
  const b = buildings[5];
  g.place(x + b.x, z + b.z + b.d / 2 + 2.3, Math.PI);
  g.input.gas = true;
  let rescued = 0;
  g.run(5, (i) => {
    for (let e = 0; e < g.state.eventCount; e++) if (g.state.events[e].type === 'rescue') rescued ||= i / 60;
  });
  assert.ok(rescued > 2.8 && rescued < 4, `${rescued} s`);
  assert.ok(g.world.roadsX.some((r) => Math.abs(r - g.car.x) < 10) || g.world.roadsZ.some((r) => Math.abs(r - g.car.z) < 10));
});

test('a wall hit at an angle keeps most of the speed', () => {
  const g = newGame();
  g.state.props.length = 0;
  g.place(g.world.limitX - 12, -60, 0.45);
  g.car.vx = Math.sin(0.45) * 25;
  g.car.vz = Math.cos(0.45) * 25;
  g.input.gas = true;
  g.run(1.5);
  assert.ok(g.car.speed > 18, `speed ${g.car.speed}`);
});

test('the start place, the roads and all objects are free', () => {
  const g = newGame();
  checkPlace(g, 'start');
  for (const rx of g.world.roadsX) for (let z = -g.world.halfZ + 10; z < g.world.halfZ - 10; z += 4) assert.ok(!insideSolid(g.world.grid, rx, z, 0.5));
  for (const rz of g.world.roadsZ) for (let x = -g.world.halfX + 10; x < g.world.halfX - 10; x += 4) assert.ok(!insideSolid(g.world.grid, x, rz, 0.5));
  for (const p of g.state.props) assert.ok(!insideSolid(g.world.grid, p.x, p.z, 0.2), `${p.type} at ${p.x}, ${p.z}`);
});
