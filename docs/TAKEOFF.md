# Where a ride begins: real take-offs and ours

For every break: where surfers really take off, whether they paddle or are towed, and where the game puts him. Research of 31 December 2026, checked a second time against the pages; ours measured with `tools/takeoff.mjs` on the tree of release 41.

**In short.** On the big breaks he starts too far out on the shoulder. At Mavericks he lets go of the rope 103 m down the line from where the wave first breaks, with half of the wall already gone; at Pipeline 70 m, at Teahupo'o 62 m. Surfers take off at the peak. The reason is one rule: the search takes the place "from which the lip leaves him the longest run". And at Mavericks, Waimea, Pipeline, Teahupo'o and the Wedge the page begins with the rope, where surfers paddle.

**Decided (31 December, the owner):** the right place comes first. Every break starts where surfers take off, on the rope wherever paddling does not work there yet; real paddling follows. A paddled start far down the wall is no substitute, not even as a fallback.

**Since release 43** the ride behind the ski, and the pushed one, begin at the peak (`PEAK` in `src/play/spots.js`): he lets go 4 to 29 m along the wave from where it breaks first, at every size and at all ten breaks. Nazaré has no source for one place; there it is where the wave of the game breaks first. At Rincon that is off the mouth of the creek, Rivermouth: the uppermost place where the wave of the game breaks. Indicator lies farther up and has no wave here; from the top of the Cove most of the wall is behind him. The waves are the first good ones that come, no longer those with the longest wall. Sunset and Rincon begin behind the ski until the lists for paddling in are found anew at the peak; Steamer Lane has its list (`ROWED` in `src/play/paddles.js`).

What simulated players make of it at Expert: 144 rides a break (seed 3, sizes .7, 1 and 1.2, 12 waves each, four thumbs: still, and three ways of turning along the wave). A second or more on the wall after the drop, before / at the peak; in brackets half a second or more in the tube:

| Jaws | Mavericks | Nazaré | Pipeline | Rincon | Steamer Lane | Sunset | Waimea | Wedge |
|---|---|---|---|---|---|---|---|---|
| 6 / 4 | 52 / 20 (7 / 6) | 37 / 19 | 66 / 67 (14 / 24) | 77 / 82 | 56 / 51 | 96 / 98 | 43 / 51 (2 / 13) | 78 / 42 (19 / 24) |

So at Mavericks, the Wedge and Nazaré the right place is the harder one. At Nazaré he often falls in the drop already: he stood for more than 2 s in 116 rides of 288, from the start of before in 174 (seeds 3 and 5). Nobody came out of a tube at Teahupo'o yet, from anywhere. The table below is of release 43, with Jaws as it is now.

**The wave is chosen more strictly since then.** Before each ride the game tries the start with a simulated rider. Behind the ski at the peak that rider now has the help for the rope only as long as the player has it, so a start that only the help survived is no longer taken; if none on this wave is good, up to three more waves are tried (`MORE` in `src/play/spots.js`). Mavericks begins with the peak itself (0 m) instead of 10 m along. The player gets no help from this. Expert, seeds 23 and 24, which were not used to choose, 288 rides: he stood for more than 2 s at Nazaré in 195 (152 before), at Mavericks in 265 (244), at Jaws in 240 (219), at Waimea in 264 (247); on the wall at Nazaré in 83 (49), at Mavericks in 46 (47); in the tube at Mavericks in 29 (9). The other six behind the ski are as they were (seed 23 only). The lip at Nazaré still comes about 5 s after he lets go: nearer to it he falls more. Now and then he lets a wave pass that he took before.

**At Nazaré he lets go lower on the face** (`LOW` in `src/play/spots.js`): 0.65 of the way down instead of 0.45. Expert, seeds 33 to 37, 600 rides: he stood for more than 2 s in 447 (421 before), a second on the wall in 196 (175). With the ski at 0.97 of the speed that keeps him level with the crest instead of 1.05 as well it was 469 and 188, but then the word that he may let go never came, as it waits until he outruns the crest; at 1.02 it was 457 and 192 and the word was missing on some waves. What was tried because it works at Sunset, already angled and faster, is worse here: of 160 rides he stood in 113 as it was, in 91 with the ski at 1.27 times the wave, 52 at 1.52, 95 at 1.27 and 34 degrees off straight in, 64 at 46 degrees. Boards, 192 rides each: semi-gun 130, 9 foot gun 138, gun 123, tow board 119, long tow board 108. Without a thumb he gets down nine times in ten: he falls when he turns hard at once. With the lip nearer behind him (3 s instead of 5) he also falls more from there: 112 to 115 of 192 instead of 143. At Jaws lower and slower gave fewer tubes (39 for 52 of 480) for a few falls less: left as it was.

