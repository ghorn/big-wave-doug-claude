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
export const SOLVE = { ns: 184, nb: 80 };
