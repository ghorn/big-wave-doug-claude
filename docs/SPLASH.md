# The splash

The white water where the lip lands is drawn by a crowd of lit heads, `src/crowd.js`, in front of the solved sheet. It is drawing only: `contact()` and `water()` do not know it, and what touches a rider is still the field.

- **Cells and heads.** The wave is cut into 96 cells along z. Each holds 36 / 22 / 14 heads (high / medium / low), times the break's own factor. Setting `crowd: [size, count, torn]` in `src/breaks.js`; `crowd: 0` turns it off.
- **Time.** Each head starts anew every 0.8 to 1.05 units of the wave's clock, the first with the landing. All is a pure function of time.
- **Two kinds.** Up to 30 % are jets, for the first 1.7 units: thrown from the landing line, with the speed of the water there added, and drawn out along their path. The others sit on the present surface, lumps included (`src/billows.js`), and hop.
- **Edge and light.** Each head is worn away from its edge inwards by the foam texture. Its light comes from its own round form, its height in the crowd and a slow pattern that makes hollows. The light of the sky is read off the sky as it is drawn (`uEnv`), so it follows the hour: warm at sunset, worn to grey by day. Under a heavy lip (Mavericks) light and dark differ less from head to head, so that the crowd reads as one wall.
- **Torn** (0 to 1, only Pipeline: 0.8). The heads melt into one torn white wall: light by the place in the whole wall instead of by the form of each head, edges that fray from the start, finer grain, more thrown water and for longer. Against the look of a row of clouds. At Nazaré it was tried and not kept: the wall loses its form.
- **Fringe** (`spikes: 2` in `src/breaks.js`, so far only Jaws). The heads end hard against the sky and looked like cotton. There the drops of the landing (`SPRAY_VS`, kind .5) are a fringe of fine spray: they go up in the same bursts as the heads, a little faster, and are not drawn before they come out of the mass. Sizes and speeds by eye. No more particles than before; 3 to 5.5 % more texture reads a picture (medium, 874 x 402, t 57.5 to 61).
- **Two passes.** First the solid middles, opaque, from the eye outwards, writing depth. Then the soft rims, blended, from the far ends inwards. What is hidden behind a solid middle is neither worked out nor blended.
- **Order among the spray.** After the veil, or the mist behind a head would draw a line round it; before the spit.
- **The sheet behind** is a little darker, as a hollow, and has less grain while it is young.
- **Switch.** "Bursting white water" (`burst` in `src/graphics.js`).

Radii are 0.022 to 0.070 L for jets and 0.045 (Nazaré 0.070) to 0.150 L for the others, times the break's own size. All of these numbers are **chosen by eye**; none is measured.

## Cost

Medium, 960 x 540, in screens of pixels that pass the depth test: [blended rims, solid middles]. `node tests/browser/splash.mjs` counts them again.

| | crowd: rims, middles | all spray together, blended |
|---|---|---|
| Nazaré, channel, t 57 | 0.15, 0.17 | 0.66 |
| Nazaré, channel, t 59 | 0.23, 0.13 | 0.72 (crest plume 0.39) |
| Nazaré, follow, t 60 | 0.13, 0.07 | 0.43 |
| Pipeline, channel, t 48 | 0.07, 0.07 | 0.35 |
| Mavericks, channel, t 61 | 0.10, 0.10 | 0.29 |
| Teahupo'o, channel, t 35 | 0.10, 0.11 | 0.23 |

The last column counts pixels stronger than 0.004 with a separate script. No time on a phone has been measured.
