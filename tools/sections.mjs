// Reef sections solved offline. Two per break: [0] everyday, [1] heavier / hollower.
// Dimensionless: h = offshore depth = 1, g = 1. slope = reef ramp, reef = shelf depth, H = incident height.
// Only pipeline-a below still gives the wave that is in data/. See SHIPPED before a rebuild.
export const SECTIONS = [
  { key: 'teahupoo-a', slope: 0.3909, reef: 0.5175, H: 0.4658, low: 0.1962, lowFront: 4.7696, lowBack: 1.9825, lowEdge: 1.0596, L0: 19 },
  { key: 'teahupoo-b', slope: 0.2366, reef: 0.5038, H: 0.4423, low: 0.2236, lowFront: 5.13, lowBack: 1.6, lowEdge: 1.0995, L0: 19 },
  { key: 'pipeline-a', slope: 0.17, reef: 0.3, H: 0.6, low: 0.2, L0: 19 },
  { key: 'pipeline-b', slope: 0.3283, reef: 0.4506, H: 0.7009, low: 0.2023, lowFront: 4.931, L0: 19, from: -3.6 },
  { key: 'mavericks-a', slope: 0.5, reef: 0.55, H: 0.51, low: 0.12, lowFront: 7, L0: 19, runout: 11 },
  { key: 'mavericks-b', slope: 0.6, reef: 0.55, H: 0.55, low: 0.125, lowFront: 7, L0: 19, runout: 11 },
  { key: 'nazare-a', slope: 0.16, reef: 0.492, H: 0.729, low: 0.174, lowBack: -0.43, lowFront: 6.486, lowEdge: 1.273, L0: 19, from: -3.6 },
  { key: 'nazare-b', slope: 0.179, reef: 0.4, H: 0.776, low: 0.202, lowBack: -0.219, lowFront: 5.892, lowEdge: 1.151, L0: 19, toe: 0.45, from: -3.6 },
  // Steamer Lane: slope as measured there, 1 in 45. H, low and the shelf are chosen from about 120 trials, so that the wave crumbles: both stand 0.7 times as high as the water is deep when the lip lets go. The higher H, the larger the lip; at .35 it no longer breaks on the slope, but on the shelf. docs/STEAMER.md
  { key: 'steamer-a', own: 'steamer', slope: 0.022, reef: 0.6, H: 0.36, low: 0.14, lowFront: 6, L0: 22, runout: 12 },
  { key: 'steamer-b', own: 'steamer', slope: 0.022, reef: 0.6, H: 0.36, low: 0.15, lowFront: 6, L0: 22, runout: 12 },
  // Jaws: slope and shelf from the lidar under its waves (the last wave length of the climb rises 1 in 8; the shelf is .58 to .62 L deep, here .50 and .43). H and low are chosen, so that the lip is thrown over the climb. docs/JAWS-WAVE.md
  { key: 'jaws-a', own: 'jaws', slope: 0.13, reef: 0.84, H: 0.61, low: 0.24, lowFront: 5.4, L0: 18.3, runout: 11 },
  { key: 'jaws-b', own: 'jaws', slope: 0.13, reef: 0.76, H: 0.64, low: 0.24, lowFront: 5.4, L0: 18.3, runout: 11 },
  // Waimea Bay: slope from the lidar under its point (14 to 10 m of water within about 45 m, the mean of five lines across the ledge: 1 in 10). The shelf, H and low are chosen, so that the lip is thrown over some 12 m of water; toe, so that both lips land on the same column. docs/WAIMEA-WAVE.md
  { key: 'waimea-a', own: 'waimea', slope: 0.1, reef: 0.7, H: 0.64, low: 0.16, lowFront: 5.4, L0: 18.3, runout: 11, toe: 0.47 },
  { key: 'waimea-b', own: 'waimea', slope: 0.1, reef: 0.7, H: 0.64, low: 0.19, lowFront: 5.4, L0: 18.3, runout: 11, toe: 0.51 },
  // The Wedge: node tools/solve.mjs --only wedge-a,wedge-b, then node tools/bake.mjs wedge. a: the slope from 8 to 1.6 m of water; b: the steeper sand from 5 m in. low: the dip in front, with the backwash that runs out in it, as in our runs (docs/WEDGE-WAVE.md)
  { key: 'wedge-a', own: 'wedge', slope: 0.038, reef: 0.2, H: 0.4, low: 0.08, lowFront: 9, L0: 19, x0: 15, runout: 5 },
  { key: 'wedge-b', own: 'wedge', slope: 0.077, reef: 0.25, H: 0.5, low: 0.1, lowFront: 8, L0: 19, x0: 15, runout: 5 },
  // Rincon: slopes measured across the breaking line between 4 and 2.5 m: .025 to .034, once .05. H and low are chosen, so that the face stands up on the ramp, not at its edge, and the lip lands about half way down it
  { key: 'rincon-a', own: 'rincon', slope: 0.03, reef: 0.5, H: 0.45, low: 0.13, L0: 20 },
  { key: 'rincon-b', own: 'rincon', slope: 0.04, reef: 0.5, H: 0.45, low: 0.13, L0: 20 },
  // Sunset Beach, a long wall that pitches and folds more than it holds a tube: 5 to 6 m of water under a face of 4 to 5 m, over a bottom that climbs slowly (the survey has 1 in 30 to 1 in 40 from 8 to 5 m). In the everyday section the lip lands half way down the face, in the heavier one, for the inside bowl and the west peak, two thirds of the way. docs/SUNSET.md
  { key: 'sunset-a', own: 'sunset', slope: 0.022, reef: 0.6, H: 0.38, low: 0.12, lowFront: 7, L0: 19 },
  { key: 'sunset-b', own: 'sunset', slope: 0.03, reef: 0.65, H: 0.42, low: 0.13, lowFront: 6.5, L0: 19 },
];
// from: clock before which the wave runs in at one speed with the shape it has then. The tank is run backwards from a steep wave, and further back than that the back of these three turned into a cusp, steeper than 45 degrees up to twice over, 0.3 to 0.5 L ahead of the crest.
// own: goes into files of that name (data/sections-<own>.bin.gz, data/flow-<own>.bin.gz), which only the people who go there fetch.
// toe: where column LM.toe sits between the tube and the shoreward end, 0.42 if absent. It only spreads the columns; at nazare-b it makes the lip land on the same column as at nazare-a, or a blend of the two would land a little off the water.
// The shapes up to the landing are the solve's own. What follows has no solve: these numbers draw it, for the [everyday, heavier] section of the break. All assumed.
// tube: how long the cavity stays open after landing. bore: whitewater height just after landing, and its decay time. tumble: time for whitewater that starts high on the face to reach the bottom; 0 when the lip lands at the foot.
// spread: between which places behind the crest the drawn wave puts the water it has to give back, -3.2 to -0.3 if absent. One pair for each section.
export const PROFILE = {
  teahupoo: { tube: [1.7, 1.955], bore: [0.62, 3.2], tumble: 0 },
  pipeline: { tube: [1.35, 1.5525], bore: [0.62, 3.2], tumble: 0 },
  mavericks: { tube: [1.2, 1.35], bore: [0.5, 9], tumble: 0 },
  nazare: { tube: [0.65, 0.68], bore: [0.5, 16], tumble: 0, wall: { top: 1.2, up: 0.9, fill: [0.6, 1.8], join: [1.1, 3.2], roll: [1.7, 4], wide: 0.48, lean: 0.4, air: 0.75 } },
  steamer: { tube: [0.5, 0.5], bore: [0.42, 4], tumble: 2.6, spread: [[-5, -1.5], [-5, -1.5]] }, // the lip only spills: its foam starts high and slides down the face in under two seconds. bore: so that the height falls as in the model of Dally, Dean and Dalrymple (1985), docs/STEAMER.md. spread: the water that the sinking crest gives up goes to the long back of the wave, not to the crest again
  jaws: { tube: [1.6, 1.95], bore: [0.5, 9], tumble: 0, thin: true }, // much roomier than Mavericks, so it stays open longer (as at Teahupo'o): shut any sooner its roof would have to fall faster than water can follow. Whitewater as at Mavericks. thin: its falling sheet is so thin and steep that the roof has to be held under it
  waimea: { tube: [1.3, 1.6], bore: [0.5, 9], tumble: 0, thin: true }, // a little longer than at Mavericks, shorter than at Jaws: assumed; whitewater as at both
  wedge: { tube: [1.0, 1.1], bore: [0.66, 3], tumble: 0 },
  rincon: { tube: [0.55, 0.7], bore: [0.6, 5], tumble: 1.6 }, // the lip lands about half way down the face
  sunset: { tube: [0.6, 0.9], bore: [0.7, 5], tumble: [1.6, 1.1] },
};
export const SOLVE = { ns: 184, nb: 100, x0: 15, lowBack: -1, lowFront: 5.2, lowEdge: 0.8, before: 8 };
// The sections in data/ as they are, read back from data/sections.json, for whoever has to solve them again. The incident height H, low, L0 and the rest of the solve were not kept: neither the data nor the history of the repository has them.
// slope, reef: the bed, as in SECTIONS. tube: as in PROFILE. The rest is what a right solve has to give: td (landing), unit (offshore depth, in L), crest (its height as the face stands upright, in L), frames (steps of the solve). pipeline-a, solved again with the settings above, gives all of them.
export const SHIPPED = [
  { key: 'teahupoo-a', slope: 0.3909, reef: 0.5175, tube: 1.7, td: 1.2621, unit: 1.0715, crest: 0.4309, frames: 837 },
  { key: 'teahupoo-b', slope: 0.2366, reef: 0.5038, tube: 1.955, td: 1.2965, unit: 1.0200, crest: 0.3837, frames: 758 },
  { key: 'pipeline-a', slope: 0.17, reef: 0.3, tube: 1.35, td: 1.2457, unit: 0.5636, crest: 0.3948, frames: 1462 },
  { key: 'pipeline-b', slope: 0.3283, reef: 0.4506, tube: 1.5525, td: 1.1251, unit: 0.5057, crest: 0.3954, frames: 2179 },
  { key: 'mavericks-a', slope: 0.5, reef: 0.55, tube: 1.2, td: 1.2785, unit: 0.7605, crest: 0.4552, frames: 1153 },
  { key: 'mavericks-b', slope: 0.6, reef: 0.55, tube: 1.35, td: 1.2653, unit: 0.6931, crest: 0.4588, frames: 1271 },
  { key: 'nazare-a', slope: 0.16, reef: 0.492, tube: 0.65, td: 1.2299, unit: 0.6031, crest: 0.4870, frames: 2076 },
  { key: 'nazare-b', slope: 0.179, reef: 0.4, tube: 0.68, td: 1.2563, unit: 0.5818, crest: 0.4781, frames: 1911 },
  { key: 'steamer-a', slope: 0.022, reef: 0.6, tube: 0.5, td: 0.8924, unit: 0.8095, crest: 0.4838, frames: 988 },
  { key: 'steamer-b', slope: 0.022, reef: 0.6, tube: 0.5, td: 0.9385, unit: 0.7900, crest: 0.4811, frames: 912 },
  { key: 'jaws-a', slope: 0.13, reef: 0.84, tube: 1.6, td: 1.2342, unit: 0.6009, crest: 0.4261, frames: 1414 },
  { key: 'jaws-b', slope: 0.13, reef: 0.76, tube: 1.95, td: 1.2220, unit: 0.5695, crest: 0.4250, frames: 1487 },
  { key: 'waimea-a', slope: 0.1, reef: 0.7, tube: 1.3, td: 1.2584, unit: 0.6338, crest: 0.4735, frames: 1567 },
  { key: 'waimea-b', slope: 0.1, reef: 0.7, tube: 1.6, td: 1.2611, unit: 0.6115, crest: 0.4520, frames: 1542 },
  { key: 'wedge-a', slope: 0.038, reef: 0.2, tube: 1, td: 1.2256, unit: 0.8447, crest: 0.4952, frames: 1076 },
  { key: 'wedge-b', slope: 0.077, reef: 0.25, tube: 1.1, td: 1.1505, unit: 0.7229, crest: 0.4743, frames: 1445 },
];
