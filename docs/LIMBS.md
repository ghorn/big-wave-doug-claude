# Rider C: a body with weight in it

**Gone.** Rider C, `limbs.js`, `mind.js` and the link `body=C` are not in the game any more (since release 41). There is one surfer, the one of docs/RIDE.md. This page is kept for what was measured and for its sources; read it as the past.

`src/ride/limbs.js` is his body, `src/ride/mind.js` what he does with it. Options, "Rider on a surfboard", chooses him; A, the usual rider, is the default and is not touched by any of this. Only surfing on a surfboard has a rider C: on foils, lying down and under the wing everybody is as before. Links: `play.html?body=C`.

Marks: **[S]** read at the source. **[R]** remembered or from a second-hand summary, not checked at the source. **[A]** assumed. **[T]** tuned on this ride.

## The model

| Part | What it is |
|---|---|
| Board | the rigid body, hull and water of `docs/RIDE.md` as they were, unchanged |
| Trunk, head, thighs | one rigid body, 7.2 / 1.3 / 8.5 kg m² along, up, across, for 80 kg and 1.8 m [A, from segment masses of de Leva 1996, of which only head 6.94 % and trunk 43.46 % were seen, second-hand] |
| Arms | a second body he swings against the trunk: 0.7 / 1.5 / 1.5 kg m², at most 1 rad, 80 to 100 N m [A] |
| Legs | without mass; they push, never pull, between their shortest and longest length, up to a strength that depends on the bend of the knee, less when tired |
| Feet | a pressure point within the soles; friction 0.9 [A]; more than that and he slips. Foot straps (tow board) can pull with 200 N a foot [A] |
| Ankles and hips | 400 N m/rad across the board, about two thirds of m g l (Loram & Lakie 2002 and Casadio 2005 give 91 % and 64 % for quiet standing [R]); 700 N m/rad along it [A]. Tendons and tensed muscle answer without delay |
| Muscles | 0.04 s from nerve to force [R]; hips 160 N m [R] |

Between him and the board pass one force under his feet and one twist of his soles, and the opposite on the board. Nothing sets roll, heading, turning rate or speed. One help is older than he is and works for every rider: the "Help with balance" setting flattens up to three quarters of the small bumps under the hull (`EASY` in `src/ride/index.js`). It is not physics. All of the wave numbers below have it on in full, as the game does on the biggest waves; the table of chop has it off.

The books: `node tools/limbs.mjs book` lifts him and the board 50 m up and lets him kick with everything for 0.3 s, pushes up to 720 N.

| Steps a second | Momentum off by | Angular momentum off by |
|---|---|---|
| 480 (the game) | 0.002 of 244 N s | 0.0023 of 5.5 N m s |
| 1920 | 0.002 | 0.0006 |

The angular error shrinks with the step. The 0.002 N s does not; it is taken to be air on the board, which was not proved.

## The mind

- **Thumb left and right**: the sideways acceleration of his path. Centre is straight on, as long as the wave takes him along that way. Full is what he thinks he can hold. A held thumb goes on turning him. The lean that carries it is atan(a / g).
- **Thumb up and down**: weight forward and back; his feet follow. On flat water he stands with full weight either way on all ten boards from 4 to 12 m/s (tow boards 7 to 20), and with half a thumb of turn as well, but for the shortboard and the step-up at 4 m/s with the weight full back, which turn over after 4 s (`tests/weight.test.mjs` has part of this).
- **Too slow for the turn**: he means no more lean than a board turning at 0.8 rad/s could carry at the speed he will have in 0.8 s if he goes on slowing [T]. So he stands up out of a turn that runs out of speed. It limits what he asks of himself, not what the water does to him.
- He knows the steady turns of his board at nine speeds and five leans, and the best small corrections about each (a linear-quadratic regulator). They are worked out once for each gear, in about 2 s, in the pieces the loading bar already has.
- He is late: 83 ms from feeling to nerve [R: about 100 ms is usual for balance on a moved floor], and then the muscle. He works out where he will be by then.
- He asks his body only for as much of a turn as feet and hips can carry through over the next 0.67 s.
- **The counter move is written nowhere.** To lean right he must get the board out to the left first, and the regulator finds that by itself: 3 cm for a light thumb to 27 cm for a full one at 8 m/s, on flat water.
- In rough water he uses less of his feet for turning and keeps the rest for bumps (half of the way to the rail in calm water, a quarter where the deck jolts with 1.2 g) [T]. That is a choice he makes, not a force that holds him up.

He does **not** look at the bumps ahead. That was tried (slope of the water 0.25 s ahead on his path) and made him fall sooner on Mavericks, Nazaré and Pipeline, so it is not in. The older look ahead for the bend of the face, which readies his legs, is there for both riders.

Cost: about 0.2 to 0.3 ms a frame for his thinking, in Node on a cloud machine. Not measured in a browser or on a phone.

## Thumb against path

`node tools/limbs.mjs thumb`, shortboard, flat water, speed held by a pull:

