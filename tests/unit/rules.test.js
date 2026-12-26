import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createClock } from '../../src/loop.js';

test('sim/ does not use render/, ui/ or Three.js', () => {
  for (const file of readdirSync('src/sim')) {
    for (const [, from] of readFileSync(`src/sim/${file}`, 'utf8').matchAll(/from '([^']+)'/g)) {
      assert.doesNotMatch(from, /render|\/ui|three|i18n/, file);
    }
  }
});

test('the clock runs 60 steps per second, at most 5 per frame, and drops the rest', () => {
  let steps = 0;
  const clock = createClock(() => steps++);
  for (let i = 0; i < 120; i++) clock.advance(1 / 120);
  assert.ok(Math.abs(steps - 60) <= 1);
  steps = 0;
  clock.reset();
  assert.equal(clock.advance(30), 0);
  assert.equal(steps, 5);
  clock.advance(0.001);
  assert.equal(steps, 5);
});
