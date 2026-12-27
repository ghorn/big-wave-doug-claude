//! Inner loop of the offline wave tank: influence(), lu() and the solve() that joins them.
//! Same matrices, pivots and solution as jsKernel() in tools/bem.mjs to rounding, with less work and in SIMD.
//! One wasm instance serves one tank; rust/host.mjs is the other side of the interface.
#[cfg(debug_assertions)]
compile_error!("wave_bem is a performance build: use rust/build.sh (cargo build --release)");
#[cfg(not(all(target_arch = "wasm32", target_feature = "simd128")))]
compile_error!("wave_bem targets wasm32 with simd128: build from rust/ so .cargo/config.toml applies");
use std::f64::consts::{FRAC_PI_2, FRAC_PI_4, PI};

// Branch-free ln and atan2 so the compiler can vectorise them (fdlibm log, Cephes atan; both good to about 1 ulp).
// Zero, infinite and NaN arguments are not handled: distances between distinct nodes are none of these.
#[inline(always)] fn vln(x: f64) -> f64 {
    let ix = x.to_bits().wrapping_add((0x3ff00000u64 - 0x3fe6a09e) << 32);
    let k = f64::from_bits((ix >> 52) | 0x4330000000000000) - (4503599627370496. + 1023.);
    let f = f64::from_bits((ix & 0x000fffffffffffff) + (0x3fe6a09eu64 << 32)) - 1.;
    let s = f / (2. + f); let z = s * s; let w = z * z; let h = 0.5 * f * f;
    let t1 = w * (w * (w * 1.531383769920937332e-01 + 2.222219843214978396e-01) + 3.999999999940941908e-01);
    let t2 = z * (w * (w * (w * 1.479819860511658591e-01 + 1.818357216161805012e-01) + 2.857142874366239149e-01) + 6.666666666666735130e-01);
    k * 6.93147180369123816490e-01 - ((h - (s * (h + t1 + t2) + k * 1.90821492927058770002e-10)) - f)
}
#[inline(always)] fn vatan2(y: f64, x: f64) -> f64 {
    let (ax, ay) = (x.abs(), y.abs()); let sw = ay > ax; let (lo, hi) = if sw { (ax, ay) } else { (ay, ax) };
    let big = lo > 0.66 * hi; let (nu, de) = if big { (lo - hi, lo + hi) } else { (lo, hi) }; let t = nu / de; let z = t * t;
    let p = (((-8.750608600031904122785e-1 * z - 1.615753718733365076637e1) * z - 7.500855792314704667340e1) * z - 1.228866684490136173410e2) * z - 6.485021904942025371773e1;
    let q = ((((z + 2.485846490142306297962e1) * z + 1.650270098316988542046e2) * z + 4.328810604912902668951e2) * z + 4.853903996359136964868e2) * z + 1.945506571482613964425e2;
    let mut r = t * (z * p / q) + t; r = if big { r + 3.061616997868383e-17 + FRAC_PI_4 } else { r };
    r = if sw { FRAC_PI_2 - r } else { r }; r = if x < 0. { PI - r } else { r }; if y < 0. { -r } else { r }
}