| Speed | Thumb | Asked | Got | Radius | v²/a asked | Round after 1 and 2 s |
|---|---|---|---|---|---|---|
| 6 m/s | half | 2.4 m/s² | 2.4 | 14.7 m | 14.8 m | 13° and 36° |
| 6 | full | 4.5 | 5.1 | 6.4 | 7.3 | 24° and 73° |
| 8 | half | 3.1 | 2.8 | 22.0 | 19.7 | 12° and 33° |
| 8 | full | 6.1 | 6.0 | 9.8 | 9.7 | 23° and 67° |
| 11 | half | 2.4 | 1.7 | 67 | 48 | 5° and 14° |
| 11 | full | 4.9 | 3.6 | 32 | 24 | 9° and 28° |
| 14 | full | 3.6 | 2.1 | 89 | 52 | 4° and 14° |

Good to about 15 % up to 8 m/s. From 11 m/s on he gets 55 to 75 %: he settles short of the lean he means. A slow correction for it was tried; it brought more turn on flat water, none on the waves, and more falls, so it is not in.

## What limits the first second

Tried one at a time, on flat water and on the waves:

- **Up to about 10 m/s: his own plan was slow**, and he cared too little about a wrong lean. Both are quicker now: a full thumb at 7 m/s turns him 25° in the first second, before 15°.
- **At the speed of the biggest waves: geometry, for one.** The path bends by a / v. At 19 m/s even a lean of 45° turns only 30° a second. How much his caution in rough water costs there has to be measured again (see below).
- **Hardly at all**, on flat water: how heavy the board is to roll, the lateness of his nerves and muscles, how far ahead he checks a turn.

## Speed and chop

`node tools/limbs.mjs chop short C 0`, no help, chop of 1.8 s from ahead at the side, thumb at rest. Mean seconds stood, of 10:

| m/s | 0.1 m | 0.2 m | 0.3 m | 0.45 m | 0.6 m |
|---|---|---|---|---|---|
| 5 | 10 | 10 | 10 | 7.9 | 2.9 |
| 8 | 10 | 10 | 7.9 | 1.7 | 0.9 |
| 11 | 10 | 5.8 | 0.9 | 0.9 | 0.7 |
| 15 | 10 | 4.1 | 0.9 | 0.6 | 0.5 |
| 20 | 8.3 | 1.7 | 0.8 | 0.6 | 0.3 |

Rider A without help: 0.3 to 3.5 s everywhere. One regular train of waves, not a real sea.

## On the waves

**Earlier numbers for Pipeline, Mavericks and Nazaré were wrong**, for both riders: the bench never let go of the tow rope, so they were towed for the whole ride, and at the last two on a board with foot straps that the game does not give by itself. Those below let go 0.3 s after the start, as the game does, and use the boards of the game: longboard at Steamer Lane (and the shortboard for comparison), semi-gun at the other three. The settings of rider C were tuned on Mavericks, Nazaré and, for some, Pipeline; Steamer Lane was only looked at.

Up to 12 s, full help. Mean seconds stood, rider A / rider C; 32 waves at the tow spots, 16 at Steamer Lane:

| Spot | Thumb at rest | Trim | Carve |
|---|---|---|---|
| Steamer Lane, longboard | 11.8 / 9.9 | 6.5 / 9.5 | 4.7 / 7.1 |
| Steamer Lane, shortboard | 7.5 / 6.3 | 5.4 / 6.9 | 5.4 / 6.0 |
| Pipeline | 9.3 / 9.5 | 8.8 / 9.1 | 6.9 / 7.4 |
| Mavericks | 11.0 / 10.4 | 8.9 / 8.9 | 9.1 / 9.1 |
| Nazaré | 10.3 / 7.8 | 8.3 / 7.2 | 9.1 / 7.6 |

"Trim" is a player who watches and steers for the open face with 0.2 s of delay, "carve" one who turns up and down.

How far round after 1 and 2 s of a full thumb, median of 16, A / C. At Steamer Lane the thumb was up for 1.2 s, elsewhere it was held:

| Spot | Up: 1 s | 2 s | Down: 1 s | 2 s |
|---|---|---|---|---|
| Steamer Lane, longboard | 27° / 14° | 56° / 34° | 21° / 18° | 65° / 47° |
| Steamer Lane, shortboard | 35° / 23° | 50° / 38° | 26° / 20° | 55° / 40° |
| Pipeline | 10° / 1° | 34° / 8° | 22° / 12° | 58° / 37° |
| Mavericks | 2° / -1° | 10° / 3° | 7° / 6° | 20° / 15° |
| Nazaré | 1° / -1° | 4° / 0° | 3° / 4° | 12° / 13° |

So A turns more nearly everywhere. C stays up longer when he is steered on small waves, about as long at Pipeline and Mavericks, and less long at Nazaré.

**The nose.** On the big waves he used to go over the nose: his weight sat ahead of his plan until his toes had no more to give. Two things mended most of it: he sits back 0.1 rad at speed, and he feels weight that stays on the front foot and goes back until it is gone (EASY). With the thumb at rest that took him from 5.5 to 10.4 s at Mavericks and from 1.8 to 7.8 s at Nazaré. Sitting back 0.2 rad throws him in a second.

