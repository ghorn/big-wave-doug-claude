# Bumps on the water

`src/rough.js` holds one list of bumps. The CPU (`src/field.js`) and the GPU (`src/shaders.js`) both use it, so what a board feels is what is drawn. Everything is a pure function of place and time.

| Part | Size | Moves the mesh | Felt by `contact()` | Seen |
|---|---|---|---|---|
| Chop | 8 waves, 6-25 m long; Nazaré adds 26-37 m | yes | yes | outline and light |
| Relief | short steep waves, 1.2-10 m, on a 32 m tile in random patches (`src/relief.js`) | yes, as far as the mesh can carry them | yes | outline, light, torn white edges |
| Ripples | 40 waves, 0.8-6 m, on a 24 m tile, shown in [random patches](TILING.md), that slides downwind at 1.8 m/s | no, too fine for it | yes | light |
| Shelves | one step on some waves | yes | yes | outline and light |
| Boils | fixed spots over the reef | yes | yes | relief, a slick and a ring of small waves |
| Finest ripples | under 1 m, the old detail texture | no | no | light |

## Heights
Significant height in metres (four standard deviations) in each band of wavelength. `chop` in `src/breaks.js` has the two winds in knots; the wind slider follows a straight line between them and on to 28 knots.

| | 26-37 m | 12-25 m | 6-12 m | 3-6 m | 1.5-3 m | 0.8-1.5 m |
|---|---|---|---|---|---|---|
| Mavericks, 6 kt | - | .33 | .15 | .10 | .05 | .03 |
| Mavericks, 20 kt | - | .62 | .35 | .16 | .07 | .04 |
| Nazaré, 10 kt | .60 | .62 | .35 | .16 | .07 | .04 |
| Pipeline, 9 kt | - | .32 together | | .10 together | | |
| Teahupo'o, 4 kt | - | .27 together | | .08 together | | |

**Measured:** Mavericks' 12-25 m and 6-12 m bands, by an offshore buoy. **Assumed:** everything else, including all of Nazaré, how Pipeline and Teahupo'o split their totals, Nazaré's 2 kt day and the windy days of Pipeline and Teahupo'o.

The heading follows the wind. Chop this long needs kilometres of open water, so with an offshore wind it still comes in from the sea; only the ripples then run out against the wave (assumed). Heights do not change with the wave-size slider.

## On a wave
- Bumps ride on the *label*, the place where the water came from, so they climb the face with the water. At the joints between waves they change over to standing on `x`.
- They move the surface along its normal. Where the face squeezes the water by `q`, a bump gets shorter by `q` and higher by `sqrt(q)`.
- `face` in `src/breaks.js` scales chop and ripples on the face: Teahupo'o .4, Pipeline .55, Mavericks .9, Nazaré 1; in strong wind all go to 1 (assumed, to keep the clean breaks clean).
- Slope limits: chop .42, ripples .36 (a sine wave breaks near .45). Shelf and face together stay under 69 degrees. All of it fades out where the face is nearly vertical, and from the lip through the tube, so no bump can fold the surface or add a crossing. From a clock of about -.35 the upper face has none: at Mavericks, as the face turns vertical, chop is whole up to 40% of its height, half at 55% and gone at 70%. Below half size in strong wind a fold of up to 14 mm can still occur on a few columns.
- Beyond 300-1100 m from the eye the drawn chop fades out. `contact()` keeps it.

## Relief: the jagged crest and the ridged face
Chop is too long and ripples too fine to show in the outline of a big wave. `src/relief.js` fills the gap from 1 to 10 m.

- One tile of sharp-crested waves with steep fronts and long backs is made once from a list and read twice: wavelets that run shoreward over the crest, and ridges that lie slanted up the face. Both ride on the label, so the water carries and stretches them, and they slide past each other at 2.4 and 1.5 m/s under moving groups. After three seconds the pattern is less than 60% like itself.
- It lifts the surface straight up, so every column keeps its `x`: nothing can fold and no crossing is added. On the thrown lip only lumps that stand up are left, so its two sides cannot meet. The roof of the tube gets none.
- It grows as the wave stands up, stays through the throw, and is gone 1.1 clock units after the lip has landed.
- What a triangle cannot carry goes to the light; what a pixel cannot show becomes roughness for the light.
- Where a front is steep enough to break it carries a thin torn white edge.

Height of the crest's outline, 4 standard deviations in metres, clock -.4 (`tests/rough.test.mjs` holds the total in bounds):

