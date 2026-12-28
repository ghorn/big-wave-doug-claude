// What a rider leaves on the water: his shadow, and the thin foam ribbon behind board, foil or ski. Two draw calls at most, no shadow map, no textures.
//   const marks = createMarks(engine);                                                     once
//   marks.shadow(here, { hips, board: { p, q, kind }, rider: figure, wing: { p, q } });    every frame, after figure.place(pose), before air.lap; each part may be missing. here: from air.at
//   marks.wake(here, { p, q, kind });                                                      every frame he is on the water; kind: a board's, or 'ski'
// Both blend and write no depth. who: which thing it is, if there are several. Drawn on the water only: what stands in front of it hides it.
import { sub, add, scale, dot, cross, norm } from '../math.js'; import { compile, SHADOW, SHADOW_IN, NC, qrot } from './body.js'; import { SPEC } from './boards.js'; import { AIR, sheet, setAir } from './air.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { const f = clamp((v - a) / (b - a), 0, 1); return f * f * (3 - 2 * f); }, lum = c => 0.21 * c[0] + 0.72 * c[1] + 0.07 * c[2];
const PLATE = { ski: [1.6, 0.56, 3.1], wing: [0.55, 1.45, 2.2] }, plate = b => { const s = SPEC[b.kind]; return s ? [s.L / 2, s.half, 2.6] : PLATE[b.kind] || PLATE.wing; }; // half length, half width, how blunt
const DRIVER = [[-0.35, 0.55, 0, 0.24], [-0.25, 1.00, 0, 0.22], [-0.20, 1.38, 0, 0.15]]; // on the ski: legs, body, head
const FADE = `gl_Position=uVP*vec4(p+e/d*min(d*.3,.12+.014*d),1);`, BLEND = gl => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); }, SOLID = gl => { gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND); };

// ---------- shadow
// How much of the light the shadow takes away: the share of the sun in all the light, where the sun reaches him, less where it only grazes the water.
export const depth = (view, n) => { const o = view.air?.open || [1, 1, 1, 1], s = lum(view.sunCol), all = s + lum(view.sky) || 1; return 0.72 * s / all * (o[0] + o[2]) / 2 * ss(0.03, 0.30, dot(norm(view.sun), n)); };
// Where the shadow of c falls: c - sun s. s: the last answer, or null. contact(x, y, z) -> { y, nx, ny, nz }
export function fall(contact, c, sun, s = null) { for (let k = s === null ? 5 : 1, u = s ?? 0; k--; s = u) { const p = sub(c, scale(sun, u)), g = contact(p[0], p[1], p[2]); u = clamp(u + (p[1] - g.y) * g.ny / Math.max(0.25, sun[0] * g.nx + sun[1] * g.ny + sun[2] * g.nz), 0, 15); } return s; }
const NU = 16, NV = 12, SHVS = `#version 300 es
precision highp float;layout(location=0)in vec2 aP;uniform mat4 uVP;uniform vec3 uEye,uSO,uSN,uSX,uSK,uSH;out vec3 vP;out vec2 vS;void main(){vS=aP;vec2 s=aP*uSH.xy*1.55;vec3 p=uSO+uSX*s.x+cross(uSX,uSN)*s.y+uSN*(uSK.x*s.x*s.x+uSK.y*s.x*s.y+uSK.z*s.y*s.y);vP=p;vec3 e=uEye-p;float d=length(e);${FADE}}`;
const SHFS = `#version 300 es
precision highp float;in vec3 vP;in vec2 vS;out vec4 o;uniform vec3 uEye,uSun,uPA[2];uniform vec4 uPQ[2],uPL[2];uniform vec2 uDark;${SHADOW_IN}
${AIR}
${SHADOW}
vec3 back(vec4 q,vec3 v){return v+2.*cross(-q.xyz,cross(-q.xyz,v)+q.w*v);}
void main(){float s=uDark.y>.5?shade(vP,uSun):1.;for(int i=0;i<2;i++)if(uPL[i].x>0.){vec3 a=back(uPQ[i],vP-uPA[i]),d=back(uPQ[i],uSun);float t=-a.y/(abs(d.y)<.03?.03:d.y);if(t<-.02)continue;vec3 h=a+d*t;float x=abs(h.x)/uPL[i].x,w=uPL[i].y*pow(max(0.,1.-pow(x,uPL[i].z)),.6),e=x<1.?abs(h.z)-w:length(vec2(abs(h.x)-uPL[i].x,h.z)),r=.03+.10*max(t,0.);s=min(s,smoothstep(-r,r,e));}
 vec2 g=abs(vS);float D=distance(vP,uEye),k=(1.-s)*uDark.x*(1.-smoothstep(.82,1.,max(g.x,g.y)))*(uAir.z>0.?exp(-pow(D*uAir.z,1.35)):1.);if(k<.004)discard;o=vec4(vec3(.004,.010,.016)*k,k);}`;