**Jaws lets go later since then** (`most` 1.8 instead of 3.3): the lip comes 3 to 4.4 s after it, before 4.7 to 7.1, so the wave stands up behind him. Two seeds, 144 rides each: he stood in 93 and 87 (121 and 116 before), was on the wall in 43 and 33 (4 and 5), in the tube in 12 and 18 (0 and 3). With a still thumb he had fallen within 3 s in 3 of 60 before; measured on both sides of the new value, 7 (at 2.0) and 11 (at 1.6). At Nazaré the same was tried and not kept: later he is on the wall less often (14 for 20) and falls more (62 for 71 stood).

**Pipeline, Teahupo'o and Jaws let go later since 31 December** (`most` 1.85, 1.7 and 1.2 instead of 3.3, 2.4 and 1.8). The place is the same; only the lip is nearer in time. Before, nothing broke near him for the first 2.5 to 3.5 s after he stood, and the player looked at a bare slope. Expert, thumb given to the board as it is (Bite), size 1, on release 48.2, seeds 41 and 53, which were not used to choose, 48 waves each, before / now:

| | Pipeline | Teahupo'o | Jaws |
|---|---|---|---|
| The lip is where he stands, s after he lets go | 4.0 / 2.9 | 3.3 / 2.5 | 4.0 / 2.7 |
| Nearest breaking water 2 s after he stands | none / 30 m | none / 21 m | mostly none / 23 m |
| The same after 3.5 s | 30 / 13 m | 15 / 6 m | 28 / 6 m |
| Stood for more than 2 s, of 48: no thumb | 48 / 48 | 48 / 45 | 46 / 46 |
| half a thumb along the wave, held | 48 / 48 | 48 / 47 | 44 / 43 |
| a full thumb, held from the first moment | 44 / 31 | 48 / 40 | 24 / 20 |
| down first, turned along after 1.2 s | 48 / 48 | 48 / 44 | 44 / 43 |
| Stood for more than 5 s: half a thumb | 20 / 22 | 43 / 33 | 39 / 31 |
| down first, turned along | 21 / 15 | 38 / 28 | 27 / 27 |

He caught the wave in every ride. The time beside the lip, at most 25 m from it and it not yet past him, is two to four times as long with a thumb. The price: a full thumb held from the first moment throws him off sooner, most of all at Pipeline; rides are somewhat shorter, as the lip gets to him sooner; and at Teahupo'o with small waves (size .7) only half of the waves pass the try before the ride (all did), so he lets more go by. Pipeline later still: down first and then along is the good way to ride it, and with 1.7 only 11 of 48 such rides last 5 s, with 1.4 only 4 (2.1: 17, 2.3: 16). Measured with `tools/start-later.mjs`. Tried and not better: nearer to the peak (Pipeline -10 m, Jaws 0 m, Teahupo'o -8 m), at Jaws lower on the face or more along it; Mavericks does not change with this number, his start there is as late as the slope of the face allows; Waimea is late already (1.6).

## The table

Ours: size 1, the start the page offers first, 4 waves, the suggested board, no thumb, at the moment he lets go of the rope or stands. *Peak*: metres along the crest from where this wave breaks first, toward the shoulder (mean, least to most). *Lip*: seconds until the lip is where he stands. *Face*: trough to crest, at the first breaking point and where he is.

