export const circleSensor = () => ({ speed: NaN, mean: NaN });
export const riderRadius = speed => 10.5 * (Math.hypot(1, speed) / 7) ** 1.5;

export function followCircle(k, h) {
  const s = k.riderCircle;
  if (!s) return;
  // No contact in flight. Retain the last radius and mark the missing sample.
  if (k.dry) { s.speed = NaN; return; }
  const { R, sheet, Vr, pa, pb, SHEET } = k;
  const a = pa[SHEET].u, b = pb[SHEET].u, f = k.n % k.every / k.every;
  const nx = R[0]*sheet[0] + R[1]*sheet[1] + R[2]*sheet[2];
  const ny = R[3]*sheet[0] + R[4]*sheet[1] + R[5]*sheet[2];
  const nz = R[6]*sheet[0] + R[7]*sheet[1] + R[8]*sheet[2];
  const nn = nx*nx + ny*ny + nz*nz;
  if (!(nn > 1e-12)) { s.speed = NaN; return; }
  const x = Vr[0] - (a[0] + f*(b[0]-a[0]));
  const y = Vr[1] - (a[1] + f*(b[1]-a[1]));
  const z = Vr[2] - (a[2] + f*(b[2]-a[2]));
  const d = (x*nx + y*ny + z*nz) / nn;
  s.speed = Math.hypot(x-d*nx, y-d*ny, z-d*nz);
  s.mean = Number.isFinite(s.mean) ? s.mean + (s.speed-s.mean)*(1-Math.exp(-h/0.3)) : s.speed;
}