// ---------- wake
export const LIFE = 1.5, EVERY = 0.1, MANY = 17; // seconds it lasts, seconds between two places, places at most
const TAIL = { foil: [-0.24, 0.02, 0.10], ski: [-1.5, 0.28, 0.45] }; // where it starts along the thing, half as wide as that, and this much wider per root of a second
// The places where he was. Each floats with the water; three a frame are laid on it afresh, in turn, the others drift with the speed they had. look(x, y, z) -> a surface as in field.contact()
export class Trail {
  constructor() { this.at = []; this.t = null; this.next = 0; this.run = 0; this.turn = 0; }
  put(look, t, p, q, kind) { const dt = this.t === null ? -1 : t - this.t, s = SPEC[kind], [x, w0, grow] = TAIL[kind] || [-0.40 * (s ? s.L : 2), (s ? s.half : 0.25) * 0.55, 0.26]; this.w0 = w0; this.grow = grow; if (dt === 0) return this; let h = add(p, qrot(q, [x, 0, 0])); if (kind === 'foil') { const c = look(...h), Y = qrot(q, [0, 1, 0]); h = sub(h, scale(Y, clamp((h[1] - c.y) / Math.max(0.4, Y[1]), -0.3, 1))); }
    const c = look(...h), gap = h[1] - c.y, head = { p: [h[0], c.y, h[2]], v: [c.u || 0, c.v || 0, c.w || 0], n: [c.nx, c.ny, c.nz], born: t, k: 0, run: this.run }, old = this.head, step = old ? sub(h, this.was) : [0, 0, 0], far = Math.hypot(...step); if (!(dt > 0 && dt < 0.5) || far > 3) { this.at = []; this.run = 0; this.next = t; } else { this.run += Math.hypot(...sub(step, scale(head.v, dt))); head.run = this.run; const speed = Math.hypot(...sub(scale(step, 1 / dt), head.v)); head.k = (old.k || 0) + ((Math.abs(gap) < 0.35 ? ss(1.2, 5, speed) : 0) - (old.k || 0)) * (1 - Math.exp(-dt * 12)); }
    for (const a of this.at) for (let i = 0; i < 3; i++) a.p[i] += a.v[i] * dt; this.at = this.at.filter(a => t - a.born < LIFE);
    for (let i = 0; i < Math.min(3, this.at.length); i++) { const a = this.at[this.turn++ % this.at.length], g = look(...a.p), off = g.y - a.p[1]; if (Math.abs(off * g.ny) > 0.6) a.k = 0; a.p[1] = g.y; a.v = [g.u || 0, g.v || 0, g.w || 0]; a.n = [g.nx, g.ny, g.nz]; }
    if (t >= this.next) { this.at.unshift({ ...head, p: [...head.p] }); this.next = Math.max(this.next + EVERY, t); if (this.at.length > MANY - 1) this.at.length = MANY - 1; } this.head = head; this.was = h; this.t = t; return this; }
  get live() { return this.at.some(a => a.k > 0.02) || this.head?.k > 0.02; }
  // for the shader: place and age, side across it on the water and how strong, how far he had come
  fill(P, D, R) { const all = [this.head, ...this.at], n = Math.min(all.length, MANY); for (let i = 0; i < n; i++) { const a = all[i], T = sub(all[Math.max(0, i - 1)].p, all[Math.min(n - 1, i + 1)].p), c = cross(T, a.n), l = Math.hypot(...c); P.set([...a.p, Math.min(1, (this.t - a.born) / LIFE)], 4 * i); D.set([...(l > 1e-4 ? scale(c, 1 / l) : i ? D.subarray(4 * i - 4, 4 * i - 1) : [0, 0, 1]), a.k], 4 * i); R[i] = a.run; } return n; }
}
const SUB = 4, WVS = `#version 300 es
precision highp float;layout(location=0)in vec2 aP;uniform mat4 uVP;uniform vec3 uEye;uniform vec4 uW[${MANY}],uD[${MANY}];uniform float uR[${MANY}];uniform vec3 uForm;out vec3 vP,vN;out vec4 vS;
vec4 at(int i){return uW[clamp(i,0,int(uForm.z)-1)];}
void main(){int i=min(int(aP.x),int(uForm.z)-2);float f=min(aP.x-float(i),1.);vec4 a=at(i-1),b=at(i),c=at(i+1),d=at(i+2),w=.5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f);float age=mix(b.w,c.w,f);vec4 s=mix(uD[i],uD[i+1],f);float wide=uForm.x+uForm.y*sqrt(age*${LIFE.toFixed(1)});wide=max(wide,.0024*length(uEye-w.xyz));
 vec3 side=normalize(s.xyz),p=w.xyz+side*wide*aP.y;vP=p;vN=normalize(cross(side,b.xyz-c.xyz)+vec3(0,1e-5,0));if(vN.y<0.)vN=-vN;vS=vec4(mix(uR[i],uR[i+1],f),aP.y,age,s.w);vec3 e=uEye-p;float d2=length(e);gl_Position=uVP*vec4(p+e/d2*min(d2*.3,.12+.014*d2),1);}`;
