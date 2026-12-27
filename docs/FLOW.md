# Water velocity

Ask the field for the water at any point. Metres, seconds, `+x` shoreward, `+y` up, `+z` right facing shore.

```js
import { CONTACT, FLOW } from './src/field.js';
const o = {};                                   // reuse it
engine.field.water(x, y, z, t, o);              // o.air, o.u o.v o.w, o.turbulence, o.depth, o.bed
const s = engine.field.contact(x, y, z, t).surface;   // surface: s.u s.v s.w s.turbulence, with s.y and the normal as before
engine.field.contactMany(points, t, out, n, 0.5, flow);   // flow: FLOW.stride numbers per point: FLOW.w, FLOW.turbulence
```

- `air`: true above the water and inside the barrel. Velocities are then 0 and `depth` is minus the height over the water below.
- `depth`: metres straight up to the surface above the point (inside the lip, to the top of the lip). `bed`: height of the sea floor used by the flow. It belongs to one wave and jumps by up to 0.9 `L` at the joint between two waves, where the water is still. Do not stand anything on it.
- `turbulence`: rms speed of the random motion, m/s. Shake a board with it. 0 on unbroken water.
- For a board, use velocity relative to the water: `board - (u, v, w)`. For a foil, call `water()` at the foil, not at the surface.
- Cost on a busy desktop core: `contact()` about 5 us (1.13 to 1.22 times what it was). `water()` for the first point of a slice (one `z` and `t`) about 40 us before the lip lands and 80 us after, then 4 to 8 us for more points in it. Ask for points that share `z` one after another. Not measured on a phone.
- The first use of a break takes about 0.1 s to prepare its two sections (desktop). Do it in a loading screen.

## How it is made

A moving surface does not say how the water moves along it. Three more facts do: water does not lose volume, does not cross the bed, and was not spinning before the wave broke. Together with the motion of the surface they leave exactly one flow.
`tools/flow.mjs` solves for it (boundary elements) in every baked row, on whatever shapes `tools/bake.mjs` made; before the landing they give nearly the tank's velocity (how nearly is below). The surface velocity goes to the atlas, the velocity at the bed and the whitewater to `data/flow.bin.gz` (0.11 MB, not used by the GPU). `src/flow.js` gets the inside from the outline with a formula that keeps volume exactly, so no grid is stored.

**Along the wave (w).** From the same potential: how the slice changes with `z`, times how fast the potential changes. In effect water moves nearly at right angles to the crest line. Where that line slants by `s` metres of `x` per metre of `z`, the slice is a stretched cross-section, so `u` and `w` both carry a factor 1 / (1 + s^2) (`WaveField.slant`). Without it the water ran through the surface, and at the end of the reef `w` reached 2.3 sqrt(gL). Neighbouring slices do not push on each other.

**The broken shape.** From the moment the lip lands the section is drawn, not solved (`tools/broken.mjs`). The ragged edge of the lip ends over the first 0.6 units after the landing, so that the foot of the whitewater sits on the water. A solve that went on past the landing blew up about 0.6 time units later, so it is not used. The drawing starts at the landing's own place and speed and follows smooth paths: the roof comes down and the tube is shut after 1.5 to 1.9 units, a splash rises about 0.4 of the crest's height where the lip landed, and a roller forms and runs. At Nazaré the broken water runs down the face as it grows. The height behind the crest is corrected so that the volume stays the same. Water on this surface is carried along it by gravity, pulled towards the roller's speed and mixed a little with its neighbours.

**Waves that are held back.** A capped wave leans back, and a shoulder or a surge stops on its way through the section. The stored velocities belong to a section that runs on, so `src/pace.js` measures how the drawn slice really moves and adds the missing part, at right angles to the surface. Measured from `contact()` alone, with `w` and the slope along the reef, what is left across the surface is 2.5% rms on a capped wave (it was 18%) and 9 to 16% on the shoulders at the end of the reef (19 to 39%). Along the surface, inside and at the bed this is approximate. The GPU does not have it; it uses these velocities only for spray.

