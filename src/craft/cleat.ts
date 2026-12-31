// The sheet under the thumb: it stays where it was left, as in a cleat. A finger takes hold of it wherever it lands and moves it by as much as it moves, down in and up out; what the boat is asked for is only a pull, so it comes in no faster than an arm hauls, and where the finger leaves it, it stays. Keys and a stick haul for as long as they are held.
//   const cleat = new Cleat(least, most); in each step: end.y = cleat.step(thumb, end, sheet, dt); mark = cleat.mark(sheet)   -1 all in .. 1 all out
export const CLEAT = { stroke: 1.3, soft: 0.06, keen: [0.25, 0.65] as const, late: 0.05, gives: 0.3 }; // radii of the pad from all out to all in [chosen]; rad short of the wish at which he pulls with all he has; how much of the way must be up or down to move the sheet: a thumb that leans moves sideways, share of the square; s over which that way is seen; s in which the wish comes back to a sheet that cannot follow
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, hold = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export interface Held { id: number | null; on: boolean; p: ArrayLike<number>; r: number }
export interface Cleat extends Record<'least' | 'most' | 'wants' | 'x' | 'y' | 'vx' | 'vy' | 'was', number> { id: number | null }
export class Cleat {
  constructor(least: number, most: number) { this.least = least; this.most = most; this.id = null; this.wants = this.x = this.y = this.vx = this.vy = 0; this.was = NaN; }
  mark(sheet: number) { return hold(2 * (sheet - this.least) / (this.most - this.least) - 1, -1, 1); }
  step(thumb: Held, end: { on: boolean; y: number }, sheet: number, dt: number) {
    if (!thumb.on || thumb.id === null) { this.id = null; return end.on ? end.y : 0; }
    const [x, y] = [thumb.p[0] / thumb.r, thumb.p[1] / thumb.r]; if (this.id !== thumb.id) { this.id = thumb.id; this.x = x; this.y = y; this.vx = this.vy = 0; this.wants = this.was = sheet; } if (!dt) return 0;
    const dx = x - this.x, dy = y - this.y, k = 1 - Math.exp(-dt / CLEAT.late); this.x = x; this.y = y; this.vx += (dx / dt - this.vx) * k; this.vy += (dy / dt - this.vy) * k;
    const vv = this.vx * this.vx + this.vy * this.vy, along = vv > 1e-9 ? this.vy * this.vy / vv : 0; this.wants = hold(this.wants - dy * smooth(CLEAT.keen[0], CLEAT.keen[1], along) * (this.most - this.least) / CLEAT.stroke, this.least, this.most);
    const stuck = smooth(0.08, 0.25, Math.abs(this.wants - sheet)) * (1 - smooth(0.02, 0.1, Math.abs(sheet - this.was) / dt)); this.was = sheet; this.wants += (sheet - this.wants) * stuck * (1 - Math.exp(-dt / CLEAT.gives)); return hold((this.wants - sheet) / CLEAT.soft, -1, 1);
  }
}
// Where the sheet stands, beside the pad, also with no thumb on it: a mark on an arc that goes along with it, all in at the bottom and all out at the top
export function createCleatMark(root: HTMLElement) {
  const NS = 'http://www.w3.org/2000/svg', e = root.appendChild(document.createElementNS(NS, 'svg')), arc = e.appendChild(document.createElementNS(NS, 'path')), dot = e.appendChild(document.createElementNS(NS, 'path')), WIDE = 50 * Math.PI / 180, on = (r: number, a: number) => `${(-r * Math.cos(a)).toFixed(1)} ${(-r * Math.sin(a)).toFixed(1)}`; let was = '';
  e.setAttribute('aria-hidden', 'true'); e.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none;fill:none;stroke-linecap:round'; arc.setAttribute('style', 'stroke:rgba(255,255,255,.45);stroke-width:2'); dot.setAttribute('style', 'stroke:#ffd479;stroke-width:7');
  return { draw(p: { x: number; y: number; r: number } | null, at: number, see: boolean) { const r = (p?.r || 0) + 6, k = see && p ? `${p.x} ${p.y} ${r} ${at.toFixed(3)}` : ''; if (k === was) return; was = k; e.style.display = k ? '' : 'none'; if (!k) return; e.style.transform = `translate(${p!.x}px, ${p!.y}px)`; const a = at * WIDE, d = 0.05; arc.setAttribute('d', `M${on(r, -WIDE)} A${r} ${r} 0 0 1 ${on(r, WIDE)}`); dot.setAttribute('d', `M${on(r, a - d)} A${r} ${r} 0 0 1 ${on(r, a + d)}`); } };
}
