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
| e-foil | yes. It rides with the surfer's own balance (src/ride). While he takes off he turns by himself, 73 to 86 degrees, until he points up the slope, on level water not at all. Leaning, thumb .4: the board rolls 5 and 3 degrees toward it in 1.5 s at 10 and 20 degrees of slope, then it fades to under 2 and 1 within 4 s; on level water it goes to 4 and stays. On 30 he catches a rail as he stands up. tools/slope-efoil.mjs. (Until 18:10 UTC on 31 Dec this said 0 to 1 degree: read from the plumb line, wrong once he has turned) |

**The sailing boats since then** (src/craft/sail.ts, hull.ts `senses`, tests/craft/frame.test.mjs). Whoever balances her counts her roll from the water she floats on, and carries his own weight along the pull he feels in the seat. On her foils she does not lie on the water, so there the slope counts only for the share the hull still carries. Left alone on the sliding slope, degrees off at 10 / 20 / 30:

| | before | now |
|---|---|---|
| foiling dinghy | 24 / over / over | 17 / 17 / 17: as on level water, on the float of her wing |
| racing skiff | 5 / 12 / 22 | 0 / 0 / 0 |
| dinghy | 3 / 6 / 11 | 0 / 0 / 0 |
| catamaran | to 2 | 0 / 0 / 0 |

On real waves it changes little. A late and faulty hand, 13 knots, 60 s from each start, foiling dinghy, 32 starts each at Pipeline, Steamer Lane, Rincon: falls 27, 8, 16 before, 24, 9, 13 now; under sail 23, 55, 48 s before, 31, 51, 49 now. The open sea, nobody touching her, 24 starts: falls 7 and 8, 0.50 and 0.51 m high. The other three were ridden only 8 times at each break, before the foils' share was put in, which does not concern them: about the same as before. The ski is not changed.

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

