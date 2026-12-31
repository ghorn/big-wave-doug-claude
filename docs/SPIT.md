# Spit, veil, curtain and landing at a hollow wave

What happens to the air a breaking wave shuts in, and how the thrown water looks. Main files: `src/spit.js` (air, no graphics), `src/spit.glsl.js` (mist), `src/veil.glsl.js`, and marked places in `src/shaders.js`. Everything is a function of time alone: seek, replay and two devices agree.

## The air, computed

1. **How much is shut in.** For every shape of the section atlas, the area between the lip and the face under it is measured once. Times size, height and the slice's own clock this gives the hole at every place along the wave, each 0.2 L.
2. **Where it is shut.** The hole is closed towards the shore once the lip has landed. A stretch of neighbouring places that have all landed is one tube. Its ends are open where the next place has not landed yet, and closed where the tube is already gone. There may be several tubes in one wave, in any order: nothing assumes a smooth peel. The places go on 2.6 L past the channel, to where the drawn tube has faded: a grid that stops short would count the open end there as sealed.
3. **How fast it must leave.** Every 0.1 of the wave's time unit, the volume each tube has lost is divided by the area of its open ends plus the leaks. That is the speed of the air. Both ends share one pressure, so they blow equally fast.
4. **What is seen.** An opening that runs down the line as fast as the air comes out shows nothing: the tube only moves on. Mist appears when the air is faster than the opening. So a steady peel hardly spits, and a section that stalls, or shuts all at once behind an opening, blows. Strength, moment, direction and repeats are not set anywhere.

`along(F, w, z, t)` is that speed inside the tube, and `src/wind.js` uses it. In front of the opening the balls of mist carry their own air into `wind()`. **A rider in the opening therefore feels the blast that is drawn.** The "Wind, level sheet" debug view draws a thick arrow at every opening and prints speed and area.

Read by one function, `slice()`, from `field.clock()`: if a slice has its own landing time or blend (`o.td`, `o.m`), they are used.

| Mean of 16 waves, usual settings | Strong blows per wave | Weak ones | Same, with the uneven break clock being built in parallel |
|---|---:|---:|---:|
| Pipeline | 1.75 | 0.1 | 4.4 strong, 1.8 weak |
| Teahupo'o | 2.0 | 0.1 | 4.8, 2.0 |
| Mavericks | 0.25 | 0.1 | 0.6, 1.75 |
| Nazaré | 0 | 0 | 0, 0 |

The joined version has new sections at three breaks. The air blown past the openings is now, in `L`³ per wave: Pipeline 0.46, Teahupo'o 0.40, Mavericks 0.11, Nazaré 0.03. The table was not counted again.

Both ends of a wave are counted: from the takeoff to one side about half of these are seen.

**Tested** (`tests/spit.test.mjs`): the hole against the drawn surface, by asking for the sheets of water one above the other (within 15%); the volume lost by a stretch of tube, measured on the surface at two moments, against what the air carries out of its two ends and what leaks (within 12%; Pipeline 354 m³/s lost, 263 out of the ends and 93 leaked); no wave blows before its lip has landed; Nazaré gives under a tenth of the others; wind in the tube equals the outflow; same moment, same mist; balls are drawn in the air, not in the water; no tube is cut off by the grid; no ball changes its strength or place suddenly from one frame to the next (under 1 step in 1000). `tests/wind.test.mjs` still finds no jumps.

**Assumed, not measured:** the leak, 0.008 of the tube's wall (0.02 at Jaws, Waimea and the Wedge; 0.03 at Sunset and Rincon; 0.06 at Mavericks, whose lip comes down in pieces: chosen so that it only spits sometimes; 0.15 at Nazaré, where the lip is an avalanche of pieces with gaps between them: with 0.008 its small pockets would blow at 24 to 35 m/s, which no clip shows); a ceiling of 45 m/s; air does not compress; no friction in the tube; how fast the broken tube closes, which is authored (1.5 to 1.9 time units after landing, [Water velocity](FLOW.md)) and decides much of the speed.

## Against the clips

Read off two Pipeline clips by eye, from riders about 1.75 m tall. H is the height of the wave.

| | Clips | Here |
|---|---|---|
| Landing to first mist | 1.0 to 2.2 s | 1 to 2 s after a section stalls or shuts; follows from the wave |
| Speed of the front | 15 to 27 m/s for half a second, about 4 m/s 0.3 s later | 13 to 15 m/s with the even clock, 12 to 19 with the uneven one (once 29), for half a second; 5 m/s 0.4 s later. **Still at the slow end**: the air in the opening reaches 17 to 39 m/s but takes up to a second to build up |
| Reach past the opening | 1.6 to 2.7 H | 1.0 to 1.6 H, 10 to 18 m from where it began |
| Top above the crest | 0.45 to 1.0 H | 0.4 to 0.8 H |
| Seen for | at least 1.0 to 1.4 s after the dome | about 3 s, thin in the last one |
| Opening, height | 0.65 to 0.75 H | 0.72 H, solved |
| Opening, width over length, leaning | 0.55 to 0.7 | 0.5 to 0.6, solved |
| Lip line, crest to foot | 21 to 27 degrees, then 32 to 60 as the section closes | 19 to 28 in its lower half; steeper only where the break clock is uneven |
| Whitewater to crest height | 0.65 to 1.4 s after landing | soft lumps of spray do, in about a second; the water surface under them is lower |

No section was solved again or bent: the tube's own shape already agreed. What did not agree was the look.

## The look, chosen by eye

