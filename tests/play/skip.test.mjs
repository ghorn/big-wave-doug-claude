// The button of the first seconds after a fall: where the user drew it, below Next wave, and never on it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { skip, ring, CLEAR } from '../../src/play/ring.js';
const edge = { t: 14, r: 16, b: 14, l: 16 }, SIZES = [[1366, 1024, 1248, 710, 120], [1366, 992, 1248, 680, 120], [1180, 820, 1062, 574, 160], [820, 1180, 702, 850, 160], [390, 844, 265, 694, 125], [430, 932, 305, 782, 125], [320, 568, 218, 486, 110], [844, 390, 714, 281, 50], [568, 320, 438, 211, 50]];
test('the round button of a fall stands clear of Next wave, on the page, below it wherever there is room', () => {
  for (const [W, H, x, y, words] of SIZES) for (const left of [false, true]) {
    const at = { x: left ? W - x : x, y, d: 124 }, s = skip({ W, H, at, edge, words }), { big } = ring({ W, H, at, edge, words }), say = JSON.stringify([W, H, left, s, big]);
    assert.ok(s.w >= 64 && s.x >= 0 && s.y >= 0 && s.x + s.w <= W && s.y + s.h <= H, say);
    const apart = Math.max(s.x - big.x - big.w, big.x - s.x - s.w, s.y - big.y - big.h, big.y - s.y - s.h); assert.ok(apart >= CLEAR - 0.01, say);
    if (W < H || H > 599) assert.ok(s.y >= big.y + big.h, say); assert.equal(s.x + s.w / 2 < W / 2, left, say);
  }
});
