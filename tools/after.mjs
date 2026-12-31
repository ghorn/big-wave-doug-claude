// The second half of a section, from the landing of the lip on: its shape drawn (tools/broken.mjs), the water's velocity that fits it (tools/flow.mjs), and what the light needs of it.
// Used by tools/bake.mjs, which has the first half from the tank, and by tools/redraw.mjs, which has it from the files in data/.
import { COLS, META, ROWS, ROW_V, ROW_T, LM, tauOf } from '../src/layout.js';
import { PROFILE } from './sections.mjs'; import { drawBroken } from './broken.mjs'; import { solveFlow } from './flow.mjs';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, f) => a + (b - a) * f;
export const SPLASH = { teahupoo: 0.6, pipeline: 0.55, mavericks: 0.9, nazare: 0.12, steamer: 0.08, jaws: 0.9, waimea: 0.8, wedge: 0.8, rincon: 0.35, sunset: 0.2 }; // assumed: height of the splash-up over the crest height; Waimea .8 of a higher crest: as high as at Jaws, in units of L
// What a section takes of its break: of a pair the first is for the everyday one, the second for the heavier.
export const profileOf = key => { const name = key.split('-')[0], heavy = key.endsWith('b') ? 1 : 0; return { ...Object.fromEntries(Object.entries(PROFILE[name]).map(([k, v]) => [k, Array.isArray(v) && v.length === 2 && k !== 'bore' ? v[heavy] : v])), splash: SPLASH[name] }; };
export function finish({ get, put, td, bed, xV, profile }) {
  // After the lip lands: drawn, see tools/broken.mjs. The water's velocity there comes from tools/flow.mjs.
  const Hc = get(ROW_T, META, 1), { ic, Tt } = drawBroken({ get, put, td, bed, xV, profile }), tauR = Array.from({ length: ROWS }, (_, r) => tauOf(r, td));
  const flow = solveFlow({ get, put, td, contact: ic, bed: { bed: [bed.xs - xV, bed.xe - xV], reef: bed.reef, deep: bed.deep } }); // water velocity that fits these shapes
  // Water thickness behind each point, and the interval of open sky in the section plane.
  const RAYS = 36;
  for (let r = 0; r < ROWS; r++) {
    const px = new Float64Array(COLS + 2), py = new Float64Array(COLS + 2); for (let i = 0; i < COLS; i++) { px[i + 1] = get(r, i, 0); py[i + 1] = get(r, i, 1); } px[0] = -60; px[COLS + 1] = 60;
    const cast = (ox, oy, dx, dy, skip, far) => { let best = far; for (let j = 0; j <= COLS; j++) { if (j === skip || j + 1 === skip) continue; const ax = px[j] - ox, ay = py[j] - oy, ex = px[j + 1] - px[j], ey = py[j + 1] - py[j], det = ex * dy - ey * dx; if (Math.abs(det) < 1e-12) continue; const t = (ex * ay - ey * ax) / det, u = (dx * ay - dy * ax) / det; if (t > 1e-4 && t < best && u >= 0 && u <= 1) best = t; } return best; };
    for (let i = 0; i < COLS; i++) {
      const k = i + 1; let gx = px[k + 1] - px[k - 1], gy = py[k + 1] - py[k - 1]; const l = Math.hypot(gx, gy) || 1; gx /= l; gy /= l; const nx = -gy, ny = gx;
      const curled = i > LM.crest - 14 && i < LM.toe; let th = 2; if (curled) th = Math.min(2, cast(px[k] - nx * 2e-3, py[k] - ny * 2e-3, -nx, -ny, k, 2));
      let lo = Math.PI, hi = 0, bestLen = -1, start = null; const ox = px[k] + nx * 3e-3, oy = py[k] + ny * 3e-3;
      for (let q = 0; q <= RAYS; q++) { const a = Math.PI * (q + 0.5) / RAYS, dx = Math.cos(a), dy = Math.sin(a), open = q < RAYS && dx * nx + dy * ny > 0 && cast(ox, oy, dx, dy, k, 50) >= 50; if (open) { if (start === null) start = q; } else if (start !== null) { if (q - start > bestLen) { bestLen = q - start; lo = Math.PI * start / RAYS; hi = Math.PI * q / RAYS; } start = null; } }
      if (bestLen < 0) lo = hi = Math.PI / 2;
      put(r, i, 5, th); put(r, i, 6, lo); put(r, i, 7, hi);
    }
    if (r > ROW_V && r <= ROW_T) { const cap = get(r, LM.tip - 10, 5) * 1.2; for (let i = LM.tip - 9; i < LM.tip + 9; i++) put(r, i, 5, Math.min(get(r, i, 5), cap)); } // at the rim the inward ray runs along the sheet; light only has to cross it
    for (const c of [5, 6, 7]) { const a = Array.from({ length: COLS }, (_, i) => get(r, i, c)); for (let i = 1; i < COLS - 1; i++) put(r, i, c, 0.25 * a[i - 1] + 0.5 * a[i] + 0.25 * a[i + 1]); }
    const shut = r > ROW_T ? ss(Tt * 1.1, Tt * 2.1, tauR[r] - td) : 0; // the shut tube is a line of points: it takes the light of the water on either side
    if (shut > 0) for (const c of [5, 6, 7]) { const i0 = LM.tip - 3, i1 = ic + 3, a = get(r, i0, c), b = get(r, i1, c); for (let i = i0 + 1; i < i1; i++) put(r, i, c, mix(get(r, i, c), mix(a, b, (i - i0) / (i1 - i0)), shut)); }
    put(r, META, 2, get(r, ic, 0)); put(r, META, 3, get(r, ic, 1)); put(r, META, 4, tauR[r]);
  }
  // While the tube shuts, thickness and open sky jump from one column to the next. Spread the jump over a few rows and columns, or it draws the mesh.
  for (let n = 0; n < 6; n++) for (const c of [5, 6, 7]) for (let r = ROW_T + 2; r < ROWS - 1; r++) for (let i = 1; i < COLS - 1; i++) { const k = 0.25 * ss(ROW_T + 1, ROW_T + 8, r); put(r, i, c, mix(get(r, i, c), 0.5 * (get(r, i - 1, c) + get(r, i + 1, c)), k)); put(r, i, c, mix(get(r, i, c), 0.5 * (get(r - 1, i, c) + get(r + 1, i, c)), k)); }
  return { flow, ic, Tt };
}
