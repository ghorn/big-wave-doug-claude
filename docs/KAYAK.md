# The surf kayak on waves: findings, 31 December 2026

Ridden by a simulated hand on eight waves at each break, 40 s each; the capsizes and the lean on six and five. No person has ridden it for this page. "Before" is release 48, "after" its first commit on the branch w29-kayak-waves: the frame alone.

## The three biggest gaps

1. **He hardly turns.** Towed over flat water, thumbs full:

   | speed | edge alone, radius | edge and held blade, radius | edge he gets |
   |---|---|---|---|
   | 4 m/s | 91 m | 8 m | 8 to 12 degrees |
   | 6 m/s | 325 m | 20 m | 5 to 13 |
   | 8 m/s | 276 m | 45 m | 4 to 12 |

   The faster, the wider: a bottom turn and the way back up do not exist. A hand that asked for them turned back up the wave once in three rides at Steamer Lane (before). Leaning back, as one would to turn on the tail, makes it worse. Surf kayaks have flat bottoms, hard rails and mostly three fins, "similar to surf boards" [Wikipedia, Surf kayaking]; ours has two small fins and an edge that does next to nothing. No measured radius of a surf kayak was found.
2. **Sideways in white water he goes over, into the wave.** After: 84 capsizes on 18 waves, 60 of them there, to the side of the wave, and more than half of all within 3 s of a roll. The thumb does not change that: leaned into the wave, upright or away from it, 62 to 68 capsizes on 15 waves. What is taught: broached, edge into the wave and lean on the blade on the wave's side, and take the lean back as the wave lets go [NSW Sea Kayak Club, Low Brace]; most rides end like that, and most capsizes happen there [Aqua Bound, Ocean Surf; both on sea kayaks].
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

What the frame alone does on waves, 48 rides at three breaks: the edge he gets with the thumb over half is 31 to 41 degrees instead of 28 to 35; longest rides 5.4 s in the mean, 5.5 before; **capsizes 226 instead of 193**. The frame is right and the gaps 1 and 2 are not cured by it.

| the others, same scene | does it matter |
|---|---|
| jet ski | yes, a little: leaning up the slope gives 6 degrees on the flat and 14 on 30, leaning down 6 and 0. Nobody goes over |
| dinghy | yes on steep faces: hands still, 11 degrees off at 30 |
| racing skiff | yes: 5, 12 and 22 degrees off at 10, 20 and 30 |
| foiling dinghy | yes, most of all: 24 degrees off at 10, over at 20 and 30. Standing on her hull, without wind; on the foils not tried |
| catamaran | no: 2 degrees at 30 |
| e-foil | rides with the surfer's own balance (src/ride), so it has his frame; not tried in this scene |

## Gap 1, turning

**The hull.** Held on its edge by an outside hand at 8 m/s, so that no reflex of his is in it:

| edge | release 48 | three real fins | and a keel that curves all along |
|---|---|---|---|
| 17 degrees, radius | 68 m | 59 m | 47 m |
| 27 | 47 m | 38 m | 28 m |
| 36 to 46 | 458 m (46) | 39 m (44) | 21 m (36) |

Why it did not turn: at 17 degrees the floor pushes 179 N into the turn, the low rail takes 66 back and the fins 36, for the hull slides into the turn and does not point into it. The wet front rail pushes the nose out, only the fins pull it round. A hull that slid not at all would make 13 m at 27 degrees.
- Fins: three of 97 cm2, where a surfboard has them (medium set 15 square inches; side ones 11.25 to 11.75 inches from the tail, middle one 4 to 4.5) [swaylocks.com, futuresfins.com]. Before: two of 75 cm2.
- Keel: lowest at the widest place and curved from there to both ends. A shortboard has 4.5 to 5.5 inches at the nose and 2 to 2.5 at the tail [greenlightsurfsupply.com and others], 16 and 7 cm at this length. Ours had 24 and 3.5, with a dead flat metre between; now 24 and 7. No figures for surf kayaks were found.

**The paddler.** Before, his own balance took most of the edge away again. Now he leans as far as the boat needs at that speed: held at 21 degrees it takes 10 N m at rest and 65 at 8 m/s [reckoned with this hull]. He asks for no more than she carries, 14 degrees at rest, 26 at 8 m/s. His strength, reach and lateness are as before; the gains come from a search on flat water.

With the held blade in he also leans against its moment as he feels it in his hands, late as his hips are.

| towed over flat water, thumbs full, radius | release 48 | now |
|---|---|---|
| edge alone, 4 / 6 / 8 m/s | 91 / 325 / 276 m | 29 / 35 / 37 m |
| blade alone | 10 / 13 / 29 m | 12 / 26 / 74 m |
| both | 8 / 20 / 45 m | 10 / 17 / 76 m |
| paddled flat out | 1.66 m/s, rocks 8.3 degrees | 1.81 m/s, 7.7 degrees |

So the edge turns him now, and the blade at 8 m/s turns him less than before: that is the worst that is left.

## Gap 2, white water

What was wrong, found in the smallest scene that shows it: flat water with 30 parts of air in 100, no wave at all. He rolled up at the first try and went over again within 4 s, 16 times of 16. On waves he had lain on his side on the blade for a second or more before he went under.
- The blade lay on the water and gave 120 to 160 N. Now he sculls: to and fro 0.35 m along the boat, at 3 m/s, its leading edge raised by 18 degrees [A; about 190 W, 492 W were measured on a slalom paddler, PMC6226066], 1.1 m out as in his roll. Never more than the 280 N he can hold.
- He turned the hull further under him than it can carry him, 34 degrees; now not beyond what it carries at that speed.
- "Roll up" came only once his head had been under for 0.4 s. On his side with his head out it never came. Now it comes after 0.4 s on his side or upside down.
- Tried and left out: a flick of the hips while the blade bears (more capsizes), pressing the blade down in strokes (half the force, for it has to come up again).

In that scene, over again within 4 s, of 16: 1 at 30 parts of air, 3 at 40, 14 at 50. Release 48: 16 each time.

**Thrown over the lip.** At Waimea release 48 stopped with an error: he fell upside down at 16 m/s, the drag on his trunk turned him round within one tick instead of stopping him, and the numbers grew without end. Now no more than stops him; and further than 0.4 m from his seat [A] he is out of the boat: "The water tore him out of the boat." At Steamer Lane, Rincon and Sunset he came no further than 0.31 m in 20 rides.

## On waves

| the same waves and hands | release 48 | now |
|---|---|---|
| Steamer Lane, Rincon, Sunset, 48 rides: capsizes | 193 | 148 |
| upside down | 240 s | 129 s |
| on the wave | 424 s | 447 s |
| longest ride, mean | 5.5 s | 5.7 s |
| Mavericks, 5 rides, never used for the settings: capsizes, longest ride | 12, 3.4 s | 5, 4.4 s |
| Pipeline, 5 rides, the same | 14, 3.1 s | 15, 3.7 s |

The last two rows were ridden before he could be torn out. Nearly every wave at the first three still ends with a capsize (43 of 48, before 44): when the wave has broken over him, he goes over once instead of again and again.

## Next

1. The blade at 8 m/s, and a hand that goes down, turns and comes back up: whether there are bottom and top turns now has not been counted.
2. The first capsize in white water.
3. The frame for the foiling dinghy, the skiff and the dinghy.
