// Ella's lidded cup and Fabriel's baguette. Both are just for show.
// The rider supplies the resting position of the lips. The prop asks for
// a pose before solve, then follows the actual joints for drawing.
import { add, sub, scale, cross, dot, norm } from '../math.js'; import { Mesh } from '../life/figures.js'; import { BI, qrot, qmul, qbetween, EDGE, shaken, slerp, facing, ss, clamp, compileLater } from './body.js'; import { moves, place, keepDry, passenger } from './keep.js'; import { WATER, setAir, over } from './air.js'; import { things, plain, ring } from './theirs.js';
const len = v => Math.hypot(...v), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), UP = [0, 1, 0], flip = p => [p[0], p[1], -p[2]], rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const level = v => { const l = Math.hypot(v[0], v[2]); return l > 1e-3 ? [v[0] / l, 0, v[2] / l] : [1, 0, 0]; };
const out = (rig, S) => { const n = norm(cross(rig.stem, rig.dir)); return S === 'R' ? n : flip(n); }; // out of the palm
// When he has nothing to do: a performance of so many seconds, now and then. Broken off at once when he is wanted or turns hard
export const QUIET = { first: 2.7, least: 45, most: 90, calm: 0.35, wild: 0.9 };
export const quiet = (secs, seed) => { let left = QUIET.first, turns = 0, q0 = null; const o = { t: -1, k: 0, step(pose, on, b, may) {
  const q = pose.q || [0, 0, 0, 1], rest = pose.rest || 0; if (!on) { o.t = -1; o.k = 0; turns = 0; } else if (b > 0 && q0) { const d = Math.min(1, Math.abs(q.reduce((s, x, i) => s + x * q0[i], 0))); turns += (2 * Math.acos(d) / b - turns) * (1 - Math.exp(-b / 0.2)); } q0 = [...q]; left -= b;
  if (o.t < 0 && o.k === 0 && left <= 0 && may && rest > secs + 0.4 && turns < QUIET.calm) { o.t = 0; seed = seed * 16807 % 2147483647; left = QUIET.least + (QUIET.most - QUIET.least) * seed / 2147483647; } else if (o.t >= 0) { o.t += b; if (o.t > secs || !may || !(rest > 0) || turns > QUIET.wild) o.t = -1; }
  o.k = clamp(o.k + (o.t >= 0 ? b / 0.3 : -b / 0.35), 0, 1); if (o.t >= 0) o.at = o.t; return o; } }; return o; }; // at: how far the performance is, or was; k: how much of it he does