const WFS = `#version 300 es
precision highp float;in vec3 vP,vN;in vec4 vS;out vec4 o;uniform vec3 uEye,uSun,uSunCol,uSky,uGround,uForm;uniform float uExp;
${AIR}
void main(){float w=uForm.x+uForm.y*sqrt(vS.z*${LIFE.toFixed(1)}),y=vS.y*w,m=lapN(vec3(vS.x*2.3,vS.y*1.5,3.)),s=abs(vS.y+(m-.5)*.5),n=.5*lapN(vec3(vS.x*7.,y*13.,1.))+.3*lapN(vec3(vS.x*19.,y*31.,5.))+.2*lapN(vec3(vS.x*47.,y*61.,9.)),edge=smoothstep(.35,.78,s)*(1.-smoothstep(.80,1.,s)),mid=(1.-smoothstep(.0,.6,s))*(1.-smoothstep(.0,.55,vS.z)),k=mix(1.-smoothstep(.35,1.,s),max(edge*.8,mid),smoothstep(.04,.10,uForm.x));
 float a=smoothstep(.46,.78,n*.62+m*.30+k*.38-vS.z*.38)*k*(1.-smoothstep(.85,1.,abs(vS.y)))*vS.w*(1.-smoothstep(.55,1.,vS.z))*.85;if(a<.004)discard;vec3 sun=uSunCol,sky=uSky,gr=uGround;light(vP,sun,sky,gr);vec3 c=far(.86*(sky*(.55+.45*vN.y)*1.05+sun*.88*clamp(dot(vN,uSun)*.7+.3,0.,1.)),vP,uEye);c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*a,a);}`;

