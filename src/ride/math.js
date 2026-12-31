// Small vector and matrix helpers for the vehicles. Vectors are [x, y, z]; quaternions [x, y, z, w] turn body axes into world axes.
export const G = 9.81, RHO = 1000, AIR = 1.225, DEG = Math.PI / 180;
// A choice between two sides that needs no clock and no switch: q rests at +1 or at -1, goes back there from a small push, and is carried over to the other by one of more than .385 that lasts. push: + toward +1; quick: s
export const sides = (q, push, h, quick) => clamp(q + (q - q ** 3 + push) * h / quick, -1, 1);
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, f) => a + (b - a) * f;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.sqrt(dot(a, a));
export const cross = (a, b, o) => { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2]; o[2] = a[0] * b[1] - a[1] * b[0]; o[0] = x; o[1] = y; return o; };
export const set = (o, x, y, z) => { o[0] = x; o[1] = y; o[2] = z; return o; };
export const copy = (o, a) => { o[0] = a[0]; o[1] = a[1]; o[2] = a[2]; return o; };
export const add = (o, a, k) => { o[0] += a[0] * k; o[1] += a[1] * k; o[2] += a[2] * k; return o; }; // o += k a
export const unit = (o, a) => { const l = len(a) || 1; return set(o, a[0] / l, a[1] / l, a[2] / l); };
// Rotation matrix of a quaternion, row by row: world = R body.
export function matrix(q, R) {
  const x = q[0], y = q[1], z = q[2], w = q[3];
  R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w);
  R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w);
  R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y); return R;
}
export const toWorld = (R, a, o) => set(o, R[0] * a[0] + R[1] * a[1] + R[2] * a[2], R[3] * a[0] + R[4] * a[1] + R[5] * a[2], R[6] * a[0] + R[7] * a[1] + R[8] * a[2]);
export const toBody = (R, a, o) => set(o, R[0] * a[0] + R[3] * a[1] + R[6] * a[2], R[1] * a[0] + R[4] * a[1] + R[7] * a[2], R[2] * a[0] + R[5] * a[1] + R[8] * a[2]);
// Turn q by the body-axis angle a (exact for a constant rate).
export function turn(q, a) {
  const l = len(a), h = l / 2, s = l > 1e-9 ? Math.sin(h) / l : 0.5, c = Math.cos(h), x = a[0] * s, y = a[1] * s, z = a[2] * s, [X, Y, Z, W] = q;
  q[0] = W * x + X * c + Y * z - Z * y; q[1] = W * y - X * z + Y * c + Z * x; q[2] = W * z + X * y - Y * x + Z * c; q[3] = W * c - X * x - Y * y - Z * z;
  const n = 1 / Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]); q[0] *= n; q[1] *= n; q[2] *= n; q[3] *= n; return q;
}
// Attitude from heading (0 = +x, positive to the right, toward +z), pitch (nose up) and roll (right side down), radians.
export function attitude(heading, pitch, roll, q = [0, 0, 0, 1]) { q[0] = q[1] = q[2] = 0; q[3] = 1; turn(q, [0, -heading, 0]); turn(q, [0, 0, pitch]); turn(q, [roll, 0, 0]); return q; }
export function slerp(a, b, f, o) { const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1; let n = 0; for (let i = 0; i < 4; i++) { o[i] = mix(a[i], d * b[i], f); n += o[i] * o[i]; } n = 1 / Math.sqrt(n); for (let i = 0; i < 4; i++) o[i] *= n; return o; }
// Symmetric positive n x n systems, stored full. factor() overwrites A with its Cholesky factor.
export function factor(A, n) {
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i * n + j]; for (let k = 0; k < j; k++) s -= A[i * n + k] * A[j * n + k]; A[i * n + j] = i === j ? Math.sqrt(s) : s / A[j * n + j]; }
  return A;
}
export function solve(A, n, b) {
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= A[i * n + k] * b[k]; b[i] = s / A[i * n + i]; }
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < n; k++) s -= A[k * n + i] * b[k]; b[i] = s / A[i * n + i]; } return b;
}
// General small system by elimination with pivoting: returns x of A x = b (arrays of rows are copied).
export function gauss(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; const d = M[c][c] || 1e-12; for (let r = c + 1; r < n; r++) { const f = M[r][c] / d; if (f) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; } }
  const x = new Array(n).fill(0); for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / (M[r][r] || 1e-12); } return x;
}
