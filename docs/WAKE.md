# Behind the boat

An open water place: a boat with ballast makes one steep wave behind it, he comes up on a short rope, drops it, and surfs for as long as he can. In the menu since release 41 (also `play.html?place=boat`).

[M] measured and published, [C] computed here, [A] assumed, [F] fitted, [E] chosen by eye.

## Files

| file | what |
| --- | --- |
| `tools/wake.mjs` | makes `data/wake.bin.gz` offline, some 270 kB, read only by this place |
| `src/waketable.js` | reads the table; foam in the boat's frame |
| `src/wake.js` | `WakeSea`: the sea of `src/sea.js` with the wave added, for boards and riders |
| `src/wakeview.js` | the same table for the picture, in a program of its own |
| `src/play/pocket.js` | how he keeps his place in the pocket, where he starts, when a ride is over |
| `src/play/boat.js`, `src/play/wakeboat.js` | the boat, the people in it, the rope, the views |
| `tests/wake.test.mjs` | |

## The wave

Linear waves in deep water behind a pressure patch that moves at 4.92 m/s (11 mph) [C]. The patch stands for the hull: 6.2 m of it in the water, 2.4 m wide, 4600 kg at load 1. A sum of waves, each moving water in circles, so height, slope and the speed of the water belong together: the speed in the table and the movement of the surface agree within 0.4 %. In the boat's frame it stands still.

Not in it: water that breaks, the hull's exact shape, the propeller's jet, the hollow behind the transom as real water fills it. A lip that throws is therefore not there either: he has a steep clean face with a white crest.

Where the ballast sits (aft and to the surf side: `back` 0.7, `list` 0.6) was chosen with the rider in view [F]: with less of it the pocket did not carry him. Crews do place it so, but these two numbers were not measured on a boat.

Trough to crest, surf side, m:

| from the boat's line | 3 m | 10.4 m | 34 m | 61 m | 122 m |
| --- | --- | --- | --- | --- | --- |
| computed, load 1 [C] | 1.10 | 0.90 | 0.49 | 0.31 | 0.15 |
| Goudey & Girod 2015, 4600 kg, 11 mph [M] | 0.66 to 0.71 | | 0.41 | | |
| Marr et al. 2022, two boats, ballast full, 11 mph [M] | | 0.52, 1.00 | 0.33, 0.47 | 0.26, 0.33 | 0.20, 0.21 |

So load 1 lies among the measured boats from 10 to 61 m, is too high close in by half, and dies out too soon far away. **The game uses load 1.2**: 1.08 m at 10.4 m, 8 % above the highest boat measured there.

Sources: C. Goudey, L. Girod, *Characterization of Wake-Sport Wakes and their Potential Impact on Shorelines*, Water Sports Industry Association, 2015. J. Marr et al., *A Field Study of Maximum Wave Height, Total Wave Energy, and Maximum Wave Power Produced by Four Recreational Boats on a Freshwater Lake*, St. Anthony Falls Laboratory report 600, 2022.

Foam: born where the crest is squeezed most and behind the transom, carried straight back, dying away. Where that begins, how white and how long is [E].

## Staying in the pocket

Every force on him is one the ride has everywhere (`src/ride`). Nothing pulls him to a place. With the help of Learn or Helped, `pocket.js` steers as a rider does, by leaning and by weight forward or back: toward a line along the crest, and against drifting to or from the boat. The thumb moves that line. What it asks goes into the log of the ride like a thumb. Without that help the thumb is the lean, and he keeps his place himself.

Its numbers are [F]: for load 1.2, wind 1.2 m/s, the 5'0" board; the fish does as well with them. He settles 3.4 m behind the transom and 1.9 m out, at the foot of the face, his nose 15 degrees outward, and there he starts on the rope too (`START`).

The controls square the way of the thumb: half of it arrives as 0.24. `travel()` in pocket.js takes that back, so his place goes with the way itself. In the game itself, big wave, wake board, 12 starts each (both sides, 1.5, 2.5 and 4 s after the rope); metres out (+) or in, middle of the 12:

| thumb | after 1 s | 2 s | 3 s | 5 s | ends |
| --- | --- | --- | --- | --- | --- |
| none | 0.2 | 0.2 | 0.2 | 0.3 | stays, 24 s and more |
| half out, held | 0.3 | 0.5 | 0.6 | 1.0 | stays |
| half in, held | 0.0 | -0.1 | -0.2 | -0.5 | stays (Helped: 1 of 12 met the boat) |
| full out, held | 0.4 | 0.8 | 1.2 | 2.8 | loses the wave after 6 to 8 s |
| full in, held | -0.1 | -0.4 | -0.8 | | runs into the boat after 4 to 5 s |

