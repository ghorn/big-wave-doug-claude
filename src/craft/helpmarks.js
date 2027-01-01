const AMBER = [1, 0.72, 0.2], GREEN = [0.45, 1, 0.8], LEAST = 0.08 /* m: shorter is no arrow */, FROM = 0.04, TO = 0.3; // of how: below the first it is not drawn, at the second it is as clear as it gets
export const clear = how => { const t = Math.min(1, Math.max(0, (how - FROM) / (TO - FROM))); return t * t * (3 - 2 * t); };
// How high a name of n letters stands at X, Y, so that none stands on another: one above the other, HIGH px apart. Less than that by a hair is far enough: over the top of the screen, where Y is below 0, rounding makes it so, and asked for the whole of it the page never came to an end
const HIGH = 17; export function free(put, X, Y, n) { for (let i = 0; i < put.length; i++) if (Math.abs(put[i][0] - X) < 4 * (n + put[i][2]) && Math.abs(put[i][1] - Y) < HIGH - 0.1) { Y = put[i][1] - HIGH; i = -1; } return Y; }
function column(tips, x, h, left, low = 16, instrumentBottom = 0) {
  if (!tips.length) return;
  tips.sort((a, b) => a.y - b.y);
  // Pressure and reach can appear together during the knee transfer.
  // Fit the entire column between the instruments and the tops of the pads.
  const room = (h - instrumentBottom - 4) / tips.length;
  const gap = Math.min(h < 460 ? 20 : 23, (h - 36) / tips.length, Math.max(13, room));
  const edge = instrumentBottom ? Math.min(16, gap / 2 + 2) : 16;
  const range = (tips.length - 1) * gap;
  const mid = tips.reduce((v, t) => v + t.y, 0) / tips.length;
  const top = Math.min(h - edge - range, Math.max(low, instrumentBottom + edge, mid - range / 2));
  tips.forEach((tip, i) => {
    const { e } = tip, y = top + i * gap, dx = tip.x - x, dy = tip.y - y;
    e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(${left ? -100 : 0}%, -50%)`;
    e.style.lineHeight = instrumentBottom && gap < 17 ? Math.floor(gap) + 'px' : '';
    e.style.setProperty('--origin', left ? '100%' : '0%');
    e.style.setProperty('--angle', Math.atan2(dy, dx).toFixed(4) + 'rad');
    e.style.setProperty('--length', Math.max(0, Math.hypot(dx, dy) - 4).toFixed(1) + 'px');
  });
}
export function createHelpMarks(engine, stage) {
  const centre = [0, 0, 0];
  const green = new Set(), tags = new Map(), at = new Map();
  return {
    show(list, p, X, Y, Z) {
      centre[0] = p[0]; centre[1] = p[1]; centre[2] = p[2];
      at.clear(); const b = engine.debug.batch('helps', { scale: 1, width: 0.05, min: 2, max: 6, through: 0.8, top: 2 }).reset(), out = (a, i) => a[0] * X[i] + a[1] * Y[i] + a[2] * Z[i];
      for (const h of list || []) { const a = clear(h.how), l = Math.hypot(...h.v); if (a < 0.02 || l < LEAST) continue; const o = [0, 1, 2].map(i => p[i] + out(h.at, i)), v = [0, 1, 2].map(i => out(h.v, i)); b.arrow(o[0], o[1], o[2], v[0], v[1], v[2], [...h.force ? GREEN : AMBER, a]); if (h.force) green.add(h.word); at.set(h.word, [o[0] + v[0], o[1] + v[1], o[2] + v[2], a]); }
    },
    names(split = false) {
      const V = engine.vp, w = stage.clientWidth, h = stage.clientHeight;
      for (const [k, e] of tags) if (!at.has(k)) e.hidden = true;
      const put = [], actions = [], forces = [];
      for (const [k, [x, y, z, a]] of at) {
        let e = tags.get(k);
        if (!e) {
          e = document.createElement('span');
          e.className = green.has(k) ? 'help force' : 'help';
          e.textContent = k;
          stage.append(e);
          tags.set(k, e);
        }
        const q = V[3] * x + V[7] * y + V[11] * z + V[15];
        e.hidden = !(q > 0.1);
        if (e.hidden) continue;
        const sx = (V[0] * x + V[4] * y + V[8] * z + V[12]) / q, sy = (V[1] * x + V[5] * y + V[9] * z + V[13]) / q;
        const X = (sx + 1) / 2 * w, target = (1 - sy) / 2 * h;
        e.classList.toggle('leader', split);
        e.style.opacity = a.toFixed(2);
        if (split) {
          (green.has(k) ? forces : actions).push({ e, x: X, y: target });
        } else {
          e.style.lineHeight = '';
          const Y = free(put, X, target, k.length);
          put.push([X, Y, k.length]);
          e.style.transform = `translate(${X.toFixed(1)}px, ${Y.toFixed(1)}px) translate(-50%, -130%)`;
        }
      }
      if (split) {
        const [x, y, z] = centre, q = V[3] * x + V[7] * y + V[11] * z + V[15];
        const cx = (1 + (V[0] * x + V[4] * y + V[8] * z + V[12]) / Math.max(0.1, q)) * w / 2;
        const short = w < 740 && w > h;
        const gap = Math.min(96, h * (short ? 0.064 : 0.106), w * 0.15, Math.max(0, w / 2 - 116));
        const mid = Math.max(116 + gap, Math.min(w - 116 - gap, cx));
        // On an upright phone the two pads fill the bottom. Leave space
        // beside the toolbar on the steering hand, also when swapped.
        const portrait = w < 600 && h > w, body = stage.ownerDocument.body;
        const bottom = portrait ? h - (parseFloat(body.style.getPropertyValue('--pads')) || 0) : h;
        const west = portrait && body.classList.contains('padleft');
        const x0 = portrait && west ? Math.max(177, mid - gap) : mid - gap;
        const x1 = portrait && !west ? Math.min(w - 161, mid + gap) : mid + gap;
        const instruments = portrait ? stage.ownerDocument.getElementById('west') : null;
        column(actions, x0, bottom, true, short ? 175 : 16, instruments?.getBoundingClientRect().bottom ?? 0);
        column(forces, x1, bottom, false, short ? 175 : 16);
      }
    },
    hide() { at.clear(); engine.debug.clear('helps'); for (const e of tags.values()) e.hidden = true; } };
}
