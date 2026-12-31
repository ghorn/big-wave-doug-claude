// What Savannah holds besides her glass: a reader, a phone, two buds for her ears. Made here from a few triangles each, one small program for all; their screens are drawn by the shader. Nothing of it is there before somebody lies on a lounger.
//   const props = createProps(gl);  props.draw(view, [{ kind, p, q, show, say: [a, b, c, d] }]);   propsCode() for ahead() in body.js.   in a hand: held(kind, grip, eye, right) -> { p, q };   let go: createSlab(thing, v).step(dt, level)
// Of a thing: x to her right, y up along it, z out of the screen toward her eyes.
import { Mesh } from '../life/figures.js'; import { AIR, WATER, setAir } from './air.js'; import { compile, paintCode, qrot } from './body.js'; import { norm, sub, cross, dot } from '../math.js';
export const SIZE = { reader: [0.128, 0.172, 0.009], phone: [0.074, 0.152, 0.009], bud: [0.011, 0.026, 0.011] };
const corner = (w: number, h: number, r: number, z: number, n = 4) => { const P = []; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const a = (a0 + i / n) * Math.PI / 2; P.push([sx * (w / 2 - r) + r * Math.cos(a), sy * (h / 2 - r) + r * Math.sin(a), z]); } return P; };
const slab = ([w, h, d]: number[], rgb: number[], r: number, rim: number) => { const m = new Mesh(), z = d / 2; m.loft([corner(w - 0.004, h - 0.004, r, -z), corner(w, h, r, -z * 0.5), corner(w, h, r, z * 0.6), corner(w - 0.003, h - 0.003, r, z)], rgb); m.loft([corner(w - rim, h - rim, r * 0.7, z), corner(w - rim, h - rim, r * 0.7, z + 0.0006)], [255, 255, 255], 1); return m; };
const SHAPES = { reader: () => slab(SIZE.reader, [58, 44, 92], 0.010, 0.018), phone: () => { const m = slab(SIZE.phone, [196, 138, 226], 0.012, 0.007); m.loft([corner(0.026, 0.026, 0.008, -0.0045).map(([x, y, z]) => [x + 0.016, y + 0.052, z]), corner(0.024, 0.024, 0.008, -0.0070).map(([x, y, z]) => [x + 0.016, y + 0.052, z])], [150, 96, 196]); return m; }, bud: () => { const m = new Mesh(), W = [250, 249, 252]; m.ball([0, 0, 0], [0.0075, 0.0085, 0.0075], W, 0, 0, 10); m.tube([[0.001, -0.002, 0.003], [0.004, -0.014, 0.004], [0.006, -0.024, 0.004]], [0.0038, 0.0034, 0.0030], W, 0, 0, 7); return m; } };
const VS = `#version 300 es
precision highp float;layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;uniform mat4 uVP;uniform vec3 uAt,uEye;uniform vec4 uQ;out vec3 vN,vP,vC,vR;flat out int vS;
${WATER}
vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vec3 P=turn(uQ,aP)+uAt;vS=int(aC.a*255.+.5)/16;vC=pow(aC.rgb,vec3(2.2));vN=turn(uQ,aN);vP=P;vR=aP;gl_Position=seen(uVP,P,uEye,0.004);}`;
const FS = `#version 300 es
precision highp float;precision highp int;in vec3 vN,vP,vC,vR;flat in int vS;out vec4 o;uniform vec3 uEye,uSun,uSunCol,uSky,uGround,uHalf;uniform float uExp;uniform vec4 uSay;uniform int uKind;
${AIR}
float h1(float x){return fract(sin(x*127.1+3.7)*43758.5453);}float box(vec2 p,vec2 a,vec2 b,float w){vec2 s=smoothstep(a-w,a+w,p)*(1.-smoothstep(b-w,b+w,p));return s.x*s.y;}
// A page of a book: a line over it, then lines of words, the last of each paragraph shorter. n: which page; turning, it goes black once, as such screens do.
vec3 leaf(vec2 u,float n,float w){float page=floor(n+.001),f=fract(n);float r=(.90-u.y)/.052,i=floor(r),k=h1(i+page*31.),len=mod(i+floor(page*3.),6.)>4.5?.30+.4*k:.86;float x=u.x,word=h1(floor(x*17.+i*5.3)+i*7.+page*3.);
 float ink=step(0.,r)*step(i,15.)*step(.08,x)*step(x,.08+len)*smoothstep(.22,.30,fract(r))*(1.-smoothstep(.62,.70,fract(r)))*step(.17,word);ink*=1.-.55*smoothstep(.01,.05,w);ink=max(ink*.72,.4*box(u,vec2(.08,.055),vec2(.08+.84*fract(page*.0137+.41),.062),.004));vec3 c=mix(#dcdad0,#2a2630,ink);return mix(c,#17141c,smoothstep(.0,.35,f)*(1.-smoothstep(.5,.95,f)));}
// The feed: cards in her colours, each a picture over two lines; s: how far it has been moved on, in cards
vec3 cards(vec2 u,float s,float likes){float y=(1.-u.y)*1.55+s,i=floor(y),v=fract(y);vec3 c=#1d1436;float k=h1(i),m=h1(i+9.);vec3 a=mix(#7b5cff,#ff7ad9,k),b=mix(#3fc4ff,#c9a2ff,m);float in_=box(vec2(u.x,v),vec2(.06,.04),vec2(.94,.96),.012);c=mix(c,#33245c,in_);float pic=box(vec2(u.x,v),vec2(.10,.17),vec2(.90,.68),.01);float wave=.42+.10*sin(u.x*7.+k*6.)+.05*sin(u.x*17.+m*9.);c=mix(c,mix(a,b,smoothstep(wave-.02,wave+.02,v)),pic);c=mix(c,#f4e6ff,.8*max(box(vec2(u.x,v),vec2(.10,.08),vec2(.10+.3+.2*k,.12),.008),max(box(vec2(u.x,v),vec2(.10,.75),vec2(.84,.785),.006),box(vec2(u.x,v),vec2(.10,.84),vec2(.35+.3*m,.875),.006))));return c;}
void main(){vec3 N=normalize(vN),V=normalize(uEye-vP);if(dot(N,V)<0.)N=-N;vec3 SC=uSunCol,SK=uSky,GR=uGround;light(vP,SC,SK,GR);float nl=max(dot(N,uSun),0.),nh=max(dot(N,normalize(uSun+V)),0.),f=pow(1.-max(dot(N,V),0.),5.);vec3 col=vC,glow=vec3(0);float gloss=.35;
 if(vS==1){vec2 u=vR.xy/(2.*uHalf.xy)+.5;float w=length(fwidth(u));if(uKind==0){col=leaf(u,uSay.x,w);gloss=.08;}else{vec3 c=cards(u,uSay.x,uSay.y);col=c*.25;glow=c*.75/uExp;gloss=.6;}}
 vec3 c=col*(SC*nl+mix(GR,SK,.5+.5*N.y))+glow+gloss*(SC*nl*pow(nh,60.)*.5+mix(GR,SK,.5+.5*reflect(-V,N).y)*(.04+.5*f));c=far(c,vP,uEye)*uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}`;
