// The head as the baker needs it: with the trunk of doug.js below the neck. Millimetres.
import { clay as C, HC, field } from './doug-head.mjs'; import { ss } from './sculpt.mjs'; import { BODY } from '../../src/play/doug.js';
const smin = (a, b, k) => { const q = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - q * q * k / 4; };
export const clay = { d(X, Y, Z) { const y = Y / 1000 + HC[1]; if (y > 1.548) return C.d(X, Y, Z); const x = X / 1000 + HC[0], z = Z / 1000, d = field(x, y, z), b = BODY.d(x, y, z), s = smin(d, b, 0.025); return 1000 * (y > 1.502 ? d + (s - d) * ss(1.548, 1.502, y) : y > 1.476 ? s : b + (s - b) * ss(1.44, 1.476, y)); } };