**The blade.** Pushed to the side behind him, 270 N at 0.7 m, it is nearly undone by the three fins just behind it: the boat slips 5 degrees and does not turn. So at speed it can hardly steer a boat with these fins. What it can do is a low brace turn: "a decelerating turn", pivoting around the brace while edging and leaning into it ([paddling.com](https://paddling.com/learn/low-brace-turn), found by search, page not read). He turns the blade broader to the water as he goes faster, 13 degrees across it at 4 m/s, 46 from 7 m/s on, thumb full [A], only as deep as he can hold (280 N as before), and it brakes on the inside. It costs way, as it should. He lays it over so that its push goes through his weight: it turns him and does not roll him. Before, wrist and hips worked against each other and he rocked two to three times a second.

| towed over flat water, radius; mean of 12: three speeds, thumb .8 and 1, both sides | release 48 | now |
|---|---|---|
| edge alone, 4 / 6 / 8 m/s | 98 / 526 / 391 m | 30 / 36 / 44 m |
| blade alone | 11 / 15 / 28 m | 10 / 22 / 34 m |
| both | 9 / 14 / 29 m | 8 / 16 / 22 m |
| paddled flat out | 1.66 m/s, rocks 8.3 degrees | 1.80 m/s, 8.0 degrees |

At 6 m/s both together are a little wider than before, and so is the blade alone from 6 m/s on. Edge alone at 8 m/s he still rocks. With his weight he could hold 36 degrees of edge (65 N m; he has 85), a circle of 21 m; he asks for 26.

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
| Steamer Lane, Rincon, Sunset, 48 rides: capsizes | 193 | 147 |
| upside down | 240 s | 112 s |
| on the wave | 424 s | 461 s |
| longest ride, mean | 5.5 s | 5.75 s |
| of the 24 with a hand that asks for turns: back up the wave after a bottom turn | 2 times | 12 times |

Not everywhere better: along the wave at Rincon the longest ride fell from 5.4 to 3.9 s, and at Sunset capsizes rose from 52 to 59. Nearly every wave still ends with one: when it has broken over him, he goes over once instead of again and again. Pipeline and Mavericks have not been ridden again since the blade changed.

**Fine steps.** A hard slap is worked out in up to 16 steps within a tick, 32 before, for the sake of phones (15 reckoned it; no phone was measured). All 210 drops stay sound with both. Dropped flat at 14 to 25 m/s he spins up to 9, 5, 14 and 10 rad/s, with 32 steps 7, 4, 7 and 4: coarser in the hardest slaps, and bounded.

**Along the wave, looked at again.** 24 waves each, a hand that asks for 40 degrees along the wave: with both thumbs all the time, with the edge alone, or with the blade only below 6.5 m/s and then the edge. Longest ride in the mean, and the mean heading:

| | both | edge | blade, then edge |
|---|---|---|---|
| Rincon, release 48 | 5.3 s, 4 deg | 5.5 s, -11 | 5.9 s, -6 |
| Rincon, now | 4.2 s, -12 | 5.6 s, 9 | 5.2 s, 4 |
| Steamer Lane, release 48 | 7.8 s, 11 | 8.8 s, -15 | 6.5 s, -9 |
| Steamer Lane, now | 8.6 s, 35 | 7.5 s, 1 | 7.4 s, 10 |

So rides are about as long as they were (6.4 s over all six, 6.6 before), and he gets nearer to the course in five of six. What got worse is Rincon with the blade held all the time: at 8 m/s it brakes with 150 N and pushes the stern outward with 230 N, and the foam behind catches him in 19 of 24 rides. That is what a held blade does; it is left so. The open fault is another: at 8 to 10 m/s down the face he has 5 to 16 degrees of edge where 22 are asked, and even with 16 the boat hardly turns, where on level water it would.

**Why he hardly turns on a face, tried and not mended.** Running straight down still water that is level, 10, 20 or 30 degrees steep, or hollow (radius 15 and 30 m), at 6 and 9 m/s, he answers the thumb alike everywhere: so neither the slope nor its curve holds him. He is slow. On level water at 8 m/s the edge asked comes after 3 to 4 s, rocking on the way, and the nose stands still for the first second; a ride lasts 4 to 8.
- *The body following the edge he has, not the one asked* (the surfer's cure): wrong for one who sits. He can put the hull on edge only with his weight going first. With the whole of it he falls to the other side, with half of it a second and more passes before anything happens.
- *A softer balance* (d .25, p 1.5, k 700): on level water the edge comes half again as fast, and at 10 m/s he rocks 15 degrees a second instead of 68. On waves it is worse: he paddles 1.35 m/s instead of 1.99 and loses the wave (longest ride at Rincon 4.0 s, 5.6 before). Only while riding: 5.2 at Rincon and 4.1 at Sunset, 5.6 and 4.5 before. Not taken.
- Seen on the way: paddling hard on calm water he rocks 6 degrees (9 at most) and the nose swings 18 degrees a second, on waves 11 to 12 degrees; so he begins every ride out of balance. How much a real one rocks: no number found (four papers on sprint kayaks measure it or could, the three that opened print none).
- *His hips and his weight* (HIPS.high). Held on edge at 8 and 10 m/s the hull rights itself with 80 to 93 N m at 20 to 26 degrees, at rest with 9. So the hips alone (90 N m at most [A]) cannot hold it there under an upright body; the weight has to go over. How far it goes was a guess, 0.17 m, and is now 0.22 [M: head, arms and trunk .678 of the mass, their middle .626 from hip to shoulder, [Winter's table](https://nbviewer.jupyter.org/github/demotu/BMC/blob/master/notebooks/BodySegmentParameters.ipynb)], with the balance fitted to the longer arm (d .3, over .062 and .0029). On level water the edge comes 13 to 28 % sooner and circles on the edge alone are 27, 29, 32 m at 4, 6, 8 m/s (30, 36, 44 before), both thumbs 8, 15, 21; he rocks 44 degrees a second at 8 m/s, 36 before. Paddling 1.99 m/s as before. **On waves no difference**: six times 24 waves, capsizes 376 and 368 before, longest ride 5.6 s and 5.8.
- *What turns him, part by part* (7 to 10 m/s, edge 8 to 25 degrees, thumb on the edge, no foam): level water 9 degrees a second, Steamer Lane 6, Rincon 4. The fins turn him in with 25 N m on level water, 9 and 8 there; they are wet all the same (2.8 to 3 of 3), so they meet the water at less of an angle. See below. At Sunset he does 8 m/s over the ground and 1.6 through the water: the crest carries him, and there nothing steers.

**The fins read the wrong water.** All three took it from one place at the surface, 0.35 m behind the middle and on the left side; they stand 0.84 to 1.02 m back. Now each has it where it stands, between the places where the hull reads it, once a tick, and air in the water takes hold from it; how deep a fin is does not count (read anew at each fin, depth and all, it doubled the cost of a tick and the rides were alike) (9 found the same matters on the longboard: at Rincon 5.3 m/s at the middle, 3.1 at the fins). In the mean the difference is small here: at Rincon the water meets the fins at 0.1 degrees instead of the 0.6 they were told, at 7.5 m/s instead of 8. On waves nothing changes by it. And a small moment at the fins is no fault by itself: they turn the hull until their water comes straight (9). So the lost turn is still not explained.

**Over on his edge at speed.** With the longer arm and the edge thumb hard over he went over in 2 of 12 tows at 8 and at 9 m/s on level water. Now his thighs damp the boat's roll more the faster he goes (HIPS.firm, 175 to 300 N m per rad/s from 4 to 8 m/s, smooth [A]): none goes over at 6, 8 or 9 m/s, he rocks 25 degrees a second at 8 instead of 46, circles 28, 29, 33 m; paddling 1.99 m/s as before.
- Tried and not taken: calmer at every speed (230). Then his brace takes the rocking of his own strokes for a fall, breaks in up to all the time and he paddles 1.3 to 1.6 m/s. With a brace that waits while a blade pulls he paddles 1.94, but capsizes on waves rise from 383 to 448.

Both together, six times 24 waves: capsizes 376 (376 with the arm alone), longest ride 5.4 s (5.6), on the wave 1171 s (1207). So neither helps on a wave.

**The lost turn was none.** Spell by spell, edge held for a second or more, he turns 10 to 15 degrees a second on the waves at Rincon and Steamer Lane, on level water 10; and he holds at least half the edge asked for 76 % of the time, on level water 67. The table by parts above mixed in the moments in which he is only thrown about. What is short is the time: over 6 m/s through the water, in green water and with the thumb over, he is for some 2 s a wave. Then he has run out in front of it, where it is 3 to 14 degrees steep, and slows down.

**Taking off at an angle.** 24 waves each, edge alone, steered while he paddles; longest ride in the mean / s on the wave / capsizes:

| pointed toward the open side | Rincon | Steamer Lane | Sunset |
|---|---|---|---|
| straight in | 4.0 s / 165 / 33 | 8.5 s / 241 / 69 | 3.7 s / 163 / 46 |
| 17 degrees | 5.5 s / 192 / 36 | 9.0 s / 258 / 62 | 4.2 s / 184 / 38 |
| 34 degrees | 2.9 s / 139 / 33 | 6.2 s / 196 / 41 | 3.4 s / 154 / 21 |

The player is told: "Paddle in a little sideways, toward the open side of the wave." It shows while he paddles and is gone for good once he has paddled that way for a second, counted from the third stroke on, for the first one swings her bow 31 degrees by itself.

A hand that hardly steers while he paddles, straight in: 4.8 s / 204 / 82, 7.9 / 216 / 63, 3.9 / 176 / 45.

**White water: the water met him where he was not.** With foam under him he went over in 15 of 16 waves at Steamer Lane within 5 s, always to seaward, whatever the thumb did. By parts, from 1 s on: the brace held him with some 150 N m, and the water on his own trunk and head pushed him over with 60 to 130. His weight went aside when he leaned (HIPS.high), but the places where the water carries and brakes him stayed over the middle of the boat. So a man leaning into the wave was lifted on the wrong side of his own weight. Now trunk and head are where he leans them, move with his lean, and what the water does to them turns him at his hips. No number was tuned for it; the height of his hips, 5 cm, is [A].

| | before | now |
|---|---|---|
| over within 5 s of foam, Steamer Lane, 16 waves, hands off | 15 | 0 |
| six times 24 waves: capsizes | 376 | 84 |
| longest ride in the mean, s | 5.4 | 6.6 |
| on the wave, s | 1171 | 1363 |
| the roll, thrown over 90 to 165 degrees: calm water, s | 2.1 to 2.4 | 2.8 to 2.9 |
| in foam, s | 4.6 to 6.6 | 3.4 to 3.5 |

- Tried before and not taken: that his hips lay the hull square to his weight and not to the water. No fewer went over.
- With level water, paddling (1.99 m/s) and turning are as before.

## Next

1. The capsizes on green water, Rincon most of all.
2. The jet ski's lean: it still counts from the plumb line.
