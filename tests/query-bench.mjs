// Cost of asking the wave where the water is. Same code in Node and the browser.
import { field, KEYS } from './helpers.mjs';
for (const k of KEYS) { const f = field(k), w = f.wave(3), pts = []; for (let i = 0; i < 6000; i++) { const t = w.T + (i % 600) / 60, z = f.peelZ(w, t, 0.8); pts.push([f.crestX(w, z, t) + (i % 7) * 0.1 * f.L, z, t]); } for (let i = 0; i < 1500; i++) f.contact(pts[i][0], 1, pts[i][1], pts[i][2]);
  const d = []; for (const [x, z, t] of pts) { const a = performance.now(); f.contact(x, 1, z, t); d.push((performance.now() - a) * 1000); } d.sort((a, b) => a - b); console.log(`${k.padEnd(10)} contact() p50 ${d[3000].toFixed(1)} µs  p95 ${d[5700].toFixed(1)} µs`); }
