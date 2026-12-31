// "He ran aground" is for shallow water: held under in deeper water he is only under.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Run } from '../../src/craft/run.js';
const at = (y, bottom, open = false) => Run.prototype.ashore.call({ craft: { at: [0, y, 0] }, field: { open, bottom: () => bottom } });
test('aground on the sand, not at the bottom of 1.5 m', () => { assert.ok(at(-0.1, -0.3)); assert.ok(at(0.5, 0.2)); assert.ok(!at(-1.3, -1.5)); assert.ok(!at(-0.6, -0.9)); assert.ok(!at(0.2, -0.4)); assert.ok(!at(-0.1, -0.3, true)); });