| Break | Normal start, and where towing takes over | Where surfers take off | The entry | Boards | Ours today | Verdict |
|---|---|---|---|---|---|---|
| Mavericks | Paddle. No size is given for the rope; it comes with current, and with waves far outside the pack. Faces of 40 to 50 ft were a very good paddle day | On the bowl, the main peak. Behind it is the exception | Steep, often late; after a late drop fairly straight, not along too soon | guns 9'4" to 10'6"; towed 5'10" | Tow. Peak 19 m (17 to 20) of a wall of 214, lip 2.7 s. Face 12.5 m (41 ft), 7.3 where he is | Right place. Paddling does not carry him yet: pushed |
| Teahupo'o | Paddle, easy up to about 8 ft (scale not named), paddled above. The rope on the largest days, no number | At the peak under the ledge, not on the shoulder. The spot is small | On big ones late and very steep, then the tube at once. On small ones easy | 6'5" to 6'8" | Tow. Peak 11 m (11 to 12) of a wall of 129, lip 3.3 s. Face 5.8 m (19 ft), 5.0 where he is | Right place. Paddling not offered from size 1 yet |
| Pipeline | Paddle, First and Second Reef. Nothing says that towing is normal there | At the peak; experts just behind it | Quick, steep; experts pull in halfway down, others do a bottom turn | 6'8" to 7'8" | Tow. Peak 13 m (11 to 14) of a wall of 130, lip 4.2 s. Face 4.5 m (15 ft), 4.2 where he is | Right place, wrong start: not paddled yet |
| The Wedge | Paddle. No report of towing found | At or near the peak off the jetty; it moves | Fast paddle into a steep wall, left at once | shortboard; no length found | Tow. Peak 9 m of a wall of 55, lip 2.0 s. Face 5.5 m (18 ft), 2.8 where he is | Right place, wrong start: not paddled yet |
| Waimea | Paddle, at every size surfed. Ski not allowed along that shore | At the peak on the ledge; on the shoulder nobody gets in | Very steep, air-drops | 10'6" to 11'0" before towing; about 9'6" up | Tow. Peak 18 m (12 to 21) of a wall of 71, lip 2.9 s. Face 10.2 m (33 ft), 9.2 where he is | Right place, wrong start: not paddled yet |
| Sunset | Paddle. No report of towing on Sunset proper | At the outside peak or a little to its shoulder; experts deeper | Early roll-in, or later and steeper; drop, bottom turn, long wall, inside bowl | 7'4" to 8'6" | Tow. Peak 23 m (22 to 24) of a wall of 286, lip 2.8 s. Face 4.8 m (16 ft), 3.9 where he is | Right place; paddling at the peak still to come |
| Steamer Lane | Paddle. A ski is probably not allowed | Middle Peak: at the peak of an A-frame | "Heavy elevator drop", then a soft shoulder | longboard, shortboard; guns when big | Paddle. Peak 5 m (2 to 13) of a wall of 252, lip 1.6 s. Face 2.0 m (7 ft), 1.9 where he is | Right place, right start |
| Rincon | Paddle | Three places: Indicator at the top, Rivermouth, top of the Cove | Can be soft at the top on small days | longboard to shortboard; 7'8" on the biggest day | Tow. Peak 23 m of a wall of 316, lip 3.4 s. Face 2.9 m (10 ft), 2.6 where he is | Right place (Rivermouth); paddling from the top of the Cove, as a choice that says so (`ROWED`, `FROM`) |
| Jaws | Both. Wind, more than size, makes it a tow day | North Peak, for the run into the West Bowl; or late at the West Bowl | Early, aimed at the West Bowl. Late drops happen a lot | guns 9'8" to 10'6" | Tow. Peak 23 m (18 to 27) of a wall of 124, lip 4.0 s. Face 14.0 m (46 ft), 11.7 where he is | Right start, at the peak of our wave; which of the two peaks that is was not checked |
| Nazaré | Both. The rope on big days; paddling is known up to about 40 ft. No number for the change | No fixed place: three peaks that move | Towed: early, a very long drop | none found | Tow. Peak 18 m (10 to 24) of a wall of 232, lip 5.9 s. Face 15.0 m (49 ft), 14.9 where he is | Right start, at the first peak; the hardest place of the ten |

The other start, and other sizes: peak in m / seconds to the lip. "Pushed": the start called paddling, but nobody paddles: he is put on the wave lying, at 0.88 of its speed (`PRONE`).

| | size 0.7, first / other | size 1, other | size 1.2, first / other |
|---|---|---|---|
| Mavericks | tow 17 / 2.4, pushed 13 / 1.5 | pushed 12 / 1.9 | tow 23 / 2.9, pushed 12 / 2.1 |
| Teahupo'o | tow 7 / 2.7, pushed 3 / 1.8 | none | tow 11 / 3.4, none |
| Pipeline | tow 11 / 3.4, pushed 1 / 2.1 | pushed 1 / 2.7 | tow 14 / 4.5, pushed 1 / 2.9 |
| Wedge | tow 7 / 1.8, pushed 6 / 1.2 | pushed 7 / 1.2 | tow 9 / 2.3, pushed 7 / 1.7 |
| Waimea | tow 20 / 2.8, pushed 7 / 1.5 | pushed 7 / 1.9 | tow 19 / 2.9, pushed 7 / 2.1 |
| Sunset | tow 21 / 2.4, pushed 11 / 0.8 | pushed 11 / 1.1 | tow 23 / 3.0, pushed 11 / 1.2 |
| Steamer | paddle 12 / 2.1, tow 19 / 3.1 | tow 21 / 3.5 | paddle 5 / 1.6, tow 22 / 3.7 |
| Rincon | tow 21 / 2.9, pushed 13 / 1.4 | pushed 16 / 1.9 | tow 24 / 3.5, pushed 16 / 2.2 |
| Jaws | tow 22 / 3.0, pushed 11 / 1.9 | none | tow 22 / 4.4, none |
| Nazaré | tow 20 / 5.0, pushed 12 / 3.9 | none | tow 22 / 6.5, none |

Of release 41, before the starts went to the peak:

