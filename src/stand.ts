// What stands before the sun: where rider, board, wing or ski keep the sun from the water, no ripple there mirrors it. Their shadow (src/play/marks.js) is laid over the finished water and can only dim what is there; a spark of the sun would shine through it.
// Each thing is an ellipsoid. Seen along the sun it is an ellipse, so two rows are enough: they turn a place on the water into a point that lies inside the unit circle where the thing hides the sun. Two dot products a thing, and only for the pixels that have a spark: his limbs are the same capsules his shadow is made of.
export const STANDS = 16, NONE = new Float32Array(STANDS * 8).fill(0).map((v, i) => i % 4 === 3 ? 9 : 0);
// uStandAll: a round shadow that holds all of theirs, two rows like the others. Water outside it, nearly all there is, asks one question and not sixteen.
export const STAND_GLSL = `uniform vec4 uStand[${STANDS * 2}],uStandAll[2];float sunny(vec3 p){vec4 q=vec4(p,1);vec2 all=vec2(dot(uStandAll[0],q),dot(uStandAll[1],q));if(dot(all,all)>1.)return 1.;float s=1.;for(int i=0;i<${STANDS * 2};i+=2){vec2 e=vec2(dot(uStand[i],q),dot(uStand[i+1],q));s*=smoothstep(.85,1.15,length(e));}return s;}`;
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: number[]) => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
// at: its middle; axes: three unit vectors at right angles; half: half its size along each. Written to out from 8 i on
export function stand(out: Float32Array, i: number, sun: number[], at: number[], axes: number[][], half: number[]) {
  const s = unit(axes.map((a, k) => dot(a, sun) / half[k])), u = unit(cross(s, Math.abs(s[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(s, u); // where the thing is a ball: the way to the sun, and two at right angles to it
  [u, v].forEach((w, j) => { const r = [0, 1, 2].map(c => axes.reduce((n, a, k) => n + a[c] / half[k] * w[k], 0)); out.set([...r, -dot(r, at)], 8 * i + 4 * j); }); return out;
}
// Something long from a to b, r thick at its middle, as three axes and halves
export function pole(a: number[], b: number[], r: number): [at: number[], axes: number[][], half: number[]] { const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d) || 1e-3, x = d.map(v => v / l), y = unit(cross(x, Math.abs(x[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); return [a.map((v, i) => (v + b[i]) / 2), [x, y, cross(x, y)], [Math.max(r, l / 2), r, r]]; }
// The two rows of the round shadow round all of `rows` (as stand() writes them). Each thing's ellipse, out to where its shadow ends (1.15 in sunny(), and a little more for the chip's rounding), lies in a disc about its own middle.
export function shadeOf(rows: Float32Array, sun: number[], out = new Float32Array(8)) {
  const s = unit(sun), a = unit(cross(s, Math.abs(s[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), b = cross(s, a), discs = []; let x = 0, y = 0, r = 0;
  for (let i = 0; i < rows.length; i += 8) { const p = rows.subarray(i, i + 3), q = rows.subarray(i + 4, i + 7), A = dot(p, a), B = dot(p, b), C = dot(q, a), D = dot(q, b), det = A * D - B * C; if (!(Math.abs(det) > 1e-12)) continue; /* a free place */ const u = -rows[i + 3], v = -rows[i + 7], n = A * A + B * B + C * C + D * D; discs.push([(D * u - B * v) / det, (A * v - C * u) / det, 1.2 / Math.sqrt(2 * det * det / (n + Math.sqrt(Math.max(0, n * n - 4 * det * det))))]); }
  if (!discs.length) { out.fill(0); out[3] = 9; return out; } for (const [u, v] of discs) { x += u / discs.length; y += v / discs.length; } for (const [u, v, d] of discs) r = Math.max(r, Math.hypot(u - x, v - y) + d);
  out.set([a[0] / r, a[1] / r, a[2] / r, -x / r, b[0] / r, b[1] / r, b[2] / r, -y / r]); return out;
}
