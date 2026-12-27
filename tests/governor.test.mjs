// The governor against a model of a phone: 60 Hz, one frame may wait in line, cost = (fixed + rest * pixels) * heat. Not a measurement of a real one.
import { test } from 'node:test'; import assert from 'node:assert'; const { Governor } = await import(process.env.GOV || '../src/governor.js');
const V = 1000 / 60;
// cost(dpr, seconds) in ms, hz: what the screen allows. Returns the gaps, the resolution at each frame, and the share of frames late in a span of seconds.
export function phone(cost, { hi = 2, secs = 60, hz = 60, hitch = 0 } = {}) {
  const g = new Governor(hi), tick = 1000 / hz, log = []; let now = 0, ready = 0, shown = 0, dpr = hi;
  for (let i = 0; now < secs * 1000; i++) { const c = cost(dpr, now / 1000) + (hitch && i % hitch === hitch - 1 ? 60 : 0); ready = Math.max(ready, now) + c; let next = now + tick; while (ready > next + tick * 0.999) next += tick; next = Math.round(next / tick) * tick; const gap = next - shown; shown = now = next; dpr = g.push(gap); log.push({ t: now / 1000, gap, dpr }); }
  const span = (a, b) => log.filter(l => l.t >= a && l.t < b); return { g, log, late: (a, b) => { const s = span(a, b); return s.filter(l => l.gap > tick * 1.5).length / s.length; }, dpr: (a, b) => { const s = span(a, b); return s.reduce((n, l) => n + l.dpr, 0) / s.length; }, changes: (a, b) => span(a, b).filter((l, i, s) => i && l.dpr !== s[i - 1].dpr).length };
}
const px = (ms, heat = () => 1) => (d, t) => ms * heat(t) * (0.33 + 0.67 * d * d / 4); // ms at full resolution
test('a phone with time to spare is left alone', () => { const r = phone(px(11)); assert.equal(r.dpr(0, 60), 2); assert.equal(r.late(0, 60), 0); });
test('a frame that costs 19 to 30 ms is brought back to 60 a second within five seconds', () => { for (const ms of [19, 21, 23, 25, 30]) { const r = phone(px(ms)); assert.ok(r.late(5, 60) < 0.05, `${ms} ms: ${r.late(5, 60)} late`); assert.ok(r.dpr(5, 60) > 0.6 * 2 * Math.sqrt(Math.max(0, (16 / ms - 0.33) / 0.67)), `${ms} ms: cut to ${r.dpr(5, 60)}`); } });
test('a phone that warms up slowly is followed, and followed back when it cools', () => { const heat = t => 1 + 0.9 * Math.max(0, Math.min(1, t < 120 ? (t - 20) / 60 : (180 - t) / 40)), r = phone(px(12.5, heat), { secs: 330 }); assert.ok(r.late(20, 170) < 0.08, `${r.late(20, 170)} late`); assert.ok(r.dpr(100, 115) < 1.75); assert.ok(r.dpr(270, 330) > 1.95, `${r.dpr(270, 330)}`); });
test('it settles instead of hunting', () => { for (const ms of [18, 20, 24, 28]) { const r = phone(px(ms), { secs: 240 }); assert.ok(r.changes(60, 240) <= 8, `${ms} ms: ${r.changes(60, 240)} changes in three minutes`); } });
test('a 30 Hz cap costs no sharpness for long', () => { const r = phone(px(10), { hz: 30, secs: 120 }); assert.ok(r.dpr(5, 120) > 1.95, `${r.dpr(5, 120)}`); });
test('one long frame every few seconds is not a reason to cut', () => { const r = phone(px(11), { hitch: 200 }); assert.equal(r.dpr(0, 60), 2); });
test('a cost that is not pixels is not paid for with sharpness', () => { const r = phone(() => 21, { secs: 120 }); assert.ok(r.dpr(5, 120) > 1.9, `${r.dpr(5, 120)}`); });
