import test from 'node:test'; import assert from 'node:assert/strict'; import { why } from '../../src/play/words.js';
test('a small child whom the wave leaves is told that she rode it, and nothing to do better', () => { assert.deepEqual(why('behind', { kept: true }), ['He rode it to the end', '']); assert.equal(why('behind')[0], 'The wave left him behind'); });
