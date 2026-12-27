// Reef sections solved offline. Two per break: [0] everyday, [1] heavier / hollower.
// Dimensionless: h = offshore depth = 1, g = 1. slope = reef ramp, reef = shelf depth, H = incident height.
export const SECTIONS = [
  { key: 'teahupoo-a', slope: 0.25, reef: 0.3, H: 0.62, low: 0.27, L0: 19 },
  { key: 'teahupoo-b', slope: 0.25, reef: 0.3, H: 0.62, low: 0.31, L0: 19 },
  { key: 'pipeline-a', slope: 0.17, reef: 0.3, H: 0.6, low: 0.2, L0: 19 },
  { key: 'pipeline-b', slope: 0.17, reef: 0.3, H: 0.66, low: 0.2, L0: 19 },
  { key: 'mavericks-a', slope: 0.2, reef: 0.5, H: 0.56, low: 0.21, L0: 19.3 },
  { key: 'mavericks-b', slope: 0.2, reef: 0.5, H: 0.58, low: 0.22, L0: 18.8 },
  { key: 'nazare-a', slope: 0.01, reef: 0.72, H: 0.56, low: 0.17, lowBack: 2, lowFront: 8, lowEdge: 1, L0: 20 },
  { key: 'nazare-b', slope: 0.01, reef: 0.72, H: 0.6, low: 0.2, lowBack: 2, lowFront: 8, lowEdge: 1, L0: 20 },
];
// The shapes up to the landing are the solve's own. What follows has no solve: these numbers draw it, for the [everyday, heavier] section of the break. All assumed.
// tube: how long the cavity stays open after landing. bore: whitewater height just after landing, and its decay time. tumble: time for whitewater that starts high on the face to reach the bottom; 0 when the lip lands at the foot.
export const PROFILE = {
  teahupoo: { tube: [1.7, 1.955], bore: [0.62, 3.2], tumble: 0 },
  pipeline: { tube: [1.35, 1.5525], bore: [0.62, 3.2], tumble: 0 },
  mavericks: { tube: [1.2, 1.35], bore: [0.72, 6], tumble: 0 },
  nazare: { tube: [1.3, 1.45], bore: [0.66, 7], tumble: 2.6 },
};
export const SOLVE = { ns: 184, nb: 100, x0: 15, lowBack: -1, lowFront: 5.2, lowEdge: 0.8, before: 8 };
