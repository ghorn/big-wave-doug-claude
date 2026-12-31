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

What it does on waves, 48 rides at three breaks: the edge he gets with the thumb over half is 31 to 41 degrees instead of 28 to 35; longest rides 5.4 s in the mean, 5.5 before; **capsizes 226 instead of 193**. The frame is right and the gaps 1 and 2 are not cured by it.

| the others, same scene | does it matter |
|---|---|
| jet ski | yes, a little: leaning up the slope gives 6 degrees on the flat and 14 on 30, leaning down 6 and 0. Nobody goes over |
| dinghy | yes on steep faces: hands still, 11 degrees off at 30 |
| racing skiff | yes: 5, 12 and 22 degrees off at 10, 20 and 30 |
| foiling dinghy | yes, most of all: 24 degrees off at 10, over at 20 and 30. Standing on her hull, without wind; on the foils not tried |
| catamaran | no: 2 degrees at 30 |
| e-foil | rides with the surfer's own balance (src/ride), so it has his frame; not tried in this scene |

## Gap 1, turning: how far it is (13:50 UTC). Not ready for dev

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

| at 8 m/s, thumbs full | release 48 | gains A | gains B (on the branch) |
|---|---|---|---|
| edge alone, radius | 276 m | 42 m | 52 m |
| edge and blade | 45 m | 31 m | 52 m |
| tests of the kayak | 13 of 13 | 10 of 13 | 13 of 13 |
| capsizes, 48 rides on waves | 193 | 205 | 239 |
| longest ride, mean | 5.5 s | 5.1 s | 5.1 s |

(The frame alone: 226 and 5.4 s.) So the hull is better and the rides are not. The held blade and the hips work against each other: the blade's lift rolls him out of the turn while the hips lay him into it. Two reflexes found apart do not make one.

## Next

1. The white water (gap 2), for most capsizes are there: what foam gives the hull's side, his body and the blade.
2. One law for hips and blade together, from the measured moments, not by a search for each.
3. To dev only when rides are longer and capsizes fewer than in release 48.
