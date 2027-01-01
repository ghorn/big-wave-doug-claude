// Two generations of Peninsula commuter trains for the Ditch, drawn here in metres.
// Short consists, full-size vehicles. +x leads, y=0 at rail head. No lettering or emblems.
import { Mesh } from './figures.js';

const FRONT = 6.1, GAUGE = 0.76, GLOSS = 1, METAL = 2;
const INK = [23, 29, 36], BLACK = [39, 44, 49], IRON = [81, 89, 98], STEEL = [141, 151, 159], SILVER = [205, 211, 214];
const WHITE = [246, 245, 239], RED = [220, 24, 37], GLASS = [39, 66, 84], SKY = [85, 117, 133], LIGHT = [255, 244, 196];
const sides = [-1, 1];
const start = () => Object.assign(new Mesh(), { moves: [] });
function finish(m, x = 0, radius = 0) {
  while (m.moves.length < m.n * 4) m.moves.push(x, radius, radius ? 1 : 0, radius);
  return m;
}

// A convex sheet of paint, grille or glass. The normal of an open face is explicit,
// even on the reversed cab. Four vertices per stripe instead of a full box.
function panel(m, p, normal, rgb, material = GLOSS) {
  const base = m.n, [a, b, c] = p;
  const u = b.map((v, i) => v - a[i]), v = c.map((v, i) => v - a[i]);
  const [x, y, z] = normal, length = Math.hypot(x, y, z);
  const reverse = x * (u[1] * v[2] - u[2] * v[1]) + y * (u[2] * v[0] - u[0] * v[2]) + z * (u[0] * v[1] - u[1] * v[0]) < 0;
  for (const point of p) {
    m.v.push(...point, x / length, y / length, z / length);
    m.c.push(...rgb, material * 16);
  }
  for (let i = 1; i < p.length - 1; i++) {
    if (reverse) m.i.push(base, base + i + 1, base + i);
    else m.i.push(base, base + i, base + i + 1);
  }
}
function side(m, z, xy, rgb, material = GLOSS) {
  panel(m, xy.map(([x, y]) => [x, y, z]), [0, 0, Math.sign(z)], rgb, material);
}
function rect(x, y, w, h, r = 0) {
  const a = x - w / 2, b = x + w / 2, t = y + h;
  return r ? [[a + r, y], [b - r, y], [b, y + r], [b, t - r], [b - r, t], [a + r, t], [a, t - r], [a, y + r]]
    : [[a, y], [b, y], [b, t], [a, t]];
}
function windowPane(m, z, x, y, w, h, glass = GLASS) {
  const s = Math.sign(z);
  side(m, z, rect(x, y, w, h, 0.105), INK);
  side(m, z + s * 0.012, rect(x, y + 0.064, w - 0.128, h - 0.128, 0.068), glass);
  side(m, z + s * 0.024, rect(x, y + h - 0.185, w - 0.26, 0.054), SKY);
}
function lamp(m, x, y, z, d, r, color) {
  m.tube([[x - 0.05 * d, y, z], [x + 0.04 * d, y, z]], r, INK, GLOSS, 0, 10);
  m.tube([[x + 0.04 * d, y, z], [x + 0.07 * d, y, z]], 0.74 * r, color, GLOSS, 0, 10);
}
function coupler(m, x, d) {
  m.box([x - 1.3 * d, 0.88, -0.115], [x - 0.14 * d, 1.07, 0.115], BLACK);
  m.box([x - 0.29 * d, 0.82, -0.18], [x, 1.13, 0.18], IRON, METAL);
}
function truck(m, x, powered = false) {
  const r = powered ? 0.51 : 0.45, span = powered ? 1.37 : 1.18;
  m.box([x - span - 0.18, 0.61, -0.65], [x + span + 0.18, 1.24, 0.65], INK);
  for (const s of sides) {
    const z = s * 0.99;
    m.box([x - span - 0.26, 0.57, z - 0.1], [x + span + 0.26, 0.83, z + 0.1], BLACK);
    for (const e of sides) {
      const a = x + e * span;
      m.tube([[a, r, z * 0.85], [a, r, z * 1.17]], 0.195, IRON, METAL, 0, 8);
      m.tube([[a, r, z * 1.17], [a, r, z * 1.2]], 0.102, BLACK, GLOSS, 0, 8);
      m.tube([[x + 0.52 * e, 0.78, z], [x + 0.52 * e, 1.13, z]], 0.195, IRON, METAL, 0, 8);
      finish(m);
      // Only the tyre, web and balance mark rotate. The axle box stays with the truck.
      m.tube([[a, r, s * (GAUGE - 0.075)], [a, r, s * (GAUGE + 0.075)]], r, STEEL, METAL, 0, 16);
      m.tube([[a, r, s * (GAUGE + 0.075)], [a, r, s * (GAUGE + 0.094)]], 0.91 * r, INK, GLOSS, 0, 16);
      side(m, s * (GAUGE + 0.103), rect(a, r * 0.17, 0.07, 0.13), SILVER);
      finish(m, a, r);
    }
  }
}
function gangway(m, x) {
  m.box([x - 0.55, 1.05, -1.05], [x + 0.55, 4.16, 1.05], INK);
  for (const offset of [-0.27, 0, 0.27]) m.box([x + offset - 0.055, 1.05, -1.1], [x + offset + 0.055, 4.23, 1.1], IRON);
}
function vents(m, z, x, y, w, h, rows) {
  side(m, z, rect(x, y, w, h), INK);
  for (let i = 0; i < rows; i++) side(m, z + Math.sign(z) * 0.016, rect(x, y + (i + 0.4) * h / rows, w - 0.08, h * 0.32 / rows), IRON, METAL);
}