**The thumb's weight at speed.** On big waves the controls pass on only about 0.2 of a full thumb of weight back. That lifts the nose by 1° at Mavericks and 2° at Nazaré. At Mavericks it costs nothing (10.4 s); at Nazaré he then stands 4.6 s and not 7.8. Four times the old effect of the thumb is what is in; more than that threw him.

## The first second of a turn on a big wave

Checked on 24 waves a spot that no setting of rider C was tuned on, in the water of release 20, semi-gun, full help. Degrees further round than on the same wave with the thumb at rest, median after 0.9 and 2 s, A / C:

| Spot | Up: 0.9 s | 2 s | Down: 0.9 s | 2 s |
|---|---|---|---|---|
| Pipeline | 12 / 4 | 38 / 16 | 13 / 7 | 54 / 38 |
| Mavericks | 4 / 3 | 22 / 18 | 2 / 2 | 10 / 8 |
| Nazaré | 3 / 2 | 12 / 12 | 2 / 2 | 11 / 7 |
| Jaws | 5 / 4 | 20 / 14 | 3 / 3 | 15 / 9 |

What is possible at all: a body 1.1 m above a board that it steers by leaning, with at most 0.55 rad of lean and 2° the wrong way first, gets at best 7° in 0.9 s at 17 m/s and 10 to 13° at 10 m/s (a linear model on flat water, so a guide and not a proof). So at Mavericks, Nazaré and Jaws both riders are within a few degrees of the ceiling: at that speed a turn takes its time. At Pipeline rider C leaves much of it unused.

There his caution holds him back: riding straight along a side slope already loads his upper edge, and that counts against the share of his feet he gives to a turn. Counting only what is left beyond the straight ride turned him 22° and not 16° in 2 s, but he fell sooner (thumb held 5.0 and not 5.5 s, trim 8.1 and not 8.6). Doing it only in the first moment of a turn gave 2° more in 0.9 s, and 7.5 s with trim. Neither is in.

## Up a small wave with a full thumb

At Steamer Lane a full thumb held up the face took him past the crest at 5 m/s and over the nose. As rider A does, he now turns up the face no faster than 0.4 rad/s once he points well up it (CLIMB; only with help, and in full only from 1.2 rad off straight down, so the start of the turn stays quick). On 24 waves not used for choosing it, longboard: 15 falls by lost balance before, none now; stood 6.2 and not 4.5 s (rider A 6.2); round by 10° after 0.9 s as before, 44° and not 48° after 2 s. Now the ride ends because he has no speed left, as it should for one who only goes up. The shortboard gains less: up and down together 4.6 and not 4.2 s. At Pipeline, Mavericks and Jaws nothing changes that is more than chance. (Measured before he stood up at the top, see the end of "Weight back, and linking turns": in the water of release 21 with that, held thumb up on the longboard, he stands 6.0 s and mostly loses his balance at the top.)

## Keeping his line with the thumb at rest

The table under "On the waves" stopped at 12 s and so hid the largest gap to rider A: at Steamer Lane with the thumb at rest the wave got away from C after about 10 s. Two reasons, both that he went by his path over the water and not by his nose. He starts with the nose 43° across the wave but still slides at 30°, and kept the 30: out onto the flat, down to 5.5 m/s. And later, when the wave pushed him along, his nose climbed to 45 to 53° while his path stayed at 30, so he did not notice that he was going up to the crest, where he stalled. Now he keeps the nose, a little more firmly (1.2 and not 0.8 per second).

Mean seconds stood, thumb at rest, 24 waves not used for choosing any of this:

| Spot | Limit | C before | C now | A |
|---|---|---|---|---|
| Steamer Lane, longboard | 25 | 9.9 | 17.9 | 19.0 |
| Steamer Lane, shortboard | 25 | 7.4 | 8.7 | 9.6 |
| Mavericks | 12 | 8.8 | 10.2 | 10.2 |
| Nazaré | 12 | 8.8 | 9.4 | 10.6 |
| Jaws | 12 | 10.0 | 9.9 | 10.8 |
| Pipeline | 12 | 8.5 | 8.5 | 8.8 |

## Weight back, and linking turns

**Weight back** took his feet back with it, some 8 cm. When the board then braked, his toes had 3 cm left and not 11, and he went over the nose. Now the feet stay and only the weight goes. Full weight back (0.22, what the thumb gives there), thumb otherwise at rest, 24 waves not used for tuning, limit 12 s: Nazaré 5.2 to 6.9 s, over the nose 7 to 2 times; Mavericks 9.3 to 9.7 s. Half back: Nazaré 8.0 to 8.8, Mavericks 9.6 to 10.1. At Nazaré he still stands longer with the thumb at rest (9.4).

