import test from 'node:test'; import assert from 'node:assert/strict';
const turned = async (place, gear, seed, shares, asks) => { // how much further than with no thumb he has turned after a second, degrees, towards the thumb
  const { Game } = await import('../../src/play/game.js'), { Controls } = await import('../../src/input/controls.js'), { curve } = await import('../../src/input/touch.js'), { field, airOf } = await import('./helpers.mjs'); const { needAtlas } = await import('../../src/atlas.js'), { atlas } = await import('../helpers.mjs'); const { readFileSync } = await import('node:fs'), { gunzipSync } = await import('node:zlib'); atlas.get = async f => { const b = gunzipSync(readFileSync(new URL('../../data/' + f, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }; await needAtlas(atlas, place);
  const f = field(place, { size: 1, seed }), out = []; let none = 0;
  for (const share of [0, ...shares]) { const G = new Game({ field: f, air: airOf(f) }); G.set({ kind: 'surf', side: f.def.dir, start: 'tow', gear, aid: 'expert' }); G.think(1e9); const P = G.ready(), X = new Controls({ scheme: 'one', real: true, assist: 'expert' }); G.start(); let u = 0;
    const input = { intent: X.intent, update: (dt, c) => { if (G.begun) u += dt; const on = u > 1.5 && share !== 0; return X.step(dt, [{ on, x: on ? curve(share) * P.dir : 0, y: 0 }, { on: false, x: 0, y: 0 }], { ...c, kind: 'surf', asks }, false); } };
    for (let k = 0; k < 900 && G.state === 'ride' && u < 2.5; k++) G.advance(1 / 60, input, 0); assert.ok(u >= 2.5); const h = G.ride.headingNow() * P.dir; if (share) out.push((h - none) * 57.3); else none = h; }
  return out;
};
// Ridden as a player rides: Expert, a law. Until 48.2 it rode with help and without a law, which no surfboard on a wave has had since 48
for (const asks of ['bite', 'curve']) test(`the first bit of the thumb is no switch: a small thumb corrects a little, a larger one more (${asks})`, async () => {
  for (const [place, gear] of [['waimea', 'semigun'], ['nazare', 'tow7']]) { const sum = [0, 0, 0, 0, 0]; for (const seed of [18000, 18001, 18002]) (await turned(place, gear, seed, [0.1, 0.15, 0.25, 0.35, 0.5], asks)).forEach((x, i) => { sum[i] += x / 3; });
    for (let i = 1; i < 5; i++) assert.ok(sum[i] > sum[i - 1], `${place}: ${sum}`); assert.ok(sum[0] > 0 && sum[1] < 0.35 * sum[4], `${place}: ${sum}`); }
});