// The diesel's short hood sits out in front of the cab. A dark brow, double
// headlights and red chevrons carry across the blunt end above the pilot.
function stripes(m, x, d, width, bottom) {
  for (const s of sides) for (let i = 0; i < 3; i++) {
    const y = bottom + i * 0.36;
    panel(m, [[x, y, 0], [x, y + 0.5, s * width], [x, y + 0.68, s * width], [x, y + 0.18, 0]], [d, 0, 0], RED);
  }
}
function f40(m) {
  const rear = FRONT - 17.12;
  coupler(m, FRONT, 1);
  coupler(m, rear, -1);
  truck(m, 2.88, true);
  truck(m, -7.8, true);
  m.box([-10.51, 1.04, -1.46], [5.46, 1.4, 1.46], BLACK);
  m.box([-5.75, 0.26, -1.18], [0.8, 1.1, 1.18], BLACK);
  m.box([-10.55, 1.35, -1.55], [5.51, 1.58, 1.55], RED, GLOSS);
  m.box([5.23, 0.22, -1.38], [5.53, 1.34, 1.38], BLACK);
  m.loft([-10.28, 4.06].map(x => [[x, 1.57, -1.53], [x, 4.01, -1.53], [x, 4.47, -0.96], [x, 4.47, 0.96], [x, 4.01, 1.53], [x, 1.57, 1.53]]), SILVER, METAL, 0, { sharp: true });
  m.box([1.62, 4.31, -1.27], [4.28, 4.48, 1.27], IRON, METAL);
  m.box([4.02, 1.58, -1.14], [5.38, 3.04, 1.14], SILVER, METAL);
  stripes(m, 5.399, 1, 1.136, 1.6);
  m.box([5.38, 2.48, -0.17], [5.43, 3.01, 0.17], IRON);
  for (const y of [2.62, 2.87]) lamp(m, 5.43, y, 0, 1, 0.12, LIGHT);
  for (const s of sides) {
    for (const [z, y, w, h, rgb, offset] of [[0.72, 3.06, 1.33, 0.92, INK, 0.02], [0.72, 3.13, 1.17, 0.77, GLASS, 0.04],
      [0.72, 3.75, 1.15, 0.1, SKY, 0.06], [0.78, 4.01, 0.85, 0.24, BLACK, 0.02]])
      panel(m, rect(z * s, y, w, h, 0.048).map(([z, y]) => [4.06 + offset, y, z]), [1, 0, 0], rgb);
    m.tube([[4.14, 3.11, s * 1.05], [4.14, 3.62, s * 0.44]], 0.022, INK, 0, 0, 5);
    lamp(m, 5.53, 1.21, s * 1.08, 1, 0.121, LIGHT);
    for (let i = 0; i < 4; i++) m.box([4.53, 0.39 + i * 0.27, s * 1.42 - 0.16], [5.23, 0.45 + i * 0.27, s * 1.42 + 0.16], STEEL, METAL);
    m.tube([[5.35, 0.53, 1.54 * s], [5.35, 2.37, 1.54 * s], [5.23, 2.48, 1.54 * s], [4.14, 2.48, 1.54 * s], [4.02, 2.4, 1.54 * s], [4.02, 1.58, 1.54 * s]], 0.032, WHITE, GLOSS, 0, 6);
    side(m, 1.55 * s, rect(-4.32, 3.04, 11.6, 0.92), IRON, METAL);
    for (const x of [-9.1, -7.1, -5.1, -1.75, 0.22]) vents(m, 1.565 * s, x, 3.08, 1.8, 0.79, 7);
    for (let i = 0; i < 8; i++) {
      const x = -9.88 + 1.41 * i;
      side(m, 1.55 * s, rect(x, 1.72, 0.025, 1.22), STEEL);
      side(m, 1.55 * s, rect(x + 0.13, 2.55, 0.16, 0.06), IRON);
    }
    for (const x of [2.18, 3.32]) windowPane(m, s * 1.55, x, 3.04, 1.02, 0.88);
    side(m, s * 1.55, rect(1.54, 1.58, 0.105, 2.43), RED);
    m.tube([[-5.49, 0.79, 1.21 * s], [0.44, 0.79, 1.21 * s]], 0.16, IRON, METAL, 0, 8);
    m.tube([[1.71, 4.59, 0.35 * s], [2.28, 4.59, 0.35 * s]], [0.045, 0.13], BLACK, GLOSS, 0, 8);
  }
  // Cooling fans with a bright rim, grating and centre hub.
  for (const x of [-9.1, -7.43, -5.76, -1.84]) {
    m.tube([[x, 4.45, 0], [x, 4.59, 0]], 0.717, STEEL, METAL, 0, 16);
    m.tube([[x, 4.59, 0], [x, 4.61, 0]], 0.64, BLACK, GLOSS, 0, 16);
    for (let i = -3; i <= 3; i++) {
      const z = i * 0.16, w = Math.sqrt(0.41 - z * z);
      m.tube([[x - w, 4.62, z], [x + w, 4.62, z]], 0.017, IRON, METAL, 0, 5);
    }
    m.tube([[x, 4.6, 0], [x, 4.67, 0]], 0.16, STEEL, METAL, 0, 8);
  }
  m.box([-3.87, 4.47, -0.34], [-3.26, 4.68, 0.34], BLACK);
}

