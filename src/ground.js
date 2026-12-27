// The drawn ground: beach, cliffs, rocks and the reef's edge as real geometry from the seafloor map, plus the few buildings that stand on them.
// What lies under water is drawn by the water itself (WATER_FS in src/shaders.js); this mesh starts a little below the waterline, so rocks bare as the water drops.
import { cover } from './floor.js'; import { FLOOR_GLSL } from './floor.glsl.js'; import { TONE } from './shaders.js';
// Lines of the mesh along x and z in the wave's axes, as [from, to, step]: fine where the shore is, coarse behind it. The last lines run on to the horizon, where the edge of the map goes on.
// wet: height the swash keeps dark, metres. green: plants grow shoreward of map x = green[0] and above green[1] metres. Both assumed, not surveyed.
// end: height the ground falls to over the 400 m past the map's shoreward edge: Pillar Point stops at its harbour, and without this its cliff would run on for kilometres. Assumed; floor.height() keeps the edge value there.
const FAR = [400, 1300, 3500, 9000];
export const GROUNDS = {
  teahupoo: { x: [[-40, 240, 4], [250, 720, 10], [740, 1160, 20]], z: [[-900, -300, 20], [-290, 130, 4], [140, 600, 10], [620, 900, 20]], wet: 0.6, green: [-1e4, 1.3] },
  pipeline: { x: [[20, 330, 4]], z: [[-520, 500, 5]], wet: 1.3, green: [204, 4.5] },
  mavericks: { x: [[380, 510, 6], [512, 690, 1.5], [694, 880, 5]], z: [[-634, -430, 6], [-424, -246, 9], [-240, -76, 1.5], [-70, 200, 9]], wet: 2.2, green: [-1e4, 17], end: -3 },
  nazare: { x: [[570, 765, 7], [771, 1000, 3], [1010, 1100, 10]], z: [[-1200, 90, 12], [99, 420, 3]], wet: 3, green: [-1e4, 9] },
};
const LOW = -2.6, BLOCK = 24; // ground lower than LOW stays under water at all times
const lines = l => { const o = []; for (const [a, b, s] of l) for (let v = a; v <= b + 1e-6; v += s) if (!o.length || v > o.at(-1)) o.push(v); return [...FAR.map(v => o[0] - v).reverse(), ...o, ...FAR.map(v => o.at(-1) + v)]; };
// Shares of sand and growth at a point, smoothed as the GPU smooths them.
function shares(F, x, z, o) { const X = F.mapX(x, z), Z = F.mapZ(x, z), k = F.fine ? cover(F.fine, X, Z) : 0; o[0] = o[1] = 0; for (const [l, m] of [[F.base, 1 - k], [F.fine, k]]) if (m > 0) { const u = Math.max(0, Math.min(l.w - 1, (X - l.x0) / l.cell)), v = Math.max(0, Math.min(l.h - 1, (Z - l.z0) / l.cell)), i = Math.min(u | 0, l.w - 2), j = Math.min(v | 0, l.h - 2), f = u - i, g = v - j, a = (j * l.w + i) * 4, b = a + l.w * 4; for (const c of [2, 3]) o[c - 2] += m * ((l.data[a + c] * (1 - f) + l.data[a + 4 + c] * f) * (1 - g) + (l.data[b + c] * (1 - f) + l.data[b + 4 + c] * f) * g); } }
// v: x, height, z of each corner. s: slope along x and z, share of sand, share of growth. All worked out here, so that drawing reads no texture for the shape.
export function landMesh(floor) {
  const c = GROUNDS[floor.key], X = lines(c.x), Z = lines(c.z), nx = X.length, nz = Z.length, h = new Float32Array(nx * nz), v = new Float32Array(nx * nz * 3), s = new Float32Array(nx * nz * 4), ix = [], blocks = [], two = [0, 0]; let tris = 0;
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { h[k] = c.end && X[i] > c.x.at(-1)[1] && Z[j] >= c.z[0][0] ? c.end : floor.height(X[i], Z[j]); v[k * 3] = X[i]; v[k * 3 + 1] = h[k]; v[k * 3 + 2] = Z[j]; shares(floor, X[i], Z[j], two); s[k * 4 + 2] = two[0]; s[k * 4 + 3] = two[1]; }
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const a = i ? 1 : 0, b = i < nx - 1 ? 1 : 0, c = j ? 1 : 0, d = j < nz - 1 ? 1 : 0; s[k * 4] = (h[k + b] - h[k - a]) / (X[i + b] - X[i - a]); s[k * 4 + 1] = (h[k + d * nx] - h[k - c * nx]) / (Z[j + d] - Z[j - c]); }
  for (let J = 0; J < nz - 1; J += BLOCK) for (let I = 0; I < nx - 1; I += BLOCK) { const b = { start: ix.length, n: 0, x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 };
    for (let j = J; j < Math.min(nz - 1, J + BLOCK); j++) for (let i = I; i < Math.min(nx - 1, I + BLOCK); i++) { const a = j * nx + i, q = [a, a + 1, a + nx, a + nx + 1], top = Math.max(...q.map(k => h[k])); if (top < LOW) continue; // the diagonal follows the flatter pair, or ridges turn into saw teeth
      Math.abs(h[a] - h[a + nx + 1]) < Math.abs(h[a + 1] - h[a + nx]) ? ix.push(a, a + nx + 1, a + 1, a, a + nx, a + nx + 1) : ix.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
      b.x0 = Math.min(b.x0, X[i]); b.x1 = Math.max(b.x1, X[i + 1]); b.z0 = Math.min(b.z0, Z[j]); b.z1 = Math.max(b.z1, Z[j + 1]); b.y0 = Math.min(b.y0, ...q.map(k => h[k])); b.y1 = Math.max(b.y1, top); }
    b.n = ix.length - b.start; if (b.n) { b.y0 -= 1; b.y1 += 1; blocks.push(b); tris += b.n / 3; } }
  return { v, s, tide: floor.tide, index: new Uint32Array(ix), blocks, tris };
}
export function boxSeen(m, b) { let out = 63; for (let c = 0; c < 8 && out; c++) { const x = c & 1 ? b.x1 : b.x0, y = c & 2 ? b.y1 : b.y0, z = c & 4 ? b.z1 : b.z0, X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], W = m[3] * x + m[7] * y + m[11] * z + m[15]; out &= (X < -W) | (X > W) << 1 | (Y < -W) << 2 | (Y > W) << 3 | (W < 0) << 4; } return !out; }

