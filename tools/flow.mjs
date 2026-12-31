// Water velocity for the baked rows. For water that does not spin, cannot be compressed and cannot cross the bed, the motion of the
// surface fixes the flow everywhere below it. So every row is solved: normal velocity in, tangential velocity and bed velocity out.
// tools/bake.mjs calls solveFlow() on whatever shapes it made. Units and axes are the section's: L, sqrt(gL), x from the crest at the vertical moment.
import { COLS, META, WIDTH, ROWS, ROW_V, ROW_T, LM, tauOf, T_POST } from '../src/layout.js';
import { NBED, BEDX, bedAt, tangent, extraRound } from '../src/flow.js';
import { pickKernel } from './bem.mjs';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, f) => a + (b - a) * f;
// Whitewater, from measurements (docs/FLOW.md): surface water in the roller moves at about 1.1 times the bore; sqrt(k) is a small part of sqrt(g depth).
const ROLL = 1.1, CATCH = 1.2, MIX = 0.05, AHEAD = 0.35, TURB = 0.15, FAST = 4; // no water in a breaking wave goes faster than FAST sqrt(gL)
const NW = 5, GAP = 0.03, HOLE = 0.05, SHEET = 0.015, JOIN = 0.02, NEAR = 2.5e-3, CALM = 5, FLAT = 0.012; // wall nodes; width of the join where the landed lip meets the face; radius of the smallest cavity that is still solved as a hole; thinnest sheet of water kept over it; thinnest wedge of air kept between the landed lip and the splash in front of it; columns closer than this share a node; rows averaged in time after landing; roof this close to the floor lies on it

