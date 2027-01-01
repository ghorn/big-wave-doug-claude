// Drawn contact only. The waterline can run along a stationary arm.
import { add, cross, dot, mixv, norm, scale, sub } from '../math.js';


// Doug's middle finger centre in rest space. An estimate on other skins.
export function fingers(m, side) {
  const { J, dir, stem } = m.rig, mirror = p => side === 'R' ? p : [p[0], p[1], -p[2]];
  const tip = add(J.wrist, add(scale(dir, 0.17), add(scale(stem, 0.0121), scale(norm(cross(stem, dir)), 0.016))));
  const { wrist, elbow, shoulder } = m.solved.joints[side];
  const at = (bone, p) => m.at(bone + side, mirror(p));
  return { tip: at('tip', tip), bend: at('tip', J.bend), knuckle: at('fing', J.knuckle),
    wrist, elbow, shoulder, goal: m.rig.size ? wrist : m.last.a[side].hand };
}

const chain = h => [h.tip, h.bend, h.knuckle, h.wrist, mixv(h.wrist, h.elbow, 0.5), h.elbow];

// One probe at each joint and halfway up the forearm. Count wetted lengths
// along the bones. Use the first verified crossing for spray, once per arm.
export function crossing(F, t, dt, now, was) {
  const at = p => F.contact(p[0], p[1], p[2], t).surface;
  const depth = p => {
    const g = at(p), d = (g.y - p[1]) * g.ny;
    return d > 0 && F.water?.(p[0], p[1], p[2], t).air ? NaN : d;
  };
  const points = chain(now), spans = [];
  let lo = depth(points[0]), deep = 0, first = null;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], hi = depth(b);
    if (lo > 0 && hi > 0) spans.push([a, b]);
    else if ((lo > 0 && hi <= 0) || (lo <= 0 && hi > 0)) {
      const f = lo / (lo - hi), p = mixv(a, b, f), g = at(p);
      // Reject a jump between sheets or a badly curved chord.
      if (g.ny > 0 && Math.abs(g.y - p[1]) < 0.015) {
        spans.push(lo > 0 ? [a, p] : [p, b]);
        if (!first) {
          const u = [g.u || 0, g.v || 0, g.w || 0], n = norm([g.nx, g.ny, g.nz]);
          const old = was && dt > 0 && dt < 0.1 ? chain(was) : null;
          // Same material fraction on the previous bone, in world m/s.
          const v = old && sub(scale(sub(p, mixv(old[i - 1], old[i], f)), 1 / dt), u);
          first = { p: [p[0], g.y, p[2]], n, u, v: v && Math.hypot(...v) < 40 ? v : null };
        }
      }
    }
    lo = hi;
  }
  if (!first) return null;
  for (const [a, b] of spans) deep += Math.hypot(...sub(a, b));
  return { ...first, spans, deep, seconds: 0 };
}

// The scope starts before the character is placed. Finish its marks only
// after skinning, in the same picture, before the debug batch is drawn.
export const handView = new WeakMap();
