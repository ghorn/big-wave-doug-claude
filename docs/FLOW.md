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
`tools/flow.mjs` solves for it (boundary elements) in every baked row, on whatever shapes `tools/bake.mjs` made. The surface velocity goes to the atlas, the velocity at the bed and the whitewater to `data/flow.bin.gz` (0.10 MB, not used by the GPU). `src/flow.js` gets the inside from the outline with a formula that keeps volume exactly, so no grid is stored.

**Along the wave (w).** From the same potential: how the slice changes with `z`, times how fast the potential changes. In effect water moves nearly at right angles to the crest line. Where that line slants by `s` metres of `x` per metre of `z`, the slice is a stretched cross-section, so `u` and `w` both carry a factor 1 / (1 + s^2) (`WaveField.slant`). Without it the water ran through the surface, and at the end of the reef `w` reached 2.3 sqrt(gL). Neighbouring slices do not push on each other.

**After landing.** Below: the flow of a shape rolling on at the bore's speed, with circulation round the trapped tube. On top: a layer 0.35 crest heights thick, up to 1.1 times bore speed, fading downwards. Turbulence is 0.15 sqrt(g depth) at its peak and fades over half a crest height.

## How right is it

Checked by `tests/flow.test.mjs` on every break. The first three rows are for one slice.

| | before landing | after landing |
|---|---|---|
| Surface moves with the water (error across the surface) | 1 to 3%; Teahupo'o rising 19% | 4 to 8% |
| Volume lost in a slice, share of the velocity gradient | under 0.3% | under 0.1% below the roller; not kept inside it |
| Flow through the bed, share of the speed there | 0.7 to 1.6%; Teahupo'o 5%, 10% while rising | up to 22% |
| Flow through an upright cut against the change of volume beyond it, one section | within 3% of the largest flow | not kept: the drawn wave gains 3 to 22% in the half second or so after landing |
| Surface moves with the water, `w` included, along the reef | 5 to 6%; Teahupo'o 20% | not tested |
| Jump over 1 mm or 0.1 ms, joints and landing included | under 0.4% of sqrt(gL) | the same |
| `water()` just under the surface against `contact()`, 95% of points | 1% of sqrt(gL); Teahupo'o 5% | 5% |

Small waves match linear theory to 0.9%. On Pipeline, which is computed and not reshaped, the solve returns the tank's own velocity to 0.1 to 1.4%.

**Gravity law.** Under air, water on the surface feels only gravity along it. Error (rms, in g) at the peak, rising / throwing: Pipeline 0.005 / 0.014. Mavericks 0.47 / 0.75. Teahupo'o 1.3 / 1.6. Nazaré 0.24 / 2.1.
Teahupo'o's 19 and 20% come from the baker: column 130 jumps along the face at clock -1.33 in one section and -0.86 in the other, so for a moment the blend pairs trough with face. One section alone is within a few percent.
The last three are reshaped by hand (`PROFILE` in `tools/sections.mjs`), and no velocity can obey this law on a shape that water would not take. The old velocities looked better on this test for Mavericks and Teahupo'o because they did not keep volume (in Teahupo'o's trough the water stood almost still while its depth halved). After landing the error is 2 to 3 g on all, mostly on the closing tube.
Setting by setting, alone, while throwing: Nazaré `fall` 6.9 g, `drop` 0.8, `reach` 0.5; Mavericks `ledge` 0.8, `drop` 0.4, `reach` 0.3; Teahupo'o `dip` 1.6, `reach` 0.2.

**Teahupo'o's trough.** `dip` leaves half the water over the reef, so what is left must run out to sea at 12 to 14 m/s. That is right for the drawn shape and too fast for a real one. Solving the reef again gives a drawn-down trough honestly, with about 2.5 m/s and 0.02 g error:
`slope 0.35, reef 0.22, H 0.42, trough 0.2` and `slope 0.40, reef 0.22, H 0.52, trough 0.2`: trough 0.15 to 0.22 H below sea level (drawn: 0.18 to 0.24), lip thrown 0.76 and 1.01 H (drawn: 1.35 and 1.12). `trough 0.3, troughAt 2.2` throws 1.3 H.
**Nazaré.** `slope 0.02, reef 0.6, H 0.6, runout 6` and `slope 0.02, reef 0.5, H 0.5, runout 4` give a lip thrown 0.45 and 0.50 H (drawn: 0.29 and 0.58), 0.19 g. With the peak's `wedge` off, 0.06 g. `slope 0.01, reef 0.75, H 0.66` throws only 0.20 H. Both are tried, not shipped.

## Limits

- Assumed, not measured: turbulence strength, layer thickness, how the tube's circulation dies. No recording of a real wave was compared.
- Chop, ripples, shelves and boils are in the height and in `u v w`, fading with depth at one average rate for each kind: [Bumps](ROUGH.md). There is no current and no wind drift.
- The flow's bed grows with the wave (`L`, and `wedge` at Nazaré). A sea floor with real depths needs its own reconciliation with `bed`.
- For about one time unit, sqrt(L/g), after landing, at the foot of the lip where two streams meet, `water()` and `contact()` differ by more than 0.3 sqrt(gL) at 1 to 3% of surface points, up to 2.3.
- The closing tube is drawn, and moves its surface at up to 3.2 sqrt(gL) for an instant (Nazaré). `contact()` reports that.
- Heights are stretched by `amp` (1.27 at Nazaré's peak, 0.6 at the end of the reef) and speeds along `x` are not, so the water spins a little there: 30% of the velocity gradient at Nazaré's peak, 0 where `amp` is 1.
- At the joint between waves the height is faded out, which loses water: at Nazaré, with 17 s between waves, about 0.1 sqrt(gL) L of flow.
- `tools/flow.mjs` prints WATER VELOCITY IS WRONG when a drawn shape touches the bed or crosses itself so far that no sensible flow exists. Do not ship such a bake.
- Lost volume in three dimensions (from `w`), along the reef before landing: about 10% of the velocity gradient on Pipeline, 10 to 35% on Teahupo'o, 30% on Mavericks, 50 to 65% on Nazaré, where the peak and the crest line change fast along `z`. At the end of the reef, where the wave dies, it is as large as the gradient.
- Drawn shapes that cross themselves after landing (Mavericks a, Nazaré a and b, Pipeline a) are repaired only inside the solver.

## Sources

Read: Martins et al. 2018, JGR Oceans (bores run about 1.14 times linear speed; roller area 0.9 H^2, with a tenfold spread between formulas). Aagaard et al. 2021, J. Mar. Sci. Eng. 9, 1300 (review; sqrt(k / gh) 0.02 to 0.06 in the field, larger in regular laboratory waves; plungers mix deeper).
Seen only as search summaries: video imaging of laboratory rollers (roller 1.1 times the wave's speed); Chang and Liu, spilling onset 1.1 times; Lin and Liu 1998 about 0.8; a 2026 irregular-wave study about 0.93. So 1.1 is at the high end.
