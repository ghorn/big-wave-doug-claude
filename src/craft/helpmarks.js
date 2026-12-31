const AMBER = [1, 0.72, 0.2], GREEN = [0.45, 1, 0.8], LEAST = 0.08 /* m: shorter is no arrow */, FROM = 0.04, TO = 0.3; // of how: below the first it is not drawn, at the second it is as clear as it gets
export const clear = how => { const t = Math.min(1, Math.max(0, (how - FROM) / (TO - FROM))); return t * t * (3 - 2 * t); };
// How high a name of n letters stands at X, Y, so that none stands on another: one above the other, HIGH px apart. Less than that by a hair is far enough: over the top of the screen, where Y is below 0, rounding makes it so, and asked for the whole of it the page never came to an end
const HIGH = 17; export function free(put, X, Y, n) { for (let i = 0; i < put.length; i++) if (Math.abs(put[i][0] - X) < 4 * (n + put[i][2]) && Math.abs(put[i][1] - Y) < HIGH - 0.1) { Y = put[i][1] - HIGH; i = -1; } return Y; }
export function createHelpMarks(engine, stage) {
  const green = new Set(), tags = new Map(), at = new Map();
  return {
    show(list, p, X, Y, Z) {
      at.clear(); const b = engine.debug.batch('helps', { scale: 1, width: 0.05, min: 2, max: 6, through: 0.8, top: 2 }).reset(), out = (a, i) => a[0] * X[i] + a[1] * Y[i] + a[2] * Z[i];
      for (const h of list || []) { const a = clear(h.how), l = Math.hypot(...h.v); if (a < 0.02 || l < LEAST) continue; const o = [0, 1, 2].map(i => p[i] + out(h.at, i)), v = [0, 1, 2].map(i => out(h.v, i)); b.arrow(o[0], o[1], o[2], v[0], v[1], v[2], [...h.force ? GREEN : AMBER, a]); if (h.force) green.add(h.word); at.set(h.word, [o[0] + v[0], o[1] + v[1], o[2] + v[2], a]); }
    },
    names() {
      const V = engine.vp, w = stage.clientWidth, h = stage.clientHeight; for (const [k, e] of tags) if (!at.has(k)) e.hidden = true; const put = [];
      for (const [k, [x, y, z, a]] of at) { let e = tags.get(k); if (!e) { e = document.createElement('span'); e.className = green.has(k) ? 'help force' : 'help'; e.textContent = k; stage.append(e); tags.set(k, e); } const q = V[3] * x + V[7] * y + V[11] * z + V[15]; e.hidden = !(q > 0.1); if (e.hidden) continue; const sx = (V[0] * x + V[4] * y + V[8] * z + V[12]) / q, sy = (V[1] * x + V[5] * y + V[9] * z + V[13]) / q; const X = (sx + 1) / 2 * w; const Y = free(put, X, (1 - sy) / 2 * h, k.length); put.push([X, Y, k.length]); e.style.opacity = a.toFixed(2); e.style.transform = `translate(${X.toFixed(1)}px, ${Y.toFixed(1)}px) translate(-50%, -130%)`; }
    },
    hide() { at.clear(); engine.debug.clear('helps'); for (const e of tags.values()) e.hidden = true; } };
}
