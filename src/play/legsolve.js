import { G, clamp, dot, gauss, mix, smooth, TUNED } from './parts.js';

// Metres along the physical nose from board COM, except stride (offset),
// side (deck right), deck (up) and the world triples below. Lengths in m,
// extension positive in m/s, compression positive in N. Wet in system weights.
export const legKeys = [
  'n','fore','crouch','trim','stride','stance','ask','back','front','limited','actual','side','deck',
  'raw','goal','previous','until','wantRate','cap','rate','target','length','velocity',
  'demand','top','force','up','gap','loaded','wet',
  'fx','fy','fz','rx','ry','rz','qx','qy','qz','cx','cy','cz','ox','oy','oz'
];

const standing = k => k.kind==='surf' && k.mode==='stand' && k.free &&
  !k.tow && !k.foil && !k.gear.straps && !k.gear.lies && !k.cmd && !k.asked.cmd &&
  !(k.asked.action & 4) && !k.limitSupport && !k.footContact && !k.lost && !k.dry &&
  k.hull.wetted>0 && Number.isFinite(k.hull.wetted) && k.frame.sense.ready;

// Identity only. A snapshot carries no references into a ride.
const source = new WeakMap();

// At the aligned free feet tap. The shuffled root Q and the new length
// target already exist. Neither the body nor the board has advanced yet.
export function legBefore(k, foot) {
  if (!standing(k) || !(k.h>0 && k.r.reserve>0 && k.mr>0 && k.r.height>0 &&
      Number.isInteger(k.until) && k.until>=1 && foot.back<=foot.front)) return;
  const { n, R, X, Xr, deck, until, h, ell:target, ellRate:rate }=k;
  const { fore, crouch }=k.asked, raw=k.legAt(crouch);
  const goal=k.legAt(Math.max(crouch,k.squat,k.arm.near));
  const previous=target-rate*h, wantRate=(goal-previous)/(until*h);
  const reserve=k.reserve/k.r.reserve, cap=mix(.8,1.8,smooth(0,.2,reserve));
  if (!(Math.abs(clamp(wantRate,-cap,cap)-rate)<1e-8)) return;
  const x=k.footX(), stance=x+k.shift;
  const ff=R[0]*R[0]+R[3]*R[3]+R[6]*R[6], rr=R[2]*R[2]+R[5]*R[5]+R[8]*R[8];
  const fr=R[0]*R[2]+R[3]*R[5]+R[6]*R[8];
  const hand=R[1]*(R[5]*R[6]-R[8]*R[3])+R[4]*(R[8]*R[0]-R[2]*R[6])+R[7]*(R[2]*R[3]-R[5]*R[0]);
  if (!(Math.abs(ff-1)+Math.abs(rr-1)+Math.abs(fr)+Math.abs(hand-1)<1e-6 &&
      k.u[0]>=foot.back && k.u[0]<=foot.front &&
      Number.isFinite(reserve+raw+fore+foot.ax+foot.back+foot.front+x+stance+k.refs[8]+k.stride))) return;
  // The current T.feet is empty here. Only the previous leg load and the
  // corresponding raw water sample survive for interval history.
  const s=k.frame.sense, priorWet=s.valid ? dot(s.raw,s.normal) : NaN;
  const priorN=Number.isFinite(priorWet) && k.lastN>=0 && Number.isFinite(k.lastN) ? k.lastN : NaN;
  const b=Object.freeze({
    n,fore,crouch,trim:x+k.refs[8],stride:k.stride,stance,
    ask:x+foot.ax,back:x+foot.back,front:x+foot.front,limited:x+clamp(foot.ax,foot.back,foot.front),
    point:x+k.u[0],pointSide:k.u[1],deck,
    raw,goal,previous,until,wantRate,cap,rate,target,
    fx:R[0],fy:R[3],fz:R[6],rx:R[2],ry:R[5],rz:R[8],
    qx:X[0]+stance*R[0]+deck*R[1],
    qy:X[1]+stance*R[3]+deck*R[4],
    qz:X[2]+stance*R[6]+deck*R[7],
    cx:Xr[0],cy:Xr[1],cz:Xr[2],ox:X[0],oy:X[1],oz:X[2],
    priorN,priorWet,fresh:smooth(0,.15,reserve)
  });
  source.set(b,k);
  return b;
}

// On a chart row after the matching substep. Zero leg force with hull
// support is a measurement. Only the delivered pressure point disappears.
export function legAfter(k, before) {
  if (!before || source.get(before)!==k || k.n!==before.n+1 || !standing(k)) return;
  const { fresh, priorN, priorWet, point, pointSide, ...b }=before;
  const { T, stem, lastN:force, legLen:length, mr, r }=k;
  const wet=dot(k.pushed,k.frame.sense.contact.n), up=-T.feet[1], velocity=stem.o[0];
  if (!(wet>0 && length>1e-6 && force>=0 && b.target===k.ell &&
      Math.abs(T.P[0]-point)+Math.abs(T.P[1]-b.deck)+Math.abs(T.P[2]-pointSide)<1e-8 &&
      Math.abs(b.cx-b.qx-length*T.e[0])+Math.abs(b.cy-b.qy-length*T.e[1])+
      Math.abs(b.cz-b.qz-length*T.e[2])<1e-7)) return;
  // Same strength law and pre-solve reserve as legs(). The leg stop
  // was computed by that solve. Tangential grip never changes its N.
  const top=Math.min(r.push,TUNED.MUSCLE.strength(length/r.height*1.8))*mix(.5,1,fresh)*mr*G+k.stop;
  if (!(top>0 && force<=top && (force>0 || up===0))) return;
  const demand=force===0 || force===top ? gauss(stem.m,stem.y)[0] : force;
  const loaded=+(force>0 && up>0);
  const row={...b,length,velocity,demand,top,force,up:up===0 ? 0 : up,gap:+(force===0),loaded,wet,
    actual:loaded ? point : NaN,side:loaded ? pointSide : NaN};
  for (const key of legKeys) {
    if (!loaded && (key==='actual' || key==='side')) continue;
    if (!Number.isFinite(row[key])) return;
  }
  return Object.freeze(row);
}
