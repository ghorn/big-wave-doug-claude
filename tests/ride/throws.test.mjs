// He goes into a turn with his body (THROW in src/ride/rider.js): hips in, shoulders out, by how fast he leans over. Off unless the intent says so
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { rides } from './sunset.mjs';
const mid = v => v.sort((a, b) => a - b)[v.length >> 1], first = (o, n, s) => { for (let i = 0; i < Math.min(o.length, n.length); i++) if (s * (o[i].course - n[i].course) > 5) return i / 60; return 2; };
test('his way bends sooner after a thumb, up and down, and no more of them fall', async () => {
  const M = await rides({ level: 'expert', waves: 4 }), on = [], off = []; let more = 0; assert.ok(M.length >= 10);
  for (const m of M) for (const x of [0.5, -0.5]) { const go = throws => [m.ride('bite', x, 1.5, { throws }), m.ride('bite', null, 1.5, { throws })], [a, a0] = go(false), [b, b0] = go(true); off.push(first(a, a0, Math.sign(x))); on.push(first(b, b0, Math.sign(x))); more += (b.fell ? 1 : 0) - (a.fell ? 1 : 0); }
  const was = mid(off), now = mid(on); assert.ok(now <= was - 0.05, `${was} s without, ${now} s with it`); assert.ok(more <= 0.1 * on.length, `${more} more fell of ${on.length}`);
});
