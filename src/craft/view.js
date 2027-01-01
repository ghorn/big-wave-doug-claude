// Where the eye of the craft pages is: behind the craft and a little above, on its way; or beside it; or ahead, looking back; or free, where the fingers put it. It keeps out of the water and lets the water that stands between it and the craft pass below its line of sight. It only reads the ocean.
//   const eye = createView(field); each frame: cam = eye.step(dt, t, { p, nose, v, far, long, wide })     far: m, how far off it likes to be; long: m, the craft; wide: the picture's width by its height: from the side the eye stands back until the whole craft is in it, also on an upright phone. eye.name: the view, one of VIEWS, whose names and pictures are those of src/play/viewlist.js; eye.use(name); eye.views.turn(dx, dy), .zoom(k): the fingers on the free one (src/play/picker.js)
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, turn = a => Math.atan2(Math.sin(a), Math.cos(a));
import { createSurfEye } from '../play/surfeye.js';
import { seenAt } from '../play/giveway.js';
import { VIEWS as SURFED, viewOf, viewSlot } from '../play/camera.js';
import { keep, kept } from '../play/kept.js';
import { above, whole } from './tape.js';
export const VIEWS = { chase: { name: 'From behind', at: Math.PI, up: 0.30, fov: 58 }, side: { name: 'From the side', at: Math.PI / 2, up: 0.16, fov: 46 }, front: { name: 'From ahead', at: 0.5, up: 0.2, fov: 50 }, free: { name: 'Free', at: Math.PI, up: 0.3, fov: 55 } };
const ROOM = 1.3 /* of the picture's width for one of the craft's */, OVER = 0.7, NEAR = [0.25, 0.5, 0.8, 1]; // m that the eye stays over the water; where on the way to it the water is looked at
export function createView(field) {
  const cam = { eye: [0, 0, 0], target: [0, 0, 0], fov: 55 }; let fresh = true, h = 0, lift = 0, y = 0, fov = 55, was = [0, 0, 0]; const top = (x, z, t) => field.contact(x, 1e3, z, t).surface.y;
  const free = { yaw: 0, up: 0.3, far: 1 }, views = { turn(dx, dy) { free.yaw = turn(free.yaw + dx); free.up = clamp(free.up + dy, -0.1, 1.45); }, zoom(k) { free.far = clamp(free.far * k, 0.5, 6); } }; // far: times as far off as the craft likes
  return { cam, views, free, name: 'chase', use(k) { this.name = Object.hasOwn(VIEWS, k) ? k : 'chase'; fresh = true; }, cut() { fresh = true; },
    step(dt, t, { p, nose, v, far = 7, long = 0, wide = 1 }) {
      const own = this.name === 'free'; if (own) far *= free.far; const V = VIEWS[this.name]; if (this.name === 'side') far = Math.max(far, 0.5 * ROOM * long / (Math.tan(V.fov * Math.PI / 360) * wide)); const U = Math.hypot(v[0], v[2]), w = clamp((U - 1) / 3, 0, 0.7), a = Math.atan2(nose[2], nose[0]), b = U > 0.3 ? Math.atan2(v[2], v[0]) : a, want = a + w * turn(b - a); if (Math.hypot(p[0] - was[0], p[2] - was[2]) > 5) fresh = true; was = [...p];
      const k = fresh ? 1 : 1 - Math.exp(-dt / 0.55), ky = fresh ? 1 : 1 - Math.exp(-dt / 0.35); h += turn(want - h) * k; y += (p[1] - y) * ky; fov += (V.fov - fov) * k; const flat = own ? far * Math.cos(free.up) : far, g = h + V.at + (own ? free.yaw : 0), c = Math.cos(g), s = Math.sin(g), aim = [p[0], y + 0.13 * (own ? far / free.far : far), p[2]]; let up = own ? far * Math.sin(free.up) : V.up * far;
      for (const f of NEAR) { const need = top(p[0] + c * flat * f, p[2] + s * flat * f, t) + OVER - aim[1]; up = Math.max(up, f < 1 ? need / f * 0.8 : need); } up = Math.min(up, 1.6 * far); lift = fresh || own /* at the finger, not after it */ || up > lift && up - lift > 2 ? up : lift + (up - lift) * (1 - Math.exp(-dt / (up > lift ? 0.18 : 0.8))); fresh = false;
      const ex = p[0] + c * flat, ez = p[2] + s * flat; cam.eye[0] = ex; cam.eye[1] = Math.max(aim[1] + lift, top(ex, ez, t) + 0.35); cam.eye[2] = ez; const on = this.name === 'chase' ? 0.12 * far : 0; cam.target[0] = aim[0] - c * on; cam.target[1] = aim[1]; cam.target[2] = aim[2] - s * on; cam.fov = fov; return cam;
    } };
}

