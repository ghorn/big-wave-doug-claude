// Force balance in an illustrative steady tow, looking down. A 3:4:5 triangle
// makes the components clear. The player does not command a tow angle.
import { INK, svg, text, arrow, line } from './report-draw.js';
export function ropeDraw() {
  const x = 177, y = 172, towX = 72, towY = 32, scale = 0.4;
  const side = (x - towX) * scale, drag = (y - towY) * scale;
  const label = { size: 12, bold: true };
  let o = `<rect width="340" height="262" rx="8" fill="${INK.deep}"/><rect x="${towX - 7}" y="6" width="14" height="26" rx="6" fill="${INK.ref}"/>`;
  o += text(towX - 13, 23, 'ski', { ...label, anchor: 'end' }) + text(325, 23, 'Steady tow from above', { ...label, ink: INK.dim, anchor: 'end' });
  o += line(`M${towX} ${towY}V${y + 65}`, INK.line, 1, 'stroke-dasharray="4 4"') + line(`M${towX} ${towY}L${x} ${y}`, INK.ref);
  o += `<ellipse cx="${x}" cy="${y}" rx="6" ry="19" fill="${INK.word}"/>`;
  o += arrow(x, y, x - side, y - drag, INK.less, { w: 3 }) + text(x - side + 12, y - drag, 'rope pulls in and ahead', { ...label, ink: INK.less });
  o += arrow(x, y, x + side, y, INK.got, { w: 3 }) + text(x + side + 8, y - 3, 'rail and fins', { ...label, ink: INK.got }) + text(x + side + 8, y + 12, 'push out', { ...label, ink: INK.got });
  o += arrow(x, y, x, y + drag, INK.ref, { w: 3 }) + text(x + 10, y + drag, 'water drag', { ...label, ink: INK.ref });
  return svg(340, 262, o, 'Example of a steady tow from above. The sideways push of the water and the drag together balance the pull of the rope.');
}
