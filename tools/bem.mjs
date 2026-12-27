// Fully nonlinear 2D potential-flow wave tank (mixed Eulerian-Lagrangian).
// Cauchy-integral boundary elements after Vinje & Brevig (1981): beta = phi + i psi is
// analytic, linear on straight elements. Free surface carries phi (Bernoulli), walls carry psi = 0.
// Units: offshore depth h = 1, g = 1. Wave travels toward +x. y = 0 is still water.
import { wasmKernel } from '../rust/host.mjs';
// The inner loop, nearly all of a solve's time. A kernel is (N, ns, oS) => its arrays X Y phi psi rhs A B M and influence(), lu(n), solve().
// This one is the readable reference. rust/ computes the same several times faster; tests/solver.test.mjs compares them.
export function jsKernel(N, ns, oS) {
  const X = new Float64Array(N), Y = new Float64Array(N);
  const M = new Float64Array(N * N), rhs = new Float64Array(N), phi = new Float64Array(N), psi = new Float64Array(N);
  const A = new Float64Array(N * N), B = new Float64Array(N * N);
  const elR = new Float64Array(N), elI = new Float64Array(N);
  function influence() {
    for (let k = 0; k < N; k++) {
      const xk = X[k], yk = Y[k], km = (k + N - 1) % N, kp = (k + 1) % N, row = k * N;
      for (let j = 0; j < N; j++) {               // log over element j -> j+1
        const jp = j + 1 === N ? 0 : j + 1;
        if (j === k || jp === k) { elR[j] = 0; elI[j] = 0; continue; }
        const ax = X[j] - xk, ay = Y[j] - yk, cx = X[jp] - xk, cy = Y[jp] - yk;
        elR[j] = 0.5 * Math.log((cx * cx + cy * cy) / (ax * ax + ay * ay));
        elI[j] = Math.atan2(ax * cy - ay * cx, ax * cx + ay * cy);
      }
      for (let j = 0; j < N; j++) {
        if (j === k) continue;
        const jm = j === 0 ? N - 1 : j - 1, jp = j + 1 === N ? 0 : j + 1;
        // (zk - z_{j-1})/(z_j - z_{j-1}) * ln_{j-1,j} + (zk - z_{j+1})/(z_j - z_{j+1}) * ln_{j,j+1}
        let dx = X[j] - X[jm], dy = Y[j] - Y[jm], d = 1 / (dx * dx + dy * dy);
        let px = xk - X[jm], py = yk - Y[jm];
        let qr = (px * dx + py * dy) * d, qi = (py * dx - px * dy) * d;
        let r = qr * elR[jm] - qi * elI[jm], i = qr * elI[jm] + qi * elR[jm];
        dx = X[j] - X[jp]; dy = Y[j] - Y[jp]; d = 1 / (dx * dx + dy * dy);
        px = xk - X[jp]; py = yk - Y[jp];
        qr = (px * dx + py * dy) * d; qi = (py * dx - px * dy) * d;
        r += qr * elR[j] - qi * elI[j]; i += qr * elI[j] + qi * elR[j];
        A[row + j] = r; B[row + j] = i;
      }
      const ax = X[km] - xk, ay = Y[km] - yk, cx = X[kp] - xk, cy = Y[kp] - yk;
      let al = Math.atan2(cx * ay - cy * ax, cx * ax + cy * ay); if (al <= 0) al += 2 * Math.PI;
      A[row + k] = 0.5 * Math.log((cx * cx + cy * cy) / (ax * ax + ay * ay)); B[row + k] = -al;
    }
  }
  function lu(n) {
    for (let c = 0; c < n; c++) {
      let p = c, m = Math.abs(M[c * n + c]);
      for (let r = c + 1; r < n; r++) { const a = Math.abs(M[r * n + c]); if (a > m) { m = a; p = r; } }
      if (p !== c) { for (let j = c; j < n; j++) { const t = M[c * n + j]; M[c * n + j] = M[p * n + j]; M[p * n + j] = t; } const t = rhs[c]; rhs[c] = rhs[p]; rhs[p] = t; }
      const inv = 1 / M[c * n + c], rc = c * n;
      for (let r = c + 1; r < n; r++) {
        const f = M[r * n + c] * inv; if (f === 0) continue; const rr = r * n;
        for (let j = c + 1; j < n; j++) M[rr + j] -= f * M[rc + j];
        rhs[r] -= f * rhs[c];
      }
    }
    for (let r = n - 1; r >= 0; r--) { let s = rhs[r]; for (let j = r + 1; j < n; j++) s -= M[r * n + j] * rhs[j]; rhs[r] = s / M[r * n + r]; }
  }
  const isS = k => k >= oS && k < oS + ns, corner = k => k === oS || k === oS + ns - 1;
  const idx = []; for (let k = 0; k < N; k++) if (!corner(k)) idx.push(k);
  function assemble() {                           // phi known on surface -> psi there, phi on walls
    const n = idx.length;
    for (let r = 0; r < n; r++) {
      const k = idx[r], surf = isS(k), row = k * N; let b = 0;
      for (let j = 0; j < N; j++) if (isS(j)) b -= (surf ? A[row + j] : B[row + j]) * phi[j];
      for (let c = 0; c < n; c++) { const j = idx[c], s = isS(j); M[r * n + c] = surf ? (s ? -B[row + j] : A[row + j]) : (s ? A[row + j] : B[row + j]); }
      rhs[r] = b;
    }
    return n;
  }
  function solve() {
    influence(); const n = assemble();
    lu(n); for (let r = 0; r < n; r++) { const k = idx[r]; if (isS(k)) psi[k] = rhs[r]; else phi[k] = rhs[r]; }
  }
  return { X, Y, phi, psi, rhs, A, B, M, influence, assemble, lu, solve };
}
jsKernel.label = 'js';
// WASM unless JS=1 or it cannot be used, and then it says so.
export function pickKernel({ js = process.env.JS === '1', load = wasmKernel, note = console.error } = {}) {
  let why = 'JS=1'; if (!js) try { return load(); } catch (e) { why = e.message; }
  note(`solver: JavaScript inner loop, several times slower than rust/bem.wasm (${why})`); return jsKernel;
}
export function solveTank(cfg, log = () => {}, kernel = pickKernel()) {
  const {
    slope = 0.1, reef = 0.3, H = 0.45, trough = 0, troughAt = 2.6, L0 = 10, runout = 7,
    low = 0, lowBack = 2, lowFront = 6, lowEdge = 1, // the wave rides through water drawn down by low, from lowBack behind the crest to lowFront ahead of it; its edges are lowEdge wide
    ns = 200, nb = 84, tMax = 40, x0 = 5.6, hStep = 0, before = 0, // before: time also solved backwards from the starting wave (without friction the same equations run both ways)
  } = cfg;
  const xs = L0, xe = L0 + (1 - reef) / slope, xEnd = xe + runout;
  const bed = x => x < xs ? -1 : x > xe ? -reef : (() => {
    const f = (x - xs) / (xe - xs); return -1 + (1 - reef) * (f + hStep * Math.sin(2 * Math.PI * f) / (2 * Math.PI) * -1);
  })();
  // Contour, counter-clockwise: bottom L->R, right wall, surface R->L, left wall.
  const bx = [], by = [];
  for (let i = 0; i <= nb; i++) { const x = xEnd * i / nb; bx.push(x); by.push(bed(x)); }
  const nw = 5, wallR = [], wallL = [];
  for (let i = 1; i < nw; i++) { wallR.push([xEnd, -reef * (1 - i / nw)]); wallL.push([0, -i / nw]); }
  const N = ns + bx.length + wallR.length + wallL.length;
  const oS = bx.length + wallR.length;            // first surface node (at right wall)
  const { X, Y, phi, psi, rhs, A, B, M, influence, lu, solve } = kernel(N, ns, oS);
  for (let i = 0; i < bx.length; i++) { X[i] = bx[i]; Y[i] = by[i]; }
  wallR.forEach((p, i) => { X[bx.length + i] = p[0]; Y[bx.length + i] = p[1]; });
  wallL.forEach((p, i) => { X[oS + ns + i] = p[0]; Y[oS + ns + i] = p[1]; });

  const isS = k => k >= oS && k < oS + ns;
  // Surface state, stored left -> right.
  let sx = new Float64Array(ns), sy = new Float64Array(ns), sp = new Float64Array(ns), sl = new Float64Array(ns);
  const put = (x, y, p) => { for (let i = 0; i < ns; i++) { const k = oS + ns - 1 - i; X[k] = x[i]; Y[k] = y[i]; phi[k] = p[i]; } };
  const cw = Math.sqrt(1 + H), K = Math.sqrt(3 * H / 4) * (cfg.width ? 1 / cfg.width : 1);
  const sech2 = a => 1 / Math.cosh(a) ** 2;
  const dip = x => 0.5 * low * (Math.tanh((x - x0 + lowBack) / lowEdge) - Math.tanh((x - x0 - lowFront) / lowEdge)), slow = cw - Math.sqrt(1 - low);
  const eta = x => H * sech2(K * (x - x0)) - trough * sech2(1.1 * K * (x - x0 - troughAt)) - dip(x);
  for (let i = 0; i < ns; i++) { sx[i] = xEnd * i / (ns - 1); sy[i] = i === 0 || i === ns - 1 ? 0 : eta(sx[i]); sl[i] = sx[i]; }
  put(sx, sy, sp);
  { // Translating initial wave: psi = c * eta on the surface, solve for phi everywhere.
    influence(); const n = N - 1, fix = oS; const id = []; for (let k = 0; k < N; k++) if (k !== fix) id.push(k);
    for (let k = 0; k < N; k++) psi[k] = isS(k) ? cw * Y[k] + slow * dip(X[k]) : 0;
    for (let r = 0; r < n; r++) { const row = id[r] * N; let b = 0; for (let j = 0; j < N; j++) b -= A[row + j] * psi[j]; for (let c = 0; c < n; c++) M[r * n + c] = B[row + id[c]]; rhs[r] = b; }
    lu(n); phi[fix] = 0; for (let r = 0; r < n; r++) phi[id[r]] = rhs[r];
    for (let i = 0; i < ns; i++) sp[i] = phi[oS + ns - 1 - i];
    const off = sp[ns - 1]; for (let i = 0; i < ns; i++) sp[i] -= off;
  }
  const ss = f => { f = Math.min(1, Math.max(0, f)); return f * f * (3 - 2 * f); };
  const win = x => ss(x / 2) * ss((xEnd - x) / 1.2);   // absorbing taper at the tank ends
  const vel = (x, y, p, u, v) => {                // u - iv = d(beta)/d(zeta), 4th-order in node index
    put(x, y, p); solve();
    const q = i => psi[oS + ns - 1 - i];
    for (let i = 0; i < ns; i++) {
      let xd, yd, pd, qd;
      if (i >= 2 && i < ns - 2) {
        const D = (f) => (f(i - 2) - 8 * f(i - 1) + 8 * f(i + 1) - f(i + 2)) / 12;
        xd = (x[i - 2] - 8 * x[i - 1] + 8 * x[i + 1] - x[i + 2]) / 12; yd = (y[i - 2] - 8 * y[i - 1] + 8 * y[i + 1] - y[i + 2]) / 12;
        pd = (p[i - 2] - 8 * p[i - 1] + 8 * p[i + 1] - p[i + 2]) / 12; qd = D(q);
      } else { const a = Math.max(0, i - 1), b = Math.min(ns - 1, i + 1); xd = x[b] - x[a]; yd = y[b] - y[a]; pd = p[b] - p[a]; qd = q(b) - q(a); }
      const d = 1 / (xd * xd + yd * yd);
      u[i] = (pd * xd + qd * yd) * d; v[i] = -(qd * xd - pd * yd) * d;
    }
    for (let i = 0; i < ns; i++) { const w = win(x[i]); if (w < 1) { u[i] *= w; v[i] *= w; } }
    u[0] = u[ns - 1] = v[0] = v[ns - 1] = 0;
  };
  const mk = () => [0, 0, 0, 0].map(() => new Float64Array(ns));
  const kU = mk(), kV = mk(), kP = mk(); const tx = new Float64Array(ns), ty = new Float64Array(ns), tp = new Float64Array(ns);
  function rate(x, y, p, s) { vel(x, y, p, kU[s], kV[s]); for (let i = 0; i < ns; i++) { const w = win(x[i]); kP[s][i] = 0.5 * (kU[s][i] ** 2 + kV[s][i] ** 2) - y[i]; if (w < 1) kV[s][i] -= (1 - w) * 1.5 * y[i]; } }
  function spline(t, f) { // natural cubic second derivatives
    const n = t.length, m = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n);
    for (let i = 1; i < n - 1; i++) { const a = t[i] - t[i - 1], b = t[i + 1] - t[i], g = 2 * (a + b) - a * c[i - 1]; c[i] = b / g; d[i] = (6 * ((f[i + 1] - f[i]) / b - (f[i] - f[i - 1]) / a) - a * d[i - 1]) / g; }
    for (let i = n - 2; i > 0; i--) m[i] = d[i] - c[i] * m[i + 1]; return m;
  }
  const seval = (t, f, m, j, q) => { const h = t[j + 1] - t[j], a = (t[j + 1] - q) / h, b = 1 - a; return a * f[j] + b * f[j + 1] + ((a ** 3 - a) * m[j] + (b ** 3 - b) * m[j + 1]) * h * h / 6; };
  // Monotone cubic, for the marks that ride on the water: the grid moves at every step, and straight lines between nodes would let the marks spread by up to a tenth of the trough's speed.
  const rising = (t, f, j, q) => { const h = t[j + 1] - t[j], d = (f[j + 1] - f[j]) / h, m = i => { if (i < 1 || i > ns - 2) return d; const a = t[i] - t[i - 1], b = t[i + 1] - t[i], p = (f[i] - f[i - 1]) / a, r = (f[i + 1] - f[i]) / b; return p * r > 0 ? 3 * (a + b) / ((2 * b + a) / p + (b + 2 * a) / r) : 0; }, s = (q - t[j]) / h; return f[j] + h * s * ((1 - s) * (1 - s) * m(j) + s * (3 - 2 * s) * d - s * (1 - s) * m(j + 1)); };
  function regrid() {
    const t = new Float64Array(ns); for (let i = 1; i < ns; i++) t[i] = t[i - 1] + Math.hypot(sx[i] - sx[i - 1], sy[i] - sy[i - 1]);
    let ymax = 0; for (let i = 0; i < ns; i++) if (sy[i] > sy[ymax]) ymax = i;
    const w = new Float64Array(ns);
    for (let i = 0; i < ns; i++) {
      let kap = 0; if (i && i < ns - 1) {
        const ax = sx[i] - sx[i - 1], ay = sy[i] - sy[i - 1], bx2 = sx[i + 1] - sx[i], by2 = sy[i + 1] - sy[i];
        kap = Math.abs(Math.atan2(ax * by2 - ay * bx2, ax * bx2 + ay * by2)) / (0.5 * (t[i + 1] - t[i - 1]));
      }
      const near = Math.exp(-(((sx[i] - sx[ymax] - 0.4) / 1.3) ** 2));
      w[i] = 1 + 5 * near + Math.min(26, 2.6 * kap) * win(sx[i]);
    }
    for (let p = 0; p < 6; p++) { let a = w[0]; for (let i = 1; i < ns - 1; i++) { const b = w[i]; w[i] = 0.25 * a + 0.5 * b + 0.25 * w[i + 1]; a = b; } }
    const c = new Float64Array(ns); for (let i = 1; i < ns; i++) c[i] = c[i - 1] + 0.5 * (w[i] + w[i - 1]) * (t[i] - t[i - 1]);
    const mx = spline(t, sx), my = spline(t, sy), mp = spline(t, sp), nx = new Float64Array(ns), ny = new Float64Array(ns), np = new Float64Array(ns), nl = new Float64Array(ns);
    let j = 0;
    for (let i = 0; i < ns; i++) {
      const g = c[ns - 1] * i / (ns - 1); while (j < ns - 2 && c[j + 1] < g) j++;
      const f = Math.min(1, Math.max(0, (g - c[j]) / (c[j + 1] - c[j]))), q = t[j] + f * (t[j + 1] - t[j]);
      nx[i] = seval(t, sx, mx, j, q); ny[i] = seval(t, sy, my, j, q); np[i] = seval(t, sp, mp, j, q); nl[i] = rising(t, sl, j, q);
    }
    nx[ns - 1] = xEnd; ny[0] = ny[ns - 1] = 0; nx[0] = 0; sx = nx; sy = ny; sp = np; sl = nl;
  }
  function smooth(f, a) { const g = f.slice(); for (let i = 2; i < ns - 2; i++) g[i] = f[i] + a * ((-f[i - 2] + 4 * f[i - 1] + 10 * f[i] + 4 * f[i + 1] - f[i + 2]) / 16 - f[i]); return g; }
  const energy = () => { // kinetic = 1/2 closed integral phi dpsi, potential = 1/2 int y^2 dx, mass = int y dx
    let ke = 0, pe = 0, m = 0;
    for (let i = 1; i < ns; i++) { const k = oS + ns - 1 - i; ke += 0.25 * (phi[k] + phi[k + 1]) * (psi[k] - psi[k + 1]) * -1; const dx = sx[i] - sx[i - 1]; pe += 0.5 * dx * (sy[i] ** 2 + sy[i] * sy[i - 1] + sy[i - 1] ** 2) / 3; m += 0.5 * dx * (sy[i] + sy[i - 1]); }
    return { ke, pe, m };
  };
  let frames = [], t = 0, tv = null, reason = 'time', way = 1; const start = [sx, sy, sp, sl];
  if (before) { way = -1; sp = sp.map(p => -p); march(before); frames = frames.slice(1).reverse(); [sx, sy, sp, sl] = start; t = 0; way = 1; }
  march(tMax);
  function march(until) { for (let step = 0; step < 6000 && t < until; step++) {
    regrid();
    rate(sx, sy, sp, 0);
    const E = energy();
    frames.push({ t: way * t, x: Float64Array.from(sx), y: Float64Array.from(sy), u: kU[0].map(q => way * q), v: kV[0].map(q => way * q), l: Float64Array.from(sl), ...E });
    // Overturning events
    let ic = 0; for (let i = 0; i < ns; i++) if (sy[i] > sy[ic]) ic = i;
    let tip = -1; for (let i = ic; i < ns - 1; i++) if (sx[i + 1] < sx[i] - 1e-9) { tip = i; break; }
    if (tip > 0 && tv === null && way > 0) tv = t;
    let hit = false;
    if (tip > 0) {
      let cave = tip; while (cave < ns - 1 && sx[cave + 1] < sx[cave]) cave++;
      // lowest point of the jet between crest side and cave compared with the front face
      for (let i = Math.max(ic, tip - 25); i < cave && !hit; i++) for (let j = cave + 1; j < ns - 1; j++) if (sx[j] <= sx[i] && sx[j + 1] > sx[i]) { const f = (sx[i] - sx[j]) / (sx[j + 1] - sx[j]); if (sy[i] <= sy[j] + f * (sy[j + 1] - sy[j]) + 0.004) hit = true; break; }
    }
    let umax = 0, dmin = 9; for (let i = 1; i < ns; i++) { umax = Math.max(umax, Math.hypot(kU[0][i], kV[0][i])); dmin = Math.min(dmin, Math.hypot(sx[i] - sx[i - 1], sy[i] - sy[i - 1])); }
    if (step % 60 === 0) log(`t=${t.toFixed(2)} crest=${sy[ic].toFixed(3)}@${sx[ic].toFixed(2)} umax=${umax.toFixed(2)} E=${(E.ke + E.pe).toFixed(4)} m=${E.m.toFixed(4)} ${tip > 0 ? 'overturning' : ''}`);
    if (way > 0 && hit) { reason = 'touchdown'; break; }
    if (!isFinite(umax) || umax > 9) { reason = 'unstable'; frames.pop(); break; }
    if (way > 0 && tv === null && sx[ic] > xEnd - 2.2) { reason = 'end-of-tank'; break; }
    const dt = Math.min(0.05, 0.42 * dmin / Math.max(0.35, umax), tv !== null ? 0.02 : 1);
    const st = [0.5, 0.5, 1];
    for (let s = 1; s < 4; s++) { const a = st[s - 1] * dt; for (let i = 0; i < ns; i++) { tx[i] = sx[i] + a * kU[s - 1][i]; ty[i] = sy[i] + a * kV[s - 1][i]; tp[i] = sp[i] + a * kP[s - 1][i]; } rate(tx, ty, tp, s); }
    for (let i = 0; i < ns; i++) { const c6 = dt / 6; sx[i] += c6 * (kU[0][i] + 2 * kU[1][i] + 2 * kU[2][i] + kU[3][i]); sy[i] += c6 * (kV[0][i] + 2 * kV[1][i] + 2 * kV[2][i] + kV[3][i]); sp[i] += c6 * (kP[0][i] + 2 * kP[1][i] + 2 * kP[2][i] + kP[3][i]); }
    if (step % 4 === 3) { sx = smooth(sx, 0.5); sy = smooth(sy, 0.5); sp = smooth(sp, 0.5); }
    t += dt;
  } }
  return { frames, tVertical: tv, reason, cfg, bed: { xs, xe, xEnd, reef }, ns };
}