| | 1-3 m | 3-6 m | 6-10 m | 1-10 m together | before | in 28 knots |
|---|---|---|---|---|---|---|
| Nazaré | .15 | .23 | .37 | .46 | .01 | .55 |
| Mavericks | .09 | .16 | .26 | .32 | .04 | .52 |
| Pipeline | .03 | .05 | .11 | .13 | .07 | .56 |
| Teahupo'o | .01 | .03 | .07 | .08 | .06 | .47 |

The strength follows the wind sea in the 3-12 m bands above, times 2.2 for a wave this steep, times `face` squared, which keeps the two clean breaks clean. Two limits hold it: .5 m on the open sea and a slope of 2.6 at the steepest point of the tile (about .43 rms), a third more on the crest.

**Measured**
- The wind sea is saturated in this range: the spectrum falls as k^-3 with a level near 7e-3 ([Lenain and Melville 2017](https://airsea.ucsd.edu/wp-content/uploads/sites/10/2019/06/2017_Lenain_Melville-Journal_of_Physical_Oceanography_vol_47-2.pdf), airborne laser; the level as used by [Lenain and Pizzo 2020](https://airsea.ucsd.edu/wp-content/uploads/sites/10/2021/01/2020_Lenain_Pizzo-Journal_of_Physical_Oceanography_vol_50.pdf)). Worked out here, that is .38 m over 1-10 m on open water.
- Short waves break mostly on the crests of long ones and hardly at all in the troughs ([Dulov et al. 2021](https://www.mdpi.com/2072-4292/13/14/2825), 10-20 m/s of wind, long waves of 32-69 m).

**Theory:** on steep long waves short ones get shorter and higher at the crest, their steepness up to three times that at rest ([Curcic](https://arxiv.org/pdf/2410.12960)).

**Assumed:** the sizes on the wave itself. No measurement of 1-10 m roughness on a breaking wave of this size was found. Nazaré is set to the saturated sea, which is inside the .3-1 m asked for; the factor 2.2, the headings, drifts and groups, and the order of the breaks are by eye.

## Shelves and boils
All sizes and shares are assumed.
- **Mavericks:** 1 wave in 4, 1 in 2 on a windy day; .6-1.8 m high, mostly under 1.2 m; 10-15 m wide. **Nazaré:** 1 in 2; 1-2.5 m; 10-25 m; crossing at an angle. **Teahupo'o, Pipeline:** none.
- A shelf shows at the foot of the face, climbs it as the wave stands up and is gone when the lip lands. With short periods, where waves crowd, it fades towards the joint with the next wave. `wave(i).shelf` says where: `z0`, `half` (half the width), height `A`.
- **Boils:** two at Pipeline's take-off, two inside Mavericks' take-off. That they exist is sourced; size and place are assumed. With `sets: 0` no wave has a shelf.

Settings: `rough` multiplies all bumps (0 turns them off, 1 is the default), `shelves` multiplies how often a wave has one.

## Contact
- `y` is the height at that very point. The mesh is straight between columns up to 4 m apart, so on flat water ahead of a wave the drawn surface can differ by a few centimetres.
- `u v w` include the motion of the bumps: their own rise and fall, the orbit of the chop, and the water sliding through them where the two part.
- `nx ny nz` is the normal in three dimensions. `depth` is surface to ground: flat at the depth of the break, or surveyed if you set `field.floor = new SeaFloor(...)`.
- `water()` lets chop and ripples fade with depth, each at one average rate rather than wave by wave.

## Limits
- Chop is a sum of eight waves and never breaks: no whitecaps. The orbit of the ripples along the surface is left out.
- 2 cm off a lumpy face the air follows a blend of the nearest facets, so more of it crosses the surface than on a smooth wave: 95% under 1.4 m/s at Nazaré and .6 at Mavericks (.45 and .3 without relief).
- The relief's lumps are a pattern, not a computed sea: they steepen and tear, but do not break and collapse one by one.
- Close up, ridges low on the face look soft: the tile holds nothing under 1.2 m, and the stretched water makes that longer still.
- `nz` leaves out how the strength of the bumps changes along the wave.
- The shape of patches (x .5-1.5 over some 75-120 m) is a guess.

Tests: `tests/rough.test.mjs` (heights, slopes, speeds, folds, joints, shelves, relief), `tests/browser/parity.mjs` (GPU against CPU, ripple texture against its list).
