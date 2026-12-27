// The splash where a rider goes into the water: from ten metres away it says when and where he fell. Drops flung out and up, and a patch of foam that spreads and floats away. Two draw calls while it lasts, no textures, nothing worked out per drop in script.
//   const splash = createSplash(engine);                 once
//   splash.watch(t, fall, 1);                            every step of a fall (from createFall): begins by itself when he hits. size: 1 for a man
//   splash.hit(t, { p, v, size });                       or by hand, for a board or a ski that lands: v is how fast it came in
//   splash.draw({ ...view, air: here });                 every frame, after marks and air.lap, before or after him; it needs the depth of what is drawn and writes none
import { add, scale, sub, norm } from '../math.js'; import { compile } from './body.js'; import { AIR, sheet, setAir } from './air.js';
export const DROPS = 960, AIRTIME = 1.25, FOAM = 2.6, MANY = 3; // drops, how long they fly and how long the foam stays (s), splashes at once
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// How large it gets: from the speed he goes in at, down and along.
export const power = (v, size = 1) => size * clamp(0.62 + 0.075 * Math.abs(v[1]) + 0.022 * Math.hypot(v[0], v[2]), 0.6, 1.35);
// Always the same drops: [angle, how far out 0..1, how high 0..1, size 0..1]
export const seeds = (n = DROPS) => { let s = 20011, c = null; const r = () => (s = (s * 48271) % 2147483647) / 2147483647, a = new Float32Array(4 * n); for (let i = 0; i < n; i++) { if (i % 8 === 0) c = [6.28318 * (i * 0.0772542 % 1), r(), 0.12 + 0.8 * Math.pow(r(), 0.8)]; const j = i % 8 / 8; a.set([c[0] + (r() - 0.5) * 0.16, clamp(c[1] * (0.8 + 0.25 * j) + (r() - 0.5) * 0.06, 0, 1), clamp(c[2] * (0.72 + 0.32 * j) + (r() - 0.5) * 0.05, 0, 1), r()], 4 * i); } return a; }; // in strands of eight
const DVS = `#version 300 es
precision highp float;layout(location=0)in vec2 aP;layout(location=1)in vec4 aS;uniform mat4 uVP;uniform vec3 uEye,uAt,uN,uAlong,uGo,uSlide;uniform vec4 uK;out vec2 vQ;out vec3 vP;out vec3 vS;
void main(){float t=uK.x,k=uK.y,mist=step(.86,aS.w),late=.34*fract(aS.w*91.7)*fract(aS.x*7.3);t-=late;vec3 e1=normalize(cross(uN,vec3(.013,.021,1.))),e2=cross(uN,e1),out1=e1*cos(aS.x)+e2*sin(aS.x);
 float o=mix(.5,2.6,aS.y),h=mix(1.3,5.2,aS.z)*mix(1.,.45,aS.y*aS.y);vec3 v=(out1*o+uN*h+uAlong*(.35+.5*aS.z))*sqrt(k)*mix(1.,.62,mist);float drag=mix(.6,2.2,mist),f=(1.-exp(-drag*t))/drag;
 vec3 p=uAt+uGo*uK.x+uSlide*(1.-exp(-5.5*late))+out1*.22*k+v*f+vec3(0,-4.905,0)*t*t*mix(1.,.42,mist);float up=dot(p-uAt-uGo*uK.x-uSlide*(1.-exp(-5.5*late)),uN);float r=k*mix(mix(.005,.019,aS.w*aS.w/.64),mix(.09,.22,fract(aS.w*37.)),mist)*(1.+mist*2.4*t);
 vec3 w=uEye-p;float d=length(w);w/=d;float small=.0013*d,cover=min(1.,r/small);r=max(r,small);vec3 X=normalize(cross(vec3(0,1,0),w)),Y=cross(w,X);vec3 q=normalize(v*exp(-drag*t)+vec3(0,-9.81,0)*t);vec2 s=vec2(dot(q,X),dot(q,Y));float l=length(s);s=l>.01?s/l:vec2(0,1);float stretch=1.+(1.-mist)*2.6*l;
 vec2 a=vec2(aP.x*s.y+aP.y*s.x*stretch,-aP.x*s.x+aP.y*s.y*stretch);vP=p;vQ=aP;float gone=smoothstep(0.,.03,t)*smoothstep(-.10,.02,up)*(1.-smoothstep(.75,1.,uK.x/uK.z))*exp(-1.1*late/.34);vS=vec3(gone*cover*cover*mix(.92,.34,mist)*mix(1.,1.-smoothstep(.1,1.,t),mist),mist,aS.x);
 gl_Position=gone>0.?uVP*vec4(p+X*a.x*r+Y*a.y*r,1):vec4(2,2,2,1);}`;