| | size 0.7, first / other | size 1, other | size 1.2, first / other |
|---|---|---|---|
| Mavericks | tow 98 / 2.7, pushed 96 / 1.7 | pushed 101 / 2.1 | tow 83 / 3.2, pushed 73 / 2.2 |
| Teahupo'o | tow 100 / 3.7, pushed 94 / 2.3 | none | tow 92 / 4.0, none |
| Pipeline | tow 110 / 4.1, pushed 100 / 2.2 | pushed 58 / 2.7 | tow 63 / 4.6, pushed 50 / 2.9 |
| Wedge | tow 19 / 1.9, pushed 18 / 1.2 | pushed 31 / 1.2 | tow 20 / 2.4, pushed 19 / 1.7 |
| Waimea | tow 54 / 5.4, pushed 41 / 3.2 | pushed 16 / 4.0 | tow 40 / 6.0, pushed 28 / 4.4 |
| Sunset | paddle 74 / 2.2, tow 48 / 3.4 | tow 38 / 3.7 | paddle 105 / 1.6, tow 62 / 3.9 |
| Steamer | paddle 59 / 2.5, tow 41 / 4.3 | tow 14 / 4.0 | paddle 48 / 2.3, tow 29 / 4.4 |
| Rincon | paddle 182 / 2.4, tow 103 / 3.9 | tow 107 / 4.0 | paddle 183 / 2.4, tow 70 / 4.2 |
| Jaws | tow 77 / 5.0, pushed 64 / 3.6 | none | tow 29 / 5.8, none |
| Nazaré | tow 101 / 5.6, pushed 92 / 4.1 | none | tow 36 / 6.5, none |

Boards: behind the rope he stands on a semi-gun of 7'6" at all the big breaks, where the guns are 9'4" and longer (tow boards are short, so that is no fault there). Pushed: funboard 7'6" at Mavericks, semi-gun 7'6" at Waimea, step-up 6'8" at Pipeline and the Wedge.

Behind the rope he is a third to half way up the face, on 10 to 18 degrees of slope; pushed, a quarter of the way up. The places in `ROWED` (`src/play/paddles.js`) have a list that starts at the peak and stands him up high: Steamer Lane .64, Rincon .68 (medians).

## Can he start at the peak?

Yes, from the rope and pushed. The same sea, but only places 0 to 20 m from the peak allowed (`--at=0,20`; he may then pick other waves of it), no thumb, seconds he stands, counted up to 10, 4 waves each:

| | Usual place: peak, stands | At the peak: peak, stands | The same, and later (`--lead=1.8`): lip, stands |
|---|---|---|---|
| Mavericks, tow | 103 m, 9 s | 9 m, 9 s | 3.1 s, 8 s |
| Mavericks, pushed | 101 m, 8 s | 4 m, 7 s | 1.9 s, 8 s |
| Teahupo'o, tow | 62 m, 8 s | 9 m, 8 s | 2.5 s, 6 s |
| Pipeline, tow | 70 m, 10 s | 12 m, 9 s | 3.1 s, 8 s |
| Pipeline, pushed | 58 m, 5 s | 1 m, 5 s | 1.2 s, 4 s |
| Waimea, pushed | 16 m, 8 s | 2 m, 7 s | 1.8 s, 5 s |
| Wedge, pushed | 31 m, 5 s | 2 m, 4 s | 1.1 s, 4 s |
| Jaws, tow | 39 m, 10 s | 15 m, 10 s | 3.4 s, 8 s |
| Nazaré, tow | 72 m, 10 s | 13 m, 10 s | 3.5 s, 3 s |
| Sunset, tow | 38 m, 10 s | 12 m, 10 s | not tried |
| Rincon, tow | 107 m, 10 s | 13 m, 10 s | not tried |

Four waves are few, and 10 s without a thumb is not a whole ride: how it goes for somebody who steers is not measured. But the shoulder start buys nothing that shows here.

With his arms alone, at 5 m from the peak, a quick look at size 1, ten to 32 ways in on 2 or 3 waves: at Steamer the wave took him in 30 tries of 30 and 12 stood 8 s, so the place 131 m along is not needed there. At Waimea it took him in 15 of 30, at the Wedge 6 of 30, at Pipeline 2 of 20, at Mavericks 1 of 126, at Teahupo'o 0 of 30, and there nobody stood 3 s. So on these five "paddle in" can only be the pushed start for now, or the strokes need work.

## What moved the starts

**The first rule, from the first day of the game** (2812662, 27 December): places are sorted by `room`, the seconds until the lip catches somebody who runs along (`best()` in `src/play/spots.js`). docs/CONTROLS.md says it: "The start is where the lip leaves him the longest run, which is the opposite of a tube." This is what puts him on the shoulder at Mavericks, Teahupo'o and Pipeline. No thumb test did that. The same rule also picks the waves, those with the longest wall.

