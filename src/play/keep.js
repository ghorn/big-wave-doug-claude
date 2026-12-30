// What a rider never puts down: a paper cone in the right hand, something hand-rolled in the left (way.keeps in his file). It only looks: nothing here weighs anything or pushes anybody.
// Standing he has both in his hands; holding a wing or a rope they are held against it. When he needs his hands, lying, kneeling and swimming, the cone sticks in the neck of his suit and the other between his lips; he puts them there and takes them again with the hand they belong to.
// Under water it goes out: no glow and no smoke, a few bubbles. On the next ride it burns again.
import { add, sub, scale, dot, norm } from '../math.js'; import { BI, qrot, qmul, slerp, facing, ss, clamp, compileLater } from './body.js';
const len = v => Math.hypot(...v), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), flip = p => [p[0], p[1], -p[2]];
const TAKE = 0.26, BACK = 0.34, WAIT = 0.55; // s: to the place, from it again, and how long after he stood up
// Where they are put, in the resting body: [bone, place, which way it stands, which way its front looks]
const PUT = { cone: ['chest', [-0.135, 1.497, 0.072], norm([-0.62, 1, 0.42]), [1, 0.4, 0.5]], roll: ['head', null, norm([0.82, -0.16, -0.46]), [0, 1, 0]] };
export function createKeep(gl, { mouth, point = [0, 0, 0] }) {
  PUT.roll[1] = add(mouth, scale(PUT.roll[2], 0.030));
  const T = { cone: { S: 'R' }, roll: { S: 'L' } }; let was = -1, mode0 = '', since = 9, lit = 1, deep = false, D = null, vao = null, tip = null, tail = null, t = 0;
  const place = (fig, s, b, p) => { const i = BI[b], by = fig.rig.by ? fig.rig.by[i] : 1; return add(s.o[i], qrot(s.q[i], scale(sub(p, fig.rig.org[i]), by))); };
  const keep = {
    glow: 1, T, fill: 1, rim: null, axis: null, tip: null, dir: null, wide: 0.054, // rim, axis: the middle of the cone's rim and the way it opens, wide: its radius; tip, dir: the end that burns and the way it points; all in the world. fill: how much is left in the cone, 1 to 0
    heap() { return keep.fill >= 1 ? [0, 0, 0, 0] : [...point, keep.fill > 0 ? 0.55 + 0.45 * keep.fill : 0.001]; },
    // Before the limbs are worked out: which hand goes where. a: what aim() asks for, far(p): a place in the world as aim() knows it
    ask(fig, pose, a, dt, on, far) {
      const m = pose.mode || 'stand', free = m === 'stand' || m === 'tow' || m === 'fallen' || !!pose.bar; since = on ? m === mode0 ? since + dt : 0 : 9; mode0 = m; deep = !!pose.deep; if (deep) lit = 0; else if (m !== 'fallen' && m !== 'swim' && !(pose.wet > 0.95)) lit = Math.min(1, on ? lit + dt / 0.5 : 1);
      for (const k in T) { const o = T[k], want = free ? 0 : 1, l = a[o.S], held = !!l.grip; if (!on || o.at === undefined) { o.at = o.k = want; o.g = 0; } const goes = want !== o.at && (want || held || since > WAIT); if (goes && held) o.at = want; o.g = clamp(o.g + (goes && !held ? dt / TAKE : -dt / BACK), 0, 1); if (goes && o.g >= 1) o.at = want; o.k = clamp(o.k + (o.at ? dt : -dt) / 0.10, 0, 1);
        const g = ss(0, 1, o.g); if (g > 0 && fig.solved && l.hand && !held) { const [b, p] = PUT[k], to = far(place(fig, fig.solved, b, p)), sh = far(fig.solved.joints[o.S].shoulder), d = sub(to, sh); l.hand = mix(l.hand, add(sh, scale(d, Math.max(0.2, len(d) - 0.085) / len(d))), g); }
        if (!o.at && !held) { const z = o.S === 'R' ? 1 : -1, w = 1 - g; l.palm = norm(add(scale(l.palm, 0.25), qrot(a.chest, k === 'cone' ? [0.25, 0.10, -z] : [0.05, -0.55, -0.8 * z]))); if (k === 'roll') l.curl = Math.max(l.curl, 0.34); else a.keeps = w; } }
    },
    // After it: where both are now, as two bones more
    set(fig, pose, s) {
      const J = fig.rig.J, size = (fig.rig.by || [])[BI.handR] || 1, now = {}, bar = !!pose.bar || (pose.mode === 'tow' && !!pose.hands), apart = sub(s.joints.R.grip, s.joints.L.grip), out = scale(apart, 1 / Math.max(0.05, len(apart))); // out: from the left hand to the right; against a bar the two lean away from each other, and his face stays free
      { const q = s.q[BI.handR], F = qrot(q, fig.rig.stem), H = qrot(q, fig.rig.dir), g = s.joints.R.grip, up = [0, 1, 0]; let U = bar ? norm(add(scale(up, 1.6), out)) : norm(add(F, scale(up, 0.8))); if (dot(U, up) < -0.2 && pose.mode !== 'fallen') U = norm(add(U, scale(up, 0.6)));
        now.cone = { q: facing(H, U), p: bar ? add(g, add(scale(out, 0.030 * size), scale(U, 0.098 * size))) : g }; }
      { const q = s.q[BI['fingL']], d = flip(fig.rig.dir), n = flip(palm(fig.rig)), f = flip(fig.rig.stem), kn = flip(J.knuckle); const p = add(kn, add(scale(d, 0.020), scale(f, 0.011))), i = BI['fingL'], by = fig.rig.by ? fig.rig.by[i] : 1, U = norm(add(qrot(q, add(add(scale(n, -1), scale(f, 0.35)), scale(d, 0.30))), bar ? add([0, 1.6, 0], scale(out, -1.1)) : [0, 0, 0])); /* against a bar it stands up from the fist */ now.roll = { q: facing(qrot(q, f), U), p: add(s.o[i], qrot(q, scale(sub(p, kn), by))) }; }
      for (const k in T) { const o = T[k], [b, p, up, ahead] = PUT[k], w = ss(0, 1, o.k ?? 0), i = BI['held' + o.S]; let { q, p: at } = now[k]; if (w > 0) { const Q = s.q[BI[b]]; q = slerp(q, qmul(Q, facing(ahead, up)), w); at = mix(at, place(fig, s, b, p), w); } s.q[i] = q; s.o[i] = at; }
      t = pose.t || 0; const v = len(fig.wind || [0, 0, 0]); keep.glow = lit * (0.30 + 0.70 * ss(2, 15, v)) * (0.86 + 0.14 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1)); { const q = s.q[BI.heldR]; keep.axis = qrot(q, [0, 1, 0]); keep.rim = add(s.o[BI.heldR], scale(keep.axis, 0.135 * size)); } tip = add(s.o[BI.heldL], qrot(s.q[BI.heldL], [0, 0.082 * size, 0])); tail = fig.wind || [0, 0, 0]; keep.tip = tip; keep.dir = qrot(s.q[BI.heldL], [0, 1, 0]); keep.wide = 0.054 * size;
    },
    draw(view) {
      if (!gl || !tip || (lit < 0.05 && !deep)) return; if (!vao) { vao = gl.createVertexArray(); compileLater(gl, VS, FS).then(P => { D = P; }, () => {}); } if (!D) return; const d = len(sub(view.eye, tip)); if (d > 26) return;
      const { p, u } = D; gl.useProgram(p); gl.uniformMatrix4fv(u.uVP, false, view.vp); gl.uniform3fv(u.uEye, view.eye); gl.uniform3fv(u.uTip, tip); gl.uniform4f(u.uAir, ...tail, t % 1000); gl.uniform4f(u.uHow, lit, deep ? 1 : 0, 2 / (gl.drawingBufferHeight * Math.hypot(view.vp[1], view.vp[5], view.vp[9])), view.exposure ?? 0.92); gl.uniform3fv(u.uSky, view.sky); gl.uniform3fv(u.uSunCol, view.sunCol);
      gl.bindVertexArray(vao); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); if (deep) gl.drawArrays(gl.TRIANGLES, 0, 6 * 7); else gl.drawArrays(gl.TRIANGLE_STRIP, 0, 2 * (N + 1)); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
    },
    dispose() { if (vao) gl.deleteVertexArray(vao); if (D) gl.deleteProgram(D.p); D = vao = null; }
  };
  return keep;
}
const palm = rig => norm(sub(sub(rig.thumb.grip, rig.J.wrist), scale(rig.dir, dot(sub(rig.thumb.grip, rig.J.wrist), rig.dir))));
// The thread: where the smoke of the last second is now, blown by the air as he feels it, rising a little, and wound by its own small eddies. No corners are stored: the vertex number says which.
const N = 40;
const VS = `#version 300 es
precision highp float;uniform mat4 uVP;uniform vec3 uEye,uTip;uniform vec4 uAir,uHow;out float vA,vX;out vec2 vC;
vec3 way(float a){float v=length(uAir.xyz),r=a*(.012+.10*a)*(1.+.10*v);vec3 p=uTip+uAir.xyz*a+vec3(0.,.24*a+.10*a*a,0.);float q=uAir.w*(2.+.9*v)-a*(7.+3.2*v);return p+r*vec3(sin(q)+.5*sin(1.7*q+1.),.7*sin(1.3*q+2.),cos(q*.9)+.5*sin(2.1*q));}
void main(){if(uHow.y>.5){int k=gl_VertexID/6,c=gl_VertexID%6;vec2 e=vec2(c==1||c==2||c==4?1.:-1.,c==2||c==4||c==5?1.:-1.);float f=float(k),a=fract(uAir.w*(.55+.07*f)+f*.37),r=.0035+.0045*fract(f*.618);vec3 p=uTip+vec3(.03*sin(uAir.w*5.+f*2.),.42*a,.03*cos(uAir.w*4.3+f*3.))*vec3(a+.2,1.,a+.2),V=normalize(uEye-p),R=normalize(cross(vec3(0,1,0),V)+1e-5);p+=(R*e.x+cross(V,R)*e.y)*r;vC=e;vX=1.;vA=.55*sin(3.1416*a);gl_Position=uVP*vec4(p,1.);return;}
 float u=float(gl_VertexID/2)/${N}.,s=float(gl_VertexID%2)*2.-1.,v=length(uAir.xyz),life=min(1.5,2.6/max(v,.9)),a=u*life;vec3 p=way(a),d=way(a+.01*life)-p,V=normalize(uEye-p),W=normalize(cross(d,V)+1e-6);float w=.0022+.020*u,px=uHow.z*distance(uEye,p),W0=max(w,.8*px);vC=vec2(s,0.);vX=0.;vA=uHow.x*min(1.,w/W0*1.4)*.52*pow(1.-u,1.6)*smoothstep(0.,.02,u);gl_Position=uVP*vec4(p+W*s*W0,1.);}`;
const FS = `#version 300 es
precision highp float;in float vA,vX;in vec2 vC;uniform vec3 uSky,uSunCol;uniform vec4 uHow;out vec4 o;void main(){float a=vA;if(vX>.5){float r=length(vC);if(r>1.)discard;a*=.25+.75*smoothstep(.55,.95,r);}else a*=1.-vC.x*vC.x;vec3 c=(uSky*.55+uSunCol*.30)*uHow.w;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*a,a);}`;
export const smoke = [VS, FS];
