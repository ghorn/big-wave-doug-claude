// Draws the mist of src/spit.js: soft balls lit by the sun, one instance each. Alpha follows the length of sight through the ball, so edges are soft; near the water, and near the walls while it is in the tube, it thins out, so nothing is cut.
import { TONE } from './shaders.js'; import { mist, MIST } from './spit.js';
export const MIST_VS = `#version 300 es
precision highp float;in vec2 aQ;layout(location=1) in vec4 i0;layout(location=2) in vec4 i1;layout(location=3) in vec4 i2;layout(location=4) in vec4 i3;layout(location=5) in vec4 i4; // x y z r | velocity, strength | plane of the water: normal, its height over the centre | seed, age, light by its place in the blast, -1 to 1, front: how crisp | the tube round it: middle from the centre, 1 / half width and height (0: not in a tube)
uniform mat4 uVP;uniform vec3 uRight,uUp,uEye,uSun;out vec2 vQ;out vec4 vA;out vec2 vF;out vec4 vB;out vec3 vD;out vec2 vW;
void main(){float r=i0.w;vec2 d=vec2(dot(i1.xyz,uRight),dot(i1.xyz,uUp));float v=length(d),s=1.+1.1*smoothstep(4.,22.,v)*(1.-i3.y);vec2 a=v>.01?d/v:vec2(1,0),c=(a*aQ.x*s+vec2(-a.y,a.x)*aQ.y/sqrt(s))*r;
 vec3 p=i0.xyz+uRight*c.x+uUp*c.y;float far=length(i0.xyz-uEye);vQ=aQ;vF=vec2(i3.w,pow(max(dot(i0.xyz-uEye,uSun)/max(far,.1),0.),5.));vA=vec4(i3.x,i3.y,i3.z,i1.w*smoothstep(.35*r,1.6*r,far));
 vW=(p.xy-i0.xy-i4.xy)*i4.zw;vB=vec4(dot(i2.xyz,p-i0.xyz)-i2.w,r,c.y/r,a.x);vD=normalize(uRight*c.x+uUp*c.y+(uEye-i0.xyz)/max(far,.1)*r*.7);gl_Position=uVP*vec4(p,1);}`;
export const MIST_FS = `#version 300 es
precision highp float;in vec2 vQ;in vec4 vA;in vec2 vF;in vec4 vB;in vec3 vD;in vec2 vW;out vec4 o;uniform sampler2D uFoam;uniform vec3 uSun,uSunCol,uZen,uHor;uniform float uExp;
${TONE}
void main(){float r2=dot(vQ,vQ);if(r2>1.)discard;float chord=1.-r2,B=step(.001,vF.x);vec2 q=vQ*mix(vec2(.075,.12),vec2(.13,.19),B)+vA.x*vec2(7.1,3.7)-vec2(.12*vA.y,0.);vec4 n=texture(uFoam,q),k=texture(uFoam,q.yx*mix(2.6,3.7,B)+.3); // two sizes of lumps, dragged backwards as it thins
 float rag=mix(.35,1.25,smoothstep(0.,.5,vA.y)),lump=n.a*.75+k.a*.35-.62,m=clamp(chord*(1.-.35*rag)+lump*rag*1.5*sqrt(chord)*(.4+r2),0.,1.);
 // A blast: torn by the lumps, with an outline where it is fresh; as it ages the lumps eat into it, so it ends in wisps and does not just fade.
 float eat=chord+lump*1.7-.95*smoothstep(.12,.95,vA.y),blast=smoothstep(.12,mix(.95,.5,vF.x),eat)*.92;
 float a=mix(1.-exp(-mix(1.9,.9,smoothstep(.05,.45,vA.y))*m*m),blast,B)*vA.w*smoothstep(-.02,.34,vB.x/vB.y)*(1.-smoothstep(mix(.45,.8,B),mix(.95,1.15,B),length(vW)-lump*mix(.6,1.1,B)));if(a<.004)discard; // off the walls of a tube, with a torn edge: a smooth one looks like an egg
 float up=normalize(vD).y,lit=clamp(.5+.5*dot(normalize(vD),uSun)+lump*.5,0.,1.),dome=clamp(.5+.5*vA.z+lump*1.1,0.,1.);lit=mix(lit,.25*lit+.75*dome,B); // the sun on the ball; in a blast by its place there and by its lumps: the far side lies in its shadow. The steady stream gets little sun while it is in the tube
 vec3 c=mix(uHor,uZen,.45)*(.45+.22*max(up,0.)+.35*lump)+uSunCol*(1.-1.6*max(-vA.z,0.)*(1.-B))*(.07+.78*lit*lit+vF.y*(.22+.6*(1.-smoothstep(.1,.8,eat))));o=vec4(tone(max(c,0.))*a,a);}`;
