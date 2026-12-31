// The ring after a ride (src/play/ring.js): nothing stands on anything else, on any screen, for either thumb
import test from 'node:test'; import assert from 'node:assert/strict'; import { ring, skip, CLEAR } from '../src/play/ring.js';
const SCREENS = [[320, 568], [360, 640], [375, 667], [375, 812], [390, 844], [430, 932], [568, 320], [640, 360], [667, 375], [812, 375], [844, 390], [932, 430], [768, 1024], [820, 1180], [1024, 1366], [1024, 768], [1180, 820], [1366, 1024], [1920, 1080]];
const meet = (a, b) => a && b && a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
test('after a ride nothing overlaps and nothing leaves the screen', () => {
  for (const [W, H] of SCREENS) for (const left of [false, true]) for (const words of [44, 90, 130]) for (const map of [true, false]) {
    const slab = Math.min(W, H) > 599, flat = W > H && H < 561, low = flat && H < 351, edge = { t: 12, r: 16, b: slab ? 36 : 14, l: 16 }, d = slab ? 144 : W < 360 ? 100 : 118;
    const column = slab ? { w: 240, h: 560 } : low ? { w: 163, h: 279 } : flat ? { w: 176, h: 335 } : W < 360 ? { w: 150, h: 340 } : { w: 178, h: 390 }; // as kit.css makes them
    const R = ring({ W, H, at: { x: left ? 16 + d / 2 : W - 16 - d / 2, y: H - 100, d }, edge, words, map, column, slam: { w: 300, h: 90, y: 100 } }), at = `${W}x${H} ${left ? 'left' : 'right'} words ${words} map ${map}`;
    for (const [n, a, b] of [['big column', R.big, R.column], ['big map', R.big, R.map], ['map column', R.map, R.column], ['words column', R.words, R.column], ['words map', R.words, R.map], ['title map', R.title, R.map]]) assert.ok(!meet(a, b), `${at}: ${n} ${JSON.stringify([a, b])}`);
    for (const k of ['big', 'column', 'map']) if (R[k]) assert.ok(R[k].x > -1 && R[k].y > -1 && R[k].x + R[k].w < W + 1 && R[k].y + R[k].h < H + 1, `${at}: ${k} outside ${JSON.stringify(R[k])}`);
    assert.equal(R.left, left);
    const q = skip({ W, H, at: { x: left ? 16 + d / 2 : W - 16 - d / 2, y: H - 100, d }, edge, words }); const gap = Math.max(R.big.y - q.y - q.h, q.y - R.big.y - R.big.h, R.big.x - q.x - q.w, q.x - R.big.x - R.big.w); /* below it, or beside it where there is no room below */ assert.ok(gap >= CLEAR - 0.5, `${at}: skip too near, ${gap.toFixed(1)} px`); assert.ok(q.x > -1 && q.y > -1 && q.x + q.w < W + 1 && q.y + q.h < H + 1, `${at}: skip outside ${JSON.stringify(q)}`); if (q.y > R.big.y + R.big.h && Math.min(q.x, W - q.x - q.w) > 40 /* or in the corner */) assert.ok(Math.abs(q.x + q.w / 2 - R.big.x - R.big.w / 2) < 8, `${at}: skip not under the button`);
  }
});