That is mostly physics. His feet are in straps, so the middle of their pressure can go from 0.59 m behind to 0.11 m before the point he is balanced about, and no further. With the thumb at rest it lies at -0.23 (median over the rides), the middle of that range, and swings by 0.18 to either side. Every shift of weight takes from the room on one side, and then a bump takes him to the end of it: he falls back, or is flung forward after. Before that was mended he fell off that way in 17 of 24 waves with full weight back. In rough water he now sits back only half as far (WEIGHT[3], over the same range of roughness in which he leans less, FEET): full back 6.9 to 8.3 s, half back 8.7 to 9.1. Not sitting back at all in rough water would give the 9.4 back, but then the thumb would do nothing there. Measured on Nazaré and Mavericks; at Mavericks the change is chance (9.9 to 10.0 and 10.2 to 10.1, 16 waves).

**Letting go on the way up.** At Steamer Lane the thumb let go with the nose 30 to 35° up did not end the turn: he still leaned 0.5 rad, needs about 0.7 s to come off the rail, and in that time the nose ran on to 62 to 87°. There the board has 3 to 4 m/s through the water, hardly turns, and he falls or the wave leaves him. So the limit on turning up the face (CLIMB) is now full from 0.4 rad up and not from 0.8. 24 waves not used for choosing it, longboard, 20 s at most: up to 45° and let go, 8.9 to 10.2 s; up to 68° and let go, 6.7 to 7.6; full thumb held, 17.0 to 19.9; let go at 30°, no better (9.7 and 9.5). A full thumb turns him as far in 2 s as before, there and at the big spots. Tried and dropped: coming upright faster (little), leaning on until he has the lean he meant (it threw him off everywhere), asking for less at rest after a steep turn (nothing), turning up less steeply when slow (little). A turn far out on the flat still costs him nearly all his speed.

**Half a thumb where he can lean only little.** Fast, in rough water and on big waves the most he may lean falls to 0.2 to 0.4 rad. The thumb used to ask for a share of that, so half a thumb asked for next to nothing. Now it means a turn: a share of the lean of 0.6 rad (WHOLE, a choice), which meets the limit softly. A full thumb is the limit, as before; where the limit is above 0.6 nothing changes. In the real game, thumb on the pad half way out, 24 or 20 waves not used for choosing it. Degrees turned up the face in 2 s, against a thumb at rest (medians): Pipeline -2 to 2, Waimea 6 to 9, Mavericks 16 to 20, Steamer 7 to 10. Seconds he stands: Steamer 20.0 to 22.0, Pipeline 8.9 to 9.0, but Waimea 10.3 to 9.7 and Mavericks 10.3 to 8.8 (chance reaches 0.9 there). Turns to and fro with six tenths of a thumb: Mavericks 10.0 to 11.1, Pipeline 8.3 to 8.7, Waimea 9.8 to 10.0, Steamer 14.4 to 14.2. Rides with a full thumb are the same to the step. Tried and dropped: letting his feet go nearer to the rail (FEET 0.5 to 0.58 and 0.65). A full thumb then turns him 5 to 13 degrees further in 2 s on big waves, but there he falls 0.7 to 2.6 s sooner, and so does a player who turns by eye.

(Out since 31 December: GENTLE belonged to the steering before the laws, and no thumb of a player asked for it any more. What follows is how it was.) **A small thumb.** With the thumb at rest he keeps a line. The first touch used to drop it, and that worked as a switch: at Waimea a tenth of the thumb turned him as far in 2 s as all of it, at Steamer and Pipeline a tenth up let him point 3 to 4 degrees lower. Now a small thumb moves the line, as fast as the lean it asks for would turn him and to at most 0.35 rad ahead of his nose (where a bump has turned him further than that the line stays; when it did not, a touch of the thumb cost him 30 degrees after a push from the side), and up to 0.3 of the turn that goes over into the free turn (GENTLE, as for rider A). 24 waves not used for choosing it, seconds he stands, before and after: Steamer, a tenth up 12.8 and 18.0, two tenths up 13.4 and 18.0, three tenths up 16.0 and 17.8, two tenths down 9.7 and 12.6. Mavericks, a tenth up 9.7 and 10.5 (chance reaches 0.7), two tenths up 9.6 and 10.9 (0.7), three tenths up 10.5 and 9.9 (0.8). Pipeline and Waimea change by 0.6 at most. The price: up to three tenths he turns less than before on big waves, at Mavericks two tenths up give 5 degrees in 2 s and not 15. From half a thumb on all rides are the same to the step. Still weak: pushed hard to the side with two tenths of a thumb held, he comes back only in part (flat water, 8 degrees short after 1.8 s).

**He leans further than he means, on big waves.** With the thumb full down at Mavericks, Waimea and Jaws he leant 0.34 to 0.40 rad where he meant 0.25, for seconds, and turned up to twice as fast as planned. At Steamer Lane he did not. The turns he knows were trained on flat water; on a fast, curved face the board turns more (that this is the cause is a reading of the numbers, not tested by itself). The room he keeps for bumps was used up without his knowing, and at Mavericks 14 of 24 rides with the thumb full down ended off the rail. Now he feels the difference, mean over 0.25 s, and means that much less, from 8 m/s on and in full from 13 (HEAVY). 24 waves at each of Pipeline, Waimea, Mavericks, Nazaré and Jaws, seconds he stands, change and its standard error: full down 0.67 (0.11), turning by eye 0.38 (0.16), full up, half up, to and fro and at rest within 0.12. Falls off the rail of 120: full down 45 to 29, by eye 50 to 37, full up 39 to 32. Full down at Mavericks 5.0 to 6.1 s. Steamer does not change. The price: up the face he turns 0 to 4 degrees less in 2 s on big waves (Mavericks, full thumb, 23 to 20). At all speeds alike it cost Steamer 4 degrees and 1.1 s with half a thumb. Only in turns down the face it brought half as much.