// Interior Neumann problem by Cauchy-integral boundary elements, as in bem.mjs but for several closed loops with the water on the left of each.
// loops: arrays of { x, y, psi } (psi may start anywhere on each loop), the outer one first. Gives phi at every node, cavities last. The imaginary part of the integral equation holds phi alone.
// phi is known up to a constant, so one node is pinned and its equation dropped. It must be on the outer loop: with a cavity node dropped the matrix stays singular.
export function neumann([outer, ...holes], K) {
  const loops = [...holes, outer], P = loops.flat(), N = P.length, n = N - 1, { M, rhs } = K, nx = [], pv = []; let o = 0; for (const l of loops) { l.forEach((_, i) => { nx.push(o + (i + 1) % l.length); pv.push(o + (i + l.length - 1) % l.length); }); o += l.length; }
  const X = Float64Array.from(P, p => p.x), Y = Float64Array.from(P, p => p.y), S = Float64Array.from(P, p => p.psi), A = new Float64Array(N), B = new Float64Array(N), ex = new Float64Array(N), ey = new Float64Array(N);
  for (let j = 0; j < N; j++) { const a = X[nx[j]] - X[j], b = Y[nx[j]] - Y[j], d = 1 / (a * a + b * b); ex[j] = a * d; ey[j] = b * d; }
  for (let k = 0; k < n; k++) { A.fill(0); B.fill(0); const xk = X[k], yk = Y[k];
    for (let j = 0; j < N; j++) { const q = nx[j]; if (j === k || q === k) continue; const ax = X[j] - xk, ay = Y[j] - yk, cx = X[q] - xk, cy = Y[q] - yk, lr = 0.5 * Math.log((cx * cx + cy * cy) / (ax * ax + ay * ay)), li = Math.atan2(ax * cy - ay * cx, ax * cx + ay * cy);
      const qr = -(ax * ex[j] + ay * ey[j]), qi = -(ay * ex[j] - ax * ey[j]), r = qr * lr - qi * li, i = qr * li + qi * lr; A[q] += r; B[q] += i; A[j] += lr - r; B[j] += li - i; }
    const ax = X[pv[k]] - xk, ay = Y[pv[k]] - yk, cx = X[nx[k]] - xk, cy = Y[nx[k]] - yk; let al = Math.atan2(cx * ay - cy * ax, cx * ax + cy * ay); if (al <= 0) al += 2 * Math.PI;
    A[k] += 0.5 * Math.log((cx * cx + cy * cy) / (ax * ax + ay * ay)); B[k] -= al; let b = 0; for (let j = 0; j < N; j++) b -= A[j] * S[j]; for (let j = 0; j < n; j++) M[k * n + j] = B[j]; rhs[k] = b; }
  K.lu(n); const phi = new Float64Array(N); const h = N - outer.length; for (let i = 0; i < n; i++) phi[(i + N - h) % N] = rhs[i]; return phi;
}
// Derivative along a run of nodes: five-point polynomial in arclength. Returns { tx, ty, fs }.
function along(x, y, f, i, n) {
  const a = clamp(i - 2, 0, n - 5), s = [0]; for (let k = 1; k < 5; k++) s.push(s[k - 1] + Math.hypot(x[a + k] - x[a + k - 1], y[a + k] - y[a + k - 1])); const c = i - a, w = [];
  for (let p = 0; p < 5; p++) { let v = 0; for (let q = 0; q < 5; q++) if (q !== p) { let m = 1 / (s[p] - s[q]); for (let r = 0; r < 5; r++) if (r !== p && r !== q) m *= (s[c] - s[r]) / (s[p] - s[r]); v += m; } w.push(v); }
  let tx = 0, ty = 0, fs = 0; for (let k = 0; k < 5; k++) { tx += w[k] * x[a + k]; ty += w[k] * y[a + k]; fs += w[k] * f[a + k]; } const l = Math.hypot(tx, ty) || 1; return { tx: tx / l, ty: ty / l, fs: fs / l };
}
// How far a point is inside a polygon; negative outside. middle: the point furthest inside.
function within(P, X, Y) {
  let m = 1e9, inside = false; for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length], ex = q[0] - p[0], ey = q[1] - p[1], f = clamp(((X - p[0]) * ex + (Y - p[1]) * ey) / (ex * ex + ey * ey || 1), 0, 1); m = Math.min(m, Math.hypot(X - p[0] - f * ex, Y - p[1] - f * ey)); if (p[1] > Y !== q[1] > Y && X < p[0] + ex * (Y - p[1]) / ey) inside = !inside; } return inside ? m : -m;
}
function middle(P) {
  let a = 1e9, b = -1e9, c = 1e9, d = -1e9, best = [0, 0, 0]; for (const [x, y] of P) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); }
  for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) { const X = a + (b - a) * i / 16, Y = c + (d - c) * j / 16, m = within(P, X, Y); if (m > best[2]) best = [X, Y, m]; }
  return best;
}
// One instant. x, y: surface nodes, back to front, u, v: any velocity with the right normal part. from..to: the columns that ring an air cavity, if closed.
// Any change of volume is drawn from the sea behind the wave: ahead of a breaking wave nothing has heard of it yet.
export function solveRow({ x, y, u, v, bed, bx, xc, K, ring = null, gamma = 0 }) {
  const n = x.length, keep = [], hole = []; let ex = 0, ey = 0;
  // A column on, or running back over, the outline so far adds nothing: around the vertical moment the baker packs dozens into one spot.
  const dist = (L, i, m) => { let d = 1e9, at = 0, g = 0; for (let k = Math.max(0, m); k < L.length; k++) { const p = L[k], q = L[Math.min(L.length - 1, k + 1)], a = x[q] - x[p], b = y[q] - y[p], f = clamp(((x[i] - x[p]) * a + (y[i] - y[p]) * b) / (a * a + b * b || 1), 0, 1), e = Math.hypot(x[i] - x[p] - f * a, y[i] - y[p] - f * b); if (e < d) { d = e; at = k; g = f; } } return [d, at, g]; }, fresh = (L, i) => dist(L, i, L.length - 60)[0] > NEAR;
  // Drawn shapes may cross themselves by a little where the lip lands. A lip column under the face is left out: that water has already joined.
  const face0 = ring ? ring[1] : LM.cave + 2, sunk = i => { if (i < LM.crest || i > LM.cave) return false; for (let j = face0; j < n - 1; j++) if (x[j] <= x[i] && x[j + 1] > x[i]) return y[i] < mix(y[j], y[j + 1], (x[i] - x[j]) / (x[j + 1] - x[j])) + (ring ? JOIN * ss(0.1, 0.03, Math.hypot(x[i] - x[ring[0]], y[i] - y[ring[0]])) : 0) + 2e-3; return false; };
  for (let i = 0; i < n; i++) { if (ring && i > ring[0] && i <= ring[1] || sunk(i) && !(ring && i === ring[0])) continue; if (fresh(keep, i)) keep.push(i); }
  let zx = 0, zy = 0;
  // A thick lip lands with a blunt end that lies flat on the face. That stretch has no air under it, so the cavity starts where roof and floor part.
  const flat = new Set(); if (ring) { let kv = ring[0]; for (let i = ring[0]; i < ring[1]; i++) if (x[i] < x[kv]) kv = i; const over = i => { for (let j = kv; j < ring[1]; j++) if (x[j] <= x[i] && x[j + 1] > x[i]) return y[i] - mix(y[j], y[j + 1], (x[i] - x[j]) / (x[j + 1] - x[j])); return 0; }; let i = ring[0] + 1; while (i < kv && over(i) < FLAT) flat.add(i++); if (flat.size) for (let j = kv; j < ring[1]; j++) if (x[j] > x[i - 1]) flat.add(j); }
  if (ring) { const top = [[x[0], -9], ...keep.map(i => [x[i], y[i]]), [x[n - 1], -9]]; [ex, ey] = [x[ring[0]], y[ring[0]]]; for (let i = ring[0] + 1; i < ring[1]; i++) { if (!flat.has(i) && Math.hypot(x[i] - ex, y[i] - ey) > GAP && within(top, x[i], y[i]) > SHEET && fresh(hole, i)) hole.push(i); } const d = hole.length > 7 ? middle(hole.map(i => [x[i], y[i]])) : [0, 0, 0]; if (d[2] > HOLE) [zx, zy] = d; else hole.length = 0; }
  const flux = (i, j) => 0.5 * ((u[i] + u[j]) * (y[j] - y[i]) - (v[i] + v[j]) * (x[j] - x[i])), run = L => { const p = [0]; for (let k = 1; k < L.length; k++) p.push(p[k - 1] + flux(L[k - 1], L[k])); return p; };
  let src = 0; const ph = run(hole); if (hole.length) { src = ph[hole.length - 1] + flux(hole[hole.length - 1], hole[0]); } else gamma = 0;
  const po = run(keep), Q = po[keep.length - 1], W = X => ss(xc - 1.5, x[0], X), total = Q + src; // src: outflow from the cavity, negative while it closes
  const sPsi = po.map((p, k) => p - Q + total * W(x[keep[k]]));
  // stream function on the outer loop, zero at the front, bed and walls; the closing flux enters behind the crest
  const outer = [], add = (X, Y, psi, i = -1, b = -1) => outer.push({ x: X, y: Y, psi, i, b }), x0 = x[0], x1 = x[n - 1], nb = bx.length;
  for (let k = 0; k < nb; k++) add(bx[k], bed(bx[k]), 0, -1, k); for (let k = 1; k < NW; k++) add(x1, bed(x1) * (1 - k / NW), 0); for (let k = keep.length - 1; k >= 0; k--) add(x[keep[k]], y[keep[k]], sPsi[k], keep[k]); for (let k = 1; k < NW; k++) add(x0, bed(x0) * k / NW, src);
  // take the source and the circulation about the cavity out of the problem; what is left is single valued
  const inner = hole.map((i, k) => ({ x: x[i], y: y[i], psi: ph[k], i, b: -1 })).reverse(), known = L => { let a = 0; for (let k = 0; k < L.length; k++) { const p = L[k], q = L[Math.max(0, k - 1)], ax = q.x - zx, ay = q.y - zy, cx = p.x - zx, cy = p.y - zy; a += (src * Math.atan2(ax * cy - ay * cx, ax * cx + ay * cy) - gamma * 0.5 * Math.log((cx * cx + cy * cy) / (ax * ax + ay * ay))) / (2 * Math.PI); p.psi -= a; } };
  const loops = [outer]; if (hole.length) { known(outer); known(inner); loops.push(inner); }
  const phi = neumann(loops, K), U = Float64Array.from(u), V = Float64Array.from(v), bu = new Float64Array(nb), extra = (X, Y) => { if (!hole.length) return [0, 0]; const a = X - zx, b = Y - zy, d = 2 * Math.PI * (a * a + b * b); return [(src * a - gamma * b) / d, (src * b + gamma * a) / d]; };
  const oS = nb + NW - 1, m = keep.length, sx = keep.map(i => x[i]), sy = keep.map(i => y[i]), sf = keep.map((_, k) => phi[oS + m - 1 - k]);
  const set = (i, d, wq) => { const [a, b] = extra(x[i], y[i]), un = -u[i] * d.ty + v[i] * d.tx + wq, ut = d.fs + a * d.tx + b * d.ty; U[i] = ut * d.tx - un * d.ty; V[i] = ut * d.ty + un * d.tx; };
  for (let k = 0; k < m; k++) { const d = along(sx, sy, sf, k, m), a = keep[Math.max(0, k - 1)], b = keep[Math.min(m - 1, k + 1)], l = Math.hypot(x[b] - x[a], y[b] - y[a]); set(keep[k], d, -total * (W(x[b]) - W(x[a])) / l); }
  if (hole.length) { const h = hole.length, wrap = (a, k) => a[(k + h) % h], q = hole.map((_, k) => phi[outer.length + h - 1 - k]); for (let k = 0; k < h; k++) { const I = [-2, -1, 0, 1, 2].map(o => k + o); set(hole[k], along(I.map(j => x[wrap(hole, j)]), I.map(j => y[wrap(hole, j)]), I.map(j => wrap(q, j)), 2, 5), 0); } }
  const bX = [...bx], bY = bX.map(bed), bf = bX.map((_, k) => phi[k]); for (let k = 0; k < nb; k++) { const d = along(bX, bY, bf, k, nb), [a, b] = extra(bX[k], bY[k]); bu[k] = (d.fs + a * d.tx + b * d.ty) * d.tx; }
  // nodes left out of the solve take the value of their neighbours that were in it
  const done = new Uint8Array(n); for (const i of keep) done[i] = 1; for (const i of hole) done[i] = 1; if (ring && !hole.length) { for (let i = ring[0] + 1; i <= ring[1]; i++) { U[i] = U[ring[0]]; V[i] = V[ring[0]]; done[i] = 1; } } else if (ring) { U[ring[1]] = U[ring[0]]; V[ring[1]] = V[ring[0]]; done[ring[1]] = 1; }
  for (let i = 0; i < n; i++) if (!done[i]) { const L = ring && i > ring[0] && i < ring[1] ? hole : keep, [, k, f] = dist(L, i, 0), a = L[k], b = L[Math.min(L.length - 1, k + 1)]; U[i] = mix(U[a], U[b], f); V[i] = mix(V[a], V[b], f); }
  return { u: U, v: V, bu, Q: total, src, hole: hole.length };
}