export const propsCode = () => [VS, paintCode(FS)];
const KINDS = ['reader', 'phone', 'bud'] as const;
export function createProps(gl: WebGL2RenderingContext) {
  const P = compile(gl, ...propsCode() as [string, string]), M = {} as Record<Kind, { n: number; bufs: WebGLBuffer[]; vao: WebGLVertexArrayObject }>; for (const k of KINDS) { const m = SHAPES[k](), o = M[k] = { n: m.i.length, bufs: [] as WebGLBuffer[], vao: gl.createVertexArray() }, buf = (d: BufferSource, to: number) => { const b = gl.createBuffer(); gl.bindBuffer(to, b); gl.bufferData(to, d, gl.STATIC_DRAW); o.bufs.push(b); }; gl.bindVertexArray(o.vao); buf(new Float32Array(m.v), gl.ARRAY_BUFFER); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, 12 * i); } buf(new Uint8Array(m.c), gl.ARRAY_BUFFER); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 4, 0); buf(new Uint16Array(m.i), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); }
  return {
    draw(view: Seen, list: Thing[]) {
      if (!list.length) return; const u = P.u; gl.useProgram(P.p); gl.uniformMatrix4fv(u.uVP, false, view.vp); gl.uniform3fv(u.uEye, view.eye); gl.uniform3fv(u.uSun, view.sun); gl.uniform3fv(u.uSunCol, view.sunCol); gl.uniform3fv(u.uSky, view.sky); gl.uniform3fv(u.uGround, view.ground); gl.uniform1f(u.uExp, view.exposure ?? 0.92); setAir(gl, u, view); gl.disable(gl.CULL_FACE);
      for (const t of list) { const s = SIZE[t.kind], m = M[t.kind]; gl.uniform3fv(u.uAt, t.p); gl.uniform4fv(u.uQ, t.q); gl.uniform3f(u.uHalf, s[0] / 2, s[1] / 2, s[2] / 2); gl.uniform1i(u.uKind, KINDS.indexOf(t.kind)); gl.uniform4fv(u.uSay, t.say || [0, 0, 0, 0]); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); } gl.bindVertexArray(null);
    },
    dispose() { for (const k in M) { gl.deleteVertexArray(M[k as Kind].vao); M[k as Kind].bufs.forEach(b => gl.deleteBuffer(b)); } gl.deleteProgram(P.p); }
  };
}
// The turn that takes x, y, z to three axes
export const turnOf = (X: number[], Y: number[], Z: number[]) => { const t = X[0] + Y[1] + Z[2]; let s; if (t > 0) { s = 2 * Math.sqrt(1 + t); return [(Y[2] - Z[1]) / s, (Z[0] - X[2]) / s, (X[1] - Y[0]) / s, s / 4]; } if (X[0] > Y[1] && X[0] > Z[2]) { s = 2 * Math.sqrt(1 + X[0] - Y[1] - Z[2]); return [s / 4, (Y[0] + X[1]) / s, (Z[0] + X[2]) / s, (Y[2] - Z[1]) / s]; } if (Y[1] > Z[2]) { s = 2 * Math.sqrt(1 + Y[1] - X[0] - Z[2]); return [(Y[0] + X[1]) / s, s / 4, (Z[1] + Y[2]) / s, (Z[0] - X[2]) / s]; } s = 2 * Math.sqrt(1 + Z[2] - X[0] - Y[1]); return [(Z[0] + X[2]) / s, (Z[1] + Y[2]) / s, s / 4, (X[1] - Y[0]) / s]; };
// In her right hand, by the lower corner, its screen square to her eyes
export function held(kind: Kind, grip: number[], eye: number[], right: number[]): Thing {
  const [w, h] = SIZE[kind]; let p = [...grip], X!: number[], Y!: number[], Z!: number[]; for (let i = 0; i < 2; i++) { Z = norm(sub(eye, p)); X = norm(sub(right, Z.map(v => v * dot(right, Z)))); Y = cross(Z, X); p = grip.map((g, j) => g - X[j] * w * 0.42 + Y[j] * h * 0.26 + Z[j] * 0.012); } return { p, q: turnOf(X, Y, Z) } as Thing;
}
// Let go: it flies, lands, and lies flat. The reader floats, the phone does not.
export function createSlab({ kind, p, q, say }: Thing, v: number[]) {
  const s: Slab = { kind, say, p: [...p], q: [...q], v: [v[0], v[1] + 1.6, v[2]], w: [3.1, -1.7, 4.0], wet: false, step(dt: number, level: number) {
    const f = Math.exp(-dt * (s.wet ? 1.8 : 0.3)); for (let i = 0; i < 3; i++) { s.v[i] = s.v[i] * f - (i === 1 && !s.wet ? 9.81 * dt : 0); s.p[i] += s.v[i] * dt; } s.wet ||= s.p[1] < level;
    if (s.wet) { const n = qrot(s.q, [0, 0, 1]), g = 1 - Math.exp(-dt * 5), up = n[1] < 0 ? -1 : 1, x = [-n[2] * up * 6, 0.3, n[0] * up * 6]; for (let i = 0; i < 3; i++) s.w[i] += (x[i] - s.w[i]) * g; if (kind === 'phone') s.v[1] = -0.35; else { s.v[1] = 0; s.p[1] += (level + 0.008 - s.p[1]) * (1 - Math.exp(-dt * 9)); } }
    const n = Math.hypot(...s.w), k = n > 1e-6 ? Math.sin(n * dt / 2) / n : 0, [a, b, d] = s.w.map(e => e * k), c = Math.cos(n * dt / 2), [x, y, z, w] = s.q, r = [c * x + a * w + b * z - d * y, c * y + b * w + d * x - a * z, c * z + d * w + a * y - b * x, c * w - a * x - b * y - d * z], l = Math.hypot(...r); s.q = r.map(e => e / l); return s; } }; return s;
}
type Seen = import('./body.js').Seen;
export type Kind = keyof typeof SIZE;
// A thing as it is to be drawn; show: 0 to 1, how far it is out
export interface Thing { kind: Kind; p: number[]; q: number[]; show?: number; say?: number[] }
export interface Slab extends Thing { v: number[]; w: number[]; wet: boolean; step(dt: number, level: number): Slab }
