// The human that new figures start from: the base mesh of MakeHuman and its shapes. The mesh and the shapes are CC0 (docs/MODELS.md); they are not in this repository, only what we made of them. No code of MakeHuman is used here.
//   const { V, F, G } = human(DIR, [['macrodetails/caucasian-female-young', 1], …])   DIR: the folder that holds 3dobjs/ and targets/
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
// V: corners [x forward, y up, z to its right] in metres, F: faces of the skin, G: every other part by its name
export function human(dir, shapes) {
  const V = [], G = {}; let g = ''; for (const l of readFileSync(dir + '/3dobjs/base.obj', 'utf8').split('\n')) { const p = l.trim().split(/\s+/); if (p[0] === 'v') V.push([+p[1], +p[2], +p[3]]); else if (p[0] === 'g') g = p[1]; else if (p[0] === 'f') (G[g] ||= []).push(p.slice(1).map(q => parseInt(q) - 1)); }
  for (const [name, k] of shapes) for (const l of gunzipSync(readFileSync(`${dir}/targets/${name}.target.gz`)).toString().split('\n')) { if (!l || l[0] === '#') continue; const p = l.trim().split(/\s+/); if (p.length < 4) continue; const v = V[+p[0]]; for (let i = 0; i < 3; i++) v[i] += k * +p[i + 1]; }
  return { V: V.map(([x, y, z]) => [z / 10, y / 10, -x / 10]), F: G.body, G }; }
// The lines where a mesh ends, each as a ring of corners
export function edges(F) { const n = new Map(); for (const f of F) f.forEach((a, i) => { const b = f[(i + 1) % f.length]; n.set(a + ',' + b, 1); }); const next = new Map(); for (const k of n.keys()) { const [a, b] = k.split(',').map(Number); if (!n.has(b + ',' + a)) next.set(a, b); } const rings = []; while (next.size) { const [s] = next.keys(), r = []; let a = s; while (next.has(a)) { r.push(a); const b = next.get(a); next.delete(a); a = b; } rings.push(r); } return rings; }