// Stainless gallery coaches with low centre steps, fluting and separate panes.
// The last one has a driving compartment and red markers at the outer end.
const GALLERY = 25.91;
function gallery(m, front, cab) {
  const c = front - GALLERY / 2, half = GALLERY / 2 - 0.39, back = c - half;
  for (const s of sides) {
    truck(m, c + s * 9.36);
    coupler(m, c + s * GALLERY / 2, s);
    m.box([c + 1.48 * s, 0.44, -1.14], [c + 6.94 * s, 1.15, 1.14], IRON, METAL);
  }
  m.box([back, 0.93, -1.34], [c + half, 1.25, 1.34], BLACK);
  m.loft([back, c + half].map(x => [[x, 1.1, -1.55], [x, 4.24, -1.55], [x, 4.54, -1.44], [x, 4.77, -1.06], [x, 4.84, 0],
    [x, 4.77, 1.06], [x, 4.54, 1.44], [x, 4.24, 1.55], [x, 1.1, 1.55]]), SILVER, METAL, 0, { sharp: true });
  for (const s of sides) {
    const z = s * 1.568;
    for (const e of sides) {
      const mid = c + e * (half + 1.15) / 2;
      for (const y of [1.19, 1.32, 1.45, 1.58, 1.71, 2.69, 2.82, 2.95, 3.08, 3.21, 4.15]) {
        side(m, z, rect(mid, y, half - 1.18, 0.053), STEEL, METAL);
      }
      for (let i = 0; i < 8; i++) {
        const x = c + e * (1.88 + 1.36 * i);
        windowPane(m, z, x, 1.86, 1.11, 0.73);
        windowPane(m, z, x, 3.36, 1.11, 0.65, [48, 76, 93]);
      }
      m.tube([[c + e * 1.07, 0.59, z], [c + e * 1.07, 2.35, z]], 0.025, WHITE, METAL, 0, 6);
      side(m, z, rect(c + e * 0.49, 0.94, 0.94, 2.51), STEEL, METAL);
      windowPane(m, z + s * 0.02, c + e * 0.49, 1.87, 0.69, 1.04);
    }
    side(m, z, rect(c, 3.52, 1.94, 0.28), RED);
    m.box([c - 1, 0.34, s * 1.25 - 0.27], [c + 1, 0.99, s * 1.25 + 0.27], BLACK);
    for (const y of [0.38, 0.65, 0.92]) m.box([c - 1, y, s * 1.43 - 0.16], [c + 1, y + 0.055, s * 1.43 + 0.16], SILVER, METAL);
    if (cab) {
      panel(m, rect(0.96 * s, 2.98, 0.89, 0.95, 0.09).map(([z, y]) => [back - 0.02, y, z]), [-1, 0, 0], GLASS);
      lamp(m, back, 2.89, s * 1.23, -1, 0.105, RED);
    }
  }
  if (cab) {
    stripes(m, back - 0.02, -1, 1.54, 1.29);
    m.box([back - 0.08, 1.09, -0.43], [back, 3.82, 0.43], STEEL, METAL);
    m.box([back - 0.1, 2.39, -0.34], [back - 0.08, 3.51, 0.34], GLASS, GLOSS);
  }
}
export function diesel() {
  const m = start(), join = FRONT - 17.12;
  f40(m);
  gallery(m, join, false);
  gangway(m, join - GALLERY);
  gallery(m, join - GALLERY, true);
  return finish(m);
}

