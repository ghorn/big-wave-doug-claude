# The surf kayak on waves: findings, 31 December 2026

Ridden by a simulated hand on eight waves at each break, 40 s each; the capsizes and the lean on six and five. No person has ridden it for this page. "Before" is release 48, "after" the branch w29-kayak.

## The three biggest gaps

1. **He hardly turns.** Towed over flat water, thumbs full:

   | speed | edge alone, radius | edge and held blade, radius | edge he gets |
   |---|---|---|---|
   | 4 m/s | 91 m | 8 m | 8 to 12 degrees |
   | 6 m/s | 325 m | 20 m | 5 to 13 |
   | 8 m/s | 276 m | 45 m | 4 to 12 |

   The faster, the wider: a bottom turn and the way back up do not exist. A hand that asked for them turned back up the wave once in its first three rides at Steamer Lane, never in the others looked at. Leaning back, as one would to turn on the tail, makes it worse. Surf kayaks have flat bottoms, hard rails and mostly three fins, "similar to surf boards" [Wikipedia, Surf kayaking]; ours has two small fins and an edge that does next to nothing. No measured radius of a surf kayak was found.
2. **Sideways in white water he goes over, into the wave.** After: 84 capsizes on 18 waves, 60 of them there, to the side of the wave, and more than half of all within 3 s of a roll. The thumb does not change that: leaned into the wave, upright or away from it, 60 to 67 capsizes on 15 waves. What is taught: broached, edge into the wave and lean on the blade on the wave's side, and take the lean back as the wave lets go [NSW Sea Kayak Club, Low Brace]; most rides end like that, and most capsizes happen there [Aqua Bound, Ocean Surf; both on sea kayaks].
3. **He balances about the plumb line**, see below. Mended on the branch, but by itself it gives no better rides.

Smaller: a ride lasts 4 to 8 s at Steamer Lane, Rincon and Sunset and is over with the first white water. At the Ditch he is carried for 2.6 s at best, 5 m/s, on slopes of 15 degrees; whether a real one would be is open. Not looked at: going over the bow, take-off under the lip, leaving a wave on purpose. For bottom turn, top turn and roll no page that could be read tells what the body does; two magazines with such pages refuse automated reading.

## The frame (docs/FRAME.md)

The scene: a sheet of water, tilted, that slides freely down its own slope. A boat that lies flat on it feels nothing to either side, so every number must be the same at every slope.

| kayak, edge from the water, degrees | 0 | 10 | 20 | 30 |
|---|---|---|---|---|
| before, hands still | 0 | -7 | -16 | over at 2.6 s |
| before, edge up the slope | -12 | over at 3.5 s | over at 2.6 s | over at 1.3 s |
| before, edge down the slope | 12 | 4 | -3 | -10 |
| after, all three | 0, -11, 11 | 0, -11, 12 | 0, -12, 12 | 0, -11, 12 |

So it had the surfer's mistake, in two places: his balance, his brace and the wrist of the held blade counted from the plumb line, and the seat held him as if only gravity pulled at him (`hold()` in hull.js, shared by all but the e-foil). After: his trunk stands along the weight he feels, the edge counts from the water. No gain was changed.

What it does on waves, 48 rides at three breaks: the edge he gets with the thumb over half is 31 to 41 degrees instead of 28 to 35; longest rides 5.4 s in the mean, 5.5 before; **capsizes 226 instead of 193**. The frame is right and the gaps 1 and 2 are not cured by it.

| the others, same scene | does it matter |
|---|---|
| jet ski | yes, a little: leaning up the slope gives 6 degrees on the flat and 14 on 30, leaning down 6 and 0. Nobody goes over |
| dinghy | yes on steep faces: hands still, 11 degrees off at 30 |
| racing skiff | yes: 5, 12 and 22 degrees off at 10, 20 and 30 |
| foiling dinghy | yes, most of all: 24 degrees off at 10, over at 20 and 30. Standing on her hull, without wind; on the foils not tried |
| catamaran | no: 2 degrees at 30 |
| e-foil | rides with the surfer's own balance (src/ride), so it has his frame; not tried in this scene |

## Next

Turn first (gap 1): what fins, rails and a hull on its edge give, from planing theory, and how far hips and body can put it on edge at 8 m/s. Then the white water (gap 2): what holds him up there, foam against hull and body and the blade. Forces only. The frame goes to dev together with the first of them that makes the rides better; until then one test of the kayak fails on the branch: 1.6 s on its wave where it wants more than 2.
