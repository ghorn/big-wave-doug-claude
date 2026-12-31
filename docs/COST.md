# What the grades leave out

High keeps everything. Medium and low leave out light on the water, never shape: the vertices, `contact()`, `water()` and what a board feels are the same in all three. `LEAN` in `WATER_FS` (0, 1, 2) and `aniso` in `QUALITY` (src/engine.js) are the only switches. The shader is built apart for each grade, so what is left out costs nothing.

| | high | medium | low |
|---|---|---|---|
| places a tile is read at along a slanting view (`aniso`) | 8 | 4 | 4 |
| the smaller of two scales: fine ripples, foam, whitewater, old foam on the face | without repeats | one read | one read |
| whitewater from three sides | where a side has over 8% | over 20% | over 20% |
| the larger one, and streaks in the foam | without repeats | one read, its rows bent | one read, its rows bent |
| the light of the relief, fine ripples and foam between two copies | mixed all the way | mixed over a fifth of it | the same, relief only |
| ripples and foam on squeezed water | in fresh copies | in fresh copies | drawn out with the water |

The light of the relief stays in low: without its second layer the short steep chop at Nazaré goes flat.

Texture reads for one pixel of water, follow camera, five moments of a wave, mean of four breaks: 12.7 before the relief, gusts and curtain came (776ab80), 21.8 on high, 18.6 on medium, 17.7 on low; that was before the larger scale came in bent rows, which leaves only the ripples a board feels without repeats on medium and low. Each read counts up to `aniso` times on a slanting face. Measured with a count in the shader, so it holds for any graphics chip; what a read costs on one does not follow from it.

## What is dear on Apple's chips

Read, not measured here: a software renderer says little about these.

1. Sines. A 32-bit sine takes about 14 cycles where a multiply-add takes 1; exp2 and log2 take 4, a square root 8 ([metal-benchmarks](https://github.com/philipturner/metal-benchmarks), measured by a third party on A14 and M1; Apple gives no figures). Each bent read had four, each mix of copies two. Medium and low use a polynomial that is right to a thousandth (`sway`, `waves4`, `lightCopies`).
2. Whole-number arithmetic. A 32-bit multiplication takes 4 cycles (same source), and Apple says that "float is cheaper than integer" ([WWDC16, 606](https://developer.apple.com/videos/play/wwdc2016/606/)). `hexAt` and `relAt` had three multiplications and two remainders each; the remainders are gone, with the same result.
3. Hidden water. Apple's chips shade only the nearest opaque surface, but not in the same way where a shader discards ([WWDC20, 10632](https://developer.apple.com/videos/play/wwdc2020/10632/)) or writes its own sample mask (a comment in ANGLE's TranslatorMSL.cpp). ANGLE, through which Safari draws WebGL, writes such a mask in every shader that uses dFdx or dFdy if the chip lacks barycentric coordinates (`writeHelperSampleMask` in its DisplayMtl.mm and TranslatorMSL.cpp). On such a chip the water probably pays for every sheet behind the one that is seen, although it has no discard. Drawing depth first is the cure.

No gain: `mediump`. ANGLE's translator for Metal writes `float` for every precision (`getBasicString` in Types.cpp). Not known: what a read with given gradients costs, or anisotropic filtering; nobody publishes it, so it takes a phone to tell.