// Fills one instance per ball, farthest first, and draws them. Returns how many, and counts the area they cover for engine.stats.
export function drawMist(e, t, vp, view, cam) {
  const F = e.field, list = mist(F, t, e.q.spray < 5000 ? 3 : e.q.spray < 10000 ? 2 : 1).filter(p => p.k > 0.01); e.mistCover = 0; if (!list.length) return 0; const gl = e.gl, n = Math.min(list.length, 240), S = MIST.STRIDE;
  const P = e.programs.mist; if (!e.mistVao) { e.mistVao = gl.createVertexArray(); gl.bindVertexArray(e.mistVao); const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); e.mistBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, e.mistBuf); gl.bufferData(gl.ARRAY_BUFFER, 240 * S * 4, gl.DYNAMIC_DRAW); for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, S * 4, i * 16); gl.vertexAttribDivisor(1 + i, 1); } e.mistData = new Float32Array(240 * S); }
  const E = cam.eye, E3 = e.L.sun; for (const p of list) p.d = (p.x - E[0]) ** 2 + (p.y - E[1]) ** 2 + (p.z - E[2]) ** 2; list.sort((a, b) => b.d - a.d); const D = e.mistData, H = e.canvas.height, f = 1 / Math.tan(cam.fov * Math.PI / 360);
  let m = 0; for (const p of list.slice(-n)) { settleMist(F, p, t); if (p.k * p.free < 0.01) continue; const by = 1 - ss(1.5, 4, Math.sqrt(p.d) / p.r), q = (p.inside + (p.lip - p.inside) * by) * (1 + 0.35 * by); /* beside the camera, also at the walls of a lip that is still coming down, or it would cut the ball in two */ D.set([p.X, p.Y, p.z, p.r, p.vx, p.vy, p.vz, p.k * p.free, p.nx, p.ny, p.nz, p.over, p.seed, p.age, (p.ox * E3[0] + p.oy * E3[1] + p.oz * E3[2]) * (1 - p.inside) - 0.5 * p.inside, p.front, p.cx, p.cy, q * p.wx, q * p.wy], m++ * S); e.mistCover += Math.PI * (p.r * f * H / 2) ** 2 / Math.max(p.d, p.r * p.r); }
  e.mistCover /= e.canvas.width * H; if (!m) return 0; gl.useProgram(P.p); const u = P.u; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.tex.foam); gl.uniform1i(u.uFoam, 0); gl.uniform3fv(u.uSun, e.L.sun); gl.uniform3fv(u.uSunCol, e.L.sunCol); gl.uniform3fv(u.uZen, e.L.zen); gl.uniform3fv(u.uHor, e.L.hor); gl.uniform1f(u.uExp, e.exposure); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3f(u.uRight, view[0], view[4], view[8]); gl.uniform3f(u.uUp, view[1], view[5], view[9]); gl.uniform3fv(u.uEye, E);
  gl.bindVertexArray(e.mistVao); gl.bindBuffer(gl.ARRAY_BUFFER, e.mistBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, m * S); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m); return m;
}
// Where a ball meets the water. A wave that comes up under it pushes it ahead of its face, or over its crest when that is nearer; once it would have to go far it is gone. Y, X: place drawn, free: share left, n and over: the plane of the water below, from the ball's middle.
export function settleMist(F, p, t) { // writes only its own fields: the list is shared with the wind
  const l = p.w.L, dry = 0.3 * p.r, i = p.inside, room = p.room, x = p.x, y = p.y; p.cx = p.lip ? p.hx - x : 0; p.cy = p.lip ? p.hy - y : 0; // in a tube the walls thin it out: src/spit.js
  p.X = x; p.Y = y; p.nx = p.nz = 0; p.ny = 1; p.over = -9 * p.r; p.free = room; if (i >= 1 || y - dry > 0.7 * l) return; // well over any crest
  // Under a lip it is held off the face, elsewhere off the highest water; while a lip forms or shuts it goes from one to the other, never in one step.
  const h = under(F, p.w, x, p.z, t), gap = h[0] - h[1], roof = ss(0.03 * l, 0.14 * l, gap) * (1 - ss(0.35, 0.75, (y - h[1]) / Math.max(gap, 1e-3))), dry1 = roof > 0 ? Math.max(0, h[1] + dry - y) : 0; let free = 1, dx = 0, dy = 0;
  if (roof < 1 && h[0] + dry > y) { // in the water: how far up, and how far towards the shore, is the air?
    const up = h[0] + dry - y, most = 0.5 * l, d = 0.06 * l; let a = 0, b = d, ya = up; for (; b <= most; a = b, b += d) { const q = under(F, p.w, x + b, p.z, t)[0] + dry - y; if (q < 0) { b = a + (b - a) * ya / (ya - q); break; } ya = q; }
    const over = Math.max(ss(0.35, 0.65, b / (b + up)), ss(0.85 * most, most, b)); dx = (1 - over) * b; dy = over * up; free = 1 - ss(0.12 * l, 0.5 * l, dx + dy);
  }
  dx *= 1 - roof; dy += roof * (dry1 - dy); free += roof * (1 - free); const X = x + dx, Y = y + dy, e = 0.05 * l, at = (x, z) => { const q = under(F, p.w, x, z, t); return q[0] + roof * (q[1] - q[0]); }, g = at(X, p.z), hx = (at(X + e, p.z) - g) / e, hz = (at(X, p.z + e) - g) / e, n = 1 / Math.sqrt(1 + hx * hx + hz * hz), k = 1 - i;
  p.X = x + k * dx; p.Y = y + k * dy; p.nx = -hx * n * k; p.nz = -hz * n * k; p.ny = k * n + i; p.over = k * (g - Y) * n - i * 9 * p.r; p.free = k * free + i * room; p.cx -= k * dx; p.cy -= k * dy;
}
// Height of the water around the mist: its highest sheet, and the face under the lip. Slices of the drawn section 0.15 L apart, every fourth column, made once a frame where a ball asks: exact contacts for every ball would cost ten times as much.
const NX = 42, HX = 0.065, BACK = 0.8, two = [0, 0]; let cuts = new Map(), of = {};
function under(F, w, x, z, t) {
  if (of.F !== F || of.t !== t || of.s !== F.s) { cuts.clear(); of = { F, t, s: F.s }; } const l = w.L, zi = z / (0.15 * l), z0 = Math.floor(zi), f = zi - z0; two[0] = two[1] = 0;
  for (let q = 0; q < 2; q++) { const C = cutAt(F, w, z0 + q, t, l), m = q ? f : 1 - f, u = Math.min(NX - 1.001, Math.max(0, ((x - C.x) / l + BACK) / HX)), i = Math.floor(u), g = u - i; two[0] += m * (C.top[i] * (1 - g) + C.top[i + 1] * g); two[1] += m * (C.low[i] * (1 - g) + C.low[i + 1] * g); } return two;
}
const P = {};
function cutAt(F, w, k, t, l) {
  const id = w.i * 4096 + k; let C = cuts.get(id); if (C) return C; const z = k * 0.15 * l, j = F.joints(w, z, t), x0 = j.crest; cuts.set(id, C = { x: x0, top: new Float32Array(NX).fill(-9), low: new Float32Array(NX).fill(-9) }); let xa = 0, ya = 0;
  for (let c = 0; c < 200; c += 4) { F.point(w, j, c, z, t, P); const xb = ((P.x - x0) / l + BACK) / HX, yb = P.y; if (c && xa !== xb) for (let i = Math.max(0, Math.ceil(Math.min(xa, xb))), n = Math.min(NX - 1, Math.floor(Math.max(xa, xb))); i <= n; i++) { const y = ya + (yb - ya) * (i - xa) / (xb - xa); if (y > C.top[i]) C.top[i] = y; if (c > 130 && y > C.low[i]) C.low[i] = y; } xa = xb; ya = yb; }
  for (let i = 0; i < NX; i++) { if (C.top[i] < -8) C.top[i] = i ? C.top[i - 1] : 0; if (C.low[i] < -8) C.low[i] = C.top[i]; } return C;
}
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
