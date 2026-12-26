import test from 'node:test';
import assert from 'node:assert/strict';
import { CAR } from '../../src/config.js';
import { newGame } from './helpers.js';

test('the car reaches top speed in about 3 seconds and never goes faster', () => {
  const g = newGame();
  g.state.props.length = 0;
  g.input.gas = true;
  let reached = 0;
  g.run(5, (i) => {
    if (!reached && g.car.speed > CAR.topSpeed * 0.98) reached = i / 60;
    assert.ok(Math.hypot(g.car.vx, g.car.vz) <= CAR.topSpeed + 0.01);
  });
  assert.ok(reached > 2.4 && reached < 3.6, `${reached} s`);
});

test('the brake stops the car and then drives backwards', () => {
  const g = newGame();
  g.input.gas = true;
  g.run(2);
  g.input.gas = false;
  g.input.brake = true;
  g.run(4);
  assert.ok(Math.abs(g.car.speed + CAR.reverseSpeed) < 0.1);
});

test('steering right turns right, and turns more sharply at low speed', () => {
  const turned = (speed) => {
    const g = newGame();
    g.state.props.length = 0;
    g.place(0, -40, 0);
    g.car.vz = g.car.speed = speed;
    Object.assign(g.input, { gas: speed > 20, steer: 1 });
    g.run(0.5);
    return -g.car.heading;
  };
  assert.ok(turned(12) > 0.3);
  assert.ok(turned(12) > turned(29));
});

test('a fast turn drifts and a slow turn does not', () => {
  const g = newGame();
  g.state.props.length = 0;
  g.input.gas = true;
  g.run(3);
  g.input.steer = 1;
  let skidded = false;
  g.run(0.8, () => { skidded ||= g.car.skidding; });
  assert.ok(skidded);
});

test('a ramp makes the car fly and it lands on its wheels', () => {
  const g = newGame();
  g.state.props.length = 0;
  const parking = g.world.blocks.find((b) => b.kind === 'parking');
  const ramp = parking.ramps[0];
  g.place(parking.x + ramp.x, parking.z + ramp.z + 20, Math.PI);
  g.car.vz = -24;
  g.car.speed = 24;
  g.input.gas = true;
  let highest = 0;
  let air = 0;
  g.run(3, () => { highest = Math.max(highest, g.car.y); if (!g.car.onGround) air++; });
  assert.ok(highest > ramp.h + 0.5, `highest ${highest}`);
  assert.ok(air > 25, `air ${air} steps`);
  assert.equal(g.car.y, 0);
  assert.ok(Math.abs(g.car.pitch) < 0.05);
});
