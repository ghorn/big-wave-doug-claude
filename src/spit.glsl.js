// Draws the mist of src/spit.js: soft balls lit by the sun, one instance each. Alpha follows the length of sight through the ball, so edges are soft; near the water, and near the walls while it is in the tube, it thins out, so nothing is cut.
import { TONE } from './shaders.js'; import { mist, MIST } from './spit.js';
export const MIST_VS = `#version 300 es
precision highp float;in vec2 aQ;layout(location=1) in vec4 i0;layout(location=2) in vec4 i1;layout(location=3) in vec4 i2;layout(location=4) in vec4 i3;layout(location=5) in vec4 i4;layout(location=6) in vec4 i5;layout(location=7) in vec4 i6; // x y z r | velocity, strength | plane of the water: normal, its height over the centre | seed, age, how far it is in a tube, 16 x how far it is under a lip, whole | the tube round it: middle from the centre, 1 / half width and height (0: not in a tube) | the whole blast: its middle from the centre, half its length, signed | half its width and height, lean, 1 + how far to its near side it is drawn (0: a ball of the steady stream)
uniform mat4 uVP;uniform vec3 uRight,uUp,uEye,uSun;out vec2 vQ;out vec4 vA;out vec2 vF;out vec4 vB;out vec3 vD;out vec2 vW;out float vC;flat out vec3 vO;flat out vec4 vX;out vec3 vR;
void main(){float r=i0.w;vec2 d=vec2(dot(i1.xyz,uRight),dot(i1.xyz,uUp));float v=length(d),s=1.+1.1*smoothstep(4.,22.,v)*(1.-i3.y)*step(i6.w,.5);vec2 a=v>.01?d/v:vec2(1,0),c=(a*aQ.x*s+vec2(-a.y,a.x)*aQ.y/sqrt(s))*r;
 vec3 p=i0.xyz+uRight*c.x+uUp*c.y;float far=length(i0.xyz-uEye);vQ=aQ;vC=i3.w/16.;vF=vec2(min(i6.w,1.),pow(max(dot(i0.xyz-uEye,uSun)/max(far,.1),0.),5.));vA=vec4(i3.x,i3.y,i3.z,i1.w*smoothstep(mix(.35,.2,step(.5,i6.w))*r,mix(1.6,1.,step(.5,i6.w))*r,far));
 if(i6.w>1.){vec3 e=(uEye-i0.xyz)/max(far,.1);p+=(uEye-p)*min(.7,(i6.w-1.)*.85/(length(e/vec3(i6.xy,i5.w))*max(far,.1)));} // a blast is drawn where its near side is, not through its middle: there the face would cut off its foot
 vW=(p.xy-i0.xy-i4.xy)*i4.zw;vB=vec4(dot(i2.xyz,p-i0.xyz)-i2.w,r,p.y,a.x);vD=normalize(uRight*c.x+uUp*c.y+(uEye-i0.xyz)/max(far,.1)*r*.7);vX=vec4(i6.xy,i5.w,i6.z);vO=vR=vec3(0);
 if(i6.w>0.){vO=uEye-i0.xyz-i5.xyz;vR=p-uEye;vO.x-=i6.z*vO.z;vR.x-=i6.z*vR.z;vO/=vec3(i6.xy,i5.w);vR/=vec3(i6.xy,i5.w);} // the line of sight, where the blast is a ball of radius 1 and flies towards +z
 gl_Position=uVP*vec4(p,1);}`;