const LIT = `uniform vec3 uEye,uSun,uSunCol,uSky,uGround;uniform float uExp;
${AIR}
vec4 white(vec3 p,float up,float a){vec3 sun=uSunCol,sky=uSky,gr=uGround;light(p,sun,sky,gr);vec3 c=far(.86*(mix(gr,sky,up)*1.05+sun*.52),p,uEye);c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*a,a);}`;
const DFS = `#version 300 es
precision highp float;in vec2 vQ;in vec3 vP;in vec3 vS;out vec4 o;${LIT}
void main(){float r=length(vQ);if(r>1.)discard;float n=vS.y>.5?lapN(vec3(vQ*2.1,vS.z*9.)):1.,a=vS.x*(vS.y>.5?(1.-r*r)*smoothstep(.15,.75,n+.35*(1.-r)):1.-smoothstep(.55,1.,r));if(a<.004)discard;o=white(vP,.72+.28*vQ.y*vS.y,a);}`;
const FVS = `#version 300 es
precision highp float;layout(location=0)in vec2 aP;uniform mat4 uVP;uniform vec3 uEye,uSO,uSN,uSX,uSK,uSH;out vec3 vP;out vec2 vS;void main(){vS=aP;vec2 s=aP*uSH.xy;vec3 p=uSO+uSX*s.x+cross(uSX,uSN)*s.y+uSN*(uSK.x*s.x*s.x+uSK.y*s.x*s.y+uSK.z*s.y*s.y);vP=p;vec3 e=uEye-p;float d=length(e);gl_Position=uVP*vec4(p+e/d*min(d*.3,.10+.012*d),1);}`;
const FFS = `#version 300 es
precision highp float;in vec3 vP;in vec2 vS;out vec4 o;uniform vec4 uK;${LIT}
void main(){float t=uK.x/uK.w,r=length(vS),R=.30+.66*pow(t,.4),x=r/R;vec2 q=vS*uSH.xy+vec2(23.,41.);q+=.35*vec2(lapN(vec3(q*2.1,1.)),lapN(vec3(q*2.1,8.)));float n=.55*lapN(vec3(q*3.1,uK.y*7.))+.27*lapN(vec3(q.yx*8.3,3.))+.18*lapN(vec3(q*21.+q.yx*9.,5.)),ring=exp(-pow((x-.82)*4.5,2.)),full=(1.-smoothstep(.55,1.05,x))*(1.-smoothstep(.0,.42,t)),k=max(ring*.75,full),a=smoothstep(.44,.80,n*.86+k*.42-t*.40)*min(1.,k*1.6)*(1.-smoothstep(.88,1.,r))*smoothstep(0.,.04,t)*(1.-smoothstep(.6,1.,t))*.9;if(a<.004)discard;o=white(vP,.95,a);}`;
export function createSplash(engine) {
  const gl = engine.gl, live = [], seen = new WeakSet(); let G = null;
  const make = () => { const D = compile(gl, DVS, DFS), W = compile(gl, FVS, FFS), b = [0, 1, 2, 3].map(() => gl.createBuffer()), vd = gl.createVertexArray(), vf = gl.createVertexArray(), N = 12, g = [], ix = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) g.push(i / N * 2 - 1, j / N * 2 - 1); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j; ix.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
    gl.bindVertexArray(vd); gl.bindBuffer(gl.ARRAY_BUFFER, b[0]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b[1]); gl.bufferData(gl.ARRAY_BUFFER, seeds(), gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
    gl.bindVertexArray(vf); gl.bindBuffer(gl.ARRAY_BUFFER, b[2]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b[3]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null); return { D, W, b, vd, vf, n: ix.length }; };
  const look = t => (x, y, z) => engine.field.contact(x, y, z, t).surface;
  return { live,
    hit(t, { p, v = [0, -4, 0], size = 1 }) { const c = look(t)(...p), n = norm([c.nx, c.ny, c.nz]), go = [c.u || 0, c.v || 0, c.w || 0], rel = sub(v, go), into = rel[0] * n[0] + rel[1] * n[1] + rel[2] * n[2], along = sub(rel, scale(n, into)), l = Math.hypot(...along), k = power(scale(n, 0).map((_, i) => i === 1 ? into : along[i]), size); live.unshift({ t0: t, at: [p[0], c.y, p[2]], n, go, along: scale(along, l > 0 ? Math.min(l * 0.22, 1.8) / l : 0), slide: scale(along, l > 0 ? Math.min(l, 16) / 5.5 / l : 0), k, sheet: null, here: [p[0], c.y, p[2]], t }); if (live.length > MANY) live.length = MANY; return live[0]; },
    watch(t, fall, size = 1) { if (fall && fall.hit >= 0 && !seen.has(fall)) { seen.add(fall); this.hit(t, { p: fall.hips, v: fall.entry || [fall.v[0], -4.5, fall.v[2]], size }); } },
    draw(view) { const t = view.t; for (let i = live.length; i--;) if (!(t >= live[i].t0 - 0.05 && t - live[i].t0 < FOAM)) live.splice(i, 1); if (!live.length) return; G ||= make(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); const F = look(t);
      const set = (P, s, air) => { const u = P.u; gl.useProgram(P.p); setAir(gl, u, { ...view, air }); gl.uniformMatrix4fv(u.uVP, false, view.vp); gl.uniform3fv(u.uEye, view.eye); gl.uniform3fv(u.uSun, norm(view.sun)); gl.uniform3fv(u.uSunCol, view.sunCol); gl.uniform3fv(u.uSky, view.sky); gl.uniform3fv(u.uGround, view.ground); gl.uniform1f(u.uExp, view.exposure); gl.uniform4f(u.uK, Math.max(0, t - s.t0), s.k, AIRTIME, FOAM); gl.enable(gl.BLEND); return u; }; // setAir turns it off
      for (const s of live) { const dt = clamp(t - s.t, 0, 0.1); if (t !== s.t || !s.sheet) { s.here = add(s.here, scale(s.go, dt)); const c = F(...s.here); s.here[1] = c.y; s.go = [c.u || 0, c.v || 0, c.w || 0]; const L = Math.hypot(...s.slide); s.sheet = sheet(F, add(s.here, scale(s.slide, 0.5)), L > 0.1 ? s.slide : [1, 0, 0], [1.25 * s.k + L * 0.5, 1.25 * s.k], s.sheet, s.turn = !s.turn); s.t = t; }
        set(G.W, s, { ...view.air, sheet: s.sheet }); gl.bindVertexArray(G.vf); gl.drawElements(gl.TRIANGLES, G.n, gl.UNSIGNED_SHORT, 0);
        if (t - s.t0 < AIRTIME) { const u = set(G.D, s, view.air), e = Math.max(1e-3, t - s.t0); gl.uniform3fv(u.uAt, sub(s.here, scale(s.go, e))); gl.uniform3fv(u.uN, norm(add(s.n, [0, 0.6, 0]))); gl.uniform3fv(u.uAlong, s.along); gl.uniform3fv(u.uGo, s.go); gl.uniform3fv(u.uSlide, s.slide); gl.bindVertexArray(G.vd); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, DROPS); } }
      gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND); },
    forget() { live.length = 0; },
    dispose() { if (G) { for (const P of [G.D, G.W]) gl.deleteProgram(P.p); gl.deleteVertexArray(G.vd); gl.deleteVertexArray(G.vf); G.b.forEach(b => gl.deleteBuffer(b)); G = null; } live.length = 0; } };
}
