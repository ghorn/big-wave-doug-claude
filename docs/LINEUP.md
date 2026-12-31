# The line-up

Why the breaking part of a wave never looks the same for long. It used to: with an even reef line and one shape per wave, the outline of the lip, tube and whitewater slid along unchanged. On Pipeline a tracing of it was still 90% right after 3.5 s.

A slice of a wave (one place `z` along the reef) still depends on place, wave and time alone. What differs from slice to slice is set in one function, `lumps()` in `src/lineup.js`, the same on the CPU and the GPU:

- `e`, metres added to the reef line. Water that breaks later does so further in, so the crest stays in line and only the edge of the break is uneven.
- `m`, the blend of the break's two solved sections: how hollow and how far the lip is thrown.
- `h`, the height.

None of these change in time. The edge runs over them, and that is what keeps it changing: it races where the reef line falls back, stalls at a point, and joins a section that went ahead of it. `wall()` adds the one part that does change in time: broken water rises and sinks in heaps, each at its own pace.

## Causes

| | What | Where it comes from |
|---|---|---|
| Reef | four sines of 30 to 180 m, the same under every wave | Lengths and phases: least-squares fit (`tools/lineup.mjs`) to the depth along the drawn reef line in `data/`. Heights: computed from that depth with a guessed number of metres of travel per metre of depth. Nazaré: invented, its survey is too smooth to show any (0.4 m) |
| Swell | four sines of 1.4 to 7 wave scales `L`, new for each wave | Invented |
| Sections | the first drop at the peak and up to three stretches that let go early or hold on | Invented, after videos of the breaks. At Nazaré they are 50 to 90 m wide, on film 50 to 80 |
| Fingers | 0.24 to 1.25 `L`, 3 to 20 m: blunt tongues with notches between | Lengths estimated from videos: 3 to 5 m for the first one at Pipeline |
| Lobes | the lip's lower edge, 2.7 to 5 m apart, nothing when the lip lets go and up to 0.05 to 0.15 of a clock unit when it lands. They slide along the edge as it falls | Chosen by eye |
| Fringe | foam torn off the edge, finer than the mesh, on the GPU only (`src/fringe.js`) | Lengths and sizes read off film, below |
| Heaps | whitewater, 0.8 to 2.9 `L` long, up to a third higher or lower | Chosen by eye. They come and go in 3 to 10 s |

**The shape of the edge.** The lip falls with the square of its clock, so a sine wave along the reef hangs down in points with flat arches between, a zigzag. Fingers and lobes are therefore `sqrt(sin^2 + 0.18^2)`: broad round heads hang low, with narrower notches between, as on film.

From the last few columns of the lip a rim of foam runs on along the sheet (`fringe` in `src/breaks.js`): .10 `L` at Teahupo'o, .12 at Pipeline and Nazaré, .15 at Mavericks, 1.2 to 3.6 m. It is torn pixel by pixel by two sizes of round lobe, with threads and drops beyond them, and the pattern changes as the lip falls. What is too fine for a pixel is softened where the canvas has several samples a pixel. `contact()` and `water()` do not know the rim: it is foam and air. On film the pieces are .1 to .25 of the height deep and 3 to 8 m wide at Mavericks, 1 to 3 m at Teahupo'o, .5 to 3 m at Pipeline.

**No folded flags.** Neighbouring slices that let go at very different times put the lip's edge at very different heights, and the sheet between them folds over like a flag; from inside the tube it is a plate with a crease. The short waves do it, so they are small: how far the tip bends away from straight over 4 m, in the worst 5% of places, has a limit in `tests/lineup.test.mjs` at Pipeline (1.7 m), Mavericks (2.2 m) and Nazaré (2.6 m). At Nazaré it went from 3.86 to 1.94 m with these amounts, all chosen by eye: `swell` .26, .26, .31, .22 to .26, .26, .19, .08; `finger` .12, .08, .03, .012 to .05, .032, .015, .006; `teeth` .09 to .04. The price: the outline changes a little less from second to second than it did (table below).

