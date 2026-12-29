// What stands before the sun: where rider, board, wing or ski keep the sun from the water, no ripple there mirrors it. Their shadow (src/play/marks.js) is laid over the finished water and can only dim what is there; a spark of the sun would shine through it.
// Each thing is an ellipsoid. Seen along the sun it is an ellipse, so two rows are enough: they turn a place on the water into a point that lies inside the unit circle where the thing hides the sun. Two dot products a thing, and only for the pixels that have a spark: his limbs are the same capsules his shadow is made of.
export const STANDS = 16, NONE = new Float32Array(STANDS * 8).fill(0).map((v, i) => i % 4 === 3 ? 9 : 0);
export const STAND_GLSL = `uniform vec4 uStand[${STANDS * 2}];float sunny(vec3 p){vec4 q=vec4(p,1);float s=1.;for(int i=0;i<${STANDS * 2};i+=2){vec2 e=vec2(dot(uStand[i],q),dot(uStand[i+1],q));s*=smoothstep(.85,1.15,length(e));}return s;}`;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
// at: its middle; axes: three unit vectors at right angles; half: half its size along each. Written to out from 8 i on
export function stand(out, i, sun, at, axes, half) {
  const s = unit(axes.map((a, k) => dot(a, sun) / half[k])), u = unit(cross(s, Math.abs(s[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(s, u); // where the thing is a ball: the way to the sun, and two at right angles to it
  [u, v].forEach((w, j) => { const r = [0, 1, 2].map(c => axes.reduce((n, a, k) => n + a[c] / half[k] * w[k], 0)); out.set([...r, -dot(r, at)], 8 * i + 4 * j); }); return out;
}
// Something long from a to b, r thick at its middle, as three axes and halves
export function pole(a, b, r) { const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d) || 1e-3, x = d.map(v => v / l), y = unit(cross(x, Math.abs(x[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); return [a.map((v, i) => (v + b[i]) / 2), [x, y, cross(x, y)], [Math.max(r, l / 2), r, r]]; }