// Buildings. Where they stand is from the map; their sizes are assumed. x and z are in the wave's axes.
// Nazaré: the fort of São Miguel on the tip of the headland, with the red lighthouse on its roof. Mavericks: the tracking station on Pillar Point's bluff, position good to about 100 m.
const PROPS = {
  nazare: g => { const x = 902, z = 284, y = g(x, z) - 3, top = y + 13, wall = [0.40, 0.33, 0.23]; return [['box', x, z, y, top, 17, 12, 1.2, wall], ['box', x, z, top, top + 1.1, 16.4, 11.4, 0, wall], ['tube', x - 15, z - 10, y, top + 2.5, 2.6, 2.2, wall], ['tube', x - 15, z + 10, y, top + 2.5, 2.6, 2.2, wall], ['box', x + 7, z + 3, top, top + 4, 6, 4.5, 0, [0.42, 0.36, 0.27]], ['tube', x - 9, z, top, top + 8, 1.7, 1.5, [0.42, 0.022, 0.014]], ['tube', x - 9, z, top + 8, top + 8.5, 2.3, 2.3, [0.42, 0.022, 0.014]], ['tube', x - 9, z, top + 8.5, top + 10.6, 1.1, 1.1, [0.05, 0.06, 0.07]], ['tube', x - 9, z, top + 10.6, top + 11.9, 1.3, 0.1, [0.42, 0.022, 0.014]]]; },
  mavericks: g => { const x = 700, z = -575, y = g(x, z) - 1, w = [0.62, 0.62, 0.60]; return [['tube', x, z, y, y + 7, 6, 6, w], ['ball', x, z, y + 12, 8, w], ['box', x + 34, z - 12, y, y + 6, 14, 7, 0, [0.45, 0.44, 0.40]], ['tube', x + 62, z + 14, y, y + 26, 0.5, 0.3, [0.3, 0.3, 0.3]]]; },
};
export function propMesh(floor) {
  const list = PROPS[floor.key]; if (!list) return null; const out = [], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const quad = (a, b, c, d, col, n) => { const u = [0, 1, 2].map(i => c[i] - a[i]), w = [0, 1, 2].map(i => d[i] - b[i]), m = cross(u, w), l = Math.hypot(...m) || 1; for (const p of [a, b, c, a, c, d]) out.push(...p, ...(n ? n(p) : m.map(v => v / l)), ...col); };
  const tube = (x, z, y0, y1, r0, r1, col, N = 14) => { for (let i = 0; i < N; i++) { const [a, b] = [i, i + 1].map(k => k * 2 * Math.PI / N), P = (t, y, r) => [x + r * Math.cos(t), y, z + r * Math.sin(t)]; quad(P(a, y0, r0), P(a, y1, r1), P(b, y1, r1), P(b, y0, r0), col); if (r1 > 0.2) quad(P(a, y1, r1), [x, y1, z], [x, y1, z], P(b, y1, r1), col, () => [0, 1, 0]); } };
  for (const [kind, x, z, ...p] of list((a, b) => floor.height(a, b))) {
    if (kind === 'tube') tube(x, z, ...p);
    else if (kind === 'ball') { const [y, r, col] = p, P = (a, e) => [x + r * Math.cos(e) * Math.cos(a), y + r * Math.sin(e), z + r * Math.cos(e) * Math.sin(a)], n = q => [(q[0] - x) / r, (q[1] - y) / r, (q[2] - z) / r]; for (let j = -3; j < 6; j++) for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, b = a + Math.PI / 8, e = j * Math.PI / 12, f = e + Math.PI / 12; quad(P(a, e), P(a, f), P(b, f), P(b, e), col, n); } }
    else { const [y0, y1, sx, sz, lean, col] = p, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], P = (i, y, d) => [x + C[i & 3][0] * (sx + d), y, z + C[i & 3][1] * (sz + d)]; for (let i = 0; i < 4; i++) quad(P(i, y0, lean), P(i, y1, 0), P(i + 1, y1, 0), P(i + 1, y0, lean), col); quad(P(0, y1, 0), P(3, y1, 0), P(2, y1, 0), P(1, y1, 0), col, () => [0, 1, 0]); }
  }
  return new Float32Array(out);
}
const LIT = `
uniform sampler2D uEnv,uFoam;uniform vec3 uEye,uSun,uSunCol,uZen,uHor;uniform float uExp;uniform vec4 uGr; // L haze wet time
vec3 env(vec3 d,float lod){return textureLod(uEnv,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),lod).rgb;}
vec3 air(vec3 c,vec3 V,float dist){float fog=1.-exp(-pow(dist/(uGr.x*mix(260.,105.,uGr.y)),1.35));return mix(c,env(normalize(vec3(-V.x,.012,-V.z)),1.5),clamp(fog,0.,1.));}
vec3 lit(vec3 n){return mix(uHor,uZen,.45)*(.52+.48*n.y)+uSunCol*max(dot(n,uSun),0.);}`;
export const LAND_VS = `#version 300 es
precision highp float;precision highp int;
in vec3 aP;in vec4 aS;uniform mat4 uVP;uniform float uDrop;out vec3 vPos;out vec3 vN;out vec4 vG; // uDrop: how far the tide has risen since the mesh was built
void main(){vPos=aP-vec3(0,uDrop,0);vN=vec3(-aS.x,1,-aS.y);vG=vec4(vPos.y,0,aS.zw);gl_Position=uVP*vec4(vPos,1);}`;
export const LAND_FS = `#version 300 es
precision highp float;precision highp int;
in vec3 vPos;in vec3 vN;in vec4 vG;out vec4 o;uniform vec2 uGreen;
${FLOOR_GLSL}${LIT}${TONE}
void main(){vec3 V=uEye-vPos,gx=dFdx(vPos),gy=dFdy(vPos);float dist=length(V),y=vPos.y,lod=log2(max(length(gx.xz),length(gy.xz))+1e-4);V/=dist;vec2 m=floorMap(vPos.xz);
 floorFine=textureLod(uFloorT,(m+.5)/128.,max(lod,0.)).rg;vec3 n=normalize(vN),c=floorAlbedo(vG,vPos.xz,lod);float side=smoothstep(.85,.55,n.y),rock=1.-clamp(vG.z,0.,1.);
 vec4 r1=texture(uFoam,m*.043),r2=mix(texture(uFoam,vec2(vPos.x,y*1.5)*.035),texture(uFoam,vec2(vPos.z,y*1.5)*.035+.3),n.x*n.x/(n.x*n.x+n.z*n.z+1e-4));float grit=mix(r1.a+.35*r1.r,r2.a+.4*r2.r,side); // cracks and blocks; steep faces are layered
 c*=mix(1.+.12*(r1.b-.5),.25+.95*grit,rock);
 float sway=floorFine.y,wet=1.-smoothstep(uGr.z*.55,uGr.z,y+.18*uGr.z*(sway+2.*r1.b-1.)),green=smoothstep(0.,7.,m.x-uGreen.x+4.*sway)*smoothstep(0.,2.5,y-uGreen.y+sway+(uGreen.x>0.?clamp(.15*(m.x-uGreen.x-15.),0.,4.):0.))*(1.-side);
 c=mix(c,mix(vec3(.030,.045,.016),vec3(.085,.085,.035),clamp(r1.b*.8+.3*r1.a,0.,1.)),green);c*=mix(1.,.42,wet);c=mix(c,c*vec3(.8,1.,.62),wet*rock*(1.-smoothstep(0.,uGr.z*.6,y))); // wet is dark; weed below that
 c*=lit(n)*mix(1.,.6+.5*grit,rock);
 vec3 R=reflect(-V,n);R.y=abs(R.y);c+=wet*env(R,3.)*(.02+.6*pow(1.-max(dot(n,V),0.),5.))*(.4+.6*(1.-rock));
 o=vec4(tone(air(c,V,dist)),1);}`;
export const PROP_VS = `#version 300 es
in vec3 aP,aN,aC;uniform mat4 uVP;out vec3 vPos;out vec3 vN;out vec3 vC;void main(){vPos=aP;vN=aN;vC=aC;gl_Position=uVP*vec4(aP,1);}`;
export const PROP_FS = `#version 300 es
precision highp float;in vec3 vPos;in vec3 vN;in vec3 vC;out vec4 o;${LIT}${TONE}
void main(){vec3 V=uEye-vPos;float dist=length(V);V/=dist;vec3 n=normalize(vN);if(dot(n,V)<0.)n=-n;o=vec4(tone(air(vC*lit(n)*(.85+.3*texture(uFoam,vPos.xz*.03+vPos.y*.05).b),V,dist)),1);}`;
