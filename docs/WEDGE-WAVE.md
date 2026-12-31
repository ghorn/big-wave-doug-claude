# The Wedge: how the reflected wave enters our wave

What is built, what it was read from, and what is left out. The runs it rests on: docs/WEDGE.md. **[C]** read off those runs, mostly the one with swell toward 10 degrees, 1.5 m, 16 s. **[G]** chosen.

All of it is a pure function of place and time, the same on CPU and GPU, without new texture reads. The other places do not use it.

## What the runs show, in the wave's own axes [C]

- The crest is nearly straight. A tall corner runs left along it as it comes in: 1.36 m left for every metre in. So the corner is the breaking point of a left that peels at 36 degrees.
- Heights: corner 4.5 to 5 m. Between corner and jetty 3 to 3.6 m, 0.72 of it. Ahead of the corner 1.7 to 1.9 m, 0.4 of it; it grows to full height within some 30 m along the crest.
- At the corner a side wave leaves the crest, about 65 m left of our peak, and runs straight along the beach at 6.9 m/s, 1.8 m high at first and 1.0 m at the end. It lives from some 45 m outside the peak's line to the sand, and meets the next crest about 170 m left of the peak.
- In the channel behind the jetty the swell is 1.2 to 1.7 m high and does not break.

## What is built

| Part | How | Numbers |
|---|---|---|
| Tall corner | `ledge`, as at Mavericks: the height of the crest follows its break clock, so it is full where and when the wave breaks | 0.38 ahead of it [C]; from 3.8 to 0.3 clock units before breaking [G, fitted to the 30 m] |
| Lip | its own two sections from the 2D tank, below | crest 4.5 m on the usual day, 3.7 to 5.2 from wave to wave [computed] |
| Peel | `angle`, and the kinds in src/kinds.js | 36 degrees [C]; from wave to wave 33 to 41 [G] |
| Lower toward the jetty | `wedge`, on the jetty's side of the peak only | 0.27 lower [C], over 25 m [G] |
| Side wave | `arm`, src/arm.js: one ridge for every wave, added where the chop is added, so boards, bodies and the camera meet it | 6.9 m/s [C]; from 31 m left of the peak, the same place on the beach as before the peak was moved; 0.12 of the wave's scale, the runs' mean share of the corner [C]; half its foot 16 m, fading from 80 to 135 m [G] |
| Jetty | `jetty`: the wave ends at the stones | line from the survey; 0.3 of the height passes into the channel while the wave is unbroken [C] |

- **Nazaré's look has a flag of its own**, `feathers`. Before, any place with a `wedge` got Nazaré's feathering crest and its endless skin of foam; here that foam lay in the harbour.
- **The side wave belongs to no strip of water.** It is worked out from place and time alone, up to four at once, so there is no joint where it could step. It does not ride on the lip while that is in the air.
- **Cost.** One comparison with a number per vertex for the other places, for `arm` and for `jetty` each. Here, for the side wave, a few dozen multiplications per vertex and per question. Counted from the code; not timed on a phone.

## The lip

Two runs of the tank (tools/bem.mjs; settings in tools/sections.mjs), 17 and 20 s of computing each, lose less than 0.5% of their energy. To make them again: `node tools/solve.mjs --only wedge-a,wedge-b`, then `node tools/bake.mjs --own wedge`. Files of its own, 0.31 MB, fetched only here.

| | wedge-a, everyday | wedge-b, heavier |
|---|---|---|
| Slope | 0.038, from 8 to 1.6 m of water | 0.077, the sand from 5 m in [both from the survey, made straight] |
| Crest, trough where the face stands upright | 4.7 m, -0.6 m in 4.6 m of water | 3.3 m, -0.6 m in 2.5 m of water |
| Throw of the lip, width of the tube | 0.86 and 0.73 of the height | 1.25 and 1.08 |
| Water ahead of it, at the scale of the app | 0.6 m low, running out at 1.1 m/s | 0.8 m low, 1.2 m/s |

- **The backwash** [C]: just ahead of the tall corner our shallow-water run has the water 0.5 to 0.9 m low and running seaward at 0.9 to 1.7 m/s, from 40 m outside the peak's line to the sand. In the last 10 m, after a big wave, it runs at 3 to 5 m/s; that is left out. First tries with a longer, stronger dip reached the next wave and were thrown away.
- A run over the surveyed bottom, not straightened, gives the same crest (4.73 against 4.74 m) and a tube 3% narrower and 13% smaller in area.
- With 260 points instead of 184 the crest at the moment it stands upright is the same to 0.002 of the depth, the throw 3 to 7% shorter. (These two checks were made with a slightly longer dip than the one used.)
- **Where it breaks.** The peak was moved 25 m in and 34 m left, along the line the corner takes in the runs, because in the tank the face stands upright in water of 0.49 (a) and 0.36 (b) of the wave's scale, and at the old place it would have been 0.57. Now 0.47 on the usual day. Bigger waves break further out by the slope of the bottom, 70 m for a wave twice as large [from the survey]; 0.55 at 60% and 0.41 at 140%.
- `back` is 0.2 instead of 0.45, so that the crest between corner and jetty keeps 0.7 to 0.8 of the corner's height, as in the runs (0.72).

## What it does not do

- The crossing does not CAUSE the peak. The corner follows the break clock and the side wave starts at the corner; both were read off the same runs, so they fit, but making one bigger does not change the other.
- The side wave adds to the next wave's height where they meet. It does not make that wave break earlier, and neither pushes the other aside.
- The swell in the channel ends where the wave would break. In truth it runs on into the harbour, unbroken: our sections have no such wave.
- A second arm on the jetty's side, 1.2 to 1.4 m high and 3 to 4.5 s behind the crest [C], is left out.
- The lip is solved in two dimensions, on straight slopes, for a single wave: the tank knows nothing of the crossing, of the wave before, or of a dry beach. The backwash is therefore put in as a dip with water running out in it, set to what the shallow-water run shows; it does not come out of the tank by itself.
- After the lip lands nothing is solved, as everywhere: how the tube closes and how the white water rolls is drawn (`PROFILE` and `SPLASH` in tools/). For this place those numbers are chosen.
- Height changes quickly along the crest here, and the water under it is worked out slice by slice. So the surface and the water below it agree less well than elsewhere: 8% of the upward speed, where Pipeline has 2.4 (its test allows 8, Mavericks' 12).
- One direction, height and period were read. For other swell the numbers stay the same, though the runs with 0 and 20 degrees put the peak elsewhere.
- Nothing here was compared with a photograph.

## Air out of the tube

`leak: 0.02` in src/breaks.js, a judgement, not a measurement: how often the Wedge spits was not found in any source. It is the open share of the fallen lip, through which air gets out without a blast (docs/SPIT.md); the value is that of Jaws and Waimea. Before, the Wedge had none of its own and got 0.008, that of a whole curtain, though its lip is thick with sand and air: 3.9 blasts a wave, 3.0 of them strong, up to 36 m/s, against 42 at Pipeline. Now 3.3, of which 1.6 are strong, up to 21 m/s (16 waves).

The rider feels the same air. 96 towed rides at 100% (semi-gun and funboard, 16 waves each on Expert without a thumb, on Ride without and with a third of the thumb), before and after: the means differ by at most 0.02 s, 25 rides are the same to the last bit, 90 end within half a metre of where they did, the farthest 5.7 m away.