Pressed for about a second and let go, again and again, 16 rides of 24 s: half 0.7 m across and 0.2 m up and down, all stay; full 1.0 to 1.1 m and 0.4 m, 30 of 32 stay; full in and full out at once 1.4 m and 0.6 m, 12 of 16 stay. From side to side each second without a rest: 15 of 16. On the medium and the small wave the steep strip is narrower, so everything is less: full in and out at once 1.0 and 0.7 m.

What makes him fall with help: climbing on until he meets the boat; running out until the wave has left him; weight full forward (the rail catches after about 2 s); weight full back on Helped (12 to 22 s); full turns one after the other. At Expert without a thumb he is down 4.5 to 6 s after the rope: nobody keeps his place for him there.

Nobody rides through the boat: the nose of the board or he himself against platform or hull is a fall (`hitsBoat` in game.js). Slashes, hits on the lip and pumping on purpose are not among these.

The boards over 2.3 m (longboard, both guns) have numbers of their own (`LONG`), for with those above none of 48 stayed. Measured at release 41, two sets of starts, of 48 each; the numbers of release 46 are further down, "Long boards, a thumb out and in":

| thumb, longboard | Learn | Helped |
| --- | --- | --- |
| still | 44, 47 | 43, 47 |
| light | 42, 46 | 43, 48 |
| carves | 43, 47 | 41, 47 |
| hard from side to side without looking | 19, 20 | 6, 15 |

**Three sizes** (`sizes` in `src/places.js`): small, medium and big are load 0.85, 1 and 1.2. 5 m behind the boat the crest stands 0.77, 0.89 and 1.04 m over the trough beside it [C]. Only the load changes, not the speed. The longboard runs slower there, so he keeps his weight in the middle and stays nearer to the crest (`LONG_SMALL`): 22 to 24 of 24 with a still thumb, 20 to 24 carving on the small one.

Raw and Expert get no such steering: there the player's hand is all there is. Up to release 41 nobody could hold him, and it was neither the board nor the wave nor his balance. Two things were missing that he has on every other wave. (1) On the rope he had no help either (`learnt()` in game.js left out open water): he drifted out, hung on the rope leaning 20 degrees with 250 N in it, and let go after 5 s he fell outward within 1.5 s, whatever the hand did. (2) The thumb was how fast he leans over, not how far, and he stayed so when it was let go; Bite never reached him (`controls.js`). With both mended the same steering, in place of the hand and through the controls, 12 starts for each size, 24 s: 0 and 0.1 s late all 36 stay; 0.15 s late 9 to 24 s. Those numbers were found for a hand that is never late. With calmer ones (place 0.67, drift -0.48, nose 0.53, eases 0.87, out 2.2, front 0.1, near 0.01, brake 0.19, reach and leans without use) a hand 0.25 s late holds him in all 36 as well. (Release 41. With the hull of release 45 it was 27 of 36, see "At Expert: a late hand, a carve, a thumb that wanders".) Whether a person can hold it is still not known: no one has tried it on a phone.

**The help must know how small this wave is.** Learn and Helped take small bumps out of the water he feels, by a smooth patch laid around him (`smooth()` in `src/ride/index.js`). It is as wide as the wave allows, and a place that does not tell its size counts as a wave of 10 m. With that the patch took the boat's whole wave for a bump: at 5 m behind, 1.6 m out, the slope is 0.48 along and 0.78 across, that of the patch 0.08 and 0.02. He rode a much flatter wave than the one in the picture, and steering found on it failed wherever there was less help. `stands` in `src/wake.js` gives the size now: the patch keeps 0.42 and 0.59.

The board (`wake` in `src/ride/gear.js`) is [A].

## The view

The first view looks from the tower back at him, with the stern at the lower edge, and more at his place on the wave than at him, so that the wave stands still and he moves on it. When he comes near the stern the eye goes higher. For the first 2 s of a ride it stands beside him instead, with boat, rope and wave in it, and by 4 s it has swung round ahead of him. After running into the boat it stays for 1.1 s, or the hull would hide him.

## What the other places see of it

Nothing: the lagoon, the open sea, Mavericks and Pipeline drawn before and after are the same picture bit for bit, and questions to the sea take as long as before.