Tried and dropped: letting his feet go nearer to the rail only for the first second of a turn. On the first 16 waves at Pipeline a full thumb turned him twice as far; on 24 others at each big spot nearly every kind of ride ended 0.3 to 1.3 s sooner.

**Turning at the top.** From full thumb up to full thumb down the nose first goes 20 to 35° further up, for rider A too. Much of that is physics: his weight must get to the other side of the board, so the board must run out under him. In the linear model above, at 7.7 m/s, the least is 13° from a lean of 0.45 rad and 3° from 0.25. So it does not help to turn harder; it helps to come up with little lean. With help he now stands up out of the turn between 40 and 69° up from straight down (CLIMB). A player at Steamer Lane, longboard, who gives full thumb up and down, sees with 0.2 s of delay and rests 0.3 s between turns; 24 waves not used for tuning, limit 20 s:

| He turns down | Never got into a second turn | Stood |
|---|---|---|
| halfway up the face | 9 of 24, now 0 | 5.7, now 6.7 s |
| two thirds up | 15 of 24, now 8 | 5.0, now 5.7 s |

The price: a full thumb up turns him 34° in the first 2 s and not 49; the first second is the same. Letting him lean less when slow as well (SPIN 0.65, not 0.8) gave half a second more, but took 12° of 67 from a full turn on flat water at 8 m/s, so it is not in.

## A full thumb is a turn, a corner is the way out

Whoever pushed to the rim up the face went over the back of the wave, at Steamer Lane after 6 s on every wave. Now, as with rider A, near the crest his nose goes to the line along which the wave still carries him, and the thumb turns him as far as that (NIGH in src/ride/rider.js; since the laws came only on the surf foil). Where that begins depends on how far he is in front of the steep water and how fast the crest gains on him. It is help: with the dial at Raw it is gone. The way over the back is a corner of the pad, up the face with the weight back. The controls tell it as `over`, 0 to 1; at 1 the thumb is left alone.

24 waves a spot, not used for tuning. A player who only knows full thumbs, up and down, sees with 0.2 s of delay and turns down at that height of the face (1: the foot). Steamer 20 s at most, the others 12:

| | Turns begun, before | now | Stood, before | now |
|---|---|---|---|---|
| Steamer, longboard, at 0.5 | 3.8 | 6.1 | 6.7 s | 8.9 s |
| at 0.35 | 1.9 | 6.7 | 5.7 | 12.1 |
| at 0.2 | 1.1 | 6.8 | 5.4 | 16.0 |
| Steamer, shortboard, at 0.35 | 2.4 | 5.5 | 5.1 | 7.2 |
| Mavericks, at 0.35 | 6.6 | 6.6 | 8.3 | 9.0 |
| Nazaré | 4.2 | 5.3 | 7.3 | 8.0 |
| Pipeline | 3.0 | 3.3 | 6.8 | 8.2 |

A full thumb held up all the time at Steamer: 17.0 s and not 6.0, and at the end he is behind the crest on 8 of 24 waves, mostly because the wave leaves him behind late in the ride. On a shortboard there it still leaves him behind every time.

On big waves (faces over about 5 m: ocean.size from 11 to 18) it begins later, with the nose 0.6 to 1 rad up and not 0.4 to 0.8. Begun as early as on small ones, a full thumb up turned him there only 7 to 12° more in 2 s than a thumb at rest; now it is 14 to 17° as before the rule. That costs about 1 s: with the thumb held up he stands 8.2 s at Mavericks, 7.2 at Nazaré and 8.3 at Jaws, and 7.0, 6.4 and 7.6 before the rule. At Pipeline, which counts as small here, the turn is down from 12 to 7°.

Not good yet: over the back he comes upright and stands for about 2 s more; then, slower than 3 m/s behind the wave, he falls. Letting him turn on over the top, or steering him straight out, made it no better.

### The line on small waves

On the boards with the true bend of the tail he lost the wave sooner at Steamer on the longboard: with the thumb at rest he stood 14.1 s and not 16.4, with half a thumb up 19.4 and not 22.2 (24 waves; rider A lost 1 s). From 4 to 8 s his nose stood about 6° above the line he kept, he was slower than A (5.6 m/s, A 6.3) and fell behind. Such a wave turns the nose up faster than a big one. Now he comes back to his line quicker there (SMALL in mind.js); where ocean.size is 10 or more nothing changes.