// The electric set. A slanted face evolves into the full double-deck section.
// Measured from either outer coupler, so the rear cab has the same profile.
const CAB = 26.2, MIDDLE = 25.9;
function section(x, w, rake = 0) {
  return [[-w + 0.15, 0.74], [-w, 1.05], [-w, 4.18], [-w + 0.15, 4.51], [-w + 0.43, 4.77],
    [w - 0.43, 4.77], [w - 0.15, 4.51], [w, 4.18], [w, 1.05], [w - 0.15, 0.74]].map(([z, y]) => [x - rake * (y - 0.74), y, z]);
}
function cab(m, front, d) {
  const X = u => front - d * u, slope = 0.55;
  const face = (zy, offset, rgb) =>
    panel(m, zy.map(([z, y]) => [X(0.39 + slope * (y - 0.74) - offset), y, z]), [d, slope, 0], rgb);
  m.loft([section(X(0.39), 1.2, d * slope), section(X(3.02), 1.5), section(X(4.75), 1.5)], RED, GLOSS, 0, { sharp: true });
  face(rect(0, 1.09, 1.38, 0.27), 0.018, WHITE);
  face([[-0.96, 2.3], [-1.15, 2.68], [-1.15, 4.1], [-0.87, 4.49], [0.87, 4.49], [1.15, 4.1], [1.15, 2.68], [0.96, 2.3]], 0.02, INK);
  face([[-0.91, 2.46], [-1.06, 2.7], [-1.06, 3.94], [1.06, 3.94], [1.06, 2.7], [0.91, 2.46]], 0.04, GLASS);
  face([[-1.03, 3.67], [-1.03, 3.86], [1.03, 3.86], [1.03, 3.53]], 0.059, SKY);
  face(rect(0, 4.1, 1.19, 0.104, 0.045), 0.041, d > 0 ? [247, 157, 35] : BLACK);
  for (const s of sides) {
    face([[1.215 * s, 1.09], [1.215 * s, 1.64], [0.69 * s, 1.36], [0.69 * s, 1.09]], 0.018, WHITE);
    const w = (z, y) => [X(0.39 + slope * (y - 0.74) - 0.08), y, z * s];
    m.tube([w(0.12, 2.42), w(0.76, 3.05)], 0.023, INK, 0, 0, 6);
    face([[0.55 * s, 1.7], [1.15 * s, 1.9], [1.15 * s, 2.26], [0.55 * s, 2.08]], 0.02, INK);
    for (const [z, y] of [[0.73, 1.91], [0.99, 2]]) lamp(m, X(0.39 + slope * (y - 0.74) - 0.065), y, s * z, d, 0.115, d > 0 ? LIGHT : RED);
    // Three-quarter glass follows the changing width of the cheek.
    const cheek = (u, y) => {
      const start = 0.39 + slope * (y - 0.74);
      return [X(u), y, s * (1.23 + 0.3 * (u - start) / (3.02 - start))];
    };
    const corner = y => [X(0.39 + slope * (y - 0.74) - 0.018), y, s * 1.215];
    panel(m, [corner(1.09), corner(1.64), cheek(3.02, 1.64), cheek(3.02, 1.09)], [0.13 * d, 0.06, s], WHITE);
    panel(m, [cheek(1.73, 2.61), cheek(2.45, 3.92), cheek(3.02, 3.92), cheek(3.02, 2.61)], [0.21 * d, 0.06, s], INK);
    side(m, s * 1.52, [[X(3.02), 2.61], [X(3.02), 3.92], [X(4.42), 3.92], [X(4.14), 2.61]], INK);
    side(m, s * 1.535, [[X(3.11), 2.72], [X(3.11), 3.81], [X(4.28), 3.81], [X(4.06), 2.72]], GLASS);
    side(m, s * 1.52, [[X(3.02), 1.09], [X(3.02), 1.64], [X(4.75), 1.31], [X(4.75), 1.09]], WHITE);
  }
  m.box([X(0.48), 0.36, -1.04], [X(1.91), 0.74, 1.04], BLACK);
  m.box([X(2.96), 4.77, -0.22], [X(3.84), 4.85, 0.22], STEEL, METAL);
}
function doorway(m, s, x, high) {
  const y = high ? 1.24 : 0.57;
  side(m, s * 1.532, rect(x, y, 1.71, 2.19, 0.08), INK);
  for (const e of sides) {
    const a = x + 0.409 * e;
    side(m, s * 1.544, rect(a, y + 0.04, 0.788, 2.1, 0.05), high ? SILVER : RED);
    windowPane(m, s * 1.556, a, y + 0.87, 0.62, 1.12);
  }
  side(m, s * 1.56, rect(x, y + 0.065, 1.59, 0.05), WHITE);
  if (!high) m.box([x - 0.86, 0.48, s * 1.43 - 0.14], [x + 0.86, 0.565, s * 1.43 + 0.14], IRON);
}
function electricCar(m, front, d, driving) {
  const length = driving ? CAB : MIDDLE, X = u => front - d * u;
  const a = driving ? 4.75 : 0.42, b = length - 0.42;
  if (driving) cab(m, front, d);
  m.loft([section(X(a), 1.5), section(X(b), 1.5)], WHITE, GLOSS, 0, { sharp: true });
  for (const u of [driving ? 4 : 3.26, length - 3.26]) truck(m, X(u));
  coupler(m, front, d);
  coupler(m, X(length), -d);
  m.box([X(driving ? 1.48 : 0.42), 0.69, -1.28], [X(b), 0.95, 1.28], BLACK);
  m.box([X(6.02), 0.36, -1.46], [X(length - 5.35), 1.11, 1.46], IRON, METAL);
  const first = driving ? 6.96 : 5.75, last = length - 5.75, mid = X((first + last) / 2), width = last - first;
  const upperStart = driving ? a : first - 1.74, upperEnd = last + 1.74; // headroom over the high doors
  for (const s of sides) {
    const z = 1.515 * s, c = X((a + b) / 2);
    side(m, z, rect(c, 4.01, b - a, 0.17), RED);
    side(m, z, rect(c, 1.08, b - a, 0.18), RED);
    side(m, z, rect(X((upperStart + upperEnd) / 2), 3.01, upperEnd - upperStart, 0.99), INK);
    side(m, z, rect(mid, 1.26, width, 0.96), INK);
    // The passenger glass reads as two continuous bands broken up by mullions.
    for (const [lo, hi, n, y] of [[upperStart + 0.12, upperEnd - 0.12, 10, 3.08], [first, last, 8, 1.32]]) {
      const stride = (hi - lo) / n;
      for (let i = 0; i < n; i++) {
        const x = X(lo + (i + 0.5) * stride);
        side(m, s * 1.528, rect(x, y, stride - 0.102, 0.824, 0.064), i % 4 === 1 ? [48, 78, 93] : GLASS);
        side(m, s * 1.54, rect(x, y + 0.645, stride - 0.2, 0.089), SKY);
      }
    }
    doorway(m, s, X(first - 0.86), false);
    doorway(m, s, X(last + 0.86), false);
    doorway(m, s, X(last + 2.82), true);
    if (!driving) doorway(m, s, X(first - 2.82), true);
    for (const u of driving ? [length - 1.23] : [1.23, length - 1.23]) vents(m, s * 1.53, X(u), 1.43, 1.24, 0.79, 6);
  }
  for (const u of [a + 1.84, b - 1.84]) {
    m.box([X(u - 1.37), 4.76, -0.92], [X(u + 1.37), 4.89, 0.92], STEEL, METAL);
    for (let i = -4; i <= 4; i++) {
      const x = X(u + 0.27 * i);
      panel(m, [[x, 4.901, -0.75], [x + 0.134, 4.901, -0.75], [x + 0.134, 4.901, 0.75], [x, 4.901, 0.75]], [0, 1, 0], IRON);
    }
  }
}
function pantograph(m, x) {
  const base = x + 1.31, knee = x - 0.87;
  for (const s of sides) {
    const z = 0.51 * s;
    for (const a of [base, x - 0.14]) {
      m.tube([[a, 4.76, z], [a, 4.96, z]], 0.079, IRON, METAL, 0, 8);
      for (const y of [4.79, 4.86, 4.93]) m.tube([[a, y, z], [a, y + 0.026, z]], 0.116, [138, 70, 48], GLOSS, 0, 8);
    }
    m.tube([[base, 4.96, z], [x - 0.2, 4.96, z]], 0.052, BLACK, METAL, 0, 6);
    m.tube([[knee, 5.5, 0.27 * s], [x + 1.02, 6.09, z]], 0.037, BLACK, METAL, 0, 6);
    m.tube([[base - 0.44, 4.96, z], [knee + 0.13, 5.38, 0.27 * s]], 0.019, IRON, METAL, 0, 6);
    m.tube([[x + 0.85, 6.145, z], [x + 1.19, 6.145, z]], 0.046, BLACK, METAL, 0, 6);
    const a = x + 1.02 + s * 0.154;
    m.tube([[a, 5.97, -1.12], [a, 6.17, -0.83], [a, 6.17, 0.83], [a, 5.97, 1.12]], 0.03, INK, 0, 0, 6);
  }
  m.tube([[base, 4.96, -0.57], [base, 4.96, 0.57]], 0.07, BLACK, METAL, 0, 8);
  m.tube([[base, 4.96, 0], [knee, 5.5, 0]], 0.076, RED, GLOSS, 0, 8);
  m.tube([[knee, 5.5, -0.32], [knee, 5.5, 0.32]], 0.077, IRON, METAL, 0, 8);
}
export function electric() {
  const m = start(), join = FRONT - CAB;
  electricCar(m, FRONT, 1, true);
  gangway(m, join);
  electricCar(m, join, 1, false);
  pantograph(m, join - MIDDLE / 2);
  gangway(m, join - MIDDLE);
  electricCar(m, join - MIDDLE - CAB, -1, true);
  return finish(m);
}
