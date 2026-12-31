// The torn water where the lip has just landed (src/ride/ocean.js): for the fallen man and the loose board only.
import test from 'node:test'; import assert from 'node:assert/strict'; import { oceanFor } from '../../src/ride/ocean.js';
const G = 9.81, C = 12;
// a flat sheet of white water, 5 m deep, standing still under a front that climbs through it: up 11 m/s
const flat = o => { const h = { y: 0, nx: 0.6, ny: 0.8, nz: 0, u: 0, v: 11, w: 0, turbulence: 6, tau: 1.1, td: 1, wave: 0, up: true, ...o }; return { C, s: { period: 16 }, wave: () => ({ tu: 1.3 }), bottom: () => -5, layers: () => [h], water: (x, y, z, t, w) => Object.assign(w, { air: false, depth: -y, u: h.u, v: h.v, w: h.w, turbulence: h.turbulence }), contact: () => ({ surface: h }) }; };
const ask = (o, free, y = -0.05) => { const w = oceanFor(flat(o), { turbulence: false }).water(0, y, 0, 0, { free }); return { u: w.u, v: w.v, air: w.air }; };
test('who rides meets the water of the field as it is', () => { const w = ask({}, false); assert.ok(Math.abs(w.v - 11) < 1e-9 && Math.abs(w.u) < 1e-9); });
test('the fallen meet water that goes with the front and is mostly air: it lifts far less', () => { const a = ask({}, false), b = ask({}, true); assert.ok(b.v < 0.8 * a.v && b.u > a.u + 3, JSON.stringify(b)); assert.ok(b.air > 0.45 && b.air <= 0.6 && b.air >= a.air, JSON.stringify(b)); assert.ok(Math.abs((b.u * 0.6 + b.v * 0.8) - (a.u * 0.6 + a.v * 0.8)) < 0.6, 'the front itself moves on as before'); });
test('the lip keeps all it brings, and so does water where nothing has landed', () => { for (const o of [{ u: 17, v: -9 }, { tau: 0.9 }, { turbulence: 0 }]) { const a = ask(o, false), b = ask(o, true); assert.ok(Math.abs(a.u - b.u) < 1e-9 && Math.abs(a.v - b.v) < 1e-9, JSON.stringify(o)); } });
test('it fades with the depth', () => { const a = ask({}, true), b = ask({}, true, -3); assert.ok(b.air < 0.3 * a.air && b.v > a.v); });
