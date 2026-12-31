// The wave behind a surf boat, solved once and kept as a table: node tools/wake.mjs writes data/wake.bin.gz; --check prints it against measurements. docs/WAKE.md has the theory, the sources and what is guessed.
// The hull is the load it puts on the water: a patch of pressure that carries the boat's weight, ends at the transom (where the water leaves it at the pressure of the air) and thins out toward the bow. Linear waves on deep water, steady in the boat's frame:
//   height(k) = -k p(k) / rho / ((e - i U kx)^2 + g k)      e: how fast waves lose height, 1/s; it also decides that they lie behind the boat
// Kept is not the height alone but how far each point of water is moved from where it rests, along, up and across, as src/sea.js moves it: crests come out sharp, troughs flat, and the water's speed is the motion of the surface.
// Frame: x ahead from the transom, z to starboard, m. The table is for the surf side to starboard and MASS kg; height goes straight with weight.
import { writeFileSync } from 'node:fs'; import { gzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
export const BOAT = { U: 4.92, mass: 4600, L: 6.2, B: 2.4, back: 0.7, fine: 0.45, rise: 0.2, list: 0.6, gate: 1200, deep: 0.3 }; // m/s; kg; m, of the wetted hull; how the load thins out ahead and from where on the bow narrows [guess]; m, over which it dies at the transom; how much more of it lies on the surf side; N, sideways, of the plate at the other quarter, and how deep [guess]
export const SOLVE = { nx: 4096, nz: 2048, d: 0.2, cut: 0.3, e: 0.01 }; // m; waves much shorter than cut are left out; 1/s
export const NEAR = { x: -36, z: -15, d: 0.2, nx: 236, nz: 151 }, FAR = { x: -180, z: -64, d: 0.8, nx: 245, nz: 161 };
const G = 9.81, RHO = 1000;
function fft(re, im, n, at, step, inv, tw) { // in place, one line of n
  const [cs, sn, rev, a, b] = tw; for (let i = 0; i < n; i++) { const j = at + rev[i] * step; a[i] = re[j]; b[i] = im[j]; }
  for (let len = 2, st = n >> 1; len <= n; len <<= 1, st >>= 1) { const h = len >> 1; for (let i = 0; i < n; i += len) for (let j = 0, k = 0; j < h; j++, k += st) { const c = cs[k], s = inv ? sn[k] : -sn[k], p = i + j, q = p + h, x = a[q] * c - b[q] * s, y = a[q] * s + b[q] * c; a[q] = a[p] - x; b[q] = b[p] - y; a[p] += x; b[p] += y; } }
  const f = inv ? 1 / n : 1; for (let i = 0; i < n; i++) { re[at + i * step] = a[i] * f; im[at + i * step] = b[i] * f; }
}
const twiddle = n => { const cs = new Float64Array(n / 2), sn = new Float64Array(n / 2), rev = new Uint32Array(n), l = Math.log2(n); for (let i = 0; i < n / 2; i++) { cs[i] = Math.cos(2 * Math.PI * i / n); sn[i] = Math.sin(2 * Math.PI * i / n); } for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < l; b++) r |= (i >> b & 1) << (l - 1 - b); rev[i] = r; } return [cs, sn, rev, new Float64Array(n), new Float64Array(n)]; };
const fft2 = (re, im, nx, nz, inv) => { const a = twiddle(nx), b = twiddle(nz); for (let i = 0; i < nx; i++) fft(re, im, nz, i * nz, 1, inv, b); for (let j = 0; j < nz; j++) fft(re, im, nx, j, nz, inv, a); };
// Everything on the whole grid: y, dx, dz in m; at(o, x, z) reads it
export function solve(boat = {}, how = {}) {
  const B = { ...BOAT, ...boat }, { nx, nz, d, cut, e } = { ...SOLVE, ...how }, n = nx * nz, x0 = -Math.round(nx * 7 / 8) * d, z0 = -nz / 2 * d, pr = new Float64Array(n), pi = new Float64Array(n), fr = new Float64Array(n), fi = new Float64Array(n); let sum = 0, side = 0, mx = 0, mz = 0;
  for (let i = 0; i < nx; i++) { const x = x0 + i * d; if (x < -1.2 || x > B.L + 1) continue; for (let j = 0; j < nz; j++) { const z = z0 + j * d, k = i * nz + j, s = x / B.L, half = B.B / 2 * Math.sqrt(Math.max(0, 1 - Math.max(0, (s - B.fine) / (1 - B.fine)) ** 2.2)) + 1e-6, q = Math.abs(z) / half;
    if (x >= 0 && s < 1 && q < 1) { const p = Math.max(0, (1 - s) ** B.back * (1 - Math.exp(-x / B.rise)) * (1 - q * q) ** 0.4 * (1 + B.list * z / (B.B / 2))); pr[k] = p; sum += p; mx += p * x; mz += p * z; }
    const f = Math.exp(-((x - 0.2) ** 2 + (z + B.B / 2 - 0.1) ** 2) / 0.04); if (f > 1e-9) { fr[k] = f; side += f; } } }
  const w = B.mass * G / (sum * d * d), v = -B.gate / (side * d * d); for (let k = 0; k < n; k++) { pr[k] *= w; fr[k] *= v; }
  fft2(pr, pi, nx, nz, false); fft2(fr, fi, nx, nz, false); const dr = new Float64Array(n), di = new Float64Array(n);
  for (let i = 0; i < nx; i++) { const kx = 2 * Math.PI * (i < nx / 2 ? i : i - nx) / (nx * d); for (let j = 0; j < nz; j++) { const kz = 2 * Math.PI * (j < nz / 2 ? j : j - nz) / (nz * d), k = Math.hypot(kx, kz), q = i * nz + j; if (!k || i === nx / 2 || j === nz / 2) { pr[q] = pi[q] = 0; continue; }
    const s = kz / k * Math.exp(-k * B.deep), a = pr[q] - s * fi[q], b = pi[q] + s * fr[q], wu = B.U * kx, Dr = e * e - wu * wu + G * k, Di = -2 * e * wu, m = -k / RHO * Math.exp(-((k * cut) ** 2) / 4) / (Dr * Dr + Di * Di), Er = m * (a * Dr + b * Di), Ei = m * (b * Dr - a * Di);
    // sideways: i kx/k E and i kz/k E, laid into one transform as dx + i dz
    const xr = -kx / k * Ei, xi = kx / k * Er, zr = -kz / k * Ei, zi = kz / k * Er; pr[q] = Er; pi[q] = Ei; dr[q] = xr - zi; di[q] = xi + zr; } }
  fft2(pr, pi, nx, nz, true); fft2(dr, di, nx, nz, true); return { boat: B, nx, nz, d, x0, z0, y: pr, dx: dr, dz: di, lcg: mx / sum, tcg: mz / sum };
}
export const read = (o, a, x, z) => { const u = (x - o.x0) / o.d, v = (z - o.z0) / o.d, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = i * o.nz + j; return (a[k] * (1 - g) + a[k + 1] * g) * (1 - f) + (a[k + o.nz] * (1 - g) + a[k + o.nz + 1] * g) * f; };
// Largest height from a trough to the crest beside it, along a line at z m from the track: what a gauge there would have written down
export function heightAt(o, z) { const y = []; for (let x = -4 * Math.abs(z) - 60; x < 8; x += o.d) y.push(read(o, o.y, x, z)); const e = []; let m = 0; for (const v of y) { if (v * m < 0) { e.push(m); m = 0; } if (Math.abs(v) > Math.abs(m)) m = v; } e.push(m); let h = 0; for (let i = 1; i < e.length; i++) h = Math.max(h, Math.abs(e[i] - e[i - 1])); return h; }
// The table: a head of 16 numbers for each of the two grids (x z d nx nz scale), then per point three whole numbers of 16 bits: along, up, across; each as its difference from the point before, which packs smaller.
export function bake(o) {
  const out = []; for (const g of [NEAR, FAR]) { const n = g.nx * g.nz, v = new Int16Array(n * 3), scale = 2.5 / 32767, wide = g.d > o.d ? g.d / o.d / 2 : 0;
    const soft = (a, x, z) => { if (!wide) return read(o, a, x, z); let s = 0, w = 0; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const q = Math.exp(-(i * i + j * j) / (2 * (wide * 0.8) ** 2)); s += q * read(o, a, x + i * o.d, z + j * o.d); w += q; } return s / w; }; // the coarse one without what it cannot hold
    for (let i = 0; i < g.nx; i++) { const last = [0, 0, 0]; for (let j = 0; j < g.nz; j++) [o.dx, o.y, o.dz].forEach((a, c) => { const q = Math.round(soft(a, g.x + i * g.d, g.z + j * g.d) / scale); v[c * n + i * g.nz + j] = q - last[c]; last[c] = q; }); }
    out.push(Buffer.from(new Float32Array([g.x, g.z, g.d, g.nx, g.nz, scale, o.boat.U, o.boat.mass]).buffer), Buffer.from(v.buffer)); }
  return Buffer.concat(out);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const t = Date.now(), o = solve(), ft = 0.3048; console.log(`solved in ${((Date.now() - t) / 1000).toFixed(1)} s; load ${o.lcg.toFixed(2)} m ahead of the transom, ${o.tcg.toFixed(2)} m to the surf side; ahead of the boat, 40 m: ${read(o, o.y, 46, 0).toFixed(3)} m`);
  const m = [[10, '0.66 to 0.71 (WSIA)'], [34, '0.52 / 1.00'], [112, '0.33 / 0.47, 0.41 (WSIA)'], [200, '0.26 / 0.33'], [400, '0.20 / 0.21']]; for (const [q, s] of m) console.log(`height ${(q * ft).toFixed(1)} m from the track: surf side ${heightAt(o, q * ft).toFixed(2)}, other ${heightAt(o, -q * ft).toFixed(2)}; measured ${s}`);
  if (!process.argv.includes('--check')) { const b = gzipSync(bake(o), { level: 9 }); writeFileSync(new URL('../data/wake.bin.gz', import.meta.url), b); console.log('data/wake.bin.gz', b.length, 'bytes'); }
}
