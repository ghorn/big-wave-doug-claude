# Bumps on the water

`src/rough.js` holds one list of bumps. The CPU (`src/field.js`) and the GPU (`src/shaders.js`) both use it, so what a board feels is what is drawn. Everything is a pure function of place and time.

| Part | Size | Moves the mesh | Felt by `contact()` | Seen |
|---|---|---|---|---|
| Chop | 8 waves, 6-25 m long; Nazaré adds 26-37 m | yes | yes | outline and light |
| Relief | short steep waves, 1.2-10 m, on a 32 m tile in random patches (`src/relief.js`) | yes, as far as the mesh can carry them | yes | outline, light, lumps that spill |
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

**Checked against a formula:** [Hwang 2022](https://arxiv.org/abs/2204.11591), eq. 11: `B = .011 (u*/c)^.38` for waves of .2-20 m, from a spectrum model; wave wires off the Gulf coast in 2-14 m/s of wind group the same way, with more scatter. Heights by it in the 12-25, 6-12 and 3-6 m bands: .48 .24 .13 at 6 kt, .53 .27 .15 at 10 kt (stretched to 25 m, with `u*` from `src/wind.js`). Nazaré has 1.16, 1.29 and 1.11 times that at 10 kt, and within 9% of it at its usual 7 kt; Mavericks at 6 kt .61-.77, Pipeline at 9 kt .54-.64, Teahupo'o at 4 kt .53-.59. The others were not compared. Limit: it is for a sea raised by the local wind over open water. For light wind off the land no measurement was found; the real sea may then be lower.

The heading follows the wind. Chop this long needs kilometres of open water, so with an offshore wind it still comes in from the sea; only the ripples then run out against the wave (assumed). Heights do not change with the wave-size slider.

## On a wave
- Bumps ride on the *label*, the place where the water came from, so they climb the face with the water. At the joints between waves they change over to standing on `x`. Behind the first column of a section and ahead of the last the water keeps the shift it has there, and the squeeze starts from 1 at the first and last column; without that the chop had a step of up to 46 cm where a section ends. It is now at most 1.1 mm in 1100 random moments a break with every slider at its ends (`tests/soak.mjs`).
- They move the surface along its normal. Where the face squeezes the water by `q`, a bump gets shorter by `q` and higher by `sqrt(q)`.
- `face` in `src/breaks.js` scales chop and ripples on the face: Teahupo'o .4, Pipeline .55, Mavericks 1.05, Nazaré 1; in strong wind all go to 1 (assumed, to keep the clean breaks clean).
- **Lumps** (`src/relief.js`): short steep waves, 1.2-10 m, on the crest. Their lengths are those of the chop and ripples, so elsewhere on the wave they would count the same sea twice. They fade out down the face and down the back (`SEAT.face`, `SEAT.down`, `SEAT.behind`). Reason: a long wave steepens the short ones it carries at its crest, up to some 8 times against their mean level ([Longuet-Higgins 1987](https://doi.org/10.1017/S002211208700096X), for waves that do not break). Where the fades begin and end is assumed.
- Slope limits: chop .42, ripples .36 (a sine wave breaks near .45). Shelf and face together stay under 69 degrees. All of it fades out where the face is nearly vertical, and from the lip through the tube, so no bump can fold the surface or add a crossing. The upper face keeps its bumps until a clock of -.5 and loses them by -.1, a little before the lip throws: at Mavericks, as the face turns vertical, chop is whole up to 25% of its height, half at 40% and gone at 57%. Below half size in strong wind a fold of up to 14 mm can still occur on a few columns.
- How often do they fold the surface? In 12,000 random sections a break (all sliders, half of them at their ends): chop alone 13 times at Teahupo'o (4 over 2 cm, 6 cm at most), once at Pipeline, never at Mavericks and Nazaré. A later fade-in on steep water, `ss(.2, .95, tx)`, changes none of these numbers, so it was not taken. What does fold is the lumps of whitewater (`src/billows.js`): they stand out from a steep front, which makes small overhangs, in 16% of the sections at Nazaré, most of them after the landing and up to .9 m.
- Beyond 300-1100 m from the eye the drawn chop fades out. `contact()` keeps it.

## Relief: the jagged crest and the ridged face
Chop is too long and ripples too fine to show in the outline of a big wave. `src/relief.js` fills the gap from 1 to 10 m.

- One tile of sharp-crested waves with steep fronts and long backs is made once from a list and read twice: wavelets that run shoreward over the crest, and ridges that lie across them. Both ride on the label, so the water carries them, and they slide past each other at 2.4 and 1.5 m/s under moving groups. The groups are 11 to 17 m long along the water, a few metres on a squeezed face, and the ridge waves run 43 degrees off the way the big wave runs: with longer groups and steeper ridges Mavericks' face showed a row of even flutes from crest to trough. After three seconds the pattern is less than 60% like itself.
- It lifts the surface straight up, so every column keeps its `x`: nothing can fold and no crossing is added. On the thrown lip only lumps that stand up are left, so its two sides cannot meet. The roof of the tube gets none.
- It grows as the wave stands up, stays through the throw, and is gone 1.1 clock units after the lip has landed.
- What a triangle cannot carry goes to the light; what a pixel cannot show becomes roughness for the light.
- **Squeezed water.** On the steep face water is squeezed along the section up to 4.5 times, which drew every pattern out into long grooves along the wave. Real short waves live a second or two and form again at their own length. So relief, ripples, light and old foam exist in three copies, laid 1, 1/2 and 1/4 as densely on the water, and fade from one to the next as the squeeze goes from 1 to 4 (`copies()`). Each copy still rides on the water, and no column or clock is involved. Chop changes over half as fast, since a quick change of something that high would fold the surface.
- Texture unit 11. The gust and whitecap maps hold 12 and 13; sharing one makes the relief vanish without an error.

### Lumps that spill
- The crest is cut into cells of 6 m; each gets a chance every 3.4 s. A spill starts on the highest lump there and then, lives 1 to 3 s and leaves a trail that fades in about 1.3 s. Wave, place and time decide everything, so any moment can be asked for by itself.
- The chance follows the height of the lumps on that crest. In usual wind about 2.5 run at once at Nazaré, 1.3 at Mavericks, none at Pipeline and Teahupo'o; side wind brings them there too.
- A wave runs through its water at up to 10 m/s, so white water that stayed put would slip over the back. The front runs as fast as water leaves the crest and 1.6 m/s more: about 1 m ahead of the highest point, as a rule. None starts that would still run when the lip is thrown.
- `spills(field, wave, t)` lists them and `white(spill, label, z, t)` says how white a place is; the GPU paints from the same list. The picture bends the edges and breaks them up into lace. They add no height, and `contact()` and `water()` do not know of them.
- Finding a spill takes some 300 columns of the section, so `seek(field, waves, t, z)` does a few steps of it per frame, up to a beat ahead (the engine calls it), and `spills()` finishes only what shows at its moment. Neither changes an answer, and both use the field's kept slices: call them between queries, not inside one.
- What a body in one feels: `tumble(field, surface, z, t, depth, o)` with a surface from `contact()`. It gives extra speed `o.u o.v o.w` along the surface and `o.turbulence`, to be added to what `contact()` or `water()` said. The push, 1.6 m/s at most, sits in the front and dies within half a second behind it; the shake, .27 m/s rms at most, fades with the white trail; both fade over .3 m of depth.
- Those three numbers are guesses (`TUMBLE`). Rapp and Melville (1990, Phil. Trans. R. Soc. A 331) measured breakers in a tank: turbulence .01 of the wave's speed after a spilling one and .02 after a plunging one, over a depth of one to two wave heights. For a lump of 4 m that is .03 to .05 m/s, which the shake reaches 2.5 s after the front. At the front bubbles spoiled their measurement. The front of a spill passes the water at 5 to 8 m/s, so a real push may be stronger.
- Sizes, life, chance and speed ahead are chosen by eye and from a description of a photograph, not measured.

Height of the crest's outline, 4 standard deviations in metres, clock -.4 (`tests/rough.test.mjs` holds the total in bounds):

| | 1-3 m | 3-6 m | 6-10 m | 1-10 m together | without | in 28 knots onshore | offshore |
|---|---|---|---|---|---|---|---|
| Nazaré | .26 | .52 | .63 | .86 | .01 | .78 | .60 |
| Mavericks | .10 | .18 | .25 | .28 | .04 | .68 | .25 |
| Pipeline | .03 | .06 | .10 | .13 | .07 | .67 | .19 |
| Teahupo'o | .01 | .03 | .06 | .08 | .06 | .59 | .13 |

The strength follows the wind sea in the 3-12 m bands above, times 2.2 for a wave this steep, times `face` squared, which keeps the two clean breaks clean. Two limits hold it: .5 m on the open sea and a slope of 2.6 at the steepest point of the tile (about .43 rms), twice that on the crest.

**Measured**
- The wind sea is saturated in this range: the spectrum falls as k^-3 with a level near 7e-3 ([Lenain and Melville 2017](https://airsea.ucsd.edu/wp-content/uploads/sites/10/2019/06/2017_Lenain_Melville-Journal_of_Physical_Oceanography_vol_47-2.pdf), airborne laser; the level as used by [Lenain and Pizzo 2020](https://airsea.ucsd.edu/wp-content/uploads/sites/10/2021/01/2020_Lenain_Pizzo-Journal_of_Physical_Oceanography_vol_50.pdf)). Worked out here, that is .38 m over 1-10 m on open water.
- Short waves break mostly on the crests of long ones and hardly at all in the troughs ([Dulov et al. 2021](https://www.mdpi.com/2072-4292/13/14/2825), 10-20 m/s of wind, long waves of 32-69 m).

**Theory:** on steep long waves short ones get shorter and higher at the crest, their steepness up to three times that at rest ([Curcic](https://arxiv.org/pdf/2410.12960)).

**Assumed:** the sizes on the wave itself. No measurement of 1-10 m roughness on a breaking wave of this size was found. Nazaré is set to the saturated sea, which is inside the .3-1 m asked for; the factor 2.2, the headings, drifts and groups, and the order of the breaks are by eye.

## Shelves and boils
All sizes and shares are assumed.
- **Mavericks:** 1 wave in 4, 1 in 2 on a windy day; .6-1.8 m high, mostly under 1.2 m; 10-15 m wide. **Nazaré:** 1 in 2; 1-2.5 m; 10-25 m; crossing at an angle. **Teahupo'o, Pipeline:** none.
- A shelf shows at the foot of the face, climbs it as the wave stands up and is gone when the lip lands. With short periods, where waves crowd, it fades towards the joint with the next wave. `wave(i).shelf` says where: `z0`, `half` (half the width), height `A`.
- **Boils:** two at Pipeline's take-off, two inside Mavericks' take-off. That they exist is sourced; size and place are assumed. Pipeline's two are our choice, not the survey's: we put them on two of the highest spots of the mapped reef near the take-off, but those stand only about 0.2 m above the bottom around them, which is no evidence of a boil. With `sets: 0` no wave has a shelf.

Settings: `rough` multiplies all bumps (0 turns them off, 1 is the default), `shelves` multiplies how often a wave has one.

## Contact
- `y` is the height at that very point. The mesh is straight between columns up to 4 m apart, so on flat water ahead of a wave the drawn surface can differ by a few centimetres.
- `u v w` include the motion of the bumps: their own rise and fall, the orbit of the chop, and the water sliding through them where the two part.
- `nx ny nz` is the normal in three dimensions. `depth` is surface to ground: flat at the depth of the break, or surveyed if you set `field.floor = new SeaFloor(...)`.
- `water()` lets chop and ripples fade with depth, each at one average rate rather than wave by wave.

## Limits
- Chop is a sum of eight waves and never breaks: no whitecaps. The orbit of the ripples along the surface is left out.
- 2 cm off a lumpy face the air follows a blend of the nearest facets, so more of it crosses the surface than on a smooth wave: 95% under .8 m/s at Nazaré and .45 at Mavericks.
- The relief's lumps are a pattern, not a computed sea: some spill, but a lump does not collapse as it does so.
- Close up, ridges low on the face look soft: the tile holds nothing under 1.2 m.
- GPU and CPU differ by 2 to 3 mm (rms), but by up to 9 cm at rare points where columns lie so close that the squeeze cannot be told well.
- The light leaves out how the change from copy to copy tilts the surface; `contact()` has it.
- The air close to the water follows the first copy of the chop only.
- `nz` leaves out how the strength of the bumps changes along the wave.
- The shape of patches (x .5-1.5 over some 75-120 m) is a guess.

Cost: `contact()` runs all of this, so its sums are written for speed: sine, cosine and logarithm come from `src/trig.js`, both copies of the chop share one sine and cosine per wave, and what depends only on place along the wave and time is kept for the next column. `tests/query.test.mjs` holds them to the plain sums within 1e-9.

Tests: `tests/rough.test.mjs` (heights, slopes, speeds, folds, joints, shelves, relief), `tests/browser/parity.mjs` (GPU against CPU, ripple texture against its list).
