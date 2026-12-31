// Where the eye of the craft pages is: behind the craft and a little above, on its way; or beside it; or ahead, looking back. It keeps out of the water and lets the water that stands between it and the craft pass below its line of sight. It only reads the ocean.
//   const eye = createView(field); each frame: cam = eye.step(dt, t, { p, nose, v, far })     far: m, how far off it likes to be
const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v, turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
import type { WaveField } from '../field.js';
import type { OpenSea } from '../sea.js';
type Name = keyof typeof VIEWS;
export const VIEWS = { behind: { name: 'From behind', at: Math.PI, up: 0.30, fov: 58 }, beside: { name: 'From the side', at: Math.PI / 2, up: 0.16, fov: 46 }, ahead: { name: 'From ahead', at: 0.5, up: 0.2, fov: 50 } };
const OVER = 0.7, NEAR = [0.25, 0.5, 0.8, 1]; // m that the eye stays over the water; where on the way to it the water is looked at
export function createView(field: WaveField | OpenSea) {
  const cam = { eye: [0, 0, 0], target: [0, 0, 0], fov: 55 }; let fresh = true, h = 0, lift = 0, y = 0, fov = 55, was = [0, 0, 0]; const top = (x: number, z: number, t: number) => field.contact(x, 1e3, z, t).surface.y;
  return { cam, name: 'behind' as Name, next() { const k = Object.keys(VIEWS) as Name[]; this.name = k[(k.indexOf(this.name) + 1) % k.length]; fresh = true; return VIEWS[this.name].name; }, cut() { fresh = true; }, use(f: WaveField | OpenSea) { field = f; fresh = true; },
    step(dt: number, t: number, { p, nose, v, far = 7 }: { p: number[]; nose: number[]; v: number[]; far?: number }) {
      const V = VIEWS[this.name], U = Math.hypot(v[0], v[2]), w = clamp((U - 1) / 3, 0, 0.7), a = Math.atan2(nose[2], nose[0]), b = U > 0.3 ? Math.atan2(v[2], v[0]) : a, want = a + w * turn(b - a); if (Math.hypot(p[0] - was[0], p[2] - was[2]) > 5) fresh = true; was = [...p];
      const k = fresh ? 1 : 1 - Math.exp(-dt / 0.55), ky = fresh ? 1 : 1 - Math.exp(-dt / 0.35); h += turn(want - h) * k; y += (p[1] - y) * ky; fov += (V.fov - fov) * k; const g = h + V.at, c = Math.cos(g), s = Math.sin(g), aim = [p[0], y + 0.13 * far, p[2]]; let up = V.up * far;
      for (const f of NEAR) { const need = top(p[0] + c * far * f, p[2] + s * far * f, t) + OVER - aim[1]; up = Math.max(up, f < 1 ? need / f * 0.8 : need); } up = Math.min(up, 1.6 * far); lift = fresh || up > lift && up - lift > 2 ? up : lift + (up - lift) * (1 - Math.exp(-dt / (up > lift ? 0.18 : 0.8))); fresh = false;
      const ex = p[0] + c * far, ez = p[2] + s * far; cam.eye[0] = ex; cam.eye[1] = Math.max(aim[1] + lift, top(ex, ez, t) + 0.35); cam.eye[2] = ez; const on = this.name === 'behind' ? 0.12 * far : 0; cam.target[0] = aim[0] - c * on; cam.target[1] = aim[1]; cam.target[2] = aim[2] - s * on; cam.fov = fov; return cam;
    } };
}