**Trials with a still or a constant thumb, later:**

| Where | What | Commit | How far it moved him |
|---|---|---|---|
| Steamer, paddled, sizes .9 to 1.1 | New ways in, chosen for standing up soon and high and for a hand held at .6 at most (head of `paddles.js`) | ce5a7a0, release 41 | **From 40 to 130 m** past the usual start (medians of the list). At .7 and 1.2 the old list still holds: 59 and 48 m from the peak instead of 131 |
| Steamer, paddled, every size, both boards | New list, `ROWED` | release 43 | **At the peak**: 5 to 10 m from it (medians of 8 waves at each of five sizes, longboard), standing at .50 to .71 of the height, 1.6 to 2.1 s before the lip. All 288 were ridden by two simulated steering hands at Expert |
| The same, chosen anew so that it holds for a beginner too | The list of 43 was judged at Expert only: at Learn the wave left him after 3 to 4 s on four waves of nine | after 43 | 20 to 26 m from the peak (medians at .7, 1 and 1.45, longboard), about where the rope lets go, standing at .59 to .70 of the height. At Learn 6 s or more on all 286, no thumb or .3 held. Against the rope, seven waves at size 1, Learn: .3 held, 8.5 s against 6.2; no thumb at all, 7.8 s against 16.2 (medians) |
| Rincon, paddled from the peak, every size, both boards | New list, `ROWED`; on the board physics of release 46 | release 46 | **At the peak**: 0 to 34 m from it, median 17, standing at .55 to .83 of the height, median .68, .8 to 2.4 s before the lip. At Expert three simulated hands come round to 35, 40 and 50 degrees on all 305, after 2.6 s in the median, and still stand 1.5 s later; they ride about 6 s. **At Learn it is short:** 4 to 5.5 s in the median, some waves under 3. So the page begins on the rope there |
| Rincon, paddled from the top of the Cove | New list; the one from the peak is gone: he rode 5 s (docs/RINCON.md) | after 47 | 225 to 257 m from the peak, named under Paddle in; the page begins on the rope, at the Rivermouth |
| Rincon, paddled, the older list | Kept only if he stays up 8 s with the thumb held a quarter, half and three quarters along | 3cdec8e, release 35: the ways at 90 to 180 m and the list | 90 to 180 m past the usual start: 241 m from the peak, towed 107 |
| Sunset, paddled | The same test; later one way for each wave | d2cff93, release 36; 64a1548 | 122 m from the peak, towed 38 |
| Sunset, all | `AHEAD`: more of the wall before him. `NEAR`, on the rope: the same and nearer to the lip, from rides with the thumb held at .35, .6 and 1 | 3cdec8e, 9af4796 | *Toward* the peak |
| Teahupo'o, Mavericks, Nazaré | `LONGER`: a start counts only if he stands 4.2 s without a thumb, before 2.2 | 005ffcd, d7f8249 | Hardly: with 2.2 s it is 56, 108 and 76 m instead of 62, 103 and 72 |
| All, tow | `LEAD.tow` 0.3 to 1.5 s of rope, checked with a still thumb | 5878ca3 | In time, not along the wave |
| Steamer | `EASY`: 3 instead of 6 fall times before the lip | d5c25b7 | Later, which is nearer to the truth |
| Teahupo'o | `DEEP`: 12 m nearer to the peak, as a choice, for the tube | 077ea75 | Toward the peak, but only if asked for |

So the suspicion holds for paddling at Steamer, Rincon and Sunset. On the big breaks it was the older rule. That the page begins with the rope everywhere else is a default from the first day too, not the result of a test.