Quicker alone he stood longest, but swung past the line: asked for 9° on flat water he turned 17 to 24° and back, on the shortboard at 8 m/s ever wider. So he counts the turn he means already, 0.6 s ahead, without the lean that he needs all the time to hold the line (mean of 1 s). By the turn he feels instead of the one he means it got worse: it comes too late.

Steamer, true boards, 40 waves that none of this was chosen on, 25 s at most: change in s stood, ± standard error, and how far his first swing goes on flat water at 6.5 and 8 m/s when the line moves by 9°:

| | Thumb at rest | 0.2 up | 0.5 up | Longboard | Shortboard |
|---|---|---|---|---|---|
| Before, s | 13.9 longboard, 8.5 shortboard | 16.6, 8.7 | 20.2, 9.6 | 11°, 9° | 14°, 10° |
| Quicker alone | +2.2 ± 0.3 | +2.1 ± 0.3 | +0.9 ± 0.3 | 18°, 17° | 24°, 18° |
| 0.6 s ahead, as it is now | +1.5 ± 0.4 | +1.7 ± 0.5 | +1.4 ± 0.3 | 13°, 10° | 14°, 11° |
| 0.8 s ahead | +1.1 ± 0.5 | +1.7 ± 0.4 | +1.3 ± 0.2 | 11°, 10° | 12°, 9° |

On release 26, 32 waves more: at rest +1.6 ± 0.3 s, 0.2 up +1.3 ± 0.4, 0.5 up +0.7 ± 0.2, short taps +0.4 ± 0.2, full up -0.3 ± 0.2, full down 0.

On big waves (Pipeline, Waimea, Mavericks, Teahupoʻo, 24 each) it was no use: at rest -0.45 ± 0.17 s.

At Teahupoʻo and at the Wedge, where he had not been measured, he stands about as long as rider A (24 waves, true boards, A / C): at rest 7.9 / 7.6 and 4.5 / 4.5 s; half up 6.9 / 7.6 and 5.5 / 5.3; full up 5.9 / 7.2 and 5.9 / 5.1; full down 3.9 / 4.6 and 3.2 / 3.1; by eye 6.0 / 7.3 and 3.6 / 3.7. Behind the ski at the Wedge he stands 7.7 s at rest and 5.5 with the thumb full down (32 waves).

### Long boards

From one full turn into the other the longboard often rolled over under him. He now leans it to 0.9 of what he could (LONG in mind.js: from 2.3 m of length, in full from 2.7: longboard and the two guns; semigun and shorter as before). Why it takes a long board was not looked into. Release 26, 32 waves, change in s stood ± standard error:

| | Full thumb to and fro, 2 s each | 1.2 s each | Full down | Half up | At rest | Turning by eye |
|---|---|---|---|---|---|---|
| Longboard, Steamer | 8.6 -> 12.6, +4.0 ± 0.6 | 11.9 -> 15.9, +3.9 ± 0.5 | +0.2 | +1.0 ± 0.3 | +0.2 ± 0.1 | -1.0 ± 0.5 |
| Gun, Waimea | +0.6 ± 0.3 | | +1.0 ± 0.3 | | 0 | +0.5 ± 0.2 |
| Gun 9'0, Mavericks | +0.3 ± 0.3 | | +0.8 ± 0.2 | | | |

The longboard rolled over in 7 of these 64 linked rides and not 23. Price: the full turn down is 64° in 2 s and not 72; up the face 15 and not 16 in 1 s. With 0.85 it was no better.

### Helped

C was made and measured with Learn. In Helped (dial G at 0.625) a full thumb up the face took him over the back in 4 to 6 s: the rule near the crest and the slower turn up the face were scaled by the dial, so a third of the thumb always stayed. Both now follow the curve that rider A has (`near()` in mind.js: whole from G = 0.6, none at 0.125, so none in Raw). Learn is as before. 16 waves each, release 26, Helped, s stood:

| | Full thumb up | Half up | To and fro, 2 s each | Down | At rest |
|---|---|---|---|---|---|
| Longboard, Steamer | 4.5 -> 24.8 (runs end at 25) | 8.3 -> 19.5 | 4.5 -> 14.2 | +0.2 | -0.4 ± 0.3 |
| Shortboard, Steamer | 3.9 -> 16.2 | 5.9 -> 11.2 | 3.9 -> 9.7 | +0.3 | -1.0 ± 0.5 |
| Shortboard, Pipeline | +0.9 ± 0.5 | +0.3 ± 0.3 | -0.1 ± 0.1 | +0.2 | 0 |
| Gun 9'0, Mavericks | -0.3 ± 0.3 | 0 | +0.2 ± 0.1 | 0 | 0 |

### A thumb held up the face of a big wave

It should mean: level off high along the wave and let it run. The rule near the crest did more: it turned him back down against the thumb, then let go, and he swung. On big waves (from ocean.size 11, in full from 18: Waimea, Mavericks, Nazare, Jaws) the thumb now has a ceiling (HIGH in mind.js): as much lean as leads him to a line high along the wave, and no more. The idea is rider A's; the numbers were chosen for C on 18 waves at Steamer. Release 27, 24 other waves each, s stood, change ± standard error:

