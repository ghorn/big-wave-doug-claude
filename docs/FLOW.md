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
`tools/flow.mjs` solves for it (boundary elements) in every baked row, on whatever shapes `tools/bake.mjs` made; before the landing they give nearly the tank's velocity (how nearly is below). The surface velocity goes to the atlas, the velocity at the bed and the whitewater to `data/flow.bin.gz` (0.10 MB, not used by the GPU). `src/flow.js` gets the inside from the outline with a formula that keeps volume exactly, so no grid is stored.

**Along the wave (w).** From the same potential: how the slice changes with `z`, times how fast the potential changes. In effect water moves nearly at right angles to the crest line. Where that line slants by `s` metres of `x` per metre of `z`, the slice is a stretched cross-section, so `u` and `w` both carry a factor 1 / (1 + s^2) (`WaveField.slant`). Without it the water ran through the surface, and at the end of the reef `w` reached 2.3 sqrt(gL). Neighbouring slices do not push on each other.

**After landing.** Below: the flow of a shape rolling on at the bore's speed, with circulation round the trapped tube. On top: a layer 0.35 crest heights thick, up to 1.1 times bore speed, fading downwards. Turbulence is 0.15 sqrt(g depth) at its peak and fades over half a crest height.

## How right is it

Checked by `tests/flow.test.mjs` on every break. The first three rows are for one slice.

| | before landing | after landing |
|---|---|---|
| Surface moves with the water (error across the surface) | 0.3 to 2.2% | 2 to 4% at the tested times; up to 10% at Nazaré 0.6 to 1 time unit in |
| Volume lost in a slice, share of the velocity gradient | under 0.01% | under 0.1% below the roller; not kept inside it |
| Flow through the bed, share of the speed there | 0.9 to 2.6% | at the peak 4% Nazaré, 18% Teahupo'o, 21% Mavericks, 30% Pipeline; twice that at the worst instant |
| Flow through an upright cut against the change of volume beyond it, one section | within 2% of the largest flow | not tested. The drawn wave holds its water for 4 time units after landing, then lets go of it |
| Surface moves with the water, `w` included, along the reef | 2 to 7% | not tested |
| Jump over 1 mm or 0.1 ms, joints and landing included | under 0.3% of sqrt(gL) | the same |
| `water()` just under the surface against `contact()`, 95% of points | 1% of sqrt(gL) | 4% |

Small waves match linear theory to 0.9%.

**Against the tank.** The tank also carries marks along with the surface water, and nothing in the bake touches them, so they are an independent record. Followed from the shapes alone, they move at the stored velocity to 0.5 to 2.4% while the wave rises and 1.2 to 1.6% while the lip flies, on all breaks but Nazaré. There it is 11 and 14% rising and 5% throwing: the trough reaches past the shoreward end of the drawn piece, where the bake levels it, and the stored flow, which fits the drawn shape, runs up to 0.09 sqrt(gL), about 1.5 m/s, faster to sea in the trough than the tank's. At the crest the two differ by 0.01 to 0.03. Teahupo'o had the same fault, 5.9 and 8.3% rising. Its drawn piece now reaches to 6.2 L ahead of the crest instead of 5.0, past most of the trough, and it is 1.1 and 1.6%; the tank run is the same, so are crest, lip and break. Mavericks still has it, 5.1 and 3.9%. In the first moments of every section, more than 3 units before the face goes vertical, the same happens by up to 0.12. The marks' second difference in time gives the gravity law without using any stored velocity: 0.04 to 0.08 g rising, 0.06 to 0.11 g throwing, which is about what this method can resolve.

**Gravity law.** Under air, water on the surface feels only gravity along it. Error (rms, in g) at the peak, rising / throwing, now and when the shapes were bent by hand:

| | Teahupo'o | Pipeline | Mavericks | Nazaré |
|---|---|---|---|---|
| Computed shapes | 0.02 / 0.04 | 0.02 / 0.04 | 0.01 / 0.06 | 0.03 / 0.04 |
| Bent by hand | 1.3 / 1.6 | 0.005 / 0.03 | 0.47 / 0.78 | 0.24 / 2.0 |

After landing nothing claims to obey it. The drawn tube closes in the thin water left on the reef, and there the error is large: 2 to 8 g a third of a time unit after landing, 5 to 41 g at twice that, under 1 g after 3 units. That is worse than before for Teahupo'o and Pipeline (18 and 10 g at the same moment).

## Shapes

No shape is bent by hand before the lip lands. The bed and the incoming wave are chosen until the tank run itself has the character of the break (`tools/sections.mjs`). The trough comes from a dip in the still water that travels in ahead of the crest and behind it (`low`), as in real swell: the reef then finds less water in front of the wave, and the back comes down to sea level.
Height H is crest to trough as the face goes vertical. Everyday / heavier section. Targets were read off photographs by eye, so they are assumed.

