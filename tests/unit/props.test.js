import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';

test('a hit object flies away and returns after 60 seconds when nobody looks', () => {
  const g = newGame();
  const parking = g.world.blocks.find((b) => b.kind === 'parking');
  g.state.props = g.state.props.filter((p) => p.type === 'cone' && p.x === parking.x).slice(0, 1);
  const cone = g.state.props[0];
  g.place(cone.x - 8, cone.z, Math.PI / 2);
  g.car.vx = 20;
  g.run(0.6);
  assert.equal(cone.mode, 1);
  assert.ok(cone.x > cone.homeX + 1);

  // Looking at the place: it must not return.
  g.place(cone.homeX - 30, cone.homeZ, Math.PI / 2);
  g.run(70);
  assert.equal(cone.mode, 2);

  // Looking away.
  g.place(cone.homeX - 30, cone.homeZ, -Math.PI / 2);
  cone.x = cone.homeX + 5;
  g.run(1);
  assert.equal(cone.mode, 0);
  assert.equal(cone.x, cone.homeX);
});

test('no box floats after the box below it is gone', () => {
  const g = newGame();
  const parking = g.world.blocks.find((b) => b.kind === 'parking');
  g.place(parking.x + 24, parking.z - 8, 0);
  g.car.vz = 25;
  g.input.gas = true;
  g.run(6);
  const boxes = g.state.props.filter((p) => p.type === 'box' && Math.hypot(p.homeX - parking.x - 24, p.homeZ - parking.z - 2) < 4 && p.homeY > 1);
  assert.ok(boxes.length > 3);
  const low = g.state.props.filter((p) => p.type === 'box' && p.homeY < 1 && p.mode === 0);
  for (const b of boxes.filter((p) => p.mode === 0)) {
    assert.ok(low.some((l) => Math.hypot(l.x - b.x, l.z - b.z) < 1.5), 'a box floats');
  }
});

test('hitting objects costs little speed', () => {
  const g = newGame();
  const market = g.world.blocks.find((b) => b.kind === 'market');
  g.place(market.x - 7.5, market.z - 40, 0);
  g.car.vz = 25;
  g.input.gas = true;
  g.run(2.5);
  assert.ok(g.state.props.filter((p) => p.type === 'stand' && p.mode).length >= 3);
  assert.ok(g.car.speed > 18);
});
