// The rope behind the jet ski, for "How the controls work" (report-cards.js): his place beside the ski and what holds him there. From above, the ski drives up the picture. The angles are those of ropeline.js; the forces are for an even speed on flat water, where the three add up to nothing.
import { ROPE } from './ropeline.js'; import { plain, curve } from '../input/touch.js'; import { INK, svg, text, arrow, line, arc } from './report-draw.js';
const D = 180 / Math.PI, LONG = 9.4, PULL = 250; // m from the ring on the ski to him; N, about what the rope pulls in the middle of the way in
export const FULL = ROPE.out * D, OUT = LONG * Math.sin(ROPE.out), SIDE = PULL * Math.sin(ROPE.out); // degrees and m to the side with a full thumb; N the rope pulls him back in there
const board = (x: number, y: number, on?: boolean) => `<ellipse cx="${x}" cy="${y}" rx="5.5" ry="15" fill="${on ? INK.word : 'none'}" stroke="${INK.word}" stroke-width="1.4" ${on ? '' : 'stroke-dasharray="3 3" opacity=".6"'}/>`;
export function ropeDraw() {
  const X = 112, Y = 40, k = 18.5, at = (p: number) => { const a = ROPE.out * plain(curve(p)) /* p: on the pad, as in controls.js */; return [X + k * LONG * Math.sin(a), Y + k * LONG * Math.cos(a)]; }, [x0, y0] = at(0), [xh, yh] = at(.5), [x, y] = at(1), f = .19, a = ROPE.out, s = Math.sin(a), c = Math.cos(a), P = PULL * f;
  let o = `<rect width="340" height="262" rx="8" fill="${INK.deep}"/><rect x="${X - 7}" y="10" width="14" height="30" rx="6" fill="${INK.ref}"/>${text(X - 14, 28, 'ski', { size: 12, anchor: 'end' })}`;
  o += line(`M${X} ${Y}L${x0} ${y0}M${X} ${Y}L${xh} ${yh}`, INK.ref, 1, 'stroke-dasharray="3 4" opacity=".6"') + line(`M${X} ${Y}L${x} ${y}`, INK.ref, 1.6) + board(x0, y0) + board(xh, yh) + board(x, y, true);
  o += arc(X, Y, 78, 180, 180 - FULL, INK.ask) + text(X + 16, Y + 98, `${Math.round(FULL)}°`, { size: 13, ink: INK.ask, bold: true, anchor: 'middle' });
  o += arrow(x, y, x - P * s, y - P * c, INK.less, { w: 3 }) + arrow(x, y, x + P * s, y, INK.got, { w: 3 }) + arrow(x, y, x, y + P * c, INK.ref, { w: 3 });
  o += text(x - 6, y - 62, `rope, ${PULL} N`, { size: 12, ink: INK.less, bold: true }) + text(x + 38, y - 5, 'rail and fins,', { size: 12, ink: INK.got, bold: true }) + text(x + 38, y + 11, `${Math.round(SIDE / 10) * 10} N out`, { size: 12, ink: INK.got }) + text(x + 9, y + 46, 'drag of the water', { size: 12 });
  o += text(x0 + 8, y0 + 32, 'no thumb', { size: 11.5, ink: INK.in, anchor: 'end' }) + text(xh, yh + 34, 'half', { size: 11.5, ink: INK.in, anchor: 'middle' }) + text(x + 10, y + 28, 'full thumb', { size: 11.5, ink: INK.in });
  return svg(340, 262, o, `From above: the rope holds him behind the ski. With a full thumb it stands ${Math.round(FULL)} degrees off; the rail and the fins push out, the rope pulls in and ahead, the water drags back`);
}