Amounts per break and kind are in `LINEUP` and `UNEVEN`. Teahupo'o's West bowl gets three quarters, closeouts and walls 1.2 to 1.3, small waves 0.7 to 1.2. Waves that peel slowly need more for the same effect: Teahupo'o's south swell gets 1.6, its small one 2.3. The setting `uneven` (not on a slider) multiplies all of it; 0 gives the even wave.

**Wide and narrow.** Fingers and narrow sections move only the lip and the face: the back of the wave and the trough ahead cannot follow something a few metres wide. A section as wide as the wave is long takes the whole wave with it. `broad` (Nazaré only, from half a scale `L` to 1.2 `L` of half width) blends from one to the other. Without it the wide sections there had 6.4% of the speed going through the bed and .068 g along the rising face; now 3.7% and .047 g.

The ledge at Mavericks (`src/slab.js`) multiplies `h`.

Hollowness varies as far as the two solved sections allow. That is a real change on Pipeline and Mavericks, whose two tubes differ in width, and hardly any on Teahupo'o and Nazaré.

## Steamer Lane

Long, even and never closing out. The four reef sines come from the 3 m line of the map (fit as in `tools/lineup.mjs`, but on the depth line itself): 150, 101, 50 and 37 m. The two longest keep about the height they were fitted with, 6 and 2 m; the two short ones are cut from 1.6 and 3.3 m to 0.8 m, because the bottom there is an estimate and steep short lumps would shut the wave down. So there are parts about 75 m long that run a little faster or slower. Sections are wide and mild, fingers half the size of those at Mavericks. How far in the break moves per metre along the reef, over 59 waves at full size (0 would be a closeout): median 1.11, 1 in 10 below 0.69, 1 in 100 below 0.30.

Where it breaks, median of 40 waves: at full size in 3.3 to 5.1 m of water, along the 4 to 4.5 m line of the survey; at 50% in 1.9 to 3.6 m, at 145% in 4.5 to 6.2 m. Turning the swell to either side moves the line by less than 40 m. For its height, a 50% wave breaks in rather deep water away from the point (depth / height 3 to 4; about 1.3 to 2 would be usual). The white water ends well short of the cliff. Behind the point, hidden by the headland, some of the line lies under dry ground.

## Jaws

A stand-in, like its wave, except for the reef: 118, 50, 85 and 40 m, fitted to the 15 m line of the map, smoothed over 25 m, between z = -15 and 315, after taking off everything longer than about 90 m: the two corners of the reef's end belong to the angle, not here. All at 0.3 of the height they were fitted with (15, 5, 4 and 3 m), so that the line never runs back at the 35 degrees of its first part. Everything else is Mavericks', except `h`: the two short waves in the height are nearly gone (0.02 and 0.005 for 0.07 and 0.042), because on so big a wave they made steps of up to 4.8 m within 15 m along the crest, like a block against the sky. Now it is at most 3.2 m, and 1.6 m on a usual wave. By eye. Depths where it breaks: docs/JAWS.md.

## Waimea Bay

A stand-in, like its wave, except for the reef: 97, 68, 30 and 43 m, fitted to the 10 m line of the map along the ledge, z = -60 to 105, smoothed over 25 m, less a straight line at 32 degrees. All at a tenth of the height they were fitted with (28, 16, 5 and 5 m), so that the line never runs back. Everything else is Mavericks', except `h`: the two short waves in the height are nearly gone (0.02 and 0.005 for 0.07 and 0.042), because on so big a wave they made steps of up to 4 m within 15 m along the crest, like a block against the sky. Now it is at most 2.6 m, and 1.6 m on a usual wave. By eye. Depths where it breaks: docs/WAIMEA.md.

## How much it changes

`node tools/outline.mjs` takes the outline every 0.25 s in the frame that travels with the edge: lip height and reach, width and height of the tube, height of the whitewater. It slides the old tracing to where it fits best and gives what is still wrong, as a share of each curve's size. `hold` is how long a tracing stays within 10%, on average; `longest` is the most any tracing lasted. Middle of the ride only. Measured on 8 waves each, before / now:

| Kind | after 0.5 s | after 1 s | hold | longest |
|---|---|---|---|---|
| Teahupo'o, square | 5 / 11% | 6 / 15% | 1.6 / 0.8 s | 4 / 3 s |
| Teahupo'o, south | 3 / 8% | 4 / 12% | 3.0 / 1.2 s | 7.5 / 5.75 s |
| Teahupo'o, West | 12 / 10% | 18 / 14% | 0.5 / 0.7 s | 1.5 / 3.25 s |
| Pipeline, First Reef | 2 / 15% | 3 / 20% | 3.5 / 0.5 s | 10.5 / 1.75 s |
| Pipeline, Backdoor | 6 / 16% | 10 / 18% | 1.1 / 0.5 s | 3 / 2.5 s |
| Mavericks, ledge | 5 / 11% | 7 / 17% | 2.0 / 0.6 s | 5.5 / 1.75 s |
| Nazaré, First Peak | 6 / 11% | 8 / 17% | 2.8 / 0.7 s | 6.75 / 1.75 s |
| Small, all breaks | 2-4 / 7-10% | 3-6 / 9-13% | 3.2-4.2 / 0.9-1.4 s | 6.5-10 / 3.25-5.5 s |

`longest` is the worst of some 150 tracings. The longest one of a typical wave, the median over 20, was about 1 s for the main kinds before the short waves were made smaller, and was not measured again. Calm spells are left on a few waves, where the edge stalls or a stretch happens to be even: 2 to 3 s at worst, nearly 6 s on Teahupo'o's south swell; small waves, which are meant to be cleaner, hold for about 1 s on average and 3 to 6 s at worst. Water that only caps at Nazaré has almost no lip to change.

## Can it still be ridden?

`src/edge.js` works out, once per wave, a line for a rider who knows what is coming: he passes each place before the lip has fallen 82% of its way there, goes no faster along the wave than 1.8 times the swell, and is never more than 2 clock units ahead of the lip. These limits are chosen, not measured. With them all 60 of 60 waves tried of each kind meant to be ridden can be made, 43 of 60 squared ones at Mavericks, 51 of 60 walls at Nazaré, and no closeouts.

The edge itself is far less regular than before. Its speed along the wave, 10% / half / 90% of the time and top, m/s: Pipeline 13/14/15/17 before, now 3/7/40/86; Teahupo'o square 16/18/20/24, now 4/9/49/99; Mavericks 11/13/22/35, now 3/6/30/130; Nazaré 14/16/20/25, now 4/6/31/174. The top is a section letting go at once: nobody rides at that speed, he has to be past it.

The follow cameras go along with the surges averaged over about 3 s. The Inside camera takes the rider's line, but may race at 2.2 swell speeds, and averages its place over 1 s. It is under the lip for 88 to 94% of the ride.

## Water

Neighbouring slices are now at quite different moments, and water that slides along the wave from one to the next must still follow the surface. Two changes in `src/field.js`:

- The speed along the wave comes from the slope of the reef line over 1.2 `L`. Water has no time to run round lumps shorter than the wave is tall.
- What is then missing across the surface is added there, and shrinks to nothing at the bed. The surface now moves with the water, in three dimensions, to 1.2% (Teahupo'o), 1.9% (Nazaré), 2.2% (Mavericks) and 2.5% (Pipeline) of the upward speed before landing. Before all this it was 2.8 to 6.4%.

Present errors: along an uneven edge the inside of the wave does not keep its volume. With all three directions counted, 31% (Pipeline) to 48% (Nazaré) of the velocity gradient is unaccounted for, and over 200% at Mavericks, where the peak is sharpest. It was 10 to 25%, and 78% at Mavericks. The spray on the GPU does not have the second change.

## On the GPU

Every slice blends the sections its own way, so a finished copy per wave no longer works. One texture now holds the numbers of both sections side by side, 16 bit, four layers: 1.3 MB instead of 14.1, uploaded when the break changes and not for every new wave. A vertex of the water reads 26 texels instead of 22 and computes some 50 more sines. What that costs on a phone has not been measured.

The two sections may not be blended beyond either end: the lip would land beside its own splash (`tests/broken.test.mjs`).