**After landing, inside.** Below: the flow of a shape rolling on at the bore's speed, with circulation round the trapped tube. On top: a layer 0.35 crest heights thick, up to 1.1 times bore speed, fading downwards. Turbulence is 0.15 sqrt(g depth) at its peak and fades over half a crest height.

## How right is it

Checked by `tests/flow.test.mjs` on every break. The first three rows are for one slice.

| | before landing | after landing |
|---|---|---|
| Surface moves with the water (error across the surface) | 0.2 to 3.4% | 2 to 3% at the tested times; 4 to 5% over all of the first 3 units |
| Volume lost in a slice, share of the velocity gradient | under 0.01% | under 0.1% below the roller; not kept inside it |
| Flow through the bed, share of the speed there | 0.9 to 2.6% | on the earlier broken shapes 4 to 30% at the peak and twice that at the worst instant; not measured on these |
| Flow through an upright cut against the change of volume beyond it, one section | within 2% of the largest flow | the drawn volume stays within 1% after landing; the flow through a cut is not tested |
| Surface moves with the water, `w` included, along the reef | 2 to 7% | not tested |
| Jump over 1 mm or 0.1 ms, joints and landing included | under 0.3% of sqrt(gL) | the same |
| `water()` just under the surface against `contact()`, 95% of points | 1% of sqrt(gL) | 4% |

Small waves match linear theory to 0.9%.

**Against the tank.** The tank also carries marks along with the surface water, and nothing in the bake touches them, so they are an independent record. Followed from the shapes alone, they move at the stored velocity to 0.5 to 3.8% while the wave rises and 1.2 to 1.7% while the lip flies, on all breaks but Nazaré. There it is 9 to 10% rising and 5% throwing: the trough reaches past the shoreward end of the drawn piece, where the bake levels it, and the stored flow, which fits the drawn shape, runs up to 0.09 sqrt(gL), about 1.5 m/s, faster to sea in the trough than the tank's. At the crest the two differ by 0.01 to 0.03. In the first moments of every section, more than 3 units before the face goes vertical, the same happens by up to 0.12. The marks' second difference in time gives the gravity law without using any stored velocity: 0.03 to 0.09 g rising and 0.07 to 0.09 g throwing, which is about what this method can resolve. Nazaré's throw gives 0.15 to 0.19 g: its tube is only a few marks wide.

**Gravity law.** Under air, water on the surface feels only gravity along it. Error (rms, in g) at the peak, rising / throwing, now and when the shapes were bent by hand:

| | Teahupo'o | Pipeline | Mavericks | Nazaré |
|---|---|---|---|---|
| Computed shapes | 0.05 / 0.05 | 0.02 / 0.03 | 0.04 / 0.03 | 0.03 / 0.06 |
| Bent by hand | 1.3 / 1.6 | 0.005 / 0.03 | 0.47 / 0.78 | 0.24 / 2.0 |

After landing the shape is drawn, so the law holds only roughly. Over the first 3 units the error along the surface is 1.3 to 2.2 g rms, and 95% of points have a whole acceleration under 4 g (Nazaré) to 7.5 g (Mavericks); it was up to 41 g. Two places are worse: the corner where the lip meets the water, up to about 10 g and more for single points, and the shut tube, which is a seam inside the water that nothing can touch and which the test leaves out.

## Shapes

No shape is bent by hand before the lip lands. The bed and the incoming wave are chosen until the tank run itself has the character of the break (`tools/sections.mjs`). The trough comes from a dip in the still water that travels in ahead of the crest and behind it (`low`), as in real swell: the reef then finds less water in front of the wave, and the back comes down to sea level.
Height H is crest to trough as the face goes vertical. Everyday / heavier section. Targets were read off photographs by eye, so they are assumed.

