// The seafloor on the GPU, from the same arrays as src/floor.js. Used by the water (src/shaders.js) and the drawn ground (src/ground.js).
// tests/browser/floor.mjs compares floorRead() with SeaFloor.height().
import { FLOOR_CH, TILE } from './floor.js';
import type { Uniforms, Unit } from './draw.js';
type Level = [w: number, h: number, data: Float32Array];
interface Box { x0: number; z0: number; cell: number; blend?: number; w: number; h: number; data: Float32Array }
// The sea bed as the shaders need it: a mapped one, or a level one where there is no map
export interface Ground { key: string; height(x: number, z: number): number; ax: number; az: number; c: number; s: number; tide: number; base: Box; fine: Box | null; tile: Float32Array }
export interface FloorTex { base: WebGLTexture; fine: WebGLTexture; tile: WebGLTexture }

// Colours are linear and estimated from written descriptions (docs/FLOOR.md), not from photographs: sand, bare rock, growth.
export const FLOOR_LOOK: Record<string, number[][]> = {
  teahupoo: [[0.46, 0.42, 0.30], [0.20, 0.17, 0.12], [0.17, 0.14, 0.07]],   // brown-olive crust and turf, little live coral
  pipeline: [[0.52, 0.45, 0.31], [0.30, 0.26, 0.19], [0.12, 0.10, 0.055]],  // pale limestone under dark brown turf
  mavericks: [[0.20, 0.18, 0.14], [0.085, 0.078, 0.066], [0.055, 0.060, 0.030]], // dark mudstone and sandstone
  jaws: [[0.30, 0.26, 0.20], [0.060, 0.054, 0.048], [0.075, 0.058, 0.036]], // dark lava boulders under a brown and dull red crust; no sand was found on the map
  waimea: [[0.50, 0.42, 0.28], [0.150, 0.130, 0.100], [0.100, 0.085, 0.048]],  // coarse yellow sand in the bay; old reef and lava boulders under brown turf off the point
  sunset: [[0.52, 0.44, 0.31], [0.150, 0.130, 0.100], [0.105, 0.092, 0.052]],  // coarse yellow sand; old reef under brown turf
  wedge: [[0.42, 0.35, 0.24], [0.200, 0.185, 0.160], [0.070, 0.066, 0.036]], // tan quartz sand; grey stone of the jetty, weed below
  steamer: [[0.135, 0.122, 0.088], [0.150, 0.128, 0.098], [0.070, 0.064, 0.036]], // tan mudstone and sandstone under brown weed; the sand between the ledges is thin and dark with torn weed, by eye: paler, its patches lay in the water like cut paper
  ditch: [[0.62, 0.60, 0.56], [0.40, 0.38, 0.34], [0.30, 0.30, 0.26]], // pale salt and packed clay: by eye
  rincon: [[0.215, 0.180, 0.128], [0.125, 0.112, 0.092], [0.066, 0.062, 0.034]], // tan sand, grey-brown sandstone cobble, brown weed on it: by eye
  nazare: [[0.40, 0.33, 0.21], [0.24, 0.20, 0.14], [0.10, 0.10, 0.05]],     // coarse tan sand
};
// Sand that always lies under water, where it is darker than the beach: wet, and mixed with broken turf and dust off the reef. From 1 to 3 m down it takes this colour. And over how many grid squares its edge is spread: the map says only yes or no for each. By eye.
const UNDER: Record<string, number[]> = { pipeline: [0.175, 0.150, 0.092] }, SOFT: Record<string, number> = { pipeline: 3 };
export const FLOOR_GLSL = `
uniform highp sampler2D uFloor0, uFloor1, uFloorT; // whole map, fine box, detail tile
uniform highp vec4 uFloorAt, uFloorBox0, uFloorBox1; // map x, map z, cos, sin | x0, z0, cell, blend (0 = no such layer)
uniform highp float uFloorTide;
uniform float uFloorSoft; // 1 where the edges of the sand are spread
uniform vec3 uFloorLook[4]; // sand, rock, growth, sand under water
highp vec2 floorMap(highp vec2 p) { return uFloorAt.xy + vec2(uFloorAt.z * p.x - uFloorAt.w * p.y, uFloorAt.w * p.x + uFloorAt.z * p.y); }
highp vec4 floorLayer(highp sampler2D s, highp vec4 box, highp vec2 m) { return textureLod(s, ((m - box.xy) / box.z + 0.5) / vec2(textureSize(s, 0)), 0.0); }
// p is world (x, z). Returns height above still water, detail strength, share of sand, share of growth (the rest is bare rock).
// lod fades the invented detail: 0 is what the game collides with; use log2(metres per pixel) at a distance.
highp float floorPast(highp vec2 m) { return length(max(max(uFloorBox0.xy - m, m - uFloorBox0.xy - (vec2(textureSize(uFloor0, 0)) - 1.0) * uFloorBox0.z), 0.0)); } // metres past the map's edge
highp vec4 floorBroad(highp vec2 m) { // the maps alone: 1 texture read, 2 along the edge of the fine box
  highp vec4 g = vec4(0); highp float w = 0.0;
  if (uFloorBox1.w > 0.0) { highp vec2 a = m - uFloorBox1.xy, b = uFloorBox1.xy + (vec2(textureSize(uFloor1, 0)) - 1.0) * uFloorBox1.z - m; w = smoothstep(0.0, uFloorBox1.w, min(min(a.x, a.y), min(b.x, b.y))); if (w > 0.0) g = floorLayer(uFloor1, uFloorBox1, m); }
  if (w < 1.0) g = mix(floorLayer(uFloor0, uFloorBox0, m), g, w);
  g.x -= uFloorTide; float d = floorPast(m); g.x += min(0.0, -0.012 * d - g.x) * smoothstep(0.0, 40.0, d); return g; // past the map: no land, no shallows
}
highp vec2 floorFine; // the invented detail floorRead() found last, for floorAlbedo()
highp vec4 floorRead(highp vec2 p, float lod) {
  highp vec2 m = floorMap(p); highp vec4 g = floorBroad(m);
  highp vec2 t = floorFine = textureLod(uFloorT, (m + 0.5) / ${TILE}.0, max(lod, 0.0)).rg; g.x += abs(g.y) * (g.y < 0.0 ? t.y : t.x); return g;
}
highp vec3 floorNormal(highp vec2 p, highp float e, float lod) { return normalize(vec3(floorRead(p - vec2(e, 0), lod).x - floorRead(p + vec2(e, 0), lod).x, 2.0 * e, floorRead(p - vec2(0, e), lod).x - floorRead(p + vec2(0, e), lod).x)); }
vec3 floorAlbedo(highp vec4 g, highp vec2 p, float lod) { // bottom colour with patchy variation, before light and water; call it after floorRead()
  highp vec2 m = floorMap(p) / ${TILE}.0; float a = 0.6 * floorFine.y - 0.4 * floorFine.x, b = textureLod(uFloorT, mat2(0.31, 0.17, -0.17, 0.31) * m, max(lod - 1.5, 0.0)).g; // turned and stretched, so the 128 m tile does not show
  float d = g.z > 0.02 && g.z < 0.98 ? textureLod(uFloorT, mat2(-2.3, 3.1, -3.1, -2.3) * m, max(lod + 1.95, 0.0)).g : 0.0; // finer still, for the edges of the sand
  float grow = clamp(g.w * (0.85 + 0.30 * a + 0.25 * b), 0.0, 1.0), sand = smoothstep(0.24, 0.76, g.z + 4.0 * g.z * (1.0 - g.z) * (0.22 * a + 0.20 * b + 0.30 * d) * (1.0 - 0.75 * uFloorSoft)); if (uFloorSoft > 0.0) sand = mix(sand, clamp(g.z * (1.0 + 0.35 * a + 0.35 * b), 0.0, 1.0), 0.75); // an edge wanders inside the square it falls in, or 10 m cells of the survey would show
  return mix(mix(uFloorLook[1], uFloorLook[2], grow) * (1.0 + 0.16 * a + 0.12 * b), mix(uFloorLook[0], uFloorLook[3], smoothstep(1.0, 3.0, -g.x)) * (1.0 + 0.05 * a), sand);
}
`;
// Uploads one break. Call again after floor.set() changes the break; a new tide, at or turn needs only bindFloor().
export function floorTextures(gl: WebGL2RenderingContext, floor: Ground, old: FloorTex | null = null): FloorTex {
  if (old) for (const t of [old.base, old.fine, old.tile]) gl.deleteTexture(t);
  const make = (internal: number, format: number, levels: Level[], min: number, wrap: number) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); levels.forEach(([w, h, d], i) => gl.texImage2D(gl.TEXTURE_2D, i, internal, w, h, 0, format, gl.FLOAT, d)); for (const [k, v] of [['MAG_FILTER', gl.LINEAR], ['MIN_FILTER', min], ['WRAP_S', wrap], ['WRAP_T', wrap]] as [string, number][]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k as 'TEXTURE_WRAP_S'], v); return t; };
  const grid = (l: Pick<Box, 'w' | 'h' | 'data'>) => make(gl.RGBA16F, gl.RGBA, [[l.w, l.h, l.data]], gl.LINEAR, gl.CLAMP_TO_EDGE), mips: Level[] = [[TILE, TILE, floor.tile]]; if (FLOOR_CH !== 4) throw new Error('floor layout changed');
  for (let n = TILE / 2; n >= 1; n /= 2) { const a = mips.at(-1)![2], d = new Float32Array(n * n * 2); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) { const k = (j * 2 * n * 2 + i * 2) * 2 + c; d[(j * n + i) * 2 + c] = (a[k] + a[k + 2] + a[k + 4 * n] + a[k + 4 * n + 2]) / 4; } mips.push([n, n, d]); } // generateMipmap() refuses half-float textures without an extension
  return { base: grid(softSand(floor.base, SOFT[floor.key])), fine: grid(floor.fine || { w: 1, h: 1, data: new Float32Array(4) }), tile: make(gl.RG16F, gl.RG, mips, gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT) };
}
// The share of sand under water averaged over the squares around, twice, so that a lone square is a faint spot and an edge takes some metres. Only for the picture: what the game asks of the ground keeps its own numbers.
export function softSand(l: Box, r?: number): Box {
  if (!r) return l; const { w, h } = l, d = Float32Array.from(l.data), n = 2 * r + 1; let a = new Float32Array(w * h), b = new Float32Array(w * h); for (let i = 0; i < w * h; i++) a[i] = d[i * FLOOR_CH + 2];
  const run = (len: number, rows: number, at: (i: number, j: number) => number) => { for (let j = 0; j < rows; j++) { let s = 0; for (let k = -r; k <= r; k++) s += a[at(Math.min(len - 1, Math.max(0, k)), j)]; for (let i = 0; i < len; i++) { b[at(i, j)] = s / n; s += a[at(Math.min(len - 1, i + r + 1), j)] - a[at(Math.max(0, i - r), j)]; } } [a, b] = [b, a]; };
  for (let k = 0; k < 2; k++) { run(w, h, (i, j) => j * w + i); run(h, w, (i, j) => i * w + j); }
  for (let i = 0; i < w * h; i++) { const q = i * FLOOR_CH, k = Math.min(1, Math.max(0, -d[q] - 0.5)); d[q + 2] += (Math.min(1, Math.max(0, a[i])) - d[q + 2]) * k; } return { ...l, data: d };
}
// A level bottom, for use until the maps have loaded.
export const levelFloor = (key: string, depth: number): Ground => ({ key, height: () => -depth, ax: 0, az: 0, c: 1, s: 0, tide: 0, base: { x0: 0, z0: 0, cell: 1, w: 2, h: 2, data: Float32Array.from({ length: 4 * FLOOR_CH }, (_, i) => [-depth, 0, 1, 0][i & 3]) }, fine: null, tile: new Float32Array(TILE * TILE * 2) });
// Sets every uniform of the chunk on the program in use, a WebGLProgram or a table of its uniform locations. unit is the first of three free texture units.
export function bindFloor(gl: WebGL2RenderingContext, program: WebGLProgram | Uniforms, floor: Ground, tex: FloorTex, unit: number) {
  const u = (n: string) => program instanceof WebGLProgram ? gl.getUniformLocation(program, n) : program[n], box = (l: Box | null) => l ? [l.x0, l.z0, l.cell, l.blend || 0] : [0, 0, 1, 0];
  [['uFloor0', tex.base] as Unit, ['uFloor1', tex.fine] as Unit, ['uFloorT', tex.tile] as Unit].forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + unit + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u(n), unit + i); });
  gl.uniform4f(u('uFloorAt'), floor.ax, floor.az, floor.c, floor.s); gl.uniform4fv(u('uFloorBox0'), box(floor.base)); gl.uniform4fv(u('uFloorBox1'), box(floor.fine)); gl.uniform1f(u('uFloorTide'), floor.tide); gl.uniform1f(u('uFloorSoft'), SOFT[floor.key] ? 1 : 0); gl.uniform3fv(u('uFloorLook'), [...FLOOR_LOOK[floor.key], UNDER[floor.key] || FLOOR_LOOK[floor.key][0]].flat());
}