| | Full thumb up | Half up | To and fro, 2 s each | Turning by eye | Full up, Helped |
|---|---|---|---|---|---|
| Gun, Waimea | +1.7 ± 0.5 | +1.2 ± 0.5 | +0.3 ± 0.4 | +1.7 ± 0.4 | -0.4 ± 0.4 |
| Gun, Nazare | +1.8 ± 0.6 | +1.3 ± 0.3 | +0.8 ± 0.4 | +1.2 ± 0.6 | +0.3 ± 0.4 |
| Gun 9'0, Jaws | +1.4 ± 0.5 | +1.8 ± 0.5 | +0.2 ± 0.3 | +0.4 ± 0.2 | +1.3 ± 0.4 |
| Gun 9'0, Mavericks | +0.2 ± 0.8 | +0.5 ± 0.7 | -1.2 ± 0.4 | -0.1 ± 0.7 | +1.6 ± 0.8 |

On 24 more waves (release 26) Waimea gave +1.6, +1.3, +0.4, +1.5, Mavericks +0.4, +0.2, +0.3, 0.

These numbers were measured while he went by an old speed of the crest as long as the thumb was held. With the speed refreshed (24 further waves each, change against that): full thumb up +0.2 to +0.5 ± 0.4 to 0.6, to and fro +0.1 to -0.3 ± 0.1 to 0.3.

On smaller waves only long boards have it (LONG: from 2.3 m, in full from 2.7). As it was it made the held thumb steady at Steamer, but turns to and fro lost about 3 s: he came out of the first turn low on the face. Sparing the later turns did not help, nor letting the ceiling in after 1 to 3.5 s. What helped is a free first swing: the line begins 2 rad higher and comes down over 0.6 s. Longboard, Steamer, 32 waves not used for choosing:

| | s stood before | after | change | leans more than 10° against the thumb |
|---|---|---|---|---|
| Full thumb up | 24.3 (runs end at 25) | 24.9 | +0.6 ± 0.5 | 33 -> 11 % of the time |
| Full up, Helped | 24.9 | 24.9 | 0 | 36 -> 12 % |
| Half up | 21.8 | 23.3 | +1.4 ± 0.5 | 15 -> 11 % |
| Turning by eye | 18.9 | 21.9 | +3.0 ± 0.9 | |
| To and fro, 2 s each | 13.0 | 12.3 | -0.7 ± 0.7 | |
| To and fro, 1.2 s each | 16.1 | 16.5 | +0.4 ± 0.5 | |

On the 32 waves where the 0.6 s was chosen: full up 0, to and fro -0.9 ± 0.8; with 0.8 s 3 of 32 went over the back. The longboard at Pipeline (with 0.8 s): +0.4, -0.1, +0.3 ± 0.2. The shortboard gained nothing (against the thumb 23 -> 21 %, full up -1.6 ± 1.2 s) and keeps the old rule.

He cannot do without some lean against the thumb: with it held to a true 0.15 rad he went over the back in 22 of 32 rides at Steamer (24.9 -> 10.2 s), and at Jaws lost 1.8 ± 0.7 s. The first second of a full thumb is the same turn as before, 15°. Then the nose goes on to 32° (before 35) and at 3 s is back at 6° (before 11).

Why he gets no higher: on the longboard he is in balance at 0.3 of the height, nose 43°, 6.9 m/s. Higher up it is steeper, he gains speed, runs ahead and slides down; to stay at half height he would have to point about 55° up and do about 7.6 m/s, both at once (estimate). The shortboard slows down there: its drag at 5 m/s is more than the slope gives.

At Pipeline half a thumb up lost 0.6 ± 0.2.

Learned limits at speed: at 17 m/s and more turns() gives up too early (steps of 0.25 rad): the shortboard at 22 m/s learns 14°, with smaller steps 38°. Tried on 24 waves each at Waimea, Mavericks, Nazare, Jaws and Pipeline: within 0.3 s, the feet slip first. Not taken, it makes the learning longer.

### His weight on small waves

