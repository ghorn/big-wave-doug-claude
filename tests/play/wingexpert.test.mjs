// The wing at Expert: the thumb is the lean he holds. Flat water, steady wind; the dials as they are there, the thumb through the real controls.
import test from 'node:test'; import assert from 'node:assert/strict';
import { ride } from '../ride/kit.mjs'; import { steady } from '../../src/ride/synthetic.js'; import { Controls } from '../../src/input/controls.js';
const D = 180 / Math.PI, FROM = -Math.PI / 2 /* the wind blows to +z */, clamp = (v, a = 1) => Math.max(-a, Math.min(a, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), mean = (L, a, b) => { const x = L.filter(l => l[0] >= a && l[0] < b); return x.reduce((s, l) => s + l[1], 0) / x.length; };
const STEP = 1 / 60, LEAD = 6; // s with full help, until he flies steadily
export function go(thumb, time) {
  const E = new Controls({ scheme: 'three', assist: 'expert', real: true }), H = new Controls({ scheme: 'three', assist: 'ride', real: true }), ends = [{ on: false, x: 0, y: 0 }, { on: true, x: 0, y: 1 } /* pulled in */], leans = [], way = [];
  const r = ride({ kind: 'wing', gear: 'easy', air: steady(0, 0, 8), time: LEAD + time, at: { heading: FROM + 1.9, speed: 7 }, intent: (t, k) => {
    const i = k.info, C = t < LEAD ? H : E, x = t < LEAD ? 0 : thumb(t - LEAD, k); ends[0].on = x !== null && t >= LEAD; ends[0].x = x ?? 0;
    C.step(STEP, ends, { kind: 'wing', heading: i.heading, speed: i.speed, stance: 1, tack: i.tack || 1, down: Math.PI / 2, water: i.water ?? i.speed, mode: i.mode, wave: null }, null); return C.intent; },
    watch: (k, t) => { if (t > LEAD) { leans.push([t - LEAD, k.bankRef * D]); way.push([t - LEAD, wrap(k.headingNow() - FROM) * D]); } } });
  return { r, leans, way, up: r.mode === 'stand', flies: r.info.height > 0.12 && r.info.speed > 5 };
}
test('half a thumb held is a lean that stays, and let go it is gone', () => {
  for (const s of [1, -1]) { const { leans, flies } = go(t => t < 1.6 ? 0.5 * s : null, 3), a = s * mean(leans, 0.9, 1.1), b = s * mean(leans, 1.4, 1.6), c = s * mean(leans, 2.8, 3); assert.ok(flies, 'he does not fly: this tells nothing'); assert.ok(a > 3, `side ${s}: ${a} deg`); assert.ok(Math.abs(b - a) < 1.5, `side ${s}: ${a} deg after 1 s, ${b} after 1.5`); assert.ok(Math.abs(c) < 1, `side ${s}: ${c} deg left 1.4 s after he let go`); }
});
test('more thumb is more lean, on both sides alike', () => {
  for (const s of [1, -1]) { let was = 0; for (const x of [0.3, 0.6, 1]) { const v = s * mean(go(() => s * x, 1.4).leans, 1.2, 1.4); assert.ok(v > was + 1.5, `side ${s}, thumb ${x}: ${v} deg after ${was}`); was = v; } }
});
test('a hand that sees .2 s late holds a course and goes round a gybe with it', () => {
  const hand = goal => { const seen = []; return (t, k) => { seen.push(k.headingNow()); const h = seen[Math.max(0, seen.length - 13)], g = seen[Math.max(0, seen.length - 22)], rate = wrap(h - g) / 0.15, off = ((h - FROM) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI); return clamp((0.6 * (goal(t) - off - 0.2 * rate) - 0.15 * rate) / 0.35); }; };
  const a = go(hand(() => 1.9), 12); assert.ok(a.up && a.flies, 'he fell: ' + a.r.info.reason); const off = Math.max(...a.way.filter(w => w[0] > 4).map(w => Math.abs(w[1] - 1.9 * D))); assert.ok(off < 12, `up to ${off} deg off his course`);
  const b = go(hand(t => Math.min(4, 1.9 + 0.55 * Math.max(0, t - 1))), 11); assert.ok(b.up && b.flies, 'he fell in the gybe: ' + b.r.info.reason); const end = b.way.slice(-60).map(w => (w[1] + 360) % 360); assert.ok(Math.min(...end) > 205 && Math.max(...end) < 245, `he came out at ${Math.min(...end)} to ${Math.max(...end)} deg, asked for 229`);
});