// ---------- the cup: 0 the middle of its bottom, y up, the hole in the lid on the side of -x, which is hers
export const CUP = { high: 0.112, low: 0.0285, wide: 0.0375, hold: 0.058 }; // m: height with the lid, radius below and above, how high she holds it
const cup = H => () => { const m = new Mesh(), { high: h, low: a, wide: w } = CUP, t = h - 0.014, at = y => a + (w - a) * y / t, W = rgb(H.navy), L = rgb(H.ice); m.loft([ring(a - 0.003, 0), ring(a, 0.002), ring(at(0.030), 0.030)], W); m.loft([ring(at(0.030) + 0.0016, 0.030), ring(at(0.031) + 0.0022, 0.032), ring(at(0.074) + 0.0022, 0.074), ring(at(0.076) + 0.0016, 0.076)], L); m.loft([ring(at(0.076), 0.076), ring(at(t), t)], W); m.loft([ring(w + 0.0018, t - 0.003), ring(w + 0.0026, t), ring(w + 0.0020, t + 0.005), ring(w - 0.003, t + 0.0062), ring(w - 0.005, h - 0.002), ring(w - 0.008, h), ring(w - 0.011, h - 0.004)], L); m.ball([-0.021, h - 0.0035, 0], [0.0035, 0.0012, 0.006], [28, 30, 44], 0, 0, 8); return m; };
export const SIP = { up: 0.9, drinks: 2.0, out: 2.7, holds: 4.0, checks: 1.7 }; // s: at her lips, she has drunk, it is held out to the sea, to when; how long she looks at it when she has come up
export function createCup(gl, { hues, mouth, belt }) {
  const O = { S: 'L' }, W = things(gl, { cup: cup(hues) }), S = createSteam(gl), Q = quiet(SIP.holds, 71); let mode0 = '', since = 9, looks = 9, T = null, hold = null, tilt = 0, U = null, clock = 0, cold = false;
  const K = {
    ...plain, get arm() { return Q.k; }, get when() { return Q.t; }, get at() { return T?.p; }, get q() { return T?.q; }, get checks() { return looks < SIP.checks; }, get steams() { return cold; }, get away() { return O.at; },
    ask(fig, pose, A, dt, on, far) {
      const m = pose.mode || 'stand', l = A.L, rope = m === 'tow' && !pose.bar && !!l.grip /* she holds it with one hand and has the cup in the other */, held = !!pose.bar || !!l.grip && !rope, limp = m === 'fallen' || m === 'swim', b = dt > 0 ? pose.beat ?? dt : 0; const came = m === 'swim' && mode0 !== 'swim'; since = on ? m === mode0 ? since + dt : 0 : 9; mode0 = m; clock = pose.t || 0;
      if (!on) looks = 9; else if (limp) { if (came) looks = 0; } else looks = 9; looks += dt;
      moves(O, held ? 1 : 0, held, on, dt, since); Q.step(pose, on, b, m === 'stand' && !held && O.at === 0 && !O.g); const c = fig.solved, g = ss(0, 1, O.g), C = v => qrot(A.chest, v); tilt = 0; if (!c || !l.hand || held) return;
      const sh = far(c.joints.L.shoulder), has = O.at ? 0 : 1 - g; if (rope) l.hold = O.at ? 1 : g; if (m === 'prone' && has) keepDry(pose, l, 0.05, far); /* she paddles with it in her fist, the lid out of the water */ if (has && m !== 'fallen' && m !== 'swim' && m !== 'prone' && m !== 'kneel') { l.hand = mix(l.hand, add(sh, C([0.30, -0.24, 0.02])), 0.70 * has); l.elbow = norm(mix(l.elbow, C([-0.35, -0.9, -0.25]), 0.7 * has)); } if (has) { l.palm = norm(mix(l.palm, C([0.35, 0, 0.94]), 0.9 * has)); l.curl = Math.max(l.curl || 0, 0.52 * has); }
      if (g > 0) { const d = sub(far(place(fig, c, belt.b, add(belt.p, [0, 0.05, 0]))), sh); l.hand = mix(l.hand, add(sh, scale(d, Math.max(0.2, len(d) - 0.07) / len(d))), g); }
      if (hold && has) { const t = Q.at || 0, up = Q.k * ss(0, SIP.up, t) * ss(SIP.drinks + 0.5, SIP.drinks, t), o = Q.k * ss(SIP.drinks, SIP.out, t), by = (fig.rig.by || [])[BI.handL] || 1;
        if (up > 0) { tilt = up * (0.12 + 0.42 * ss(SIP.up - 0.1, SIP.up + 0.5, t)); const F = level(qrot(c.q[BI.head], [1, 0, 0])), q = facing(add(scale(F, Math.cos(tilt)), scale(UP, Math.sin(tilt))), add(scale(UP, Math.cos(tilt)), scale(F, -Math.sin(tilt)))), p = sub(place(fig, c, 'head', mouth), qrot(q, scale([-CUP.wide + 0.008, CUP.high, 0], by))); l.hand = mix(l.hand, far(sub(p, hold)), up); l.elbow = norm(mix(l.elbow, C([0.25, -0.85, -0.45]), up)); l.palm = norm(mix(l.palm, C([-0.1, 0, 1]), up)); A.gaze = norm(mix(A.gaze, add(F, [0, 0.10, 0]), 0.8 * up)); A.look = null; }
        if (o > 0) { l.hand = mix(l.hand, add(sh, add(scale(level(qrot(c.q[BI.head], [1, 0, 0])), 0.50), [0, -0.03, 0])), o); l.elbow = norm(mix(l.elbow, C([0, -0.95, -0.3]), o)); }
        const w = ss(0, 0.4, looks) * ss(SIP.checks, SIP.checks - 0.4, looks); if (w > 0) { l.hand = mix(l.hand, add(far(c.head), add(scale(level(sub(c.head, c.hips)), 0.34), [0, 0.10, 0])), w); l.elbow = norm(mix(l.elbow, C([0.1, -0.9, -0.3]), w)); if (T) { A.gaze = norm(mix(A.gaze, norm(sub(add(T.p, scale(qrot(T.q, UP), CUP.high)), c.head)), 0.9 * w)); A.look = null; } } } // the lid has held
    },
    set(fig, pose, s) {
      const by = (fig.rig.by || [])[BI.handL] || 1, q = s.q[BI.handL], G = s.joints.L.grip, limp = pose.mode === 'fallen', body = qrot(pose.q || [0, 0, 0, 1], UP), stem = qrot(q, flip(fig.rig.stem)), n = qrot(q, out(fig.rig, 'L')), F = level(qrot(s.q[BI.head], [1, 0, 0]));
      let u = limp ? stem : norm(add(UP, scale(body, 0.18))); u = norm(add(scale(u, Math.cos(tilt)), scale(F, -Math.sin(tilt)))); U = U && since > 0 ? norm(mix(U, u, 0.5)) : u; const X = norm(sub(F, scale(U, dot(F, U)))); let r = facing(X, U), p = add(G, add(scale(n, 0.016 * by), scale(U, -CUP.hold * by))); hold = sub(p, s.joints.L.wrist);
      const w = ss(0, 1, O.k); if (w > 0) { r = slerp(r, qmul(s.q[BI[belt.b]], facing(belt.x, belt.up)), w); p = mix(p, place(fig, s, belt.b, belt.p), w); } T = { kind: 'cup', p, q: r, size: by }; cold = !fig.warm && !pose.deep && !limp && w < 0.5; if (cold) S.at(add(p, qrot(r, [-0.021 * by, CUP.high * by, 0])), fig.wind || [0, 0, 0], clock);
    },
    draw(view) { if (!T) return; const d = len(sub(view.eye, T.p)); if (d < 80) W.draw(view, [T]); if (cold && d < 16) S.draw(view); },
    dispose() { W.dispose(); S.dispose(); }
  };
  return K;
}
// ---------- a little steam from the hole in the lid: soft puffs, blown by the air as she feels it. No corners are stored
const PUFFS = 26, SVS = `#version 300 es
precision highp float;uniform mat4 uVP;uniform vec3 uTip,uEye;uniform vec4 uAir;out vec2 vC;out float vA;
${WATER}
void main(){int k=gl_VertexID/6,j=gl_VertexID%6;vec2 c=vec2(j==1||j==2||j==4?1.:-1.,j==2||j==4||j==5?1.:-1.);float a=fract(uAir.w*1.1+float(k)/${PUFFS}.),h=fract(sin(float(k)*12.99)*437.5),v=length(uAir.xyz);vec3 w=uAir.xyz/max(v,1e-3)*min(v,3.5);
 vec3 p=uTip+w*a*a*.30+vec3(sin(uAir.w*2.+h*6.3)*.010*a,.13*a/(1.+.25*v),cos(uAir.w*1.7+h*9.)*.010*a),z=normalize(uEye-p),x=normalize(cross(vec3(0,1,0),z)),y=cross(z,x);float r=.009+.042*a;vC=c;vA=smoothstep(0.,.12,a)*(1.-a)*.50/(1.+.05*v);gl_Position=seen(uVP,p+(x*c.x+y*c.y)*r,uEye,0.);}`, SFS = `#version 300 es
precision highp float;in vec2 vC;in float vA;out vec4 o;uniform vec3 uSky,uSunCol;uniform float uExp;void main(){float d=dot(vC,vC);if(d>1.)discard;vec3 c=(uSky*1.0+uSunCol*.30)*uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);float a=vA*(1.-d)*(1.-d);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*a,a);}`;
export const steamCode = [SVS, SFS];
function createSteam(gl) {
  let P = null, vao = null, tip = null, air = null; return {
    at(p, wind, t) { tip = p; air = [...wind, t % 1000]; },
    draw(view) { if (!gl || !tip) return; if (!vao) { vao = gl.createVertexArray(); compileLater(gl, ...steamCode).then(p => { P = p; }, () => {}); } if (!P) return; const { p, u } = P; gl.useProgram(p); setAir(gl, u, view); /* the sheet of water, for seen(); its uAir is another one and is set below */ gl.uniformMatrix4fv(u.uVP, false, view.vp); gl.uniform3fv(u.uEye, view.eye); gl.uniform3fv(u.uTip, tip); gl.uniform4fv(u.uAir, air); gl.uniform3fv(u.uSky, view.sky); gl.uniform3fv(u.uSunCol, view.sunCol); gl.uniform1f(u.uExp, view.exposure ?? 0.92); gl.bindVertexArray(vao); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, 6 * PUFFS); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null); },
    dispose() { if (vao) gl.deleteVertexArray(vao); if (P) gl.deleteProgram(P.p); P = vao = null; } };
}
// ---------- Fabriel. Dimensions in metres and timings in seconds, estimated.
// The grip is the origin. +y runs up the loaf and the slashes face +x.
// Each score has a browned raised lip and a pale split recessed in the crust.
export const BREAD = { tip: 0.19, bitten: 0.171, lips: 0.84, bite: 1.07, lower: 1.22, back: 2.12, all: 2.85 };
function baguette(cut) {
  const m = new Mesh(), rows = [], colours = [];
  const row = (y, r, slash = 0, lip = 0, pale = 0) => {
    rows.push(ring(r, y, 12).map(([x, , z], j) => {
      const a = j * Math.PI / 6, face = Math.cos(a), w = ss(0.18, 0.95, face);
      const speckle = Math.sin(13 * j + 373 * y) * 0.6 + Math.sin(123 * y - 11 * j) * 0.4;
      const k = 1 + 0.028 * speckle + w * lip;
      const toast = 0.48 + 0.23 * face + 0.12 * speckle - 0.15 * Math.cos(64 * y) - 1.8 * w * Math.max(0, lip);
      const crumb = cut && y >= BREAD.bitten;
      colours.push(mix(mix([145, 59, 15], [250, 163, 56], clamp(toast, 0, 1)), [255, 228, 161], crumb ? 0.96 : pale * w));
      return [k * x + 0.003 * Math.cos(18 * y), y + slash * z + (crumb ? 0.003 * speckle : 0), 0.94 * k * z];
    }));
  };
  row(-0.18, 0.008); row(-0.169, 0.023); row(-0.142, 0.033);
  for (const y of [-0.096, -0.025, 0.046, 0.117]) {
    const r = 0.037 - 0.18 * y * y;
    row(y - 0.021, r, 0.47); row(y - 0.010, r, 0.47, 0.11);
    row(y - 0.005, r, 0.47, -0.09, 0.87); row(y + 0.003, r, 0.47, -0.14, 1);
    row(y + 0.011, r, 0.47, 0.07, 0.22); row(y + 0.021, r, 0.47);
  }
  row(0.158, 0.029);
  if (cut) { row(0.168, 0.026); row(BREAD.bitten, 0.024); row(BREAD.bitten, 0.011); }
  else { row(0.176, 0.023); row(0.186, 0.014); row(BREAD.tip, 0.006); }
  const heel = [172, 83, 24];
  colours.push(heel, cut ? [255, 225, 152] : heel);
  let i = 0;
  return m.loft(rows, () => colours[i++]);
}
const loaf = () => baguette(false), bitten = () => baguette(true);
export const SHAPES = { cup: cup({ navy: '#000000', ice: '#ffffff' }), loaf, bitten };
const inHand = facing([0, 0, 1], [0.26, 0.95, -0.12]);
const palm = (rig, s) => add(s.joints.R.grip, qrot(s.q[BI.handR], add(scale(out(rig, 'R'), 0.021), scale(rig.dir, 0.012))));
export function createBread(gl, mouth) {
  const W = things(gl, { loaf, bitten }), O = { S: 'R' }, B = BREAD;
  const teeth = add(mouth, [0.026, 0, 0.075]), across = facing([1, 0, 0], [0, 0, -1]);
  let Q = quiet(B.all, 113), bread, cut = false, tip = B.tip, arm = 0, transfer = 0, since = 0;
  let before, carried = 0;
  const K = {
    ...plain, passenger: true, get arm() { return arm; }, get when() { return Q.t; }, get away() { return O.at ?? 1; },
    get at() { return bread?.p; }, get q() { return bread?.q; }, get bitten() { return cut; },
    ask(fig, pose, A, dt, on, far) {
      if (!on) { Q = quiet(B.all, 113); cut = false; }
      const r = A.R, c = fig.solved, f = fig.felt, st = fig.styleAt;
      const ride = passenger(pose, A);
      carried = 0;
      if (!on || ride === null) before = undefined;
      if (ride !== null) {
        // Take the loaf crosswise from the teeth, bring it clear of his
        // cheek, turn the tip in for a bite and put it back before regripping.
        before ??= cut;
        const t = ride, reach = fig.from ? 0 : ss(0, 0.42, t) * ss(3.46, 3.04, t);
        const out = ss(0.52, 1.02, t) * ss(2.94, 2.44, t);
        carried = reach * ss(0.42, 0.52, t) * ss(3.04, 2.94, t);
        arm = carried * ss(1.10, 1.68, t) * ss(2.38, 1.98, t);
        cut = before || t >= 1.86;
        O.at = O.k = 1 - carried; O.g = transfer = since = 0;
        const open = ss(1.39, 1.68, t) * ss(1.89, 1.76, t);
        const chew = ss(1.86, 1.98, t) * ss(2.87, 2.63, t);
        K.bite = open ? [0.13, open] : chew ? [0.015 - 0.043 * Math.cos(15 * (t - 1.86)), chew] : [-0.032, O.k];
        if (!reach) return;
        const lip = place(fig, c, 'head', mouth), face = c.q[BI.head];
        const side = add(lip, qrot(face, [0.12, 0.035, 0.32]));
        const end = before ? B.bitten : B.tip + (B.bitten - B.tip) * ss(1.78, 1.88, t);
        const bite = add(lip, qrot(face, scale(norm([0.71, -0.10, 0.70]), end)));
        const goal = mix(place(fig, c, 'head', teeth), mix(side, bite, arm), out);
        r.grip = far(mix(c.joints.R.grip, goal, reach));
        r.hand = mix(r.hand, far(add(goal, sub(c.joints.R.wrist, c.joints.R.grip))), reach);
        r.elbow = norm(mix(r.elbow, qrot(pose.q, [-0.1, 0.40, 1]), reach));
        r.palm = norm(mix(r.palm, qrot(face, [-0.6, 0.25, -0.8]), reach));
        r.curl += (0.50 - r.curl) * reach;
        return;
      }
      // Keep it crosswise in the teeth when the hands have another job.
      // The arm response is the last value appended by body.answers().
      const busy = pose.mode !== 'stand' || !!(pose.bar || pose.hands || pose.limbs || pose.flies || pose.tied ||
        pose.touch || pose.wall || pose.deep || pose.arms || pose.rows || pose.told || pose.sip || r.grip || A.L.grip ||
        st?.tube || !r.hand || !A.L.hand);
      const safe = !busy && !fig.from && (pose.effort || 0) < 0.85 && !st?.cheer && !st?.back && (!pose.style || pose.style === 'trim') &&
        Math.abs(pose.look || 0) < 0.35 && (pose.crouch || 0) < 0.72 && pose.mood !== 'panic' &&
        (!pose.face || over(pose.face, r.hand) > 0.34 && over(pose.face, A.L.hand) > 0.34) &&
        (!f || Math.abs(f[19]) < EDGE.hand[0] && !shaken(f) && f[3] < 0.38 && f[0] > 0.35 && f[0] < 1.65);
      since = on && !busy ? since + dt : 0;
      // Delay taking it until both hands are free. Never reach for it during a turn.
      moves(O, busy ? 1 : 0, busy, on, dt, safe ? since : 0);
      if (busy) O.k = 1; // the handle or water reach already owns the hand
      if (!safe) O.g = 0;
      transfer = ss(0, 1, O.g);
      // Trim is the ride's own calm signal. A live standing ride has rest=0.
      const may = safe && !O.at && !transfer;
      Q.step({ q: pose.q, rest: pose.style === 'trim' ? B.all + 1 : pose.rest }, on, dt > 0 ? pose.beat ?? dt : 0, may);
      if (!may) Q.at = undefined; // do not resume a cancelled bite
      if (Q.t === 0) tip = cut ? B.bitten : B.tip;
      const t = Q.at || 0, k = may ? Q.k : 0;
      arm = k * ss(0, B.lips, t) * ss(B.back, B.lower, t);
      K.bite = [-0.032, ss(0, 1, O.k)];
      if (!safe || O.at && !transfer) return;
      // Work in the rider's moving frame. The last solved mouth and palm
      // travel many centimetres in a frame. Never change gaze or invent a grip.
      const face = c.q[BI.head], take = Math.max(arm, transfer), carry = O.at ? transfer : 1;
      r.curl = Math.max(r.curl, 0.46 * carry);
      const palmUp = qrot(A.chest, [0.26, 0.3, -0.9]);
      r.palm = norm(mix(r.palm, mix(palmUp, qrot(face, transfer ? [-0.90, 0.3, 0] : [0.50, -0.05, -1]), take), carry));
      if (take) {
        const to = norm(add(qrot(face, [0.78, -0.54, 0.22]), qrot(c.q[BI.chest], [0.10, 0, 0.40])));
        const goal = transfer ? place(fig, c, 'head', teeth) : add(place(fig, c, 'head', mouth), scale(to, tip + 0.004));
        const wrist = sub(goal, sub(palm(fig.rig, c), c.joints.R.wrist));
        const arc = 4 * take * (1 - take);
        r.hand = add(mix(r.hand, add(A.hips, sub(far(wrist), far(c.hips))), take), qrot(A.chest, [0.14 * arc, 0, 0.07 * arc]));
        r.elbow = norm(mix(r.elbow, qrot(A.chest, [0.21, -0.85, 0.54]), take));
      }
      if (k) {
        const open = ss(B.lips - 0.24, B.lips, t) * ss(B.bite + 0.08, B.bite - 0.04, t);
        const chew = ss(B.bite, B.lower, t) * ss(B.all, B.all - 0.32, t);
        K.bite = open > chew ? [-0.029, k * open] : [-0.009 + 0.009 * Math.cos(13 * (t - B.bite)), k * chew];
      }
    },
    set(fig, pose, s) {
      const w = ss(0, 1, O.k), head = s.q[BI.head];
      let at = place(fig, s, 'head', teeth), rot = qmul(head, across);
      if (carried) {
        at = mix(at, s.joints.R.grip, carried);
        const toward = norm(sub(place(fig, s, 'head', mouth), at));
        rot = qmul(slerp([0, 0, 0, 1], qbetween(qrot(rot, UP), toward), arm), rot);
      } else if (w < 1) {
        at = mix(palm(fig.rig, s), at, w);
        const carry = qmul(s.q[BI.chest], inHand);
        rot = slerp(carry, rot, Math.max(w, transfer));
        if (arm) {
          const d = sub(place(fig, s, 'head', mouth), at);
          rot = qmul(slerp([0, 0, 0, 1], qbetween(qrot(rot, UP), norm(d)), arm), rot);
          if (Q.t >= B.bite && arm === 1 && Math.abs(len(d) - B.tip) < 0.024) cut = true;
        }
      }
      bread = { kind: cut ? 'bitten' : 'loaf', p: at, q: rot, size: 1 };
    },
    draw(view) { if (bread && len(sub(view.eye, bread.p)) < 80) W.draw(view, [bread]); },
    dispose() { W.dispose(); }
  };
  return K;
}
