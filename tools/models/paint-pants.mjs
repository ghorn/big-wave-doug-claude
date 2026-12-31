// The pants as the baker needs it: folds, small creases, the seam along the hem. Only the way the cloth faces and the shade in the folds are kept; its print is drawn by doug.js.
import { ss, noise } from './sculpt.mjs'; import { pants } from './doug-body.mjs'; import { inShorts } from '../../src/play/doug.js';
export const clay = { d: (x, y, z) => pants(x / 1000, y / 1000, z / 1000) * 1000 };
export const relief = (x, y, z) => { const e = inShorts(x / 1000, y / 1000, z / 1000) * 1000, line = e < 40 ? Math.exp(-(((e - 17) / 1.1) ** 2)) * (0.6 + 0.4 * Math.sin((x + y + z) * 1.6)) : 0, pull = e < 40 ? Math.exp(-(((e - 17) / 7) ** 2)) * Math.sin((x - z) * 0.55 + 3 * noise(x * 0.05, y * 0.05, z * 0.05)) : 0; return -0.35 * line + 0.22 * pull + 0.9 * (noise(x * 0.16, y * 0.12, z * 0.16) - 0.5) + 0.35 * (noise(x * 0.42, y * 0.42, z * 0.42) - 0.5); };
export const paint = (x, y, z, n, ao, bulge) => ({ c: [0.5, 0.5, 0.5], rough: 0.5 + 0.3 * Math.max(-1, Math.min(1, bulge * 0.4)), thin: 0 });
