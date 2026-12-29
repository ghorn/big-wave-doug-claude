// What a small child is told after a ride: only what is glad and true
import test from 'node:test'; import assert from 'node:assert/strict'; import { createHere } from '../../src/play/here.js';
const shop = () => { const o = {}; return { getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = v; } }; };
const play = (list, far) => { const h = createHere({ storage: shop() }); return list.map(s => { h.begin('surf/a'); return h.end(s, far); }); };
test('she never reads that a ride was short of another', () => { assert.deepEqual(play([19, 11, 16, 25], '35 m along the wave'), ['He rode 35 m along the wave.', 'He rode 35 m along the wave.', 'He rode 35 m along the wave.', '6 seconds longer than any here today.']); });
test('with nothing to tell she is told nothing', () => { assert.deepEqual(play([19, 11], ''), ['', '']); });
test('everybody else is told as before', () => { assert.deepEqual(play([19, 11]), ['', '8 seconds short of the best here today.']); });