/// ln|zj-zk| is symmetric and arg(zj-zk) flips by pi, so half the logs and arctangents suffice. Each element
/// contributes q*L to its far node and (1-q)*L to its near node, so q is formed once.
fn influence_matrices(n: usize, x: &[f64], y: &[f64], a: &mut [f64], b: &mut [f64], ln: &mut [f64], th: &mut [f64], work: &mut [f64]) {
    let s = n + 1; let (x, y) = (&x[..n], &y[..n]);
    for k in 0..n {
        let (xk, yk) = (x[k], y[k]); let o = k * s + k + 1; let l = n - k - 1;
        { let (ln, th) = (&mut ln[o..o + l], &mut th[o..o + l]); let (xs, ys) = (&x[k + 1..], &y[k + 1..]);
          for j in 0..l { let (dx, dy) = (xs[j] - xk, ys[j] - yk); ln[j] = 0.5 * vln(dx * dx + dy * dy); }
          for j in 0..l { th[j] = vatan2(ys[j] - yk, xs[j] - xk); } }
        for j in 0..l { let (v, t) = (ln[o + j], th[o + j]); let q = (k + 1 + j) * s + k; ln[q] = v; th[q] = if t > 0. { t - PI } else { t + PI }; }
    }
    let (dx, work) = work.split_at_mut(s); let (dy, work) = work.split_at_mut(s); let (inv, work) = work.split_at_mut(s); // elements j -> j+1
    for j in 0..n { let p = if j + 1 == n { 0 } else { j + 1 }; dx[j] = x[p] - x[j]; dy[j] = y[p] - y[j]; inv[j] = 1. / (dx[j] * dx[j] + dy[j] * dy[j]); }
    let (er, work) = work.split_at_mut(s); let (ei, work) = work.split_at_mut(s); let (cr, ci) = work.split_at_mut(s);
    for k in 0..n {
        let (xk, yk) = (x[k], y[k]); let (km, kp) = (if k == 0 { n - 1 } else { k - 1 }, if k + 1 == n { 0 } else { k + 1 });
        let (ln, th) = (&mut ln[k * s..(k + 1) * s], &mut th[k * s..(k + 1) * s]); ln[n] = ln[0]; th[n] = th[0];
        for j in 0..n { er[j] = ln[j + 1] - ln[j]; let t = th[j + 1] - th[j]; let t = if t > PI { t - 2. * PI } else { t }; ei[j] = if t <= -PI { t + 2. * PI } else { t }; }
        er[k] = 0.; ei[k] = 0.; er[km] = 0.; ei[km] = 0.;
        { let (dx, dy, inv, er, ei, cr, ci) = (&dx[..n], &dy[..n], &inv[..n], &er[..n], &ei[..n], &mut cr[1..n + 1], &mut ci[1..n + 1]);
          for j in 0..n { let (px, py) = (xk - x[j], yk - y[j]); let (qr, qi) = ((px * dx[j] + py * dy[j]) * inv[j], (py * dx[j] - px * dy[j]) * inv[j]); cr[j] = qr * er[j] - qi * ei[j]; ci[j] = qr * ei[j] + qi * er[j]; } }
        cr[0] = cr[n]; ci[0] = ci[n]; // element n-1 also feeds node 0
        let (ra, rb) = (&mut a[k * n..(k + 1) * n], &mut b[k * n..(k + 1) * n]); let (er, ei, c0, d0, c1, d1) = (&er[..n], &ei[..n], &cr[..n], &ci[..n], &cr[1..n + 1], &ci[1..n + 1]);
        for j in 0..n { ra[j] = c0[j] + (er[j] - c1[j]); rb[j] = d0[j] + (ei[j] - d1[j]); }
        let (ax, ay, cx, cy) = (x[km] - xk, y[km] - yk, x[kp] - xk, y[kp] - yk);
        let mut al = (cx * ay - cy * ax).atan2(cx * ax + cy * ay); if al <= 0. { al += 2. * PI; }
        ra[k] = 0.5 * ((cx * cx + cy * cy) / (ax * ax + ay * ay)).ln(); rb[k] = -al;
    }
}

const NB: usize = 24;
#[inline(always)] fn sub_rows<const R: usize>(dst: &mut [f64], u: &[f64], n: usize, from: usize, f: &[f64]) { // dst -= f[0..R] * rows of u
    let l = dst.len(); let rows: [&[f64]; R] = core::array::from_fn(|i| &u[i * n + from..i * n + from + l]); let f: [f64; R] = core::array::from_fn(|i| f[i]);
    for j in 0..l { let mut v = dst[j]; for i in 0..R { v -= f[i] * rows[i][j]; } dst[j] = v; }
}
/// Blocked LU with partial pivoting (the pivots of the plain version), then back substitution into rhs.
fn lu_solve(n: usize, m: &mut [f64], rhs: &mut [f64]) {
    let m = &mut m[..n * n]; let rhs = &mut rhs[..n]; let mut k = 0;
    while k < n {
        let e = (k + NB).min(n);
        for c in k..e {
            let (mut p, mut mx) = (c, m[c * n + c].abs()); for r in c + 1..n { let a = m[r * n + c].abs(); if a > mx { mx = a; p = r; } }
            if p != c { let (t, b) = m.split_at_mut(p * n); t[c * n + k..(c + 1) * n].swap_with_slice(&mut b[k..n]); rhs.swap(c, p); }
            let inv = 1. / m[c * n + c]; let rc = rhs[c]; let (top, bot) = m.split_at_mut((c + 1) * n); let pr = &top[c * n + c + 1..c * n + e];
            for (r, row) in bot.chunks_exact_mut(n).enumerate() { let f = row[c] * inv; row[c] = f; for (a, b) in row[c + 1..e].iter_mut().zip(pr) { *a -= f * *b; } rhs[c + 1 + r] -= f * rc; }
        }
        if e == n { break; }
        for c in k + 1..e { let (top, bot) = m.split_at_mut(c * n); let (l, dst) = bot[..n].split_at_mut(e); for p in k..c { sub_rows::<1>(dst, &top[p * n..], n, e, &l[p..]); } }
        let (top, bot) = m.split_at_mut(e * n); let u = &top[k * n..];
        for row in bot.chunks_exact_mut(n) { let (l, dst) = row.split_at_mut(e); let l = &l[k..]; let mut p = 0; while p + 8 <= e - k { sub_rows::<8>(dst, &u[p * n..], n, e, &l[p..]); p += 8; } while p < e - k { sub_rows::<1>(dst, &u[p * n..], n, e, &l[p..]); p += 1; } }
        k = e;
    }
    for r in (0..n).rev() { let mut s = rhs[r]; for j in r + 1..n { s -= m[r * n + j] * rhs[j]; } rhs[r] = s / m[r * n + r]; }
}