- **Mist.** Five soft balls every 0.1 time unit, thin enough that only many together are white. They start up to a wave unit L deep in the tube, so a camera in there is swept over, and run along it and slightly out. **How far:** a jet keeps its speed over 4 to 6 widths of its opening, whatever the speed, and the clips give 3.5 to 5.5; here 4.5. So a big fast blow runs out past the shoulder and a pinhole does not. Mist shows only where the air is some 5 m/s faster than the opening, fully at 14. The upper balls climb and the outer ones lag, so the front rolls back. Then they drift with the wind while the wave runs on under them. Once the next section's lip has all but landed over the mist, it is caught in that tube. A ball that would be in the water is moved to the air in front of the face or over the crest. Edges thin out before they meet water, and beside the camera also before the lip. In the tube the mist is in the shade: grey, not white.
- **Curtain** (`curtain` in `src/breaks.js`, Pipeline 1, others 0). Pale and clear, falling water in upright streaks that thicken downwards, white and torn at the lower edge. The same number removes most of the foam streaks from the face, which leaves dark glass.
- **Veil** (`veil`, 1 unless set; none where the break has a `plume`, which is the bank of spray at Nazaré and Mavericks, `src/plume.js`: there is never more than one of the two). One or two sheets of spray per wave, standing on the whole feathering crest. Each point is water that left the crest (until the lip falls, also its tip) a moment ago and has been slowed to the speed of the wind. Starts at 2 knots of offshore wind, full at 13; none without wind or with wind from the sea. The single drops off the crest are now fewer (12% of the spray instead of 28%) and half as large: the round blobs they made are gone.
- **Fan** (`uFan` in `GRAIN` of `src/shaders.js` and in `src/spindrift.js`): the veil of Pipeline and Sunset, wherever `veil` is set without a `plume`. Low and soft, thick and ragged at the lip, leaning back with the wind, and only its grain is left before it goes. Tried and thrown out: thin sheets with streaks (three blind lookers of three: wires, combed hair), single drops (lone flakes), coarser grain (little clouds). Seen from above, as after a fall, gaps along the crest turn it into separate puffs: so it is spread wide along the crest and thins out early when looked down on.
- **Landing.** The white water thrown up where the lip lands: [SPLASH.md](SPLASH.md).

## Blasts

The air that is shut in leaves in pushes, not evenly. Where the air coming out of an opening, by volume (area x speed past the opening), is at its most for .45 s either way, all its mist goes off together: one blast (`Breath.blasts()`, `BLAST` in `src/spit.js`). It fills the mouth over its whole height, comes out as a dome with one front, opens to about a third of a wave length either side, then its rim lags, climbs a little and rolls back; the wave runs on and leaves it behind. In between, a thin stream.

- **Counted** at Pipeline, .75 s after it left: the front is 1.3 to 3.5 wave heights ahead of the opening (mostly 2 to 3) and the top 1.2 to 3.2 up. Described from clips: 1.6 to 2.7 ahead. On the last shoulder the wave is so low that the same blast is up to 4 heights.
- **Which end.** Nothing is turned towards the camera. The size of a blast goes by how wide the opening is as well as by the speed of the air. The far end often has the fastest air (31 m/s) but by then a hole under 1 m wide: a thin puff. The end of the main ride is 2 to 3 m wide. Over six waves its blasts add up to twice those of the other end (tested).
- **Chosen by eye:** how far it opens, lags and climbs, how long it lasts, and its light: the sun by a ball's place in the blast, so that the far side is in shade, and brighter against the sun.
- **Cost:** 13 balls a blast, 9 at medium, 6 at low quality; 2 texture reads a pixel, as before.

## The sun at Pipeline

Map azimuth 106 is true bearing 235 (z points to 219, `tools/coast.py`), 17 degrees up: ten to four, solar time, in late December (computed). The old 160 was bearing 289, where the sun never stands in winter. Sky and horizon are chosen by eye: a clear trade-wind afternoon.

## Cost

See [Results](RESULTS.md) for how frames are measured. Counted, not timed on a phone:

| | High | Medium (phones) | Low |
|---|---|---|---|
| Mist: balls sent off | 5 every moment | 5 every second moment | 3 every third |
| Area painted, high = 1 | 1 | about 0.65 | about 0.35 |
| Mist, all | up to 240 balls, 19 kB sent, one draw call, 2 texture reads a pixel | | |
| Veil | 2 sheets of 2,464 triangles per breaking wave, 2 reads a pixel | same | 1 sheet |
| Curtain | 7 reads a pixel, on the lip only | same | same |
| White bank at Pipeline, area of its lumps (estimate) | 34 L², about 280 alive | 24 L² | 18 L² |

On the CPU: one new moment of about 175 places every 6 frames (0.1 ms on a busy desktop), and 0.4 ms to place 50 balls against the water.

`engine.stats.mist` is the area of all balls over the area of the screen: how many times the screen is painted over by mist. With all the balls of the high setting: a long lens from the beach on a full blow 1.9 (Pipeline; 1.3 on medium) and 3.2 (Teahupo'o), inside the tube up to 2.5, though balls right at the camera fade out. Usual cameras on medium: well under 1.

## Not built: Second Reef

On the biggest days a wide wave breaks further out, rolls in white, fades, and stands up again on the inside. The clips show it (about 7 s). It could be done with what is here: a wave with a second break clock. Before a line some 150 m further out it is a wave that only caps (`limit`, as Nazaré's "capped, then backed off"), whose foam thins over the deeper gap, and from there on it is an ordinary First Reef wave with its foam already on it. It needs `clock()` to hold two reef lines, `peelZ()`, `bounds()` and the camera to choose the inner one, and a test that the hand-over does not jump. It was left out because the break clock is being rebuilt at the same time.

- **Light under the lip**: a ball of mist is darkened by how far it is under a lip (`lip`), not by whether it is held in the tube (`inside`). By eye.
