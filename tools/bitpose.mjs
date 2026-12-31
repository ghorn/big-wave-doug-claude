// For a change to how riders look that must not change how they move: every rider goes through the same poses in two trees, and every bone of every step is compared to the last bit. No browser.
//   node tools/bitpose.mjs <old tree> <new tree>     exit code 1 if any bone differs. With tools/bitride.mjs beside it: that one is for the ride, this one for the body on it
import { resolve } from 'node:path'; import { existsSync } from 'node:fs';
const roots = process.argv.slice(2, 4).map(p => resolve(p)), rnd = s => () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, NAMES = ['doug', 'laird', 'ryan', 'ella', 'fabriel', 'thomas', 'savannah', 'brent', 'eleanor'];
if (roots.length < 2) { console.error('two trees, please'); process.exit(2); }
async function go(root) {
  const { Figure, MOODS, BONES, matrices, qaxis, qmul } = await import(root + '/src/play/body.js'), { RIG } = await import(root + '/src/play/doug.js'), out = {};
  for (const name of NAMES) { if (!existsSync(`${root}/src/play/${name}.js`)) continue; const R = await import(`${root}/src/play/${name}.js`), way = R.way || null;
    for (const stance of [1, -1]) for (const mode of ['stand', 'tow', 'prone', 'kneel', 'swim', 'fallen', 'lounge', 'crouch']) {
      const f = Object.create(Figure.prototype); Object.assign(f, { gl: null, rig: way ? { ...(way.small || RIG), way } : RIG, moods: { ...MOODS, ...R.moods }, stance, eye: [0.06, 1.67, 0.03], m: new Float32Array(BONES.length * 12), mood: { ...MOODS.calm }, last: null, wet: 0, falls: { size: 1 } });
      let h = 0, n = 0, bad = 0; const b = new Float64Array(1), u = new Uint32Array(b.buffer), put = v => { b[0] = v; h = Math.imul(h ^ u[0], 16777619) + u[1] | 0; n++; if (v !== v) bad++; }, r = rnd(11), low = { prone: 0.13, kneel: 0.42, lounge: 0.16, swim: 0.6 }[mode] ?? 0.72, M = ['calm', 'effort', 'joy', 'panic'], S = [null, 'tube', 'trim', 'cheer', 'back']; let p = {};
      for (let i = 0; i < 600; i++) { const t = i / 60; if (i % 30 === 0) p = { lean: r() - 0.5, up: r() * 0.2, crouch: r(), effort: r(), mood: M[Math.floor(r() * 4)], look: r() * 2 - 1, style: S[Math.floor(r() * 5)], holds: r() > 0.7, wind: [r() * 20 - 10, r() * 3, r() * 20 - 10] };
        const q = qmul(qaxis([1, 0, 0], p.lean * Math.sin(t * 2)), qaxis([0, 1, 0], 0.3 * Math.sin(t))), at = [2 * t, low + p.up, 0.1 * Math.sin(t)], real = mode === 'crouch' ? 'stand' : mode, feet = ['stand', 'tow', 'crouch'].includes(mode) ? [[at[0] + 0.32, 0, 0], [at[0] - 0.34, 0, 0]] : null;
        const s = f.pose({ mode: real, q, hips: at, t, feet, crouch: mode === 'crouch' ? 1 : p.crouch, effort: p.effort, mood: p.mood, look: p.look, style: p.style, wind: p.wind, hands: mode === 'tow' || p.holds && real === 'stand' ? [[at[0] + 0.5, 1.1, -0.06], [at[0] + 0.5, 1.1, 0.06]] : null });
        for (const v of matrices(f.rig, s, f.m)) put(v); for (const k in f.mood) put(f.mood[k]); for (const v of f.wind) put(v); }
      out[[name, stance > 0 ? 'left' : 'right', mode].join(' ')] = bad ? 'NaN ' + bad : h + ' ' + n; } }
  return out;
}
const [a, b] = [await go(roots[0]), await go(roots[1])]; let same = 0, wrong = 0; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { if (a[k] === b[k] && !/^NaN/.test(a[k])) same++; else { wrong++; console.log('DIFFERENT', k, a[k], b[k]); } }
console.log(same, 'of', same + wrong, 'the same to the last bit'); process.exit(wrong || !same ? 1 : 0);
