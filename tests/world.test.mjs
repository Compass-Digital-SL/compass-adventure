import { test } from 'node:test';
import assert from 'node:assert/strict';
import { path, terrainHeight, FRAME_TARGETS, uNear } from '../src/world.js';

test('the camera line never goes under the ground', () => {
  let min = Infinity;
  for (let i = 0; i <= 600; i++) {
    const p = path.getPointAt(i / 600);
    min = Math.min(min, p.y - terrainHeight(p.x, p.z));
  }
  assert.ok(min > 1.5, `clearance ${min}`);
});

test('the five photo frames come in story order', () => {
  const us = FRAME_TARGETS.map(uNear);
  assert.equal(us.length, 5);
  for (let i = 1; i < us.length; i++) assert.ok(us[i] > us[i - 1], `frame ${i}`);
});