| | Teahupo'o | Pipeline | Mavericks | Nazaré |
|---|---|---|---|---|
| Trough below sea level, share of H | 0.31 / 0.34 (0.30 to 0.40) | 0.21 / 0.21 (0.20) | 0.27 / 0.27 (0.24) | **0.18 / 0.18** (0.25) |
| Throw of the lip, H | 0.83 / 0.81 (0.7 to 1) | 0.70 / 0.80 | 0.63 / 0.69 (0.4 to 0.65) | 0.25 / 0.26 (0.1 to 0.25) |
| Tube, length : width | 1.4 / 1.3 (squarish) | 2.0 / 1.7 (1.8) | 2.1 / 1.9 | 3.7 / 3.6 |
| Tube height, H | 0.71 / 0.67 | 0.74 / 0.72 (0.70 to 0.78) | 0.72 / 0.70 | 0.23 / 0.24 |
| Where the lip lands, share of the way down | 0.89 / 0.88 | 0.96 / 0.98 | 0.97 / 0.98 | **0.27 / 0.28** (0.4 to 0.6) |
| Back, crest to sea level, H | 3.4 / 3.2 | 4.3 / 3.6 | 3.3 / 3.3 (2.9 to 4.2) | 3.5 / 3.5 |

Bold figures miss their target. At Nazaré the targets pull against each other: in the solves tried, a lip that lands 0.4 of the way down throws about 0.33 H or more. What a surfer sees first is whether it is a barrel or an avalanche, so the short throw was kept: the lip now lands 0.27 / 0.28 of the way down and the trough is shallower than wanted. The rest of the way down is drawn as broken water. The solved lip is thin at Mavericks too: about 0.09, 0.06 and 0.05 H thick at a quarter, half and three quarters of its length, where photographs show a thick slab. Beds that gave 0.27 to 0.30 H at a quarter also gave a bump on the wall of the tube, and were still 0.05 to 0.06 H at half. No clean solve was thicker, and none is bent to be.
At Teahupo'o the hollow follows the break along the reef and is a sixth as deep where the reef ends.

## Limits

- Assumed, not measured: turbulence strength, layer thickness, how the tube's circulation dies. No recording of a real wave was compared.
- Chop, ripples, shelves and boils are in the height and in `u v w`, fading with depth at one average rate for each kind: [Bumps](ROUGH.md). There is no current and no wind drift.
- The flow's bed grows with the wave (`L`, and `wedge` at Nazaré). A sea floor with real depths needs its own reconciliation with `bed`.
- For about one time unit, sqrt(L/g), after landing, at the foot of the lip where two streams meet, `water()` and `contact()` differ by more than 0.3 sqrt(gL) at 1 to 3% of surface points, up to 2.3.
- Heights are shrunk by `amp` (1 at the peak, 0.6 or less at the end of the reef and down the line at Nazaré) and speeds along `x` are not, so the water spins a little there.
- At the joint between waves the height is faded out, which loses water: at Nazaré, with 17 s between waves, about 0.1 sqrt(gL) L of flow. Big waves less than about 11 s apart are cut well inside the trough. The surface still moves with the water there (1 to 3%), but within 0.3 L of the joint `water()` and `contact()` differ by up to 0.2 sqrt(gL).
- `tools/flow.mjs` prints WATER VELOCITY IS WRONG when a drawn shape touches the bed or crosses itself so far that no sensible flow exists. Do not ship such a bake.
- Lost volume in three dimensions (from `w`), along the reef before landing, measured on the earlier hand-bent shapes and not since: about 10% of the velocity gradient on Pipeline, 10 to 35% on Teahupo'o, 30% on Mavericks, 50 to 65% on Nazaré, where the peak and the crest line change fast along `z`. At the end of the reef, where the wave dies, it is as large as the gradient.

## Sources

Read: Martins et al. 2018, JGR Oceans (bores run about 1.14 times linear speed; roller area 0.9 H^2, with a tenfold spread between formulas). Aagaard et al. 2021, J. Mar. Sci. Eng. 9, 1300 (review; sqrt(k / gh) 0.02 to 0.06 in the field, larger in regular laboratory waves; plungers mix deeper).
Seen only as search summaries: video imaging of laboratory rollers (roller 1.1 times the wave's speed); Chang and Liu, spilling onset 1.1 times; Lin and Liu 1998 about 0.8; a 2026 irregular-wave study about 0.93. So 1.1 is at the high end.
