// Reef sections solved offline. Two per break: [0] everyday, [1] heavier / hollower.
// Dimensionless: h = offshore depth = 1, g = 1. slope = reef ramp, reef = shelf depth, H = incident height.
export const SECTIONS = [
  { key: 'teahupoo-a', slope: 0.3909, reef: 0.5175, H: 0.4658, low: 0.1962, lowFront: 4.7696, lowBack: 1.9825, lowEdge: 1.0596, L0: 19 },
  { key: 'teahupoo-b', slope: 0.2366, reef: 0.5038, H: 0.4423, low: 0.2236, lowFront: 5.13, lowBack: 1.6, lowEdge: 1.0995, L0: 19 },
  { key: 'pipeline-a', slope: 0.17, reef: 0.3, H: 0.6, low: 0.2, L0: 19 },
  { key: 'pipeline-b', slope: 0.3283, reef: 0.4506, H: 0.7009, low: 0.2023, lowFront: 4.931, L0: 19, from: -3.6 },
  { key: 'mavericks-a', slope: 0.5, reef: 0.55, H: 0.51, low: 0.12, lowFront: 7, L0: 19, runout: 11 },
  { key: 'mavericks-b', slope: 0.6, reef: 0.55, H: 0.55, low: 0.125, lowFront: 7, L0: 19, runout: 11 },
  { key: 'nazare-a', slope: 0.16, reef: 0.492, H: 0.729, low: 0.174, lowBack: -0.43, lowFront: 6.486, lowEdge: 1.273, L0: 19, from: -3.6 },
  { key: 'nazare-b', slope: 0.179, reef: 0.4, H: 0.776, low: 0.202, lowBack: -0.219, lowFront: 5.892, lowEdge: 1.151, L0: 19, toe: 0.45, from: -3.6 },
];
// from: clock before which the wave runs in at one speed with the shape it has then. The tank is run backwards from a steep wave, and further back than that the back of these three turned into a cusp, steeper than 45 degrees up to twice over, 0.3 to 0.5 L ahead of the crest.
// toe: where column LM.toe sits between the tube and the shoreward end, 0.42 if absent. It only spreads the columns; at nazare-b it makes the lip land on the same column as at nazare-a, or a blend of the two would land a little off the water.
// The shapes up to the landing are the solve's own. What follows has no solve: these numbers draw it, for the [everyday, heavier] section of the break. All assumed.
// tube: how long the cavity stays open after landing. bore: whitewater height just after landing, and its decay time. tumble: time for whitewater that starts high on the face to reach the bottom; 0 when the lip lands at the foot.
export const PROFILE = {
  teahupoo: { tube: [1.7, 1.955], bore: [0.62, 3.2], tumble: 0 },
  pipeline: { tube: [1.35, 1.5525], bore: [0.62, 3.2], tumble: 0 },
  mavericks: { tube: [1.2, 1.35], bore: [0.5, 9], tumble: 0 },
  nazare: { tube: [0.65, 0.68], bore: [0.5, 16], tumble: 0, wall: { top: 1.2, up: 0.9, fill: [0.6, 1.8], join: [1.1, 3.2], roll: [1.7, 4], wide: 0.48, lean: 0.4, air: 0.75 } },
};
export const SOLVE = { ns: 184, nb: 100, x0: 15, lowBack: -1, lowFront: 5.2, lowEdge: 0.8, before: 8 };
