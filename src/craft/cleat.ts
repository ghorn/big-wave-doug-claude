// The sheet under the thumb: down hauls it in, up lets it run, the further the faster; in the middle, or with no thumb there, it is cleated and stays where it is.
//   end.y = pull(end)   -1 hauls with all he has .. 1 lets it run; mark = standing(sheets)   -1 all in .. 1 all out
export const CLEAT = { idle: 0.03, moves: 0.14 }; // of what the thumb asks: up to the first it does nothing, from the second on it counts in full [chosen]: about 0.12 and 0.40 of the way to the rim, so that a thumb that leans does not creep the sheet
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const pull = ({ on, y }: { on: boolean; y: number }) => on ? y * smooth(CLEAT.idle, CLEAT.moves, Math.abs(y)) : 0;
export const standing = ({ at, least, most }: { at: number; least: number; most: number }) => Math.max(-1, Math.min(1, 2 * (at - least) / (most - least) - 1));
// Where the sheet stands, beside the pad, also with no thumb on it: a mark on an arc that goes along with it, all in at the bottom and all out at the top
export function createCleatMark(root: HTMLElement) {
  const NS = 'http://www.w3.org/2000/svg', e = root.appendChild(document.createElementNS(NS, 'svg')), arc = e.appendChild(document.createElementNS(NS, 'path')), dot = e.appendChild(document.createElementNS(NS, 'path')), WIDE = 50 * Math.PI / 180, on = (r: number, a: number) => `${(-r * Math.cos(a)).toFixed(1)} ${(-r * Math.sin(a)).toFixed(1)}`; let was = '';
  e.setAttribute('aria-hidden', 'true'); e.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none;fill:none;stroke-linecap:round'; arc.setAttribute('style', 'stroke:rgba(255,255,255,.45);stroke-width:2'); dot.setAttribute('style', 'stroke:#ffd479;stroke-width:7');
  return { draw(p: { x: number; y: number; r: number } | null, at: number, see: boolean) { const r = (p?.r || 0) + 6, k = see && p ? `${p.x} ${p.y} ${r} ${at.toFixed(3)}` : ''; if (k === was) return; was = k; e.style.display = k ? '' : 'none'; if (!k) return; e.style.transform = `translate(${p!.x}px, ${p!.y}px)`; const a = at * WIDE, d = 0.05; arc.setAttribute('d', `M${on(r, -WIDE)} A${r} ${r} 0 0 1 ${on(r, WIDE)}`); dot.setAttribute('d', `M${on(r, a - d)} A${r} ${r} 0 0 1 ${on(r, a + d)}`); } };
}
