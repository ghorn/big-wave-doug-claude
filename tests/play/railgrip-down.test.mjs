// The edge a rail is given, thumb back down from high on the face. A file of its own, so that its minute and a half runs beside the others: the rest is in railgrip.test.mjs
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { rides } from '../ride/sunset.mjs';
test('thumb back down from high on the face: whom only the thumb threw, he mostly stays up, and he comes down', async () => {
  const M = (await rides({ level: 'expert', waves: 24 })).filter(m => m.high > 0.5 && !m.ride('bite', null, 2).fell); assert.ok(M.length >= 20, `${M.length} moments`); // so many waves that one ride more or less does not decide: over 48 waves 4 of 10 fall, in 10 waves it was once 7 of 13; who falls with the thumb at rest as well is not lost by the thumb
  const go = waits => [-0.45, -0.65].flatMap(x => M.map(m => m.ride('bite', x, 2, { waits }))), fell = R => R.filter(o => o.fell).length, was = go(false), now = go(true);
  assert.ok(fell(was) >= 0.8 * was.length, `without it ${fell(was)} of ${was.length} fell`); assert.ok(fell(now) <= 0.5 * now.length, `with it ${fell(now)} of ${now.length} fell`);
  const down = now.filter((o, i) => !o.fell && M[i % M.length].course - o.at(-1).course > 10).length; assert.ok(down >= 0.6 * now.filter(o => !o.fell).length, `${down} came round`);
});