// Water on the surface, carried from one row to the next: it slides along the line under gravity alone, as before the landing, is drawn little by little to the speed the whitewater has there (want, at rate pull),
// and mixes with its neighbours where the lip has stirred it (nu). Across the line it moves as the line does (un). So a body on it is never jerked, however the shape was drawn.
function slide(x0, y0, x1, y1, W, dt, T, un, want, pull, nu, ic) {
  const n = x0.length, m = Math.max(1, Math.ceil(dt / 0.02)), d = dt / m, s = new Float64Array(n), X = new Float64Array(n), Y = new Float64Array(n), U = new Float64Array(n), V = new Float64Array(n);
  for (let q = 1; q <= m; q++) {
    const g = (q - 0.5) / m; for (let i = 0; i < n; i++) { X[i] = mix(x0[i], x1[i], g); Y[i] = mix(y0[i], y1[i], g); s[i] = i ? s[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]) : 0; }
    for (let i = 0; i < n; i++) { const [tx, ty] = T[i], rel = W.u[i] * tx + W.v[i] * ty - ((x1[i] - x0[i]) * tx + (y1[i] - y0[i]) * ty) / dt, S = clamp(s[i] - rel * d, 0, s[n - 1]); let k = Math.min(i, n - 2); while (k > 0 && s[k] > S) k--; while (k < n - 2 && s[k + 1] < S) k++; const f = s[k + 1] > s[k] ? clamp((S - s[k]) / (s[k + 1] - s[k]), 0, 1) : 0;
      let ut = mix(W.u[k], W.u[k + 1], f) * tx + (mix(W.v[k], W.v[k + 1], f) - d) * ty; ut += (want[i] - ut) * (1 - Math.exp(-pull[i] * d)); U[i] = ut * tx - un[i] * ty; V[i] = ut * ty + un[i] * tx; }
    const chain = L => { const N = L.length, c = new Float64Array(N), a = new Float64Array(N), b = new Float64Array(N), h = k => Math.max(4e-3, Math.hypot(X[L[k + 1]] - X[L[k]], Y[L[k + 1]] - Y[L[k]])); for (let k = 0; k < N; k++) { const l = k ? h(k - 1) : 1, r = k < N - 1 ? h(k) : 1, w = 2 * nu[L[k]] * d / (l + r), p = k ? w / l : 0, q = k < N - 1 ? w / r : 0, e = 1 + p + q - p * (k ? c[k - 1] : 0); c[k] = q / e; a[k] = (U[L[k]] + p * (k ? a[k - 1] : 0)) / e; b[k] = (V[L[k]] + p * (k ? b[k - 1] : 0)) / e; } for (let k = N - 2; k >= 0; k--) { a[k] += c[k] * a[k + 1]; b[k] += c[k] * b[k + 1]; } L.forEach((i, k) => { U[i] = a[k]; V[i] = b[k]; }); }, all = Array.from({ length: n }, (_, i) => i);
    chain(all.filter(i => i <= LM.tip || i >= ic)); chain(all.slice(LM.tip, ic + 1)); // over the top of the tube, then round it
    for (let i = 0; i < n; i++) { const [tx, ty] = T[i], ut = U[i] * tx + V[i] * ty; W.u[i] = ut * tx - un[i] * ty; W.v[i] = ut * ty + un[i] * tx; }
  }
}
// All rows of one section.
export function solveFlow({ get, put, td, contact: ic, bed: B }) {
  const K = pickKernel({ note() {} })(COLS + NBED + 2 * NW, COLS, NBED + NW), reef = B.reef, bed = X => bedAt(B, X), tau = Array.from({ length: ROWS }, (_, r) => tauOf(r, td)), bu = new Float32Array(ROWS * NBED), info = { Q: [] };
  const X = r => Float64Array.from({ length: COLS }, (_, i) => get(r, i, 0) + get(r, META, 0)), Y = r => Float64Array.from({ length: COLS }, (_, i) => get(r, i, 1)), xs = [], ys = []; for (let r = 0; r < ROWS; r++) { xs.push(X(r)); ys.push(Y(r)); }
  const rate = (a, r, i, lo, hi) => { const m = clamp(r, lo + 1, hi - 1), t0 = tau[m - 1], t1 = tau[m], t2 = tau[m + 1], t = tau[r]; return a[m - 1][i] * (2 * t - t1 - t2) / ((t0 - t1) * (t0 - t2)) + a[m][i] * (2 * t - t0 - t2) / ((t1 - t0) * (t1 - t2)) + a[m + 1][i] * (2 * t - t0 - t1) / ((t2 - t0) * (t2 - t1)); };
  const size = r => { let l = 0; for (let i = LM.tip; i < ic; i++) l += Math.hypot(xs[r][i + 1] - xs[r][i], ys[r][i + 1] - ys[r][i]); return l; }, n = (ROWS - ROW_T) * COLS, ex = new Float32Array(n), ey = new Float32Array(n), turb = new Float32Array(n), carrier = []; let gamma0 = 0, size0 = 1, land;
  const room = r => { let a = 0; for (let i = LM.tip, j = ic; i <= ic; j = i++) a += 0.5 * (xs[r][j] * ys[r][i] - xs[r][i] * ys[r][j]); return Math.abs(a); }, room0 = room(ROW_T); // air in the tube
  // The circulation around the closed tube falls with the square of its girth, as if the air pocket kept turning at one rate: bubbles and turbulence eat the rest. (assumed)
  for (let r = 0; r < ROWS; r++) {
    const post = r > ROW_T, x = xs[r], y = ys[r], u = new Float64Array(COLS), v = new Float64Array(COLS), xc = get(r, META, 0), p = tau[r] - td, a = post ? Math.max(ROW_T, r - 1) : 0, b = Math.min(ROWS - 1, r + 1), c = post ? (get(b, META, 0) - get(a, META, 0)) / (tau[b] - tau[a]) : 0;
    for (let i = 0; i < COLS; i++) if (post) u[i] = c; else { u[i] = get(r, i, 2); v[i] = get(r, i, 3); }
    const bx = Float64Array.from(BEDX, q => clamp(xc + q, x[0], x[COLS - 1])); bx[0] = x[0]; bx[NBED - 1] = x[COLS - 1];
    const s = solveRow({ x, y, u, v, bed, bx, xc, K, ring: post ? [LM.tip, ic] : null, gamma: gamma0 * (size(r) / size0) ** 2 }), end = X => ss(0, 1, X - x[0]); // still water beyond the drawn piece
    for (let i = 0; i < COLS; i++) { const k = end(x[i]); s.u[i] *= k; s.v[i] *= k; } for (let i = 0; i < NBED; i++) s.bu[i] *= end(bx[i]); info.Q.push(s.Q);
    // Before landing the solve gives the same as the tank to 1-3%, and it also makes good what the baker changes at the shoreward end, where the trough is levelled. At the landing the closed tube has no solve: there the tank's own values stand.
    if (!post) for (let i = 0; i < COLS; i++) { const k = ss(td - 0.3, td - 0.1, tau[r]); s.u[i] = mix(s.u[i], u[i] * end(x[i]), k); s.v[i] = mix(s.v[i], v[i] * end(x[i]), k); }
    if (r === ROW_T) { for (let i = LM.tip; i < ic; i++) gamma0 += 0.5 * ((s.u[i] + s.u[i + 1]) * (x[i + 1] - x[i]) + (s.v[i] + s.v[i + 1]) * (y[i + 1] - y[i])); size0 = size(r); land = s; info.gamma = gamma0; }
    if (!post) { for (let i = 0; i < COLS; i++) { put(r, i, 2, s.u[i]); put(r, i, 3, s.v[i]); } bu.set(s.bu, r * NBED); } carrier.push({ ...s, xc, p, c });
  }
  // After landing: the carrier flow turns from the last computed one into that of a shape rolling on at bore speed c. What the drawn surface does beyond that
  // (splash, collapse, decay) and the roller, which runs along the surface at ROLL c, live in a layer on top.
  // Which columns ring the closing tube changes from row to row, so the carrier is first averaged over a few rows; the layer then makes good the motion of the surface.
  const W = { u: Float64Array.from(land.u), v: Float64Array.from(land.v) };
  const calm = (key, r, i) => { let a = 0, w = 0; for (let q = Math.max(ROW_T, r - CALM); q <= Math.min(ROWS - 1, r + CALM); q++) { const g = 1 - Math.abs(q - r) / (CALM + 1); a += g * carrier[q][key][i]; w += g; } return a / w; };
  for (let r = ROW_T + 1; r < ROWS; r++) {
    const x = xs[r], { xc, p, c } = carrier[r], k = ss(0, 0.6, p), at = (rr, i, ch) => ch ? ys[rr][i] : xs[rr][i], H = get(r, META, 1), alive = clamp(2.5 * H / get(ROW_T, META, 1), 0, 1), shut = clamp(1 - room(r) / room0, 0, 1); for (let i = 0; i < NBED; i++) bu[r * NBED + i] = mix(land.bu[i], calm('bu', r, i), k);
    const T = new Array(COLS), want = new Float64Array(COLS), pull = new Float64Array(COLS), cu = new Float64Array(COLS), cv = new Float64Array(COLS), nu = new Float64Array(COLS), un = new Float64Array(COLS);
    for (let i = 0; i < COLS; i++) {
      cu[i] = mix(land.u[i], calm('u', r, i), k); cv[i] = mix(land.v[i], calm('v', r, i), k); const [tx, ty] = T[i] = tangent(at, r, i), near = ss(LM.crest - 12, LM.crest, i) * (i > ic ? 1 - ss(0, AHEAD, x[i] - x[ic]) : 1), white = near * ss(0, 0.5, p); un[i] = -rate(xs, r, i, ROW_T, ROWS - 1) * ty + rate(ys, r, i, ROW_T, ROWS - 1) * tx;
      want[i] = cu[i] * tx + cv[i] * ty; want[i] += Math.max(0, ROLL * c * tx - want[i]) * near * alive * (i > LM.tip && i <= ic ? shut : 1); pull[i] = 0.25 + CATCH * white; nu[i] = MIX * ss(LM.crest - 12, LM.tip, i) * (i > ic ? 1 - ss(0, 2 * AHEAD, x[i] - x[ic]) : 1) * ss(-0.1, 0.2, p);
    }
    slide(xs[r - 1], ys[r - 1], x, ys[r], W, tau[r] - tau[r - 1], T, un, want, pull, nu, ic);
    { const k = ss(0, 0.3, p); for (const a of [W.u, W.v]) a[LM.tip] = mix(a[LM.tip], 0.5 * (a[LM.tip - 2] + a[ic]), k); } // the lip's end lies in the foot
    if (shut > 0.85) for (let i = LM.tip + 1; i < ic; i++) { const f = (i - LM.tip) / (ic - LM.tip), g = ss(0.85, 0.98, shut), [tx, ty] = T[i], ut = mix(W.u[i] * tx + W.v[i] * ty, mix(W.u[LM.tip], W.u[ic], f) * tx + mix(W.v[LM.tip], W.v[ic], f) * ty, g); W.u[i] = ut * tx - un[i] * ty; W.v[i] = ut * ty + un[i] * tx; }
    if (shut > 0.85) { let fold = LM.tip + 1; for (let i = fold; i < ic; i++) if (x[i] < x[fold]) fold = i; const g = ss(0.96, 0.995, shut); for (let i = fold - 6; i <= fold + 6; i++) if (i > LM.tip && i < ic) { const k = g * (1 - ss(2, 6, Math.abs(i - fold))), f = (i - LM.tip) / (ic - LM.tip); W.u[i] = mix(W.u[i], mix(W.u[LM.tip], W.u[ic], f), k); W.v[i] = mix(W.v[i], mix(W.v[LM.tip], W.v[ic], f), k); } } // the shut tube is a line in the water and moves with it
    for (let i = 0; i < COLS; i++) { const j = (r - ROW_T) * COLS + i;
      ex[j] = extraRound(W.u[i] - cu[i]); ey[j] = extraRound(W.v[i] - cv[i]); put(r, i, 2, cu[i] + ex[j]); put(r, i, 3, cv[i] + ey[j]);
      turb[j] = TURB * Math.sqrt(reef + H) * alive * ss(0, 0.4, p) * (i > ic ? 1 - ss(ic, ic + 20, i) : Math.exp(-Math.max(0, xc - x[i]) / 1.5)) * (i > LM.tip && i < ic ? mix(0.3, 1, shut) : 1);
    }
  }
  // A shape that touches the bed, or whose sheets cross by more than a little, has no sensible flow. Say so here rather than let a board find it.
  const wrong = []; for (let r = 0; r < ROWS; r++) { let v = 0, d = 9; for (let i = 0; i < COLS; i++) { v = Math.max(v, Math.hypot(get(r, i, 2), get(r, i, 3))); d = Math.min(d, ys[r][i] - bed(xs[r][i])); } for (let i = 0; i < NBED; i++) v = Math.max(v, Math.abs(bu[r * NBED + i])); if (!(v < FAST) || d < SHEET) wrong.push([r, v, d]); }
  if (wrong.length) { const v = Math.max(...wrong.map(w => w[1])), d = Math.min(...wrong.map(w => w[2])); console.warn(`WATER VELOCITY IS WRONG in ${wrong.length} rows (${wrong[0][0]} to ${wrong.at(-1)[0]}) of the section on reef ${reef}, contact column ${ic}: up to ${v.toFixed(1)} sqrt(gL), least depth ${d.toFixed(3)} L. The drawn shape touches the bed or crosses itself; change SECTIONS or PROFILE in tools/sections.mjs.`); }
  return { bu, ex, ey, turb, info };
}