// On a narrow phone the ends of a long hull can reach past the close lens.
// Open it just enough to keep both in the picture. Leave the camera's own state alone.
function fitHull(c, o) {
  const look = c.target.map((x, i) => x - c.eye[i]);
  let scale = 1;
  for (const end of [-0.5, 0.5]) {
    const d = o.p.map((x, i) => x + end * o.long * o.nose[i] + (i === 1 ? 0.2 : 0) - c.eye[i]);
    const point = seenAt(d, look, c.fov, o.aspect, c.roll);
    if (point) scale = Math.max(scale, Math.abs(point[0]) / 0.9, Math.abs(point[1]) / 0.9);
  }
  return scale === 1 ? c : { ...c, fov: Math.min(90, 360 / Math.PI * Math.atan(scale * Math.tan(c.fov * Math.PI / 360))) };
}

// One menu for the ride and the replay. A replay can use any view without saving it.
// The kayak shares the surfer's choice. Other craft remember a view per vehicle at breaks
// and keep the original common boat preference on open water.
export function createCraftView(field, key, paddling) {
  const boat = createView(field), surf = field.open ? null : createSurfEye(field, '', !paddling);
  const labels = {};
  if (surf) for (const k of surf.keys) labels[k] = SURFED[k];
  // At a break Front belongs to the surfing lens. Keep the hull-relative angles and the free orbit.
  if (!surf || !paddling) for (const [k, v] of Object.entries(VIEWS)) if (!Object.hasOwn(labels, k)) labels[k] = v.name;
  const keys = Object.keys(labels), slot = surf ? 'craft.view.break.' + key : 'craft.view', shared = surf && paddling;
  let first = '';
  try { first = (shared ? (kept().views)?.surf : localStorage.getItem(slot)) || ''; } catch { /* private browsing */ }
  let cam = boat.cam;
  const view = {
    keys, labels, name: '', views: boat.views, free: boat.free, surf,
    get cam() { return cam; }, get wave() { return surf?.wave; },
    cut() { boat.cut(); surf?.cut(); },
    use(name) {
      this.name = keys.includes(name) ? name : keys[0];
      if (surf?.keys.includes(this.name)) surf.use(this.name);
      else { surf?.cut(); boat.use(this.name); }
    },
    choose(name) {
      this.use(name);
      if (shared) {
        const saved = (kept().views || {}), open = viewSlot('surf', true);
        keep({ views: { ...saved, [open]: saved[open] ?? saved.surf ?? '', surf: this.name } });
      }
      else try { localStorage.setItem(slot, this.name); } catch { /* private browsing */ }
    },
    step(dt, t, o) {
      if (surf?.keys.includes(this.name)) {
        const shot = surf.step(dt, t, o);
        cam = !paddling && !o.tall && !o.over ? fitHull(shot, o) : shot;
      } else {
        // Allow for the mast standing up or lying across the frame at the start of Free. The zoom multiplier and orbit still belong to the player.
        const far = surf && o.tall && this.name === 'free' ? Math.max(o.far, Math.max(1.2, 1 / o.aspect) * o.tall / Math.tan(VIEWS.free.fov * Math.PI / 360)) : o.far;
        cam = boat.step(dt, t, { p: o.over ? o.com : o.p, nose: o.nose, v: o.v, far, long: o.long, wide: o.aspect });
      }
      // whole already leaves room for the replay bar. Free always obeys the fingers.
      if (surf && o.tall && !o.over && this.name !== 'free') {
        cam = whole(cam, o.p, o.q, o.long, o.tall, o.aspect, (x, z) => field.contact(x, 1e3, z, t).surface.y,
          { rider: o.com, name: this.name });
      } else if (o.replay) cam = above(cam, o.aspect);
      return cam;
    }
  };
  view.use(shared ? viewOf(first, { kind: 'surf' }) : first);
  return view;
}