**Tow only** (`TOWED`: Teahupo'o, Jaws and Nazaré from size 1; 400a5cc) came from trials with his strokes, not from what surfers do.

## What to change, most wrong first

1. **Mavericks.** Start 0 to 20 m from the peak. Begin with paddling (for now the pushed start), on a gun of 9' or more: today it suggests the funboard. The rope as a choice.
2. **Teahupo'o.** Start at the peak, lip 2 to 2.5 s away. Offer paddling at size 1 and begin with it; leave "tow only" to the largest sizes.
3. **Pipeline.** Start at the peak, 0 to 15 m. Begin with paddling. The rope only as a choice.
4. **The Wedge.** Begin with paddling, 0 to 10 m from the peak. The rope could go.
5. **Waimea.** Begin with paddling; the place is nearly right (0 to 15 m), but later: 2 to 3 s before the lip, not 4 to 6.
6. **Steamer.** Done for 43: every size starts at the peak.
7. **Sunset.** Paddle list within 0 to 50 m of the outside peak, so that the long wall and the inside bowl lie before him.
8. **Rincon.** Name the place (Indicator, or top of the Cove) and offer the top; now he is given the last quarter.
9. **Jaws.** Leave the tow start; add paddling at size 1.
10. **Nazaré.** Leave it.

In the code: in `best()`, for these breaks, sort by distance from `r.peak` within a window for each break and use `room` only to choose the wave, as `--at` in `tools/takeoff.mjs` does. The trials that weed out falls stay.

## Sources

Quotes came through an automated page reader and were not checked by eye. **P**: read on the page. **S**: only in the summary of a search; the page refused.

**Mavericks**
- P [Freeline](https://freelinesurf.com/blogs/news/in-mavericks-dream-surf-season-51-year-old-peter-mel-making-big-wave-history): "'backdooring' that bowl (the standard takeoff area), taking off behind the peak"
- P [WSL, Peter Mel](https://www.worldsurfleague.com/posts/461850/peter-mel-mavericks-california-big-wave-history): "he eventually paddled out and sat 25 yards deeper than his usual spot". His own spot: not a distance from the peak.
- P [WSL, Super Session](https://www.worldsurfleague.com/posts/239489/super-session-mavericks): "jacking up the main peak into a vertical, slabby bowl"
- P [WSL, Tyler Fox](https://www.worldsurfleague.com/posts/289749/tyler-fox-on-mavericks-an-absolute-wonder-of-nature): "there are guys that might take off right under the lip, right in the bowl". One style of several.
- P [Stab, tow day](https://stabmag.com/stabcinema/not-your-grandpas-tow-day): "seen only a handful of days that have been exclusively reserved for towing"; "The current negated any thought of paddling."
- P [Stab](https://stabmag.com/?p=42323), faces of 40 to 50 ft: "arguably the best dawn-to-dusk paddle day ever"
- P [Yardbarker, Wilem Banks](https://www.yardbarker.com/surfing/articles/wilem_banks_tips_on_surviving_mavericks_airdrops/s1_17305_40712595): "ride it out straight and not go down the line too soon"
- P [Stab, Mel's board](https://stabmag.com/hardware/meet-the-board-behind-peter-mels-wave-of-a-lifetime-at-mavericks/): "This 10-foot board is the one he goaded into the best barrel ever at Maverick's"

**Teahupo'o**
- P [Tracks, Michel Bourez](https://tracksmag.com.au/michel-bourez-pre-teahupoo-insight-434053): "Teahupo'o is actually an easy take-off up to about 8ft."; "on a big one you have to start under the lip"
- P [WSL, Break Breakdown](https://www.worldsurfleague.com/posts/130792/break-breakdown-billabong-pro-tahiti): "It's weakness of paddling and not being under the ledge."; "you slide or free-fall straight into the barrel"; "You can be 3 or 5 feet away and it's not the right spot." The last is a way of speaking, not a measurement.
- P [Stab, Nathan Florence](https://stabmag.com/elsewhere/why-were-so-many-people-towing-teahupoo-paddle-waves): "never seen so many very good paddle waves towed"
- P [Stab, his wave of 2015](https://stabmag.com/news/nate-florence-and-the-best-teahupoo-wave-ever-paddled/): "I felt weightless for a second and my nose almost dipped in."
- P [Daily Maverick](https://www.dailymaverick.co.za/article/2024-07-30-anatomy-of-a-wave-what-makes-the-olympic-surf-break-at-teahupoo-unique-and-so-challenging): "The larger the wave, the closer to the steep offshore ramp it breaks"

**Pipeline**
- P [WSL, quiver check](https://www.worldsurfleague.com/posts/357068/triple-crown-quiver-check), the shaper Jon Pyzel: "They're trying to take off behind the peak either right or left."; "Guys are not trying to get in on the roll-ins at all anymore."
- P [Stab, ten things](https://stabmag.com/news/10-things-you-need-to-know-before-surfing-the-pipeline-hawaii/): "a really quick, steep takeoff"
- P [Freesurf](https://freesurfmagazine.com/spot-check-billabong-pipe-masters/): "Pipeline is made up of a series of different reefs, or take-off zones"
- P [Hawaii rule 13-256-22](https://www.law.cornell.edu/regulations/hawaii/Haw-Code-R-SS-13-256-22): towing "may only be conducted during periods of high surf warning". Pipeline is not named.

**The Wedge**
- P [SoCal Forecast](https://socalforecast.blogspot.com/2008/03/surf-break-maps-wedge-newport-beach.html): "On every big swell there will be at least a few guys that paddle out on surfboards"; the side wave is "helping you backdoor the section"
- P [The Surf Atlas](https://thesurfatlas.com/?p=3387): "a fast paddle into the steep wall and then shooting out to the left"
- P [Vissla](https://eu.vissla.com/blogs/news/how-to-not-die-at-the-wedge), on going right: "usually the shallowest part of the lineup"

**Waimea**
- P [Hawaii Life](https://www.hawaiilife.com/blog?p=449231), the Eddie: "surfers must paddle in to catch waves"
- P [Hawaii rule 13-256-23](https://www.law.cornell.edu/regulations/hawaii/Haw-Code-R-SS-13-256-23), the shore to "the west end of Waimea Bay": "No thrill craft, except for rescue and enforcement units, shall operate"
- P [Red Bull guide](https://www.redbull.com/za-en/Guide-to-Waimea): the zone is "relatively small", nobody is pushed in on the shoulder, and one rides out "into the channel"
- P [WSL, Nathan Florence](http://www.worldsurfleague.com/posts/452535/the-closest-most-people-will-come-to-surfing-big-waimea): "Waimea isnt as long as jaws but the drops are more critical and steep"
- P [PBS, Ken Bradshaw](https://www.pbs.org/wnet/nature/condition-black-interview-ken-bradshaw-wave-warrior/1868): "10 and a half and 11 feet long"
- S [Surfline](https://www.surfline.com/travel/zones/north-shore-oahu/surf-guide/waimea-bay/5842041f4e65fad6a7708895): big days on a lava ledge about 50 yards outside the boil

**Sunset**
- P [WSL, HIC Pro](http://www.worldsurfleague.com/posts/155940/hic-pro-called-off-in-beautiful-but-scary-sunset-conditions): "The surfers are really taxed from the paddling, getting caught inside"
- P [WSL, quiver check](http://www.worldsurfleague.com/posts/357068/triple-crown-quiver-check): "There are guys that are looking to roll in out the back and get in easier."; others "getting in underneath it"
- P [WSL, World Cup](https://origin.worldsurfleague.com/posts/162394/sunset-supplies-explosive-surf-for-day-1-of-vans-world-cup): "carved out a 9.30 from deep on the outside bowl"
- P [Tracks](https://tracksmag.com.au/?p=24119): "The inside bowl is where you can get barreled if you weave through from the outside"
- P [Wannasurf](http://en.wannasurf.com/spot/North_America/USA/Hawaii/Oahu/sunset_beach/): "racy boards in the 7'4" - 8'6" range are the norm"
- S [Swellnet](https://swellnet.com/news/form-guide/2022/02/16/hurley-pro-sunset-beach-day-one): Makua Rothman: surfers sat too far on the shoulder and should take off on the peak

**Steamer Lane**
- P [Hilltromper](https://hilltromper.com/node/329): "Middle Peak becomes a huge A-frame 200 yards offshore"; "surfers with big wave guns"
- P [Surfnerd](https://surfnerd.com/surf-forecast/steamer-lane-middle-peak): "the rights start with a heavy elevator drop and soften into a shoulder"
- P [NOAA](https://montereybay.noaa.gov/resourcepro/resmanissues/mpwc.html), water scooters: "may only be operated within five designated zones and access routes". That Steamer lies outside them is our reading.

**Rincon**
- P [Stab, Conner Coffin](https://stabmag.com/news/how-to-surf-rincon-according-to-conner-coffin/): "There are different sections and you can get waves from a lot of different spots."; of the top of the Cove: "those waves go all the way to the freeway"
- P [Stab, biggest day in ten years](https://stabmag.com/stabcinema/mikey-feb-rides-a-tom-curren-relic-at-the-biggest-rincon-in-a-decade): "Mikey Febs and I paddled out"
- P [The Surf Atlas](https://thesurfatlas.com/surfing-in-the-usa/rincon-point/): "they form three distinct waves with three take-off zones"
- P [American Surf Magazine](https://www.americansurfmagazine.com/article/rincon-surf-guide): "The take-off can be softer here on smaller swells"

**Jaws**
- P [Stab, a paddle day](https://stabmag.com/stabcinema/what-a-perfect-paddle-day-looks-like-at-jaws): "a lot of guys sitting on the North Peak trying to get those big roll-ins into the West Bowl"
- P [Stab, Twiggy Baker's guide](https://stabmag.com/news/know-this-if-youre-gonna-surf-peahi-grant-twiggy-bakers-guide-to-jaws): "get in early, set a line aiming towards the west bowl as you take off"
- P [WSL](https://www.worldsurfleague.com/posts/523704/jaws-what-you-need-to-know-v7): "often the wind gets too strong to paddle, and that's when it turns into a tow session"
- P [WSL, paddling Pe'ahi](https://origin.worldsurfleague.com/posts/229816/paddling-peahi-the-new-benchmark-for-big-wave-surfers): "Late takeoffs and strong winds often force surfers to airdrop into the bowl."
- P [Flux](https://fluxhawaii.com/?p=99481), one towed wave: "halfway down the wave behind the peak"

**Nazaré**
- P [Vice](https://www.vice.com/en/article/is-portugals-monster-wave-now-legit-in-the-eyes-of-surfings-elite/): "if you get it too big, it's really one of those tow-in-only waves"; "the area where the waves break is huge and always changing"; paddle contest "with 40-foot swells"
- P [Tracks](https://tracksmag.com.au/classic-feature-of-mice-and-mountains): "There's three main peaks."
- P [Red Bull](https://www.redbull.com/us-en/nazare-big-wave-challenge-recap): tow contests in faces of 25 to 35 ft, 40 ft and 40 to 50 ft, by season
- P [Stab](https://stabmag.com/news/i-went-to-nazare-and-couldnt-see-shit/): "Most of the waves ridden are gigantic and slopey."

## Evidence, and choice

**Evidence:** at the peak and not on the shoulder at Mavericks, Teahupo'o, Pipeline and Waimea. Paddling as the usual start everywhere but Jaws and Nazaré, where both are usual. Wind at Jaws, current at Mavericks as what calls for the rope. Late and steep at Teahupo'o when it is big; early and aimed at Jaws.

**Weaker:** no towing at Sunset, Steamer, Rincon, Pipeline and the Wedge: nobody reports it, which proves little. The peak at Sunset: one quote and one summary.

**Choice, no source:** every number in metres from the peak and in seconds before the lip. Nobody gives any. Also every size at which the rope takes over, and what a "foot" is: most pages do not say whether it is the face or the smaller Hawaiian measure. "0 to 20 m" above is our reading of "at the peak".

**Not looked at:** the ride after the start with somebody who steers; whether the peak of our waves lies where the real one lies on the reef; the other side at Pipeline, Mavericks, Jaws and Nazaré; foils and wings; the riders with boards of their own.

## Angled take-offs, measured

Release 47, before the frame (docs/FRAME.md). Size 1, Expert under Bite, simulated hands aiming at 45 degrees with at most .6 of the thumb. 8 waves at each place, 6 starts a wave for each angle, 0 to 20 m from the peak. The angle is the board's at the first stroke. Medians.

| | 0° | 11° | 20° | 29° | 35° |
|---|---|---|---|---|---|
| Rincon, longboard: taken by the wave, of 48 | 48 | 48 | 47 | 31 | 18 |
| lip after he stands, s | 1.4 | 1.5 | 1.6 | 1.7 | 1.8 |
| ride, s | 1.7 | 4.8 | 2.3 | 1.3 | 1.3 |
| Sunset, nine-foot gun: taken, of 48 | 47 | 47 | 44 | 39 | 32 |
| lip after he stands, s | 1.9 | 2.1 | 2.3 | 2.4 | 2.5 |
| ride, s | 2.0 | 2.3 | 2.6 | 2.3 | 1.5 |

(35°: the thumb from standing only.) About 11° helps at Rincon, up to 20° a little at Sunset, more helps nowhere. It gives no full ride from the peak of Rincon: the best start of each wave, by the worst of three hands, lasts 5.1 to 6.4 s. The top of the Cove does (docs/RINCON.md).

Coaches do not agree (advice, not measurements). Rapture Surfcamps, angling-take-off: 10 to 15 degrees while paddling, 20 to 30 or more on fast hollow waves; too much puts you on the flat shoulder. Ombe, how-to-angle-the-take-off: nose to the beach while paddling, the angle only in the glide.

## Waimea and Pipeline by his arms: not yet

Size 1, at the peak and 8 m along. Not one ride. Release 47, 6 waves each, 48 starts a wave, five hands: 2.2 s at the longest at Waimea (nine-foot gun), 4.4 s at Pipeline (semigun). Release 48.1, 4 waves each, 5 starts a wave: 2.1 and 4.5 s; with the hull that gives back what a small bump gave it: 2.2 and 5.3 s. The ten-foot gun at Waimea: 2.0 s. Angles, leaning back, more or less thumb: no better. At Waimea all five hands fall at about the same moment, the one with no thumb too.

Why, as far as measured:
- Waimea's wave runs at 14.4 m/s and he stands up with 12.0 (median of 35 starts). So it goes on lifting him; he hangs at .8 to .95 of the height until the lip is there, 1.0 to 1.3 s after he stands.
- It is not steering, and not the nose held too high: along his nose he loses speed at Waimea in the first second whether the board lies flat to the water (-2.5 m/s², median) or more than 12 degrees above it (-.9). In Doug's Ditch, 3 and 4 m, weight a foot-length further forward gave .13 m/s at most in the first second, mostly under .1.
- What takes his speed there is not known.

Waimea is paddled in the world, so something is missing here. Until it is found both begin on the rope.