export const MIST_FS = `#version 300 es
precision highp float;in vec2 vQ;in vec4 vA;in vec2 vF;in vec4 vB;in vec3 vD;in vec2 vW;in float vC;flat in vec3 vO;flat in vec4 vX;in vec3 vR;out vec4 o;uniform sampler2D uFoam;uniform highp sampler2D uEnv;uniform vec3 uSun,uSunCol;uniform float uExp;
${TONE}
// Light of the sky as it really is, clouds and sunset with it, from a wide patch round d. onFoam(): as the splash beside it.
vec3 skyLight(vec3 d){d=normalize(d+vec3(0,.75,0));vec3 s=textureLod(uEnv,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),6.).rgb;return onFoam(s);}
void main(){float r2=dot(vQ,vQ);if(r2>1.)discard;float chord=1.-r2,far=vA.w*(vF.x>.5?smoothstep(-.12,.20,vB.x/vB.y)*smoothstep(-.02,.16,vB.z/vB.y):smoothstep(-.02,.34,vB.x/vB.y));vec3 c;float a;
 if(vF.x>.5){ // A blast, all in one square: where does the line of sight enter the body, and how deep does it go?
  float A=dot(vR,vR),b=dot(vO,vR),h=1.-dot(vO,vO)+b*b/A;if(h<=0.)discard;vec3 q=vO+vR*max(-b/A-sqrt(h/A),0.);float back=smoothstep(.55,-.9,q.z),age=vA.y,g=atan(q.x,-q.y)*.15915; // h: 0 at the outline, 1 through the middle. back: 0 at the front, 1 at the tail
  vec2 f=vec2(q.z*.42-age*.35+vA.x*7.1,g*3.);float n=clamp((texture(uFoam,f*.5+vec2(0.,g*.5)).a*.6+texture(uFoam,f*vec2(1.3,2.)+.3).a*.5-.55)*1.9+.5,0.,1.);n=mix(n,clamp((texture(uFoam,q.xy*.16+vA.x*3.1).a*.55+texture(uFoam,q.xy*.41-vA.x*2.3).a*.45-.5)*2.1+.5,0.,1.),smoothstep(-.1,.55,abs(q.z))); // wisps, drawn out along the flight; at the tip, where they would all meet, small lumps instead
  // It is whole at its foot while it is young: the mouth blows from floor to roof. They only ever eat into the body, from its outline inwards: a little at the front, all of it at the tail and with age. So nothing is cut off, and it ends torn.
  float m=clamp((texture(uFoam,q.xy*.085+vec2(q.z*.05-age*.08,0.)+vA.x*5.3).b*.6+texture(uFoam,q.xy*.23+vec2(0.,q.z*.06+age*.1)-vA.x*3.7).b*.4-.43)*4.5+.5+.9*smoothstep(.35,-.5,q.y)*(1.-smoothstep(.1,.55,age)),0.,1.),w=max(back,smoothstep(.15,.8,age)),eat=min((h-.62*(1.-m))*2.6,1.7)-(1.-n)*mix(.8,1.45,w)-.5*back*(.3+age)-.95*smoothstep(.45,1.,age);a=smoothstep(0.,mix(.8,1.1,w),eat)*(1.-.5*smoothstep(.15,.7,age))*min(1.,6.*chord)*far*(1.-smoothstep(mix(.8,.45,vA.z),1.15,length(vW)-.5*(n-.5)));a=1.-(1.-a)*(1.-a)*(1.-.6*a);if(a<.004)discard;
  vec3 N=normalize(vec3(q.xy/vX.xy,q.z/vX.z));float lit=clamp(.5+.22*dot(N,uSun)+.8*(n-.5)+.4*(m-.5),0.,1.),rim=(1.-smoothstep(0.,.45,eat))*(1.-back);
  c=skyLight(N*.5)*(.85+.08*N.y+.45*(n-.5)+.25*(m-.5))+uSunCol*(.12+.7*lit*lit+rim*(.22+.5*vF.y));
 }else{ // The steady stream: soft balls, thinner as they grow.
  vec2 q=vQ*vec2(.075,.12)+vA.x*vec2(7.1,3.7)-vec2(.12*vA.y,0.);float rag=mix(.35,1.25,smoothstep(0.,.5,vA.y))*(1.-.6*vA.z),lump=texture(uFoam,q).a*.75+texture(uFoam,q.yx*2.6+.3).a*.35-.62,m=clamp(chord*(1.-.35*rag)+lump*rag*1.5*sqrt(chord)*(.4+r2),0.,1.);
  a=(1.-exp(-mix(1.9,.9,smoothstep(.05,.45,vA.y))*m*m))*far*(1.-smoothstep(mix(.75,.45,vA.z),1.25,length(vW)-lump*.9));if(a<.004)discard; // in a tube it fills the hole up to the walls, which hide the rest: faded sooner it looks like an egg
  float lit=clamp(.5+.5*dot(normalize(vD),uSun)+lump*.5,0.,1.),roof=smoothstep(-.7,.8,vW.y)*vC;
  c=(skyLight(vD*.5)*(.80+.1*max(normalize(vD).y,0.)+.3*lump*(1.-.7*vA.z))+uSunCol*(1.-.8*vA.z)*(.16+.74*lit*lit+vF.y*.7))*(1.-.7*roof); // little sun while it is in the tube, and least of all under the roof
 }
 c*=mix(vec3(1),vec3(.60,.68,.70),vC*mix(.6,1.,vF.x))*mix(vec3(1),vec3(.26,.47,.56),vA.z);o=vec4(tone(max(c,0.))*a,a);}`; // vC: under the lip it is in shade, lit through the green water. vA.z: deep in the tube there is only that light, or the mist stands in the hole like a grey plate
