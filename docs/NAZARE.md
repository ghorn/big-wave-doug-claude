# Nazaré

How First Peak breaks here, what that is based on, and what is only drawn. The earlier version let foam run down the face from the top. Film shows something else, so it was replaced.

What happens now, in order, at the peak. One clock unit is 1.73 s.

1. The crest smokes along a wide stretch for 4 s before anything falls, and a bank of spray grows behind it.
2. The lip lets go and falls the whole height of the face, as a torn, streaked curtain. It lands at the foot of the wave.
3. The splash goes up to crest height and closes with the curtain.
4. It becomes a white wall about as high as the wave, with swelling lumps, which runs in and shrinks slowly.

## Measured

Read by eye off two clips, frames 0.1 to 0.5 s apart, so to 10 or 20%. One is a long lens from the cliff, of a wave whose recorded height of 26.21 m gives the scale. The other is from behind the lighthouse and shows about seven waves. H is crest to trough. Both clips run at normal speed: the fall and the rise of the splash take as long as gravity asks.

| | Film | Here |
|---|---|---|
| Crest smokes before the lip falls | 3 to over 4 s | 4 s |
| Fall, crest to foot | 1.5 to 2.0 s | about 2 s |
| Landing to splash at crest height | 1.0 to 1.5 s | 1.3 to 1.5 s, 0.97 / 1.01 of the crest's height at the landing; the crest itself is coming down |
| White wall nearly as high as the wave | 3 to 4 s | 0.93 to 0.98 of the crest's height until 3 s after the landing |
| Wall later | 0.6 H after 8 s | 0.65 H after 8 s (0.75 of the crest's height over still water) |
| Lip lands, share of the way down | at or near the foot | 0.87 / 0.94 |
| Clear space under the lip | 0.6 to 0.8 H wide | the lip lands 0.61 / 0.70 H ahead of the crest, but the air under it is only 0.31 / 0.38 H wide |
| Plume over the crest | 0.1 H at first, 0.25 to 0.35 when the lip goes, 0.4 to 0.5 at the splash | set to match, by eye |
| Lumps | 0.35 to 0.6 H across, 0.5 to 0.8 H apart | large ones 0.42 `L` apart (0.6 to 0.7 H), small ones 0.42 of that |
| Curtain at once | 50 to 80 m, then its end jumps 1 to 2 H every 2 s | wide first section; the jumps belong to the uneven line-up, not to this file |
| Old foam on the face | long threads drawn up it, in patches, cells 0.1 to 0.3 H; much of the face is clear | same, by eye |

Two figures in the right column are everyday / heavier section.

## Solved

- **The shape until the lip lands**, both sections, by the wave tank (`tools/sections.mjs`): new beds and new incoming waves, nothing bent by hand. Energy and water are kept to 1.5%; on the surface the water obeys gravity to 0.04 g while it rises and 0.02 g while the lip falls. Followed independently with marks, the lip moves at the stored speed to 1.4%. It was 5 to 10% before.
- **The swell before that.** The tank is started from a steep wave and run backwards. More than 3.6 clock units before the lip starts that no longer gives a swell: the top piled up into a cusp 0.49 `L` ahead of the crest, with a back of 57 degrees (62 in the heavier section). So before that moment the wave now runs in with the shape it had then, at one speed (`from` in `tools/sections.mjs`), and the water crosses the surface nowhere. Steepest back now 29 and 37 degrees, top 0.20 and 0.14 `L` ahead. The same was wrong, and is mended, in Pipeline's heavier section (51 degrees, now 31).
- **The flow under the surface**, before and after the landing, fits the surface shown.
- **The motion of the lumps.** `contact()` gives water that moves with them. What it misses is 3% in the middle and 8% at the 90% mark of the speed at which they lift the surface.

## Drawn, after the landing

`wall` in `PROFILE` (`tools/sections.mjs`), used by `tools/broken.mjs`. Timings follow the table above. Chosen by eye: how steep the front stands, how the gap between curtain and splash fills, how the roller takes over.

- **Air.** So high a wall cannot be all water. Up to 0.41 of the cut is counted as air swallowed (2 units after the landing), 0.29 after 5 units, 0.24 after 8, a tenth after 10. The bake stores it, and the test counts water without it to 1%. The share is assumed: I found no measurement of this wave.
- **Accelerations.** 95% of the surface water in the middle section feels less than 7.8 g in the first 3 units. A board on top of a real wave, bumps and lumps included, would meet less than 10 to 12 g at 95% of places in the first unit after the landing and 6 to 8 g later, with 1 to 2 g in the middle. The worst points, where the lip hits, pass 20 g.
- **Fit.** The water misses the surface by at most 4.6% of its speed.

## By eye

- **Lumps** (`src/billows.js`, setting `billows` in `src/breaks.js`): two sizes of rounded heads that swell in 0.3 and sink in 0.7 of their life of 4 and 2 s. They move the mesh itself, the same on the CPU and the GPU, up to 3.4 m out at Nazaré. They add no water on average. All breaks have them, small at Teahupo'o (at most 0.45 m) and Pipeline (0.55 m).
- **Plume** (`src/plume.js`, setting `plume`): nested sheets of spray. Each point is where water thrown off the crest some time ago would be now, slowed by the air and left behind by a crest that moves at 17 to 20 m/s. Only Nazaré has one. A sheet is not a surface but a measure of how much spray the eye looks through: thick at the crest, and with age it thins and tears into wisps along its flight. When it leaves goes by the clock without fingers, or every finger throws a bank with straight sides.
- **Old foam inside.** Film shows the water inside the break grey with foam, with dark windows in it. White foam is drawn for the last two waves; a grey skin stands for all those before them, as many as the foam's life of 22 s leaves (`skin` in WATER_VS). Its strength is by eye.
- **Fingers of the lip** are blunt and few: the two smallest sizes were cut to a third and the early sections made wider, because steeper ones folded the sheet into fins. Small teeth come from the torn rim.
- **Curtain**: torn lower edge, streaks a few hundredths of H apart. White while it has just let go, so its slanting end carries a broad white band; thinner and partly green once it hangs. In the shader.
- **Wall**: lit on its top and on the heads of the lumps, blue-grey below and between them, with mist thrown ahead of its foot. In the shader and the spray.
- **Light.** Shoreward is bearing 100 here, so the old sun stood at compass 300, where it never is in winter. It now stands at compass 200, 25 degrees up: about two in the afternoon in December, worked out by hand for 39.6 N. The face is then in shade seen from the cliff, as in the clips. Sky and water colours were set against theirs in that light; the film's own colour grading is unknown. On screen, from the cliff, against the clips (sRGB): face in shade (32,54,62), film (28,53,62) to (50,80,86); open sea (63,97,106), film (35,61,79) and (36,74,80), so still too light; lit white (209,209,205), film 190 to 215; shaded white (156,159,161), film 98 to 138, too light as well.

## Known faults

- The air pocket under the lip is about half as wide as the dark hollow seen in the film.
- From a boat straight down the line the wall is seen nearly end-on, and its lumps close up into upright folds.
- The water runs along the wave at up to 1.5 sqrt(gL), 25 m/s, at single points at the ends of the first section, where one slice has broken and the next has not.
- No spikes thrown out of the open end of the wall, except as spray drops.
- The survey is too coarse to say where the bottom makes First Peak jump. How wide each section is, is invented.
- Phone cost is unmeasured. Added: the plume, 2700 triangles a sheet and 5, 4 or 3 sheets (high, medium, low) for each wave that is feathering or breaking, one draw call each, two texture reads a pixel, see-through, but only half as high as it was and nothing where no spray flies; for the grey skin two short noises a vertex and on water inside the break that used to be bare, up to seven more reads of the foam tile a pixel, as all foamy water has; one more texture read a pixel on Nazaré's face, for the net of foam; up to 18 hashed cells for each vertex of white water, in place of two octaves of noise; in the water shader the torn edge of the lip drops pixels (`discard`), which can cost some phones their early depth test for the whole water surface.
- Download, compressed one by one: 7 kB of new code and 38 kB of wave data more than before.