export function createMarks(engine) {
  const gl = engine.gl, kept = new Map(), trails = new Map(), made = []; let A = null, B = null; const PA = new Float32Array(6), PQ = new Float32Array(8), PL = new Float32Array(8), W = new Float32Array(4 * MANY), D = new Float32Array(4 * MANY), R = new Float32Array(MANY), CA = new Float32Array(4 * NC), CB = new Float32Array(3 * NC);
  const grid = (vs, fs, nu, nv, f) => { const P = compile(gl, vs, fs), v = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) v.push(...f(i, j)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j; ix.push(a, a + 1, a + nv + 1, a + 1, a + nv + 2, a + nv + 1); } const vao = gl.createVertexArray(), b = [gl.createBuffer(), gl.createBuffer()]; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b[0]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b[1]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); const m = { P, vao, b, n: ix.length, row: 6 * nv }; made.push(m); return m; };
  const place = (view, { hips, board, who = 'rider' }) => { const F = engine.field, t = view.t, m = kept.get(who) || {}, sun = norm(view.sun), look = (x, y, z) => F.contact(x, y, z, t).surface; kept.set(who, m); if (m.t === t) return m; const low = board ? board.p : add(hips, [0, -0.5, 0]), high = hips ? add(hips, [0, 0.8, 0]) : add(low, [0, 1.4, 0]), c = low.map((v, i) => v + (high[i] - v) * 0.4), dt = t - m.t, on = dt > 0 && dt < 0.5 && Math.hypot(...sub(c, m.c)) < 3;
    m.t = t; m.c = c; if (!view.air || sun[1] < 0.02 || depth(view, [...sun]) < 0.02) { m.sheet = null; m.s = null; m.dark = 0; return m; } m.s = fall(look, c, sun, on ? m.s : null); const p = sub(c, scale(sun, m.s)), n0 = m.sheet && on ? m.sheet.n : [0, 1, 0], k = Math.max(0.2, dot(sun, n0)), tall = sub(high, low), run = sub(tall, scale(sun, dot(tall, n0) / k)), l = Math.hypot(...run), size = board ? plate(board)[0] : 0.5, half = [Math.min(5, l / 2 + size + 0.25) / 1.55, (size + 0.35) / 1.55], dir = l > 0.15 ? run : [1, 0, 0]; m.sheet = sheet(look, p, dir, half, on ? m.sheet : null, m.turn = !m.turn); m.dark = depth(view, m.sheet.n); return m; };
  return {
    shadow(view, { hips = null, board = null, rider = null, wing = null, who }) { if (engine.cuts?.has('shadows')) return; const m = place(view, { hips: hips || (rider && rider.solved ? rider.solved.hips : null), board, who }); if (!m.sheet || m.dark < 0.02) return; A ||= grid(SHVS, SHFS, NU, NV, (i, j) => [i / NU * 2 - 1, j / NV * 2 - 1]); const u = A.P.u; gl.useProgram(A.P.p); setAir(gl, u, { ...view, air: { ...view.air, sheet: m.sheet } }); gl.uniformMatrix4fv(u.uVP, false, view.vp); gl.uniform3fv(u.uEye, view.eye); gl.uniform3fv(u.uSun, norm(view.sun));
      PL.fill(0); [board, wing && { kind: 'wing', ...wing }].forEach((b, i) => { if (b) { PA.set(b.p, 3 * i); PQ.set(b.q, 4 * i); PL.set(plate(b), 4 * i); } }); gl.uniform3fv(u.uPA, PA); gl.uniform4fv(u.uPQ, PQ); gl.uniform4fv(u.uPL, PL); const ski = board && board.kind === 'ski'; gl.uniform2f(u.uDark, m.dark, rider || ski ? 1 : 0); if (rider) rider.shadow(gl, u); else if (ski) { for (let i = 0; i < NC; i++) { const [a, b] = i ? [DRIVER[1], DRIVER[2]] : [DRIVER[0], DRIVER[1]]; CA.set([...add(board.p, qrot(board.q, a.slice(0, 3))), i ? 0.19 : a[3]], 4 * i); CB.set(add(board.p, qrot(board.q, b.slice(0, 3))), 3 * i); } gl.uniform4fv(u.uCA, CA); gl.uniform3fv(u.uCB, CB); }
      BLEND(gl); gl.bindVertexArray(A.vao); gl.drawElements(gl.TRIANGLES, A.n, gl.UNSIGNED_SHORT, 0); SOLID(gl); },
    // Follows a thing without drawing, for steps of time that are not shown. wake() does it by itself.
    follow(t, { p, q, kind = 'short', who = kind }) { const F = engine.field; let T = trails.get(who); if (!T) trails.set(who, T = new Trail()); return T.put((x, y, z) => F.contact(x, y, z, t).surface, t, p, q, kind); },
    wake(view, thing) { const T = this.follow(view.t, thing), { p } = thing; if (engine.cuts?.has('splash') || !T.live || Math.hypot(...sub(view.eye, p)) > 90) return; B ||= grid(WVS, WFS, (MANY - 1) * SUB, 6, (i, j) => [i / SUB, j / 3 - 1]); const n = T.fill(W, D, R); if (n < 2) return; const u = B.P.u; gl.useProgram(B.P.p); setAir(gl, u, view); gl.uniformMatrix4fv(u.uVP, false, view.vp); gl.uniform3fv(u.uEye, view.eye); gl.uniform3fv(u.uSun, norm(view.sun)); gl.uniform3fv(u.uSunCol, view.sunCol); gl.uniform3fv(u.uSky, view.sky); gl.uniform3fv(u.uGround, view.ground); gl.uniform1f(u.uExp, view.exposure); gl.uniform4fv(u.uW, W); gl.uniform4fv(u.uD, D); gl.uniform1fv(u.uR, R); gl.uniform3f(u.uForm, T.w0, T.grow, n);
      BLEND(gl); gl.bindVertexArray(B.vao); gl.drawElements(gl.TRIANGLES, (n - 1) * SUB * B.row, gl.UNSIGNED_SHORT, 0); SOLID(gl); },
    forget(who) { kept.delete(who); trails.delete(who); }, kept, trails,
    dispose() { for (const m of made) { gl.deleteProgram(m.P.p); gl.deleteVertexArray(m.vao); m.b.forEach(b => gl.deleteBuffer(b)); } made.length = 0; A = B = null; },
  };
}
