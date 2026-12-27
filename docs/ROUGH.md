# Bumps on the water

`src/rough.js` holds one list of bumps. The CPU (`src/field.js`) and the GPU (`src/shaders.js`) both use it, so what a board feels is what is drawn. Everything is a pure function of place and time.

| Part | Size | Moves the mesh | Felt by `contact()` | Seen |
|---|---|---|---|---|
| Chop | 8 waves, 6-25 m long; Nazaré adds 26-37 m | yes | yes | outline and light |
| Ripples | 40 waves, 0.8-6 m, on a 24 m tile, shown in [random patches](TILING.md), that slides downwind at 1.8 m/s | no, too fine for it | yes | light |
| Shelves | one step on some waves | yes | yes | outline and light |
| Boils | fixed spots over the reef | yes | yes | relief, a slick and a ring of small waves |
| Finest ripples | under 1 m, the old detail texture | no | no | light |

## Heights
For wind along the shore. Off the land a wind stronger than the break's usual one raises less, onto it a little more: [Open water](SEA.md#wind-at-the-breaks). Significant height in metres (four standard deviations) in each band of wavelength. `chop` in `src/breaks.js` has the two winds in knots; the wind slider follows a straight line between them and on to 28 knots.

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
- Slope limits: chop .42, ripples .36 (a sine wave breaks near .45). Shelf and face together stay under 69 degrees. All of it fades out where the face is nearly vertical, and from the lip through the tube, so no bump can fold the surface or add a crossing. The upper face keeps its bumps until a clock of -.5 and loses them by -.1, a little before the lip throws: at Mavericks, as the face turns vertical, chop is whole up to 25% of its height, half at 40% and gone at 57%. Below half size in strong wind a fold of up to 14 mm can still occur on a few columns.
- Beyond 300-1100 m from the eye the drawn chop fades out. `contact()` keeps it.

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
- `nz` leaves out how the strength of the bumps changes along the wave.
- The shape of patches (x .5-1.5 over some 75-120 m) is a guess.

Tests: `tests/rough.test.mjs` (heights, slopes, speeds, folds, joints, shelves), `tests/browser/parity.mjs` (GPU against CPU, ripple texture against its list).