## Not done

The surf foil. Slashes, hits on the lip, pumping on purpose. Full turns on the small wave and on the longboard. Sound. A frame time on a real phone.

## Toward the boat, and the word in time

On the wave his nose points out by about a quarter of a radian, so to go in he has to turn further than to go out. With the help on, half a thumb inward therefore asks for more than half a thumb outward (`inn` in src/play/pocket.js), and it stops short of the boat (`deep`). Measured on the large wave over 12 rides, 3 s after the thumb moved: 0.5 m in and 0.4 m out against a thumb at rest, and nobody fell in 24 s. How much stronger it may be was settled by a half thumb that goes in and out for 20 s: with `inn` 0.4 only 35 of 48 rides stayed on the large wave, with 0.6 it is 46, with in and out alike 48. The medium wave has numbers of its own. On the small one in and out stay alike, for there a stronger one threw him more often. A full thumb held in ends at the boat after 4 to 5 s.

`Game.nearsBoat()` says in how many seconds the nose of his board meets the platform if he goes on as he does. Below 2.5 s, and while he does not turn away, the page says "Close to the boat. Turn away". It is a word only: nothing holds him back. Who turns out half a second after it stays clear in 14 of 16 rides, with the full thumb held in until then.

## From the finger to the ride

Behind the boat there is no wave of the plan (`plan.open`), so `c.wave` is null, and the controls make `line` only when there is one. `c.behind` tells them that there is a wave to steer on all the same; without it the thumb does nothing here with the help on, as it was until release 31.2. `line` is then the way of the thumb squared, half way 0.23, and src/play/pocket.js takes the root again. The settings were found with just that. A test that puts `line` in by hand sees nothing of all this: at least one has to go through src/input/controls.js (tests/boatwake.test.mjs, "the thumb itself"), and once per change a finger on the page.

## A held thumb, with help: one smooth law (after release 44)

Until then a thumb held for `waits` s (0.5 to 1.1) made his place travel on, and there were two switches: a thumb under 0.3 did nothing, and after a push out one inward did nothing for a while. Now the place follows the thumb twice softened (`felt()` in pocket.js): a part of the way out sets the place itself, near the whole way it travels on. Measured through the controls, 9 cases of a thumb on three boards, three sizes and both sides, as a mark from 0 to 1 (stays with a still, a half and a swung thumb; goes as far in 3 s as before; a full thumb held ends the ride after 7 to 13 s): on the starts it was fitted on 0.939, before 0.912; on four others 0.933, 0.927, 0.895, 0.922, before 0.909, 0.925, 0.899, 0.916. So level, a little better with a full thumb swung out and in, a little slower to go in. Not ridden by a person.

In the view of the controls (Ride) the place he makes for is drawn on the water, a blue line from his board: the further he is from it, the stronger.

## At Expert: a late hand, a carve, a thumb that wanders (for release 46)

Computed hands, through the controls, Bite, 37 degrees, board `wake`; no person. The hull of release 46 (`lead-hull51`) against the one before it (dev 7d7277d).

**Standing.** The calm hand above, 12 starts on each of the three waves, 24 s, how many of 36 stay up:

| late, s | hull before | hull of 46 |
|---|---|---|
| 0.2 | 32 | 33 |
| 0.25 | 27 | 21 |
| 0.3 | 16 | 6 |
| 0.4 | 0 | 0 (hull48) |

What the new hull loses is on the middle and the small wave. The quick hand holds him with either hull up to 0.1 s and with neither at 0.15 s.

**A carve out and back.** The same steering, its place going out and back to a beat of 2.7 s, 0.2 s late, big wave, weight half back. Asked to carve for 10 s and to run straight for 10 s, or the other way round, 24 rides: 0.57 m a second across the wave when asked, 0.23 when not; 24 stay up. So he can begin it and end it, and some sway of his own is left. He leans 13 degrees for it (95 of 100 moments), the thumb never comes near its end. Weight held still at half back: 10 of 12 stay up for 20 s; in the middle 9; a quarter forward 7. **Keep the weight back.**

**A thumb that wanders** is what costs him, not a late one. Mean time up of 20 s, 0.2 s late, holding a line; "small" is about 8 % of the way of the pad, reckoned, not measured on people:

| wander | behind the boat | Steamer, longboard |
|---|---|---|
| none | 20 | 13.8 |
| small | 15.2 | 15.1 |
| double | 7.8 | 13.9 |
| four times | not run | 11.1 |

