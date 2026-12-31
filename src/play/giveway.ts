// The picture gives way to the menus: in a pause and after a ride he is moved out from behind the small buttons into the part of the picture they leave free. Only the eye turns, it goes nowhere, and only as far as it has to; where he is free already nothing happens.
//   const way = new GiveWay();   each frame, as the last of the cameras: cam = way.view(dt, cam, at, room, aspect)     at: where he is; room: the free part, [left, top, right, bottom], 0 to 1 from the upper left corner, or null while no menu is there; dt in real seconds, for the game may stand still
import { aimAt } from '../life/plunge.js';
import type { Camera } from '../draw.js';
import type { Lens } from './camera.js';
export const WAY = { body: 1.15, secs: 0.22, most: 0.95 }; // m: half the room he needs, with his arms; s: how fast it gives way and comes back; how far from the middle he may be put, as a share of half the picture
const clamp = (v: number, a: number, b: number) => a > b ? (a + b) / 2 : v < a ? a : v > b ? b : v;
// Where a point in direction d is seen, -1 to 1 each way, y up, or null behind the eye: the other way round of aimAt()
export function seenAt(d: number[], look: number[], fov: number, aspect: number, roll = 0) {
  const l = Math.hypot(...look) || 1, f = look.map(v => v / l), h = Math.hypot(f[0], f[2]) || 1e-6, r = [-f[2] / h, 0, f[0] / h], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], dot = (v: number[]) => d[0] * v[0] + d[1] * v[1] + d[2] * v[2], z = dot(f); if (!(z > 0.1)) return null;
  const x = dot(r) / z, y = dot(u) / z, c = Math.cos(roll), s = Math.sin(roll), k = Math.tan(fov * Math.PI / 360); return [(x * c + y * s) / (k * aspect), (y * c - x * s) / k];
}
export class GiveWay {
  constructor() { this.by = [0, 0]; this.g = [0, 0, 0]; this.cam = { eye: [0, 0, 0], target: [0, 0, 0] } as unknown as Shot; }
  stop() { this.by[0] = this.by[1] = 0; }
  view(dt: number, cam: Shot, at: number[], room: number[] | null, aspect: number): Shot {
    const by = this.by; if (!room && Math.abs(by[0]) + Math.abs(by[1]) < 1e-3) { by[0] = by[1] = 0; this.was = null; return cam; }
    const d = at.map((v, i) => v - cam.eye[i]), look = cam.target.map((v, i) => v - cam.eye[i]), n = seenAt(d, look, cam.fov, aspect, cam.roll || 0); if (!n) return cam;
    const to = [0, 0]; if (room) { const b = WAY.body / Math.hypot(...d) / Math.tan(cam.fov * Math.PI / 360), M = WAY.most, a = b / aspect; to[0] = clamp(n[0], Math.max(-M, 2 * room[0] - 1 + a), Math.min(M, 2 * room[2] - 1 - a)) - n[0]; const top = Math.min(M, 1 - 2 * room[1] - b); to[1] = clamp(n[1], Math.min(top, Math.max(-M, 1 - 2 * room[3] + b)), top) - n[1]; /* too big for the room he stands right under the word, his legs may go behind the buttons: half of what was too much of him hid his head */ }
    const w = this.was, cut = w && Math.hypot(...cam.eye.map((v, i) => v - w[i])) > 4; this.was = [...cam.eye]; const off = Math.hypot(to[0] - by[0], to[1] - by[1]), e = cut ? 1 : 1 - Math.exp(-dt / WAY.secs * (1 + 8 * Math.max(0, off - 0.08))); /* the further he is from his place the faster: a surge of water must not carry him behind the word */ /* after a cut to another view he is in his place at once */ for (let i = 0; i < 2; i++) by[i] += (to[i] - by[i]) * e; if (Math.abs(by[0]) + Math.abs(by[1]) < 1e-3) return cam;
    aimAt(d, n[0] + by[0], n[1] + by[1], cam.fov, aspect, cam.roll || 0, this.g); const { eye, target } = this.cam, c = this.cam = { ...cam, eye, target } /* anew each time: what another camera said of itself (dry, near) must not stay */, l = Math.hypot(...look) || 1; for (let i = 0; i < 3; i++) { c.eye[i] = cam.eye[i]; c.target[i] = cam.eye[i] + this.g[i] * l; } return c;
  }
}
type Shot = Partial<Lens> & Camera;
export interface GiveWay { by: number[]; g: number[]; cam: Shot; was?: number[] | null }