| | Teahupo'o | Pipeline | Mavericks | Nazaré |
|---|---|---|---|---|
| Trough below sea level, share of H | 0.31 / 0.34 (0.30 to 0.40) | 0.21 / 0.20 (0.20) | 0.22 / 0.25 (0.24) | 0.21 / 0.25 (0.25) |
| Throw of the lip, H | 0.83 / 0.81 (0.7 to 1) | 0.70 / 0.84 | 0.63 / **0.73** (0.4 to 0.65) | **0.35 / 0.40** (0.1 to 0.25) |
| Tube, length : width | 1.4 / 1.2 (squarish) | 2.0 / **2.5** (1.8) | 1.6 / 1.2 | 3.5 / 2.9 |
| Tube height, H | 0.71 / 0.67 | 0.74 / 0.76 (0.70 to 0.78) | 0.71 / 0.67 | 0.32 / 0.38 |
| Where the lip lands, share of the way down | 0.89 / 0.88 | 0.96 / 0.98 | 0.97 / 0.98 | 0.38 / 0.48 (0.4 to 0.6) |
| Back, crest to sea level, H | 3.4 / 3.2 | 4.3 / 3.8 | **4.5 / 4.3** (2.9 to 4.2) | 3.7 / 3.5 |

Bold figures miss their target. At Nazaré two targets pull against each other: in the solves tried with that trough, a lip that throws 0.2 H lands only 0.2 of the way down, and one that lands 0.4 down throws about 0.33 H or more. The landing place was kept. Bending them there by hand would cost gravity's law, so they stay. The solved lip is thin, 0.03 to 0.14 H, also at Mavericks, where photographs show a thick slab. The earlier bake thickened it; that cost up to 0.12 g and is gone.
At Teahupo'o the hollow follows the break along the reef and is a sixth as deep where the reef ends.

## Limits

- Assumed, not measured: turbulence strength, layer thickness, how the tube's circulation dies. No recording of a real wave was compared.
- Chop, ripples, shelves and boils are in the height and in `u v w`, fading with depth at one average rate for each kind: [Bumps](ROUGH.md). There is no current and no wind drift.
- A wave that stands up over a ledge (Mavericks, the Wedge) or sinks as whitewater gains or loses water in every slice. That water comes from the sides, or goes there: its motion is whole at the surface and fades evenly to nothing at the bed. How it moves along the wave is left out.
- The flow's bed grows with the wave (`L`, and `wedge` at Nazaré). A sea floor with real depths needs its own reconciliation with `bed`.
- For about one time unit, sqrt(L/g), after landing, at the foot of the lip where two streams meet, `water()` and `contact()` differ by more than 0.3 sqrt(gL) at 1 to 3% of surface points, up to 2.3.
- The closing tube is drawn, and moves its surface at up to 2.8 sqrt(gL) for an instant (Nazaré). `contact()` reports that.
- Heights are shrunk by `amp` (1 at the peak, 0.6 or less at the end of the reef and down the line at Nazaré) and speeds along `x` are not, so the water spins a little there.
- At the joint between waves the height is faded out, which loses water: at Nazaré, with 17 s between waves, about 0.1 sqrt(gL) L of flow. Big waves less than about 11 s apart are cut well inside the trough. The surface still moves with the water there (1 to 3%), but within 0.3 L of the joint `water()` and `contact()` differ by up to 0.2 sqrt(gL).
- `tools/flow.mjs` prints WATER VELOCITY IS WRONG when a drawn shape touches the bed or crosses itself so far that no sensible flow exists. Do not ship such a bake.
- Lost volume in three dimensions (from `w`), along the reef before landing, measured on the earlier hand-bent shapes and not since: about 10% of the velocity gradient on Pipeline, 10 to 35% on Teahupo'o, 30% on Mavericks, 50 to 65% on Nazaré, where the peak and the crest line change fast along `z`. At the end of the reef, where the wave dies, it is as large as the gradient.

## Sources

Read: Martins et al. 2018, JGR Oceans (bores run about 1.14 times linear speed; roller area 0.9 H^2, with a tenfold spread between formulas). Aagaard et al. 2021, J. Mar. Sci. Eng. 9, 1300 (review; sqrt(k / gh) 0.02 to 0.06 in the field, larger in regular laboratory waves; plungers mix deeper).
Seen only as search summaries: video imaging of laboratory rollers (roller 1.1 times the wave's speed); Chang and Liu, spilling onset 1.1 times; Lin and Liu 1998 about 0.8; a 2026 irregular-wave study about 0.93. So 1.1 is at the high end.
