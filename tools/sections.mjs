// Reef sections solved offline. Two per break: [0] everyday, [1] heavier / hollower.
// Dimensionless: h = offshore depth = 1, g = 1. slope = reef ramp, reef = shelf depth, H = incident height.
export const SECTIONS = [
  { key: 'teahupoo-a', slope: 0.35, reef: 0.22, H: 0.42, trough: 0.10 },
  { key: 'teahupoo-b', slope: 0.40, reef: 0.22, H: 0.52, trough: 0.08 },
  { key: 'pipeline-a', slope: 0.125, reef: 0.30, H: 0.40 },
  { key: 'pipeline-b', slope: 0.20, reef: 0.26, H: 0.44, trough: 0.05 },
  { key: 'mavericks-a', slope: 0.085, reef: 0.34, H: 0.44 },
  { key: 'mavericks-b', slope: 0.14, reef: 0.32, H: 0.50, trough: 0.05 },
  { key: 'nazare-a', slope: 0.033, reef: 0.40, H: 0.45, runout: 2.5 },
  { key: 'nazare-b', slope: 0.060, reef: 0.38, H: 0.50, runout: 4 },
];
// What makes each break its own shape, applied by tools/bake.mjs to the computed rows. [everyday, heavier] section of the break; 1 / 0 leaves the solve alone.
// fall: time from vertical to landing. reach, drop: throw of the lip and the pocket under it, along and down from the crest. ramp: length of face below the landing point.
// dip: trough pulled below sea level. ledge: steps riding up the face. tube: how long the cavity stays open after landing.
// rise: how much lower the swell is before it rears up, and the clock times between which it grows. On the reef this is a peak that travels with the pocket and falls away down the line.
// bore: whitewater height just after landing, and its decay time. tumble: time for whitewater that starts high on the face to reach the bottom; 0 when the lip lands at the foot. slap: share of the full splash hump.
export const PROFILE = {
  teahupoo: { fall: [1, 1], reach: [1.22, 1.24], drop: [1, 1], ramp: 0.8, dip: 0.11, ledge: 0, rise: [0.30, -4, -0.8], tube: [1.7, 1.955], bore: [0.62, 3.2], tumble: 0, slap: 1 },
  pipeline: { fall: [1, 1], reach: [1, 1], drop: [1, 1], ramp: 0.8, dip: 0, ledge: 0, rise: [0, -4, 0], tube: [1.35, 1.5525], bore: [0.62, 3.2], tumble: 0, slap: 1 },
  mavericks: { fall: [0.86, 0.94], reach: [0.50, 0.70], drop: [0.76, 0.92], ramp: 0.45, dip: 0, ledge: 0.014, rise: [0.24, -6, -1], tube: [0.55, 0.85], bore: [0.72, 6], tumble: 1.2, slap: 0.9 },
  nazare: { fall: [0.60, 0.74], reach: [0.42, 0.62], drop: [0.40, 0.62], ramp: 0.42, dip: 0, ledge: 0.006, rise: [0.50, -4, 0.1], tube: [0.35, 0.55], bore: [0.66, 7], tumble: 2.6, slap: 0.35 },
};
export const SOLVE = { ns: 184, nb: 80 };
