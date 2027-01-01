import { clamp, cross, dot, len, toBody, toWorld } from './math.js';
import { GRID } from './hull.js';

export const BALANCE_LIMIT = 1.15; // radians, the existing judge threshold
const pending = new WeakMap();
const solved = new WeakMap();

// upon() reads the centreline in the previous filtered frame. The contact
// frame for this solve arrives later in slopes(). Keep the two separate.
function entry(r) {
  const { R, X, Xr, V, Vr, W } = r;
  return { step: r.n + 1, R: [...R], X: [...X], com: [...Xr], V: [...V], Vr: [...Vr], W: [...W],
    slope: r.cross, reference: r.lean0, filtered: { n: [...r.frame.n], b: [...r.frame.b] }, forward: [...r.T.f] };
}
export function beginBalance(r) {
  if (!r.footContact && !r.gear.lies) pending.set(r, entry(r));
}

const add = (a, b, scale = 1) => a.map((v,i) => v + scale*b[i]);
const at = (p, point) => add(p.X, toWorld(p.R,point,[0,0,0]));
const speed = (p, point, tread = 0) => {
  const v = cross(p.W,point,[0,0,0]);
  v[0] += tread;
  return add(p.V,toWorld(p.R,v,[0,0,0]));
};

// Average the rigid-point velocity and the fluid velocity with the SAME
// wetted patch areas. This is not the drift of a changing wet footprint.
// Use the hull's interpolator with private outputs, leaving r.pu untouched.
function contact(r, p) {
  const H = r.hull, s = r.frame.sense;
  if (!s.ready || !(H.wetted > 0)) return null;
  const { n,t,b } = s.contact, nose = [p.R[0],p.R[3],p.R[6]];
  const normal = toWorld(p.R,r.sheet,[0,0,0]), l = len(normal);
  if (!(l > 1e-9 && 1 - (dot(nose,normal)/l)**2 > 1e-12)) return null;
  const point = [0,0,0], water = [0,0,0], plane = [];
  const sample = { g: r.g, pu: [0,0,0,0,0,0] };
  let area = 0;
  for (let i = 0; i < H.n; i++) {
    const w = H.A[i]*H.wet[i];
    if (!(w > 0)) continue;
    const x = (H.X[i]-(H.at[0]-H.b.length/2))/H.b.length, z = (H.Z[i]-H.at[2])/(2*H.half) + 0.5;
    r.plane.call(sample,clamp(x,0,1)*(GRID-1),clamp(z,0,1),plane);
    area += w;
    point[0] += w*H.X[i]; point[1] += w*H.Y[i]; point[2] += w*H.Z[i];
    for (let j=0;j<3;j++) water[j] += w*sample.pu[j];
  }
  if (!(area > 0)) return null;
  const centre = point.map(v=>v/area), v = speed(p,centre);
  const flow = toWorld(p.R,water.map(x=>x/area),[0,0,0]), rel = add(v,flow,-1);
  return { p: at(p,centre), n:[...n], t:[...t], b:[...b],
    riderSide: dot(add(p.Vr,v,-1),b), side: dot(rel,b), along: dot(rel,t), normal: dot(v,n)-dot(r.sheetFlow,n),
    load: dot(r.pushed,n) };
}

function finish(r, p) {
  const { R, com, slope, reference, filtered, step } = p;
  const side = r.lat[0], fore = r.long[4], lateral = Math.abs(side)>Math.abs(fore);
  const q = [r.footX()+r.shift,r.deck,0], feet = at(p,q), arm = add(com,feet,-1);
  const deck = [R[1],R[4],R[7]], right = [R[2],R[5],R[8]], leg = [...r.T.e];
  const rel = add(p.Vr,speed(p,q,r.treadWas),-1);
  const across = toBody(R,rel,[0,0,0])[2] - cross(p.W,toBody(R,arm,[0,0,0]),[0,0,0])[2];
  // The gate is measured from the fixed centreline, not the pressure
  // point. Its fore-aft channel uses the level nose and vertical.
  const centre = at(p,[r.footX(),r.deck,0]), line = add(com,centre,-1);
  const up = lateral ? filtered.n : [0,1,0], axis = lateral ? filtered.b : p.forward;
  const edge = Math.atan2(dot(line,axis),dot(line,up)), value = lateral ? side : fore;
  const angle = edge - value + Math.sign(value)*BALANCE_LIMIT;
  const limit = up.map((v,i)=>Math.cos(angle)*v+Math.sin(angle)*axis[i]);
  const projected = add(add(centre,up,dot(line,up)),axis,dot(line,axis));
  return { step, time:r.time, side, fore, lateral, slope, reference, edge, centre, limit, projected, com, feet, deck, right, leg,
    pressure:at(p,[r.footX()+r.u[0],r.deck,r.u[1]]), tilt: Math.acos(clamp(dot(deck,leg),-1,1)),
    legForce:r.lastN, reach:r.r.most-r.legLen, beyond:r.bad.air, extension:dot(rel,leg), across,
    wet:r.hull.wetted, face:contact(r,p) };
}
export function recordBalance(r) {
  const p = pending.get(r);
  pending.delete(r);
  if (p && p.step === r.n && r.kind === 'surf' && r.mode === 'stand' && !r.foil && !r.footContact) solved.set(r, finish(r,p));
}
export function takeBalance(r, span) {
  const loss = solved.get(r);
  solved.delete(r);
  // A game tick may have continued with several swimming substeps.
  return loss && r.reason === 'lost balance' && r.n >= loss.step &&
    (r.n-loss.step)*r.h < span ? loss : null;
}