/// n nodes counter-clockwise, ns of them on the surface starting at os. All storage is reserved here: memory never grows later.
pub struct Tank { n: usize, ns: usize, os: usize, idx: Vec<usize>, x: Vec<f64>, y: Vec<f64>, phi: Vec<f64>, psi: Vec<f64>, rhs: Vec<f64>, a: Vec<f64>, b: Vec<f64>, m: Vec<f64>, ln: Vec<f64>, th: Vec<f64>, work: Vec<f64> }
impl Tank {
    fn new(n: usize, ns: usize, os: usize) -> Self {
        let z = |l| vec![0.; l]; let idx = (0..n).filter(|&k| k != os && k != os + ns - 1).collect();
        Tank { n, ns, os, idx, x: z(n), y: z(n), phi: z(n), psi: z(n), rhs: z(n), a: z(n * n), b: z(n * n), m: z(n * n), ln: z(n * n + n), th: z(n * n + n), work: z(7 * n + 7) }
    }
    fn influence(&mut self) { influence_matrices(self.n, &self.x, &self.y, &mut self.a, &mut self.b, &mut self.ln, &mut self.th, &mut self.work) }
    fn solve(&mut self) { // phi known on the surface -> psi there, phi on the walls
        self.influence(); let (n, ns, os, q) = (self.n, self.ns, self.os, self.idx.len()); let surface = |k: usize| k >= os && k < os + ns;
        for (r, &k) in self.idx.iter().enumerate() {
            let (ra, rb) = (&self.a[k * n..(k + 1) * n], &self.b[k * n..(k + 1) * n]); let (wall, surf, sg) = if surface(k) { (ra, rb, -1.) } else { (rb, ra, 1.) };
            self.rhs[r] = -(os..os + ns).map(|j| wall[j] * self.phi[j]).sum::<f64>(); let row = &mut self.m[r * q..(r + 1) * q];
            row[..os].copy_from_slice(&wall[..os]); for (d, s) in row[os..os + ns - 2].iter_mut().zip(&surf[os + 1..]) { *d = sg * s; } row[os + ns - 2..].copy_from_slice(&wall[os + ns..]);
        }
        lu_solve(q, &mut self.m, &mut self.rhs);
        for (r, &k) in self.idx.iter().enumerate() { if surface(k) { self.psi[k] = self.rhs[r]; } else { self.phi[k] = self.rhs[r]; } }
    }
}

// C interface. `t` always comes from tank(), which leaks it: the host drops the whole instance instead.
const fn parse(s: &str) -> u32 { let (b, mut i, mut v) = (s.as_bytes(), 0, 0u32); while i < b.len() { v = v * 10 + (b[i] - b'0') as u32; i += 1; } v }
/// Release marker: bit 0 debug assertions, bit 1 simd128, bits 8.. the optimisation level as a character.
#[no_mangle] pub extern "C" fn build_info() -> u32 { cfg!(debug_assertions) as u32 | (cfg!(target_feature = "simd128") as u32) << 1 | (env!("WAVE_OPT").as_bytes()[0] as u32) << 8 }
#[no_mangle] pub extern "C" fn source_hash() -> u32 { const H: u32 = parse(env!("WAVE_SRC")); H }
#[no_mangle] pub extern "C" fn tank(n: u32, ns: u32, os: u32) -> *mut Tank { Box::into_raw(Box::new(Tank::new(n as usize, ns as usize, os as usize))) }
/// Array i of X Y PHI PSI RHS A B M.
#[no_mangle] pub unsafe extern "C" fn array(t: *mut Tank, i: u32) -> *mut f64 { let t = &mut *t; [&mut t.x, &mut t.y, &mut t.phi, &mut t.psi, &mut t.rhs, &mut t.a, &mut t.b, &mut t.m][i as usize].as_mut_ptr() }
#[no_mangle] pub unsafe extern "C" fn influence(t: *mut Tank) { (*t).influence() }
#[no_mangle] pub unsafe extern "C" fn lu(t: *mut Tank, n: u32) { let t = &mut *t; lu_solve(n as usize, &mut t.m, &mut t.rhs) }
#[no_mangle] pub unsafe extern "C" fn solve(t: *mut Tank) { (*t).solve() }