High on the face at Steamer the shortboard lost speed (0.3 to 1.3 m/s each second) though the slope was steep, and he fell behind or went over the back. It was his weight: with the thumb held forward too he stood 14.1 s and not 11.0, held back 6.2. So on small waves he now moves it forward by himself while he runs along the face (FORTH in mind.js: 0.4 of the thumb's fore, from 0.4 rad off straight down the wave, in full at 0.8). All the time was worse: he dived with the nose in 10 of 24 rides to and fro. What the thumb asks fore or back takes its place. Steamer, 24 waves not used for choosing, s stood:

| | Full thumb up | At rest | To and fro, 2 s each | Turning by eye | Full up, Helped |
|---|---|---|---|---|---|
| Shortboard | 14.0 -> 18.0, +4.0 ± 1.0 | +1.6 ± 0.3 | +1.1 ± 0.3 | 11.5 -> 15.2, +3.6 ± 0.9 | +2.8 ± 1.2 |
| Longboard | -0.1 ± 0.1 | -0.1 ± 0.2 | 11.9 -> 15.8, +3.9 ± 0.6 | | |
| Fish | +0.6 ± 1.2 | +0.7 ± 0.3 | | | |

The shortboard leans more than 10° against a full thumb 16 % of the time and not 24. He rides lower on the face, 0.36 of its height and not 0.45. At Pipeline, Waimea, Mavericks, Nazare and Jaws it changed -0.4 to +0.3 s, mostly within the error, so it is off there.

### A thumb held still

It should give a steady answer. On release 30 it often did not: what keeps his line and what minds the crest worked at once, and could lead him against the thumb. Now (STEADY in mind.js) they may take from the lean the thumb asks for, never add to it. On big waves that comes and goes over 0.5 s and ends at 0.3 of the thumb's lean to the other side. A thumb held still at 0.15 to 1, each way, for 3 s from 1.5, 2.5 and 4 s, at Mavericks, Waimea, Pipeline and Steamer, 432 rides:

| | before | after |
|---|---|---|
| led against the thumb at some time, share of rides | 52 % | 35 % |
| the same at Mavericks and Waimea | 47, 53 % | 30, 22 % |
| the nose goes to and fro, half thumb; full thumb | 3.5°; 7.3° | 1.6°; 4.0° |
| the body leans to and fro | 8.3° | 5.1° |
| fell while the thumb was held | 6 % | 7 % |

Up the face he turns 13° and not 9° for half a thumb, 15° and not 9° for a full one. Three quarters and full still give the same there.

He is still led against it, and must be. With nothing to the other side a full thumb took him over the back: the longboard at Steamer stood 5.8 s and not 23.3, the shortboard 5.0 and not 14.3. A steep face turns the board up by itself, and to run along it he needs some lean against that. On a small wave he needs all of it, and at once, so at Steamer nearly nothing has changed; with 0.1 for 0.3 he stood 1.4 ± 0.8 s less at Mavericks. A thumb drawn out less than about a quarter moves only the line he keeps, and for that he leans either way: without it a tenth of the thumb let him swing 23° off after a push from the side, more than with no thumb at all.

More room to the side for his feet (0.4 of the board's width for 0.3) gave nothing: he rolled more and stood no longer.

### A larger thumb, a larger turn; and slow is low

On a big wave a half, three quarters and a full thumb up the face all gave the same small turn, because the line he may be led to was the same for all. Now a thumb past 0.4 may first turn him further, up to 0.35 rad for a full one, and between 0.5 and 2 s of holding that goes back to the line as it was. Nose turned after 3 s of thumb, 16 waves not used for finding it, thumb pressed 1.5 s and 4 s after standing up, half / three quarters / full: Mavericks 8, 9, 9° before and 8, 10, 13° now; Waimea 4, 5, 6° and 4, 6, 8°; Jaws 9, 8, 8° and 9, 10, 19°. At Waimea that is still hardly to be seen. Falls in the hold: the same. Held for the whole ride (24 other waves) he stands 0.9 ± 0.4 s less at Jaws, where he goes over the back on his feet more often (12 of 24 for 8), and within the spread as long at Waimea and Mavericks. Without the going back he stood about 2 s less at Waimea and Mavericks (measured with a truer hull edge that is not in release 31).

A longboard at Steamer held a full thumb along the wave for ten seconds, slowed from 8 to 6 m/s high on the face, came off the plane and fell over the back. Now the line points lower the slower he is (0.4 rad at 5.5 m/s, nothing at 8). On 24 waves not used for finding it, 30 s at most, he stood 25.5 s for 22.1 with a player who turns by how high he is on the face, 26.1 for 23.6 with one who goes by the crest, 28.3 for 28.9 with the thumb held. The same line for shorter boards there cost them 4 to 5 s with the first of these players, so they do without. Taking the thumb away where it turns him past straight to shore changed no ride's length by more than 0.1 s: when that happens he has lost the wave already.

## Against surfers

| | Yaw rate | Yaw in one bottom turn |
|---|---|---|
| Shormann & in het Panhuis 2020 [S], [PLOS ONE](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0232035), 6.2 to 8.8 m/s | 1.7 to 1.9 rad/s | 1.2 to 1.6 rad in 0.8 to 0.9 s |
| Gately 2017 [S], [doi 10.1557/adv.2017.107](https://doi.org/10.1557/adv.2017.107), experienced, 7.2 m/s | 1.9 rad/s | 1.7 rad in 0.9 s |
| the same, intermediate, 5.3 m/s | 1.0 rad/s | 0.9 rad in 0.9 s |
| Rider C, flat water, full thumb, 8 m/s | about 0.75 rad/s, held | 1.2 rad (67°) in 2 s, of which 0.4 in the first |

Once he turns he turns somewhat slower than an intermediate. He gets there much more slowly than any of the surfers measured: 0.4 rad in the first second against their 0.9 to 1.7. Part of that may be flat water, where they had a drop down a face; how much was not measured.

## Not done

Looking at the bumps ahead; pumping; airs; what fear or tiredness does to his choices; the other help dials (balance, hips, sheet), which he does not read; any measurement on a phone.