export function mistVao(e) { if (e.mistVao) return e.mistVao; const gl = e.gl, S = MIST.STRIDE; e.mistVao = gl.createVertexArray(); gl.bindVertexArray(e.mistVao); const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); e.mistBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, e.mistBuf); gl.bufferData(gl.ARRAY_BUFFER, 240 * S * 4, gl.DYNAMIC_DRAW); for (let i = 0; i < 7; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, S * 4, i * 16); gl.vertexAttribDivisor(1 + i, 1); } e.mistData = new Float32Array(240 * S); return e.mistVao; }
// Fills one instance per ball, farthest first, and draws them. Returns how many, and counts the area they cover for engine.stats.
export function drawMist(e, t, vp, view, cam) {
  STEP = e.q.lean ? 8 : 4; const F = e.field, list = mist(F, t, e.q.spray < 5000 ? 3 : e.q.spray < 10000 ? 2 : 1).filter(p => p.k > 0.01 && (p.blast < 0 || p.whole)); e.mistCover = 0; if (!list.length) return 0; const gl = e.gl, n = Math.min(list.length, 240), S = MIST.STRIDE;
  const P = e.programs.mist; mistVao(e);
  const E = cam.eye; for (const p of list) p.d = (p.x - E[0]) ** 2 + (p.y - E[1]) ** 2 + (p.z - E[2]) ** 2; list.sort((a, b) => b.d - a.d); const D = e.mistData, H = e.canvas.height, f = 1 / Math.tan(cam.fov * Math.PI / 360);
  let m = 0; for (const p of list.slice(-n)) { settleMist(F, p, t); if (p.k * p.free < 0.01) continue; const by = 1 - ss(1.5, 4, Math.sqrt(p.d) / p.r), q = (p.inside + (p.lip - p.inside) * by) * (1 + 0.35 * by); /* beside the camera, also at the walls of a lip that is still coming down, or it would cut the ball in two */ D.set([p.X, p.Y, p.z, p.r, p.vx, p.vy, p.vz, p.k * p.free, p.nx, p.ny, p.nz, p.over, p.seed, p.age, p.inside, 16 * p.lip, p.cx, p.cy, q * p.wx, q * p.wy, p.bx ?? 0, p.by ?? 0, p.bz ?? 0, p.long ?? 1, p.wide ?? 1, p.high ?? 1, p.lean ?? 0, p.blast < 0 ? 0 : 1 + p.near], m++ * S); e.mistCover += Math.PI * (p.r * f * H / 2) ** 2 / Math.max(p.d, p.r * p.r); }
  e.mistCover /= e.canvas.width * H; if (!m) return 0; gl.useProgram(P.p); const u = P.u; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.tex.foam); gl.uniform1i(u.uFoam, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, e.env.t); gl.uniform1i(u.uEnv, 1); gl.activeTexture(gl.TEXTURE0); gl.uniform3fv(u.uSun, e.L.sun); gl.uniform3fv(u.uSunCol, e.L.sunCol); gl.uniform1f(u.uExp, e.exposure); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3f(u.uRight, view[0], view[4], view[8]); gl.uniform3f(u.uUp, view[1], view[5], view[9]); gl.uniform3fv(u.uEye, E);
  gl.bindVertexArray(e.mistVao); gl.bindBuffer(gl.ARRAY_BUFFER, e.mistBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, m * S); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m); return m;
}
// Where a ball meets the water. A wave that comes up under it pushes it ahead of its face; where it could only go over the crest, or far, it is gone: a small cloud alone in the sky looks lost. Y, X: place drawn, free: share left, n and over: the plane of the water below, from the ball's middle.
export function settleMist(F, p, t) { // writes only its own fields: the list is shared with the wind
  const l = p.w.L, dry = 0.3 * p.r, i = p.inside, room = p.room, x = p.x, y = p.y; p.cx = p.lip ? p.hx - x : 0; p.cy = p.lip ? p.hy - y : 0; // in a tube the walls thin it out: src/spit.js
  p.X = x; p.Y = y; p.nx = p.nz = 0; p.ny = 1; p.over = -9 * p.r; p.free = room; if (i >= 1 || y - dry > 0.7 * l) return; // well over any crest
  if (p.blast >= 0) { const e = 0.1 * l, at = (x, z) => under(F, p.w, x, z, t)[1], g = at(x, p.z), hx = (at(x + e, p.z) - at(x - e, p.z)) / (2 * e), hz = (at(x, p.z + e) - at(x, p.z - e)) / (2 * e), n = 1 / Math.sqrt(1 + hx * hx + hz * hz); p.nx = -hx * n; p.nz = -hz * n; p.ny = n; p.over = (g - y) * n; return; } // a blast keeps its shape, and is drawn at its near side: it is soft only where it touches the face behind it, and at its foot, over the low water in front of the wave
  // Under a lip it is held off the face, elsewhere off the highest water; while a lip forms or shuts it goes from one to the other, never in one step.
  const h = under(F, p.w, x, p.z, t), gap = h[0] - h[1], roof = ss(0.03 * l, 0.14 * l, gap) * (1 - ss(0.35, 0.75, (y - h[1]) / Math.max(gap, 1e-3))), dry1 = roof > 0 ? Math.max(0, h[1] + dry - y) : 0; let free = 1, dx = 0, dy = 0;
  if (roof < 1 && h[0] + dry > y) { // in the water: how far up, and how far towards the shore, is the air?
    const up = h[0] + dry - y, most = 0.5 * l, d = 0.06 * l; let a = 0, b = d, ya = up; for (; b <= most; a = b, b += d) { const q = under(F, p.w, x + b, p.z, t)[0] + dry - y; if (q < 0) { b = a + (b - a) * ya / (ya - q); break; } ya = q; }
    const over = Math.max(ss(0.35, 0.65, b / (b + up)), ss(0.85 * most, most, b)); dx = (1 - over) * b; dy = over * up; free = (1 - over) * (1 - ss(0.12 * l, 0.5 * l, dx + dy));
  }
  dx *= 1 - roof; dy += roof * (dry1 - dy); free += roof * (1 - free); const X = x + dx, Y = y + dy, e = 0.05 * l, at = (x, z) => { const q = under(F, p.w, x, z, t); return q[0] + roof * (q[1] - q[0]); }, g = at(X, p.z), hx = (at(X + e, p.z) - g) / e, hz = (at(X, p.z + e) - g) / e, n = 1 / Math.sqrt(1 + hx * hx + hz * hz), k = 1 - i;
  p.X = x + k * dx; p.Y = y + k * dy; p.nx = -hx * n * k; p.nz = -hz * n * k; p.ny = k * n + i; p.over = k * (g - Y) * n - i * 9 * p.r; p.free = k * free + i * room; p.cx -= k * dx; p.cy -= k * dy;
}
// Height of the water around the mist: its highest sheet, and the face under the lip. Slices of the drawn section 0.15 L apart, every fourth column, made once a frame where a ball asks: exact contacts for every ball would cost ten times as much.
const NX = 42, HX = 0.065, BACK = 0.8, two = [0, 0]; let cuts = new Map(), of = {}, STEP = 4; // STEP: every eighth on the lesser grades
function under(F, w, x, z, t) {
  if (of.F !== F || of.t !== t || of.s !== F.s) { cuts.clear(); of = { F, t, s: F.s }; } const l = w.L, zi = z / (0.15 * l), z0 = Math.floor(zi), f = zi - z0; two[0] = two[1] = 0;
  for (let q = 0; q < 2; q++) { const C = cutAt(F, w, z0 + q, t, l), m = q ? f : 1 - f, u = Math.min(NX - 1.001, Math.max(0, ((x - C.x) / l + BACK) / HX)), i = Math.floor(u), g = u - i; two[0] += m * (C.top[i] * (1 - g) + C.top[i + 1] * g); two[1] += m * (C.low[i] * (1 - g) + C.low[i + 1] * g); } return two;
}
const P = {};
function cutAt(F, w, k, t, l) {
  const id = w.i * 4096 + k; let C = cuts.get(id); if (C) return C; const z = k * 0.15 * l, j = F.joints(w, z, t), x0 = j.crest; cuts.set(id, C = { x: x0, top: new Float32Array(NX).fill(-9), low: new Float32Array(NX).fill(-9) }); let xa = 0, ya = 0;
  for (let c = 0; c < 200; c += STEP) { F.point(w, j, c, z, t, P); const xb = ((P.x - x0) / l + BACK) / HX, yb = P.y; if (c && xa !== xb) for (let i = Math.max(0, Math.ceil(Math.min(xa, xb))), n = Math.min(NX - 1, Math.floor(Math.max(xa, xb))); i <= n; i++) { const y = ya + (yb - ya) * (i - xa) / (xb - xa); if (y > C.top[i]) C.top[i] = y; if (c > 130 && y > C.low[i]) C.low[i] = y; } xa = xb; ya = yb; }
  for (let i = 0; i < NX; i++) { if (C.top[i] < -8) C.top[i] = i ? C.top[i - 1] : 0; if (C.low[i] < -8) C.low[i] = C.top[i]; } return C;
}
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
