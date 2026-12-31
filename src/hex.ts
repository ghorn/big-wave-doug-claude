// Tiling without repeats. A texture laid over water in a square grid shows the grid, however good the texture is. Here the surface is covered with overlapping hexagons instead; each shows the same tile from a random place, and neighbours
// are blended. Averaging would wash the seams out, so the blend is divided by the length of its weights, which keeps the spread of a random pattern exactly (docs/TILING.md, with sources).
// The same cells on the CPU (src/rough.js) and the GPU, as the ripples are felt as well as seen.
export const HEX = { cells: 1.5, cut: 0.3, wrap: 384 }; // hexagons per tile; a weight below cut costs no read (1.5 reads a pixel on average, not 3; it must stay under 1/3); the pattern along x comes round after wrap / cells = 256 tiles, for things that slide

export function hexAt(i: number, j: number) { // where in the tile the hexagon at (i, j) looks: two numbers of 16 bits
  i %= HEX.wrap; if (i < 0) i += HEX.wrap; let n = Math.imul(i, 1597334677) ^ Math.imul(j, 3812015801 | 0); n = Math.imul(n ^ n >>> 15, 2246822519 | 0); n ^= n >>> 13; n >>>= 0; return n;
}
// p in tiles. Calls visit(shift along x, shift along z, weight, its slope along x and z, p from the middle of the hexagon), up to three times. The weights' squares add up to 1.
const W = new Float64Array(9), I = new Int32Array(6);
export function hexes(x: number, z: number, visit: (sx: number, sz: number, w: number, wx: number, wz: number, dx: number, dz: number) => void) {
  const K = HEX.cells, a = K * (x - 0.57735027 * z), b = K * 1.15470054 * z, i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, up = f + g < 1; let q = 0;
  // f grows by K along x and by -0.577 K along z, g by 1.155 K along z
  const put = (di: number, dj: number, w: number, wx: number, wz: number) => { const k = q * 3, l = Math.max(0, w - HEX.cut); I[q * 2] = i + di; I[q * 2 + 1] = j + dj; W[k] = l * l; W[k + 1] = 2 * l * wx; W[k + 2] = 2 * l * wz; // squared, so that slopes have no step where a patch begins
    q++; }, fx = K, fz = -0.57735027 * K, gz = 1.15470054 * K;
  if (up) { put(0, 0, 1 - f - g, -fx, -fz - gz); put(1, 0, f, fx, fz); put(0, 1, g, 0, gz); } else { put(1, 1, f + g - 1, fx, fz + gz); put(0, 1, 1 - f, -fx, -fz); put(1, 0, 1 - g, 0, -gz); }
  const s = 1 / Math.sqrt(W[0] * W[0] + W[3] * W[3] + W[6] * W[6]), sx = -(W[0] * W[1] + W[3] * W[4] + W[6] * W[7]) * s * s * s, sz = -(W[0] * W[2] + W[3] * W[5] + W[6] * W[8]) * s * s * s;
  for (let k = 0; k < 3; k++) if (W[k * 3] > 0) { const n = hexAt(I[k * 2], I[k * 2 + 1]); visit((n & 65535) / 65536, (n >>> 16) / 65536, W[k * 3] * s, W[k * 3 + 1] * s + W[k * 3] * sx, W[k * 3 + 2] * s + W[k * 3] * sz, (f - I[k * 2] + i) / K + (g - I[k * 2 + 1] + j) / K / 2, (g - I[k * 2 + 1] + j) / K / 1.15470054); }
}
// Mean of each baked texture, measured (tests/browser/tiling.mjs checks them).
export const MEAN = { half: 'vec4(.5)', foam: 'vec4(.439,.57,.474,.568)', billow: 'vec4(.5,.5,.555,.466)', crowns: 'vec4(.5,.5,.595,.474)' };
// What the graphics options can leave out of the water's shaders (src/graphics.js): with NO_X defined, IF_X is false and the compiler drops what stands behind it.
export const SWITCH_GLSL = ['FOAM', 'RIPPLES', 'RELIEF', 'BED', 'CAPS'].map(k => `\n#ifdef NO_${k}\n#define IF_${k} false\n#else\n#define IF_${k} true\n#endif`).join('') + '\n';
export const HEX_GLSL = `
vec2 hexAt(ivec2 c){c.x-=${HEX.wrap}*int(floor((float(c.x)+.5)/${HEX.wrap}.));uint n=(uint(c.x)*1597334677u)^(uint(c.y)*3812015801u);n=(n^(n>>15u))*2246822519u;n^=n>>13u;return vec2(n&65535u,n>>16u)/65536.;}
vec4 hexAll(sampler2D s,highp vec2 p,vec2 dx,vec2 dy,vec4 mean){ // p in tiles, with its gradients, so it may stand in a branch
#ifdef NO_HEX
 return textureGrad(s,p,dx,dy);
#else
 highp vec2 k=${HEX.cells}*vec2(p.x-.57735027*p.y,1.15470054*p.y),i=floor(k),f=k-i;ivec2 c=ivec2(i);bool up=f.x+f.y<1.;
 vec3 w=max((up?vec3(1.-f.x-f.y,f.x,f.y):vec3(f.x+f.y-1.,1.-f.y,1.-f.x))-${HEX.cut},0.);w*=w;vec4 r=vec4(0);
 if(w.x>0.)r+=w.x*(textureGrad(s,p+hexAt(c+(up?ivec2(0):ivec2(1))),dx,dy)-mean);
 if(w.y>0.)r+=w.y*(textureGrad(s,p+hexAt(c+ivec2(1,0)),dx,dy)-mean);
 if(w.z>0.)r+=w.z*(textureGrad(s,p+hexAt(c+ivec2(0,1)),dx,dy)-mean);
 return clamp(mean+r/length(w),0.,1.);
#endif
}
// For what is only seen. With BENT (LEAN in src/shaders.js) one read: the rows of the grid are bent instead, so that the eye does not find them. dx and dy leave the bend out, it draws the tile out by a third at most.
// sway(): a sine to a thousandth, x in turns. The built-in one costs a phone as much as fourteen multiplications (docs/COST.md).
#ifdef BENT
vec4 sway(highp vec4 x){x=fract(x)-.5;x*=16.*abs(x)-8.;return x*(.775+.225*abs(x));}
#endif
vec4 hex(sampler2D s,highp vec2 p,vec2 dx,vec2 dy,vec4 mean){
#if defined(BENT)&&!defined(NO_HEX)
 vec4 b=sway(p.yxyx*vec4(.13209860,.17029579,.36605636,-.30239439)+vec4(0,0,.15915494,.15915494));return textureGrad(s,p+.30*b.xy+.07*b.zw,dx,dy);
#else
 return hexAll(s,p,dx,dy,mean);
#endif
}
vec4 hex(sampler2D s,highp vec2 p,vec4 mean){return hex(s,p,dFdx(p),dFdy(p),mean);} // only where every pixel comes by
`;