Behind the boat only the sideways way of the thumb wandered here; fore and aft it costs next to nothing. At Steamer both did, on 8 waves the hand had not practised on. The likely reason: the strip that carries him is about 1.5 m wide. Not proven. Nothing in the balance or the physics was shown to be wrong, so nothing was changed, and the pad stays even at Expert.

**Twice wrong on the way, so that nobody repeats it.** (1) "He has to be caught within 0.1 s": true of one hand that had been trained for something else; the calm hand further up on this page already held him. (2) "Nobody gets the carve at Expert": that hand was a poor rider, and the game got the blame. A hand that fails shows nothing about the game until a better one has been looked for. Three ways of counting turns were wrong too: one never saw the first turn and so saw none; one took wobble from a late hand for turns; one took a slow drift for turns. What held in the end: ask for it, then do not ask for it, and compare.
## Long boards, a thumb out and in (for release 46 or after)

Nine-foot gun, ten-foot gun and longboard stood with a still thumb and tipped over as soon as it went out and in. New numbers for `LONG` and `LONG_SMALL`, no new law: chosen by a search on two starts, marked for the time he stays up and for how far across he goes, so that a dull board does not win. Checked on other starts, on two wave sizes between, and with thumbs the search never saw. Helped, hull of `lead-hull51`, both sides, three boards and five sizes together, 120 rides a line, 20 s, how many fell:

| thumb | before | now |
| --- | --- | --- |
| all of it out and in, 8 s | 112 | 13 |
| half of it, 8 s | 98 | 3 |
| all of it out and in, 5 s | 112 | 37 |
| in first, then out | 119 | 9 |
| half out and held | 0 | 0 |
| still | 0 | 0 |

He goes as far across as before or farther (big wave 1.5 m with all of the thumb, 1.1 m with half; before 1.5 and 0.9). Learn gains in the same way.

What is left: all of the thumb held toward the boat brings him to the boat, after 8 to 15 s (before 5 to 7), as on every board. All of it held away and he runs out of push after about 14 s, except on the nine-foot gun, which still tips over at 13 s, as before. Quick turns of 5 s still end in a fall: 18 of 40 on the nine-foot gun, 11 on the ten-foot one, 8 on the longboard. No person has tried it.

**Expert behind the boat since the frame (docs/audit/17.md).** A bench hand that keeps his place by the numbers of the pocket, 12 to 16 rides of 20 s, how many he stays on. Its strength is a share of those numbers, "late" the time between what it sees and its thumb.

| late, strength | before | with the frame |
|---|---|---|
| 0, 1 | 16 of 16 | 16 of 16 |
| .1 s, 1 | 16 of 16 | 4 of 16 |
| .1 s, .7 and .5 | 12 of 12 each | 12 of 12 each |
| .2 s, 1 | 0 of 16 | 0 of 16 |
| .2 s, .7 / .5 | 0 / 1 of 12 | 0 / 4 of 12 |

He answers the thumb sooner, so a hand set for the slower answer is too strong and swings him up. A gentler one holds him as before. .2 s late, like a person, nearly nobody stays on in either: that is as hard as it was. "Edge as the hill allows" plays no part behind the boat, where the water falls across him by 2 degrees.

**The same with other hands (27).** The last line of that table is true of that hand, not of the board. The calm hand of "At Expert: a late hand, a carve, a thumb that wanders", release 47.5 against the frame, 12 starts on each of the three waves, 24 s, up of 36:

| late, s | 47.5 | with the frame |
|---|---|---|
| 0.1 | 36 | 36 |
| 0.2 | 32 | 26 |
| 0.25 | 22 | 16 |
| 0.3 | 6 | 4 |

What it loses at 0.2 s is on the big wave (11 of 12, then 4; on 16 other starts 16, then 13). There a gentler thumb is now the better one, 16 starts, 0.25 s late: full strength 13, then 11; 0.7 of it 11, then 16; half of it 0, then 15. On the medium and small wave a gentle thumb lets him drop back, before and now, so the reach of the thumb was left as it is. With a thumb that wanders, 48 rides on three waves, up: small wander 42, then 39, double 30, then 23; with the better strength for each wave 42 and 42, 30 and 29.

The carving hands of that section stay up as before (47 of 48, 0.2 s late), swing less with the same thumb (0.40 m a second for 0.58) and sway less when not asked (0.13 for 0.23). Helped, Learn, the rope and letting go ride as before. No person has tried it.
