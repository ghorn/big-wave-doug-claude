// Reef sections solved offline. Two per break: [0] everyday, [1] heavier / hollower.
// Dimensionless: h = offshore depth = 1, g = 1. slope = reef ramp, reef = shelf depth, H = incident height.
export const SECTIONS = [
  { key: 'teahupoo-a', slope: 0.25, reef: 0.3, H: 0.62, low: 0.27, L0: 19 },
  { key: 'teahupoo-b', slope: 0.25, reef: 0.3, H: 0.62, low: 0.31, L0: 19 },
  { key: 'pipeline-a', slope: 0.17, reef: 0.3, H: 0.6, low: 0.2, L0: 19 },
  { key: 'pipeline-b', slope: 0.3283, reef: 0.4506, H: 0.7009, low: 0.2023, lowFront: 4.931, L0: 19 },
  { key: 'mavericks-a', slope: 0.225, reef: 0.4367, H: 0.7, low: 0.23, lowFront: 5.7, L0: 19 },
  { key: 'mavericks-b', slope: 0.225, reef: 0.4367, H: 0.7, low: 0.246, lowFront: 5.45, L0: 19 },
  { key: 'nazare-a', slope: 0.0083, reef: 0.791, H: 0.5435, low: 0.14, lowBack: 2, lowFront: 8.94, lowEdge: 1, L0: 20 },
  { key: 'nazare-b', slope: 0.007, reef: 0.82, H: 0.5435, low: 0.1452, lowBack: 2, lowFront: 8.94, lowEdge: 1, L0: 20 },
];
// The shapes up to the landing are the solve's own. What follows has no solve: these numbers draw it, for the [everyday, heavier] section of the break. All assumed.
// tube: how long the cavity stays open after landing. bore: whitewater height just after landing, and its decay time. tumble: time for whitewater that starts high on the face to reach the bottom; 0 when the lip lands at the foot.
export const PROFILE = {
  teahupoo: { tube: [1.7, 1.955], bore: [0.62, 3.2], tumble: 0 },
  pipeline: { tube: [1.35, 1.5525], bore: [0.62, 3.2], tumble: 0 },
  mavericks: { tube: [1.2, 1.35], bore: [0.66, 7], tumble: 0 },
  nazare: { tube: [0.7, 0.75], bore: [0.66, 7], tumble: 2.6 },
};
export const SOLVE = { ns: 184, nb: 100, x0: 15, lowBack: -1, lowFront: 5.2, lowEdge: 0.8, before: 8 };
