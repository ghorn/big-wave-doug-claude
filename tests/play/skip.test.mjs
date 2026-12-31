// The button of the first seconds after a fall: in the lower corner on the side of the thumb, where it covers nothing of the scene, and never on Next wave.
import test from 'node:test'; import assert from 'node:assert/strict'; import { skip, ring, CLEAR } from '../../src/play/ring.js';
const edge = { t: 14, r: 16, b: 14, l: 16 }, SIZES = [[1366, 1024, 1248, 710, 120], [1366, 992, 1248, 680, 120], [1180, 820, 1062, 574, 160], [820, 1180, 702, 850, 160], [390, 844, 265, 694, 125], [430, 932, 305, 782, 125], [320, 568, 218, 486, 110], [844, 390, 714, 281, 50], [568, 320, 438, 211, 50]];
test('the round button of a fall stands clear of Next wave, on the page, in the corner wherever there is room', () => {
  for (const [W, H, x, y, words] of SIZES) for (const left of [false, true]) {
    const at = { x: left ? W - x : x, y, d: 124 }, s = skip({ W, H, at, edge, words }), { big } = ring({ W, H, at, edge, words }), say = JSON.stringify([W, H, left, s, big]);
    assert.ok(s.w >= 64 && s.x >= 0 && s.y >= 0 && s.x + s.w <= W && s.y + s.h <= H, say);
    const c = r => [r.x + r.w / 2, r.y + r.h / 2], [A, B] = [c(s), c(big)], apart = Math.hypot(A[0] - B[0], A[1] - B[1]) - (s.w + big.w) / 2; assert.ok(apart >= CLEAR - 0.01, say); // both are round
    if (W > H) assert.ok(Math.abs((left ? s.x : W - s.x - s.w) - 16) < 0.01, say); else assert.ok(s.y >= big.y + big.h, say); assert.equal(s.x + s.w / 2 < W / 2, left, say);
  }
});
