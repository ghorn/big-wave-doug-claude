# Touch controls and the balance test page

Your thumbs move a rider's weight, not a car. This folder holds nine ways to do that for surfing, surf foiling and wing foiling, and a page to try them on: `playtest.html`. **The page rides on the real ride (`src/ride/index.js`) if it is there**, on plain practice water, not on the game's waves. Without it a stand-in (`src/input/standin.js`) rides, and the page says so. Nothing in the ocean code imports any of this.

```
npm start, then open /playtest.html
node --test tests/input/*.test.mjs                       the checks, a few seconds
node tests/input/pilots.mjs 6 wing                       simulated riders, all schemes and presets
node tests/input/waves.pilots.mjs surf 20                 simulated riders on the real ride and the four breaks (needs src/ride/)
node tests/input/browser.mjs all [folder for pictures]   the page with real multi-touch events, about 3 minutes
node tests/play/keys.browser.mjs [folder for pictures]    the game with keys and the mouse
```

## Using it in another page

```js
import { createInput, schemes } from './src/input/index.js';
const input = createInput(element, { scheme: 'one', swap: false, assist: 'learn' });
input.set('wing', 'stand');                              // board and phase
input.update(dt, { heading, speed, stance, tack });      // each step; heading as in the pose, needed by Look and lean
ride.step(t, dt, input.intent);                          // later: input.use('bar'), input.swap(true), input.dispose()
```

- `element` may hold buttons: they keep their touches. So does anything marked `data-no-ride`.
- `schemes` lists id, name, idea, kinds and three teaching lines. `linesFor(id, kind, { swap, rise, gas })` words them for one board and these hands.
- `assist` is `learn`, `ride`, `raw`, `expert`, or your own `{ G, B, H, S }`, each 0..1 with 1 the most help.
- `speed` is needed: it sets how far he may lean. `tack` is for wings: +1 with the wind from the right, -1 from the left; `tackOf(pose, heading)` reads it from the pose.
- The scales are those of the real ride (`fit.js`). For the stand-in pass `real: false`.
- After `swim` or `fallen` the thumbs take hold over a quarter second.
- `intent.deed`: his next deed, for one step, else null: `letGo`, `stand`, `lie`, `flag`, `grab`, `climb` or `bail` (`DEEDS` in `src/input/deed.js`). The ride says what he can do now in `ride.deed` (null while he is in the middle of one) and in `ride.bails` whether there is anything to bail from: a body surfer has no board, so he has no button at all while he rides. The game hands it on with `input.can(can(ride, mode))`. The button names only what the ride offers.
- One button does his deeds: the round one, `input.press(true / false)`, Space, Enter, a gamepad's first button. The rope has no button: a touch anywhere lets it go once that works, and a line says so. Stand up and Get on happen at the touch; Lie down, Sit down, Flag wing and Grab wing when a tap is let go. Once the board is slow the button says Sit down instead of Lie down, and it is there for a moment after a ride that ended well. For 0.6 s after he let go or stood up by himself a press was still meant for that and does nothing. Bail has a button of its own, `input.bail(true / false)`, or B: one tap, at once, always in the same place, in the corner below the other. A tap that comes while he is halfway to his feet is remembered for 0.5 s. (Until release 20 the one button was held for it; in the slow first second of a ride that did nothing, and nobody knew why.)
- `intent.action` is 1 while held, as before, for a ride that knows no deeds (then its mode names the deed and there is no bail) and for the deeds at the touch.
- In the phases `swim` and `fallen` the body is limp and only the action counts. A scheme that does not fit the board gives way to the board's first one and comes back later.
- With several steps in one frame, pass each step's own time as the third argument of `update`, in ms on the page's clock.

## The schemes

In the schemes "Body" is the left thumb and the power the right one; the game and the test page swap them for the wing. Up is away from you. The pads have fixed places (see Fingers). Pumping is always strokes of a thumb, never a button.

**A foil climbs like an aeroplane:** thumb down (pull) lifts the nose and he flies higher, thumb up pushes it down. The owner of the game asked for this after playing the other way round. On the wing thumb down pulls and thumb up eases, and the left thumb holds the wing, the right one the board (the owner's wish too, after playing; `pick.swaps` and `gas` in src/play/main.js. The schemes themselves are written the other way round). Both can be turned round under More settings (`rise`, `gas` in `createInput` and `setup`). This was chosen by one fresh test player, a program and not a person, that was about 80% sure of the height and 65% of the power. The mix (one each way) was the worst. In One thumb he also stands tall as he rises.

| Scheme | Boards | Thumbs | Idea |
|---|---|---|---|
| One thumb | surf, surf foil | 2 axes | Point your weight. Shoulders and knees follow |
| Body and power | wing | 2 + 1 | One thumb rides, the other is the power: up pulls the wing in |
| Two feet | all | 2 + 2 | Each thumb is a foot. Together: lean, crouch, power. Against each other: nose up or down, twist |
| Hips and shoulders | surf, surf foil | 2 + 2 | One thumb below the waist, one above: twist and crouch are yours |
| The bar | all | 2 + 2 | Both thumbs hold one bar: move it, turn it, squeeze it. Has no main hand, so swapping changes nothing |
| Look and lean | surf, surf foil | 2 + 2 | One thumb picks a compass direction and he works out the turn |
| Body and wing | wing | 2 + 2 | The second thumb is the hands: power and swing |
| Point the pull | wing | 2 + 2 | Point where the wing should pull; how far is how hard |
| Catch the fall | surf, surf foil | 2 + 2 | He never stands by himself. A thumb is a push, small and early |

A scheme is one pure function in `schemes.js`: two thumbs in, one intent out. It knows nothing of water, boards or pixels.

### Lying down all the time

For the boogie board, body surfing and a lounger there is the kind `lie` (`input.set('lie', phase)`; the game picks it when `ride.gear.lies` is set). Nothing in it says Stand.

| Scheme | Thumb | Sideways | Up | Down |
| --- | --- | --- | --- | --- |
| One thumb | Body | lean, and the inner leg helps him turn | weight on the nose | both legs down and weight back: brake |
| Body and legs | Body | lean | nose | tail |
| | Legs | drag that leg | both legs lifted | both legs down: brake |

`fit.js` holds back what turns him over whatever the help: measured on even slopes, a full lean flips a boogie board at low speed within a second or two, and so do a lean with one leg dragged and a lean with the brake half on. So the lean is 0.5 of the ride's at 4 m/s and 0.65 from 7 m/s, much less while he brakes, and the leg gives way to the lean. With full help no thumb held anywhere for 4 s turned him over on five even slopes (`tests/input/lying.test.mjs`); at Raw, below about 4 m/s, a full lean still does. A body surfer hardly brakes with his legs. Not tried on the real breaks, nor with the lounger, which has no ride of its own yet.

To try it: `play.html?gear=boogie` with Surf. The picture is still the standing riders' own, on their surfboard.

### The wing flagged

While `ride.flagged` the wing pulls nothing, so the thumb that had the power has his legs: up stands, down crouches, and the pad says so (`Legs`, `Stand`, `Crouch`). Sideways it does nothing and carries no word. Pumping like that does not keep him up on the foils there are, so no word promises it.

### The wing thumb moves the wing

Since release 22.1, on trial at the player's wish: the thumb of the wing moves the wing itself, forward and back as it is seen on the screen (`moves` in `createInput`, on in the game, a switch under Settings, Controls). With the wing back he turns up into the wind, with the wing forward he bears away, as on the water: the pull of the wing then lies behind or ahead of the board's side area. Which way of the thumb is forward depends on the side the wind comes from, so the words on the pad change with the tack. With the switch off a thumb to the right always turns him to the right.

The two pads can change hands with his front foot ("Thumbs follow his front foot", on by default): the wing thumb is then the one on the side of the hand that leads. In a gybe he may change his feet during the ride (`ride.stance`), and the pads follow; they do so only when no thumb lies on them, or the thumb would suddenly mean something else.

### Pumping the wing

In light wind he stands and pulls and does not come up. Quick strokes of the power thumb then beat the wing. `strokes()` in `fit.js` sees them: both ways within a second or two, from about half the pad to each side of its middle. Such strokes go to the ride whole, sheet 0.3 to 1, however far the thumb went, and as fast as they come (a plain pull may only come in at 1.3 a second and is held back near the end); he trims by himself meanwhile, and his legs keep still. From 6 m/s it fades out, for he flies then, and on a wave or from the knees it does nothing.

After 5 s of pulling below 4 m/s through the water (`input.pumps`) the power pad is called Pump and a hint says how, for thumbs or keys; it goes when he has pumped for 1.2 s (`input.beat`). It comes once a ride until he has done it in three.

Practice water, `easy`, full help, 24 rides of 40 s at each wind, simulated thumbs, started as the game does. Flew again after coming down (or got up from the knees) / fell. Patch 28 of the ride:

| Start, power thumb | 14 kn | 16 kn | 20 kn |
| --- | --- | --- | --- |
| standing, all the way | 0 / 7 | 2 / 5 | 0 / 0 (never came down) |
| standing, strokes at 1.5 a second when down | 8 / 6 | 3 / 3 | 1 / 4 |
| knees, held a little past the middle | 0 / 5 | 1 / 11 | 3 / 20 |
| knees, all the way | 2 / 5 | 11 / 5 | 12 / 12 |
| knees, strokes at 1.5 a second when down | 13 / 6 | 17 / 9 | 15 / 19 |

So strokes help most at 14 knots. At 16 a full pull falls less. The words come only below 17 knots, for in more wind the strokes throw him (docs/RIDE.md). Below 20 knots an idle or half pulling thumb hardly ever gets him up from the knees.

He falls while he stands on a slow, floating board, mostly turned over sideways, and it is chop and gusts together: from the knees at 20 knots with a steady thumb, without the forward weight, 22 of 24 fell; in the same waves with a steady wind 2, on flat water with the same gusts 8, on flat water with a steady wind none. With help he keeps his weight a quarter forward there (`WINGED.float`, until 4 to 6 m/s through the water). That is worth little: over all rides like these 150 falls instead of 178 in 432. Before the deck was held level in chop (patch 28) it was 104 instead of 166.

**The surf foil on one thumb teaches no pumping.** Up and down is height and legs together, and strokes give next to nothing: started at 7 m/s on flat water without a wave he sinks after 4 to 5 s with a resting thumb and after 4 to 6 s with any stroke tried. Legs driven directly, 1 to 2 strokes a second with and without weight fore and aft, did no better than 6 s, so it is the ride, not the thumb. On a wave he needs none.

### Again under the thumb

From the moment he falls Again lies where the steering pad was (`#redo` in play.html, `src/input/again.js`). In the first 0.5 s nothing counts. Until 0.9 s only a short, still tap does (0.25 s, 12 px), when it ends: a thumb that was lifted in the ride and comes back stays or slides. After that any touch does, at once. Keys the same. Scripted thumbs, 20000 falls each, with timings that are assumed and not measured on people (he sees the fall after 0.35 to 0.75 s): wrong starts by a thumb put back 7.6 % (36.4 % with the fixed 0.35 s before), by one who was tapping anyway 17.8 % (46.5 %); one who wants Again gets it with the first touch in 94.7 % (100 %). A smaller target alone (the inner two thirds) gave 32.4 and 43.4 %.

### The page of the pause sheet

`createPanel` in `src/input/panel.js` changes the way to steer in the middle of a ride: one thumb or two, the scheme, swapped pads, what thumb up means, and the help. It acts at once. The game has it as `play.controls`, made for `pause.panel(slot, play.controls)`.

## Fingers

- **The pads have fixed places**: one low in the middle (at the right when the phone lies on its side), or one low left and one low right. They are always drawn while he rides and before the start, with a title and, at each end, an arrow and a word for what he does there; the one in use turns yellow, an axis of less weight has a smaller arrow. With one pad and the phone on its side, the free side holds the big button. The words stand in each scheme's `ends` table, and `tests/input/pads.test.mjs` pushes every pad to every end to check them. `pads.js` draws them for both pages. The page sets `input.mode`: lying or kneeling only weight aside and along the board has an effect (`tests/input/low.test.mjs`), so the words change; in the water they go.
- The value is where the thumb is on the pad. Landing off the middle eases there in 0.15 s, without a jolt. The pad never follows: beyond the outline it stays at full. Coming back from out there it eases at once, not only from the outline on: the way back is spread evenly over what he had, so the middle stays the middle (a thumb that slid to 1.6 radii and came one radius back still asked for a third of a full turn; now 0.15). Lifted and put down again within 0.12 s the board does not notice; after a longer gap he straightens, as he should. A second finger that lands before the first one leaves takes over at once. A touch up to 44 px beside a pad still counts; further off it counts for nothing and the pads light up for a moment.
- Full range is 96 CSS px, on a tablet 110 (`TRAVEL` and `places` in `src/input/touch.js`; the size can be set). It was 72 until release 23, when the player found the pads too sensitive on phone and tablet. The same way of a thumb is now a quarter less of a full one (a third wider circles). Inside 4% nothing happens. The curve is `0.35u + 0.65u³`; a turn on a surfboard has a gentler one, see "Thumb asks for". A light round the thumb, wider than any thumb, grows with what is asked, since the knob itself lies under the skin. Nothing is smoothed while a finger is down, and samples that share a frame reach the ride at their own times.
- A lifted or cancelled thumb fades to neutral in 0.15 s. A third finger and anything that lands wider than 160 px (a palm) are ignored; a thumb once down is never lost for lying flat. Turning the phone, a call or another app lets go of everything and pauses.
- Keys move a thumb of their own over the same pads, through the same curve. It takes 0.17 s from the middle to the outline and as long back, so a short tap gives less; two keys together stay inside the circle; Shift goes half as far. WASD is the left thumb, the arrows the right; with one pad either works. A thumb is drawn from the lower corner, its tip where the value is. The key caps show on a machine without a touch screen or once a key is used, and go when a finger touches. Space or Enter is the big button, B held bails, Esc or P pauses, R restarts. The mouse can drag a pad. A lost window lets go of every key. A gamepad's sticks are the two thumbs.

## On the real ride

Measured on `src/ride/`, held in `fit.js`:

- **Lean.** A slow board carries no lean, so full thumb asks for a quarter at 6 m/s and for all of it at 11 m/s on a surfboard. Below Learn (dial B under 1) the same thumb leans him further, so it asks for about half and turns as hard. With G near 0 the thumb is his balance and keeps its whole reach.
- **Weight fore and aft** on a surfboard stops at 0.45, and forward at 0.25 from 15 m/s. More throws him over the nose.
- **Shoulders.** On a foil they no longer follow the lean: that threw him. A thumb of their own still turns them, less. No twist makes a lasting turn.
- **The wing hand** maps to the part of its travel that pulls. Pulling in takes about half a second, letting go is at once. S is 0.6, 0.5, 0.3, 0 for the four presets: with 0.75 or more a full pull threw him every time.
- **Swinging the wing** follows the thumb's side on either tack.
- **A foil answers late:** it first leans the other way, and the heading follows after about 1.5 s.

**Not good yet:** a good thumb wins hardly anything at Pipeline over no thumb at all (32 waves: 8.4 s with none). Catch the fall could not be ridden with a wing and is no longer offered there. A wing that is let go drops him off when the board comes down. In the simulated runs Expert lasted 1 to 2 s on waves. Those runs used one hand-tuned hand model, not people.

## Help at Learn, on flat water and on a wave

All of this is in `fit.js`, needs dials G and B high, and fades out on the way to Expert. What a held thumb means is all there at Helped too; what he does by himself on a slow wing board only at Learn. What `update` can be told, all optional; without a value that part of the help is off or takes a safe middle:

- `mode`: what the rider does (`tow`, `prone`, `kneel`, `popup`, `stand`). `wave`: `{ dir, speed, open }`, only on a wave.
- `down`: the heading the wind blows to. `water`: speed through the water, m/s.

**`intent.line`** (surfboards, on a wave, Learn): the raw sideways thumb, -1 to 1, 0 on the rope. The ride turns it into a line along the face. It is null in every other case, and with Catch the fall and Look and lean.

**The wing on open water (`WINGED`):**

- Kneeling and rising, the wing is canted up and pulls at most 0.4. From when he stands until he is fast enough to fly it is canted down and a full thumb pulls with all there is.
- A held thumb ends its turn after about 0.4 rad. Press again to turn further. It does not take him closer than 0.95 rad to dead downwind, where the wing has nothing to pull with.
- A held lean does not count under 2.5 m/s, and counts whole from 4.5 m/s.
- Strokes of the power thumb lose speed in the ride, so no lesson of Body and power teaches them.

**A surf foil on flat water (`GLIDE`):** the thumb leans him 0.6 of what it did and counts for nothing under 4 m/s, all of it from 6 m/s. More threw him, less no longer turned him. With full help he lets go by himself once the foil has carried him for 9 s. On a surfboard nobody lets go for him on flat water: without the rope it sinks within 3 s.

### The first 25 seconds, tried with nine hands

Real touches through `createInput` into the game, 16 to 24 seas or waves each: nothing, only the button, a finger left on it, one thumb at rest, both at rest, taps, double taps held, big swipes, up and hold. Programs, not people.

| Start | Result |
|---|---|
| Surfboard, Pipeline, towed | stands over 5 s every time, about 8.5 s, whatever the hand does. So the hand hardly matters yet |
| Surf foil, practice water, towed | flies 2 s every time, about 4 s in the air, then the glide is over. Big swipes still end in a fall in 9 of 24 |
| Wing, standing, 18 kn | flies in every run, but this start gives him speed. With no power thumb he is in the air about 11 of the 25 s |
| Wing, from the knees, 18 kn | poor: 2 of 16 fly within 20 s with the best hand. Marked experimental |

### The first twenty seconds, tried with five beginners

Scripted thumbs through the game's own plans, controls and hints, at every place, start and board, simple schemes only, 12 rides each: no thumb; held 0.65 out along the wave; held the wrong way; wobbling; and one that does what the hint on the screen says, 250 ms late. Programs, not people. Two sets of seas; the table is the set that was not used to choose anything. "Own falls" are those that the wave did not cause: flip, rail, nose, tail, launch, legs, slow.

At **Helped** a thumb held to one side used to be a lean and nothing else, and it leaned him until the board flipped. Since the simple controls say "slide left: he turns that way", the turn now ends by itself there as it does at Learn (`AIDED` in `fit.js`). He still balances himself less, lets go of the rope himself and trims the wing himself. Learn, Raw and Expert are exactly as before. What he does by himself on a slow wing board (`FULL`) stays with Learn: from the knees at Helped he fell over the nose with it.

| Helped, thumb that follows the hints | Seconds, before / now | Own falls of 12, before / now |
|---|---|---|
| Surfboard, Pipeline, towed | 6.4 / 8.2 | 9 / 1 |
| Surfboard, Pipeline, paddled in | 4.7 / 4.2 | 5 / 1 |
| Surf foil, Pipeline | 3.5 / 6.5 | 12 / 7 |
| Surfboard, Teahupo'o, towed | 6.2 / 6.6 | 4 / 6 |
| Surf foil, Teahupo'o | 5.1 / 5.6 | 9 / 12 |
| Wing, standing, practice water | 16 / 17.2 | 9 / 6 |

Teahupo'o is not better, and the foil there may be worse. With 12 rides a difference of two or three falls is chance.

At **Learn** no thumb changes much. On the towed surfboard at Pipeline he stands about 8 s, then white water takes him, and that is the wave. Where he falls by himself within 8 s (Nazare, the foil at Mavericks, paddling in at Teahupo'o) he falls as often with no thumb at all, so neither the words nor the control map is the cause.

### Steamer Lane on the longboard: the first rides

Scripted thumbs, Learn, 16 waves each, two sets of seas (seed 1 / seed 7; the lines were tuned on both), after rides there start to the right (see below). A soft wave asks for something else than Pipeline: the white water gains on the longboard all the way.

| Seconds on his feet, median | Behind the ski | Paddled in |
|---|---|---|
| No thumb | 9.8 / 10.5 | 7.8 / 7.5 |
| Held along the wave, 0.65 out | 12.9 / 17.7 | 10.4 / 8.3 |
| Held along the wave, all the way out | 13.9 / 18 | 10.9 / 11.8 |
| Turns back when the lip is over 10 m behind | 8.9 / 7.6 | 7 / 6.8 |

"Lip far behind? Turn back toward it" is the way into the tube at Pipeline and wrong here, so on a break marked `easy` it does not come. There the first line is "Hold your thumb right: he runs from the white water". It stays until he has held it for 4 s, comes back when he rests the thumb, and goes for good after 6 s in one go or four rides (`HOLD` in `src/play/hints.js`).

| Seconds, median | Behind the ski, lines before / now | Paddled in, before / now |
|---|---|---|
| Does what the lines say, from the second wave on | 9.9 / 12.5 and 8.7 / 15.8 | 8.7 / 10.4 and 7.4 / 8.3 |
| Moves the thumb only while a line is there, first wave | 7.7 / 12.2 and 7.9 / 13.2 | 7.7 / 9.6 and 7.7 / 8.3 |

The same on seas not looked at while tuning (seeds 11 and 12, 16 waves each):

| Seconds, median | Behind the ski, before / now | Paddled in, before / now |
|---|---|---|
| Does what the lines say, first wave | 14.9 / 14.4 and 11.8 / 13.3 | 9 / 9.6 and 9 / 10.6 |
| The same, from the second wave on | 8.4 / 14.4 and 8.9 / 13.3 | 8.2 / 9.6 and 8.2 / 10.6 |
| Moves the thumb only while a line is there, first wave | 8.1 / 12.3 and 7.7 / 11.6 | 8.3 / 10.3 and 8.3 / 9.5 |
| The same, from the second wave on | 7.6 / 12.3 and 7.3 / 11.6 | 8 / 10.3 and 7.6 / 9.5 |

Whoever already holds the thumb on his first wave gains next to nothing; the lines help the others. These are scripted thumbs, not people.

Which side: the search for a start took the side on which the lip leaves him the most time. Out past the point the water is deep and the wave breaks very slowly, so 28 of 32 rides went left, away from the wall, though Steamer Lane is a right. On `easy` breaks only the known side counts now (`best()` in `src/play/spots.js`). The rides are shorter for it: 12.9 s for 19.1 behind the ski, 7.6 s for 20 paddled in (12 waves, thumb held along).

### Steamer Lane, the wave of release 9: measured again

The same thumbs on that wave (release 9.1), longboard, Learn, 16 waves a cell, a ride is stopped at 60 s, seeds 3 / 4.

| Seconds on his feet, median | Behind the ski | Paddled in |
|---|---|---|
| No thumb | 10.4 / 12.3 | 9.9 / 10 |
| Held along the wave, 0.65 out | 15.7 / 20.7 | 16.4 / 19.4 |
| Held along the wave, all the way out | 16.9 / 25.7 | 14.8 / 22.4 |
| Swings from side to side | 8.6 / 10.3 | 8 / 9 |

Holding the thumb along the wave helps in every cell, swinging it in none. All the way out against 0.65 is not clear: better in three cells, worse in one, and by little beside the spread from seed to seed. So the line stays "Hold your thumb right" and does not ask for more.

Two things were measured only on a mixture, the new code of that wave with the old sections in data/, and not on the wave as released. Who moves the thumb only while a line stands there rides longer with this line than with the old ones (seeds 1 / 3: 17.6 / 13.8 against 12.6 / 11.1 behind the ski, 13.3 / 12 against 9.7 / 8.9 paddled in). At "Helped", one seed, holding along won nothing behind the ski (none 7.8, held 8.1 and 7.7).

### Steamer Lane on small waves: why the thumb seems to do little

Release 11, Learn, longboard, seed 2, 24 waves a cell, the thumb from 1.5 s after he stands. Median turn in the first 2 s, degrees, + along the wave; then the median ride from there on, s:

| Start, size | No thumb | Full, along | Full, back |
|---|---|---|---|
| Ski, 70 % | 40, 5.9 s | 51, 5.5 s | -28, 4.8 s |
| Ski, 50 % | 35, 3.8 s | 49, 3.6 s | -20, 3.9 s |
| Paddled in, 70 % | 26, 6.6 s | 40, 5.7 s | -26, 4.5 s |
| Paddled in, 50 % | 23, 2.9 s | 34, 2.8 s | -25, 3.2 s |

So the board does turn. It looks as if the thumb did little because without a thumb he turns along the wave almost as far, and because the wave soon leaves him: nearly all rides with the thumb along the wave end "behind". Pressed 4 s after he stands, at 70 %, a full thumb along the wave turns him no further along (-2 in 2 s): he does 4 m/s, and the ride heads him down again to stay with the wave.

At Learn the lean is held to about 9 degrees at 4.5 m/s. Letting him lean more when slow was tried, in `src/ride/rider.js`, and not kept: with a clearly higher limit he turned back quicker (-36 instead of -20, ski, 50 %), but without a thumb the board turned over in 11 of 24 rides instead of 1 behind the ski and in 17 instead of 0 paddled in, at 50 %, and the rides grew shorter. A slightly higher one gave 14 and 3. So nothing was changed.

### Which way: left, right, or whichever is better

A newcomer unlearns what he has just learnt when the side changes. So where a break has both sides (`BOTH` in `src/play/spots.js`: Pipeline, Nazaré, Mavericks, Jaws) the page Start asks which way. Until the player picks, it is the side the break is known for, `dir` in `src/breaks.js`: left at Pipeline and Nazaré, right at Mavericks and Jaws. It is shown there and kept for each place. "Whichever is better" is how it was before. The waves are the same; he waits for one that runs to his side, up to `WAIT` waves more, and gets the other side only if none does.

Release 11, behind the ski, 40 rides a row, seeds 1 and 2. All 240 with a wish went to the side asked for, and every start in the table carried him:

| | Changes of side, before | Waves until the next ride: before / left / right | Median ride with no thumb, s: before / left / right |
|---|---|---|---|
| Pipeline | 12 | 2.6 / 3.6 / 3.8 | 8.0 / 8.5 / 7.6 |
| Nazaré | 10 | 1.9 / 2.1 / 5.0 | 9.5 / 9.5 / 10.2 |
| Mavericks | 6 | 2.6 / 7.0 / 3.2 | 10.5 / 8.3 / 10.5 |

The search takes longer for the rarer side: at Mavericks 2.7 s for a left against 0.8 s, on a computer, while the last ride is still going on. Jaws is not measured: it is hidden, and its wave is a stand-in.

### The lessons of a surfboard, by who does what they say

At Expert, six laws, thumbs of 0.5, 0.8 and all of the way, 0.4, 0.7 and 1 s after the line; tries of 54 in which the lesson was done. "Frame" is branch w17-frame (ff38c24) with "Edge as the hill allows" on, "before" is dev without either. One start each, so it tells about that start.

| Lesson | before | frame |
|---|---|---|
| Up and down the wave | 34 | 34 |
| Down the face | 21 | 40 |
| Into the tube | 4 | 20 |
| Out over the back | 18, and 38 once it asked only whether he got out | 18, 42 |
| The long wall (rests) | 22 | 20 |

Out over the back told no to who stood behind the crest, because his thumb had asked for 0.30 and more than that was wanted. Now a little is enough; a still thumb gets nobody out. All the way does it under each law, nobody fell in the frame, so it is offered again. The long wall rests on: 0.8 and more takes him out over the back under five laws of six. Into the tube came to its place 2.3 m beside it once the frame was in dev, and there only 16 of 54 did it; its start was ridden in again 0.6 s later on the wave (the best of nine places tried): 31 of 54, and 50 of 54 with thumbs it was not chosen by (0.6, 0.7 and 0.9 of the way, 0.3, 0.55 and 0.85 s late). Half a thumb is too little there under every law, and a still one never does it.

### When a lesson waits

On a wave no lesson comes while the lip is less than 6 m behind him or has passed him, nor while he does less than 85 % of his mean speed over the last seconds; one that is up goes, and comes again later. Under a near lip the way is said instead. The lines about speed itself (pumping, pulling the wing in) are not held back. A player who does nothing the lines say, 24 rides, release 11, seconds of a lesson with the lip near, per ride: Mavericks 1.3 before, 0 now; Pipeline 0.7 before, 0 now. Who follows the lines had almost none before either, and learns as many as before (about 2 in 4 rides).

The line on the picture says "Breaks 5 m behind him" only while that is so; then "It breaks right beside him", "The break has passed him", or "He is in the white water" (`breaks` in `src/play/words.js`).

### Teahupo'o: thumb still first, then along

Whoever slides along the wave at once there climbs to the crest and goes over it: no wall over him, no tube. With the thumb still he drops down the face by himself. So behind the ski, on a surfboard, the card and the first line say at every start what they said only at the deep one: thumb still, let the lip come, then slide it (`patient` in `src/play/main.js`, at the places in `DEEP`). Release 13, usual start, no choice of Deep, 96 waves a row (seeds 21 to 28), a simulated thumb at Learn; the wall is the height of the crest over his board in the first 5 s, over his own height of 1.8 m:

| Thumb | Wall | Half a second or more in the tube | Median ride, s | Down within 4 s |
|---|---|---|---|---|
| Along at once | 1.0 | 0 | 6.9 | 2 |
| Never along | 1.4 | 21 | 6.8 | 10 |
| Still, then along once the lip is 6 m behind | 1.4 | 17 | 6.8 | 10 |

Steered down first and then along (release 12, 192 waves) gave the same wall and not more tubes than a still thumb, and is harder to say. Elsewhere the words stay: at Pipeline going down first made the ride shorter (7.8 s for 8.7), and at Nazaré it changed nothing, the wall is high there anyway.

Mavericks says it too since release 15 (`STILL` in `src/play/spots.js`). Release 14 with a trial of 4.2 s, a simulated newcomer who does what the lines say, 48 rides a row, seeds 81 to 86:

| Way | First line | Half a second or more in the tube | Median ride, s | Down within 4 s |
|---|---|---|---|---|
| Right | Slide it at once | 1 | 7.6 | 3 |
| Right | Thumb still, then slide it | 19 | 11.6 | 0 |
| Left | Slide it at once | 3 | 6.4 | 8 |
| Left | Thumb still, then slide it | 19 | 10.5 | 0 |

### Starts tried for longer

At Nazaré and Teahupo'o about one ride in ten was over within 4 s whatever the thumb did. A start was taken when he stood 2.2 s in the trial without a thumb. On a surfboard behind the ski these two places now ask for 4.2 s (`LONGER` in `src/play/spots.js`). Seeds 41 to 46, 84 waves a cell, down within 4 s, trial of 2.2 / 3.2 / 4.2 s:

| Thumb | Teahupo'o | Nazaré |
|---|---|---|
| Along at once | 1 / 2 / 1 | 14 / 11 / 6 |
| Never along | 9 / 11 / 0 | 7 / 2 / 1 |
| Still, then along | 9 / 11 / 0 | 7 / 2 / 1 |

With 4.2 s the wall at Teahupo'o also grew, from 1.3 to 1.6, with as many tubes. A thumb that does nothing repeats the trial, so its zero says little; the others are the test. Both changes together, a simulated newcomer who does what the lines on the screen say, seeds 51 to 58, 96 rides a cell, release 13 / with the changes:

| | Down within 4 s | Half a second or more in the tube |
|---|---|---|
| Teahupo'o | 1 / 0 | 4 / 22 |
| Nazaré | 15 / 8 | 6 / 4 |

The search takes longer at Nazaré, median 0.8 s before and 1.7 s now on a computer, at Teahupo'o 0.7 and 0.9. 

Paddled starts and the surf foil, the same newcomer on release 13, 48 rides a cell, seeds 61 to 66, down within 4 s with a trial of 2.2 / 4.2 s:

| | Paddled, surfboard | Behind the ski, surf foil |
|---|---|---|
| Teahupo'o | 28 / 12 | 1 / 3 |
| Mavericks | 15 / 9 | 4 / 1 |
| Nazaré | 3 / 1 | 0 / 0 |
| Pipeline | 0 / 0 | 0 / 0 |
| Steamer Lane | 1 / 1 | 0 / 0 |

Six other seeds gave 26 / 17 at Teahupo'o and 12 / 6 at Mavericks, so paddled starts are tried longer at these two. The foil stays at 2.2 s.

### A surf foil on a wave

At Learn no thumb was clearly better than another: 13 ways to move it, at five breaks, 10 or 20 rides each. Full up or down changes his height over the water by about 7 cm (Pipeline 0.47 to 0.54 m, Steamer Lane 0.37 to 0.42 m, 6 rides each). So the lesson about height does not come there on a wave; on flat water and with less help it does.

### Deep, for the tube: a start of the player's choice

Gone since release 42: every start at Teahupo'o is at the peak now, deeper than this choice was (`PEAK` in `src/play/spots.js`, docs/TAKEOFF.md). What follows is how it was.

The start was where the lip leaves him the longest run, which is the opposite of a tube. At Teahupo'o, on a surfboard behind the ski, the page Start also offered "Deep, for the tube": 12 m nearer to where the wave breaks first (`DEEP` in `src/play/spots.js`). Nothing else about the ride changes. At most 4 of the 6 tries go to deep places, so that the usual ones get theirs. If no deep place on that wave carries him he starts as usual, and the words are the usual ones.

Tried at Learn, 24 waves a cell. The depth was chosen on seed 1 (release 9.1): over all thumbs 12 m gave more tubes than 0, 18 or 24 m at both breaks. Then checked on seeds 2 and 3 (release 10), rides of 48 with half a second or more in the tube, usual start / 12 m deeper:

| Thumb | Teahupo'o | Pipeline |
|---|---|---|
| None | 13 / 13 | 6 / 14 |
| Still, then along the wave once the lip is 4 m behind | 10 / 11 | 4 / 13 |
| Along the wave all the time | 1 / 5 | 6 / 6 |
| Watches the lip: back toward it over 10 m, along under 4 m | 5 / 9 | 35 / 16 |
| Back over 15 m, still between, along under 6 m | 8 / 18 | 36 / 17 |

At Pipeline whoever watches the lip does twice as well from the usual start, so the choice is not offered there. Paddled in, seed 1, deep helped only a thumb held along the wave (tubes 1 to 4 of 24 at Teahupo'o, 4 to 8 at Pipeline), and he fell sooner at Pipeline: not offered either.

Running along the wave at once leaves the tube behind. So on such a ride the first line is "Keep your thumb still: let the lip come", and "Slide your thumb left" comes when the lip is under 6 m behind him. Who does what the lines say, from the deep start, seeds 1 to 4, 96 rides: half a second in the tube in 27 and a whole second in 21, against 18 and 8 with the usual lines.

The whole choice as a player meets it, release 11, seeds 2 and 3: who follows the lines on the screen has half a second or more in the tube in 3 of 48 rides from the usual start and in 13 of 48 from the deep one.

### A wing in too little wind

Under 12 knots he lands after the first seconds and drifts, and at Learn he does not even fall: the ride had no end. Tried for 180 s each at 6, 8, 10 and 11 knots, on practice water and the open sea, six seeds, with the wing held in, pumped, and pumped while turning: nobody who had been under 2.5 m/s for 8 s flew again. To check the measure itself: hands off for 30 s and then to work, the same riders did fly again at 14 to 21 knots, after 10 to 22 s of it, and not at 8 or 11. So at Learn, standing, under 12 knots, 30 s under 2.5 m/s end the ride: "Too little wind to fly. Press Menu and choose more wind." (`CALM` in `src/play/game.js`). Without full help it does not end: there he may wait for a gust.

### When a body surfer's ride is over

He has no board to fall off and can swim on for ever. His ride ends when the wave has gone from under him (`rider.glide` 0) and he does less than 2.5 m/s over the ground for 2 s (`SWIMS` in `src/play/game.js`). Tried without a thumb on 12 waves each: at Steamer Lane rides of 11.9 to 14.6 s end at 4.9 to 9 s, at Teahupo'o three of 12 to 24.8 s end at 9.9 to 14 s. In none of the 25 rides it ends, there or at Mavericks and Nazare, was he faster than 4 m/s in the 8 s after.

### After a fall he paddles back out

`src/play/lineup.js`, used by `game.js` while the player looks on after a fall. Once he lies on his board he makes for the place he started from. He knows the place: from the waves of the next 45 s he keeps a map of how often each spot is white, and takes the way that costs least, time and white water together (`GRID`). So where it is worth it he goes in to quiet water, along the shore, out where it is clear, and back along the outside. He looks 8 s ahead in steps of 0.25 s. When white or steep water will reach him he points the nose at it, or at the beach if he is going that way and lies so. Back at his place he rests, nose to the sea. If a wave throws him he swims to the board, turns it to the sea, climbs on and tries again.

It only reads the water. The ride moves him with its own paddling, and there is no push along the way. What is added is his arms turning the board: leaning alone did not turn the longboard on flat water, it tipped him in within 3 s. `ARMS.turn` is 80 N m, a chosen number, about 115 N on each side at 0.35 m. While he turns he loses up to 70 % of his drive. Leaning forward or back into the white water was tried and did not help; for big waves see the next section.

Falls after paddling in, on the same waves, all with the ride of release 15. "Old way": one way out of 13 straight lanes, looking ahead in steps of 1 s. "Back" is within 7 m of his place. Going under is the next section; the game does the last column.

| Back at his place | Old way, lying down | Old way, going under | New way, lying down | New way, going under |
|---|---|---|---|---|
| Steamer Lane, 12 falls, 240 s | 11, median 143 s | 10 | 12, median 75 s | 12, median 79 s |
| Pipeline, 12 falls, 300 s | 3 | 1 | 4 | 1 |

At Teahupo'o (none of 6) and Mavericks (1 of 6 lying down) it was only measured with the ride of release 14. The numbers of the new way were chosen on the twelve falls at Pipeline and three of those at Steamer Lane.

He does not do it on the open sea, on a wing, as a body surfer or once he is ashore. Where the ski fetches him it still does. It costs about 0.1 to 0.14 ms a frame on this computer, of 1 to 1.7 ms, and once in a while up to 4 ms.

#### Under the wave: turtle roll and duck dive

A wave that will lift the water by 1.5 m or more where he lies, within 0.6 s, he does not take lying down (`BIG` in `src/play/lineup.js`). A board of 2.2 m or more he rolls over and hangs under, a shorter one he presses under ahead of him. When the water is quieter he turns the board back and climbs on, which takes 2 s as after a fall.

`src/ride/under.js`: he is a swimmer, with the weight, lift and drag of one. New are only his hands at the rails, 0.35 m ahead of the middle of the board. They pull him and the board with the same force, at most 700 N; if more is needed for 0.25 s the board is torn away. They turn the board with at most 110 N m. He takes 0.5 s to move from lying to hanging. All these numbers are chosen.

Which board does what was chosen by a first trial, before he took time to move and going under from 1.1 m on: the longboard held in 1 of 16 presses and 10 of 16 rolls, the step-up at Pipeline in 13 of 31 presses and 7 of 33 rolls. With the ride of release 15 and the new way he held on in 35 of 44 at Steamer Lane and 44 of 114 at Pipeline.

It is there because it is what a surfer does, not because it wins: at Pipeline he gets back less often with it (see the table), because big waves tear the board from his hands and he drifts in. Going under from 1.1 m on was worse at Steamer Lane, climbing back on cost more than it saved.

### What a thumb wins on a wave

Surfboard, towed, Learn, 32 waves each that were not used for choosing the numbers. The ski goes 1.2 times as fast as before, at most 16 m/s, and lets him go at 0.45 rad instead of 0.6 (`TOW` in `src/play/spots.js`); where it already did 17.5 m/s or more (Mavericks, Nazare) nothing changed. The hands are `tests/play/hand.mjs`, programs. "Lip" turns toward the lip while it is more than 10 m away and along the wave when it is closer. "Aimless" wanders to both sides.

| Pipeline | No thumb | Full along | Lip | Aimless |
|---|---|---|---|---|
| Rides with over 0.3 s in the tube, before | 5 | 6 | 11 | 4 |
| the same, now | 8 | 3 | 25 | 17 |
| Seconds in the tube, mean, now | 0.17 | 0.07 | 0.53 | 0.41 |
| Metres along the wave, now | 27 | 29 | 15 | 21 |
| Seconds on his feet, before / now | 7.9 / 6.9 | 7.0 / 6.5 | 7.5 / 6.8 | 7.5 / 6.9 |

So the prize is the tube, and it is paid for in metres. Distance alone hardly rewards a thumb, and aimless wandering finds the tube too often. At Teahupo'o he stands longer (7.0 s for 6.0) and goes further (27 m for 22), but no hand gets into the tube more than now and then. At Mavericks and Nazare a thumb still wins nothing.

## Balance

**The edge that is shown (27).** Edge got, its plot, the arrow P and the ring at the thumb show the push of the water over .02 s (at .01 the names in the scene changed sides too often). They used to show the value the laws feel, over .1 s, and stood 100 ms behind the water; nobody was told. The laws still feel it over .1 s (`P` in the frame; the shown one is `Q`, and nothing in the ride reads it). In the strongest chop, 20 knots at Steamer and Nazare, the line is rougher but still readable, so there is no second, calmer line. The plot Load is what a law reads and stays at .1 s, as its text says.

One upside-down pendulum for each axis (`balance.js`), measured from the net force, not from the deck. The reflex sees his own lean 0.1 s late. Four dials share the work:

| Preset | G reflexes | B bank hold | H height hold | S wing trim |
|---|---|---|---|---|
| Learn | 1 (gain 2) | 1 | 1 | 0.6 |
| Ride, shown as "Helped" | 0.625 (1.4) | 0.6 | 0.5 | 0.3 |
| Raw, surfboard | 0.125 (0.6) | 0 | 0.2 | 0 |
| Raw, on a foil | 0.35 (0.96) | 0.3 | 0.2 | 0 |
| Expert | 0 (0.4) | 0 | 0 | 0 |

**A surfboard on a wave has only Expert** (`oneLevel` in assist.js), and nothing to choose: so there is one way of riding to get right. Until he stands, or lets go of the rope, everybody has Learn's help there, and it is gone 0.55 s later (`SAME` in game.js), however early he let go. Foils, the wing, the boat's wake, the lagoon and who rides lying down keep the two levels, and what was chosen there is kept while he is on a wave. Rides told below with Helped on a surfboard are from before.

**Raw and Expert on the foils of the real ride**, tried in the game with its gusts, 16 seas or waves each, seconds he stands (median). "Human" is `tests/play/hand.mjs`: late, unsteady, a third of its decisions wrong. "Steady" never decides wrongly and decides more often. Both are programs.

| | No thumb | Human | Steady |
|---|---|---|---|
| Wing 18 kn, Raw as on a surfboard | 2.9 | 2.8 | 2.7 |
| Wing 18 kn, Raw now | 7.2 | 6.8 | 9.7 |
| Surf foil, Pipeline, Raw as on a surfboard | 1.8 | 1.8 | 1.8 |
| Surf foil, Pipeline, Raw now | 4.5 | 3.2 | 4.0 |
| Expert, wing / surf foil at Pipeline | 2.2 / 1.4 | 2.1 / 1.4 | 2.2 / 1.4 |

So Raw on a wing now rewards a steady hand, but an ordinary one gains nothing over none, and on the surf foil no hand does. It is hard, not yet a skill to learn. Expert is over before a thumb can act: `presetsFor(kind)` offers it on the surfboard only.

The gain of the balance law is `0.4 + 1.6 G`. Above a gain of 1 he stands by himself. Below it the thumb has to catch him.

A change of preset glides over 1 s. For 0.1 s after it he moves like a twin who changed nothing.

**Changed from the design notes, because a rider on a board that really turns fell with the notes' version:**

1. The reflex knows the acceleration his own board makes at once. Only pushes from outside (gusts) are felt through the 0.1 s blur. With his own turn also blurred he fell out of every firm turn.
2. The bank hold of the notes (0.5 /rad and 0.2 s/rad) was far too weak. Here the wanted lean is limited in rate and size, and softened while the legs pump.
3. The load correction of the reflex stops at 0.8 g. Under that, the gain blew up and Learn fell while pumping.
4. On a foil the fore and aft reflex gain never drops under 1.4. One thumb axis cannot both catch a fall over the nose and fly the height.
5. S is 0.6 and 0.3, not 1 and 0.5. With S = 1 the power thumb did nothing.
6. `look` is an absolute heading in radians, fixed when the thumb lands.

These six are advice for the real ride too.

## The rule for every control law and every helper

Set by the owner on 31 December 2026: "I hope you're not scripting certain situations. It's ok to have the control law transition in extra features smoothly in a nonlinear way, but avoid timers and switch conditions etc. And make it a rule that a 3d visualization is required for each feature so that I can tell something's going on."

1. **No script.** No clock that starts at an event, no latch, no special case for a place on the wave or for a break. A feature is one law that is always on. Its weight is a smooth function of something that is measured now and that a surfer could feel (grip of the rail, slide, load, speed), and where it is not needed that weight leaves the law as it was.
2. **No jump.** A tiny change of the state gives a tiny change of the answer. Whoever judges a feature sweeps its state and shows it.
3. **Seen in 3D.** Every feature that touches the thumb's wish or his balance is drawn in the scene while it acts, as strongly as it acts. Without its drawing it does not go in.
4. **Exactly the active controller.** Plots and 3D show every quantity the active law computes with, in its own frame, and nothing else: "nothing more, nothing less" (owner, 31 December 2026). Comparisons with older or other laws belong in tests and docs.
5. What is really different in the world (lying, on the rope, standing, in the air) may differ, but the law passes from one to the other smoothly.

**One tuning for every place** (owner, 31 December). A law knows no place, no size of wave and no speed of wave. It may grow or shrink only with what the rider himself feels, lightly filtered: his own speed through the water, the load on his feet, the slope under him, his board. The same feeling gives the same answer at Steamer Lane and at Jaws, so what a thumb learns in one place holds in the next. The check: tell the ride a false size and a false wave speed; the ride must come out the same to the last bit.

## What the thumb asks for on a surfboard, and what comes of it

One pad: **Turn** left and right, **weight** forward and back. From the middle to the rim the request grows as `0.6 u + 0.4 u^3` (`bend`; u: the way of the thumb, less a dead zone of 4%, 4 px): a quarter of the way asks for 0.14 of all, half for 0.32, three quarters for 0.60. Keys move a thumb of their own, whose place goes through the same curve: for a turn 0.7 of the way in 0.12 s and the rest in 0.25 s, so a tap is a small turn and a held key the whole; let go, it is back in 0.17 s. Shift stops at half the way.

The rim is a gauge as well. From its top toward the side he turns to a line grows as far as he really turns; a dot on the rim is what is asked; the line turns yellow when the two agree. A notch shows where the rail holds less than can be asked for. It draws `ride.info.carve` = `{ ask, got, full, hold }`, right +, and nothing where the ride gives none or the board is almost still (`full` below 0.3). The line starts the other way for a moment: the board goes out from under him before he can lean in.

On a phone on its side the one pad lies in the corner, 112 px from the edge of the glass, and its glass is clearer, so that the wave can be seen behind it.

That is the thumb of the first releases, and still that of the gauge; on a surfboard he now chooses what it means ("Steering on a surfboard" below), and `intent.asks` carries the law.

### The corner: out over the back

A full thumb to the side is a turn and stays one, however long it is held. Only the corner between the whole turn and the weight on the tail asks him to go over the top of the wave and out, as surfers kick out (`CORNER` and `overOf` in `src/input/controls.js`, out as `intent.over`, 0 to 1). It counts from 0.7 of the way to the rim on, whole from 0.9; and between 38 and 58 degrees below the side, fading to nothing at 26 and 70. It is read from the thumb before any help makes less of the weight, so it is the same at every level of help.

It does not always work yet: tried from many places on many waves, 64 of 170 got over. So no word on the pad promises it; the lesson "Out over the back" teaches it where it does work.

## White water, and how long it holds him

The wave field gives the mean flow of a broken wave and how strong its turbulence is. What a body and a board feel of it is made in `src/ride/ocean.js`, the same for both, without a word about which place it is:

- **Eddies** go along with the water and are as large as the water is deep; each reaches about as far down as it is large. Before, they were 7 m at most, stood still over the ground, and he ran through them so fast that they cancelled out.
- **The roller** is 0.4 wave heights thick and moves as a whole at the speed of the front (cross-section 0.9 H2, Svendsen 1984). The field's own layer thins out from the surface on. Water that falls out of it takes part of its speed down.
- **Air** goes with the strength of the turbulence, measured by what is most for that depth: 40% at the surface [assumed], less with depth. One part in twenty takes away what makes a man float.
- **What is left** when the wave has passed: turbulence dies away as time to the power -0.6, single bubbles rise 0.25 m/s, but a plume full of air boils up much faster: one wave period after the breaking 5% of its air is left (measured in waves of 0.3 m, Lamarre and Melville 1994, J. Acoust. Soc. Am. 95, fig. A1; scaled with the period [assumed]). The faster of the two counts. Before, deep water kept two fifths of its air for 10 s, and he hung a metre down in water that was already calm: 15% of air is 118 N, just what floats him and what he swims with. Only a body in the water asks for it; a hull on the surface does not.
- **He** swims up with 70 N, as in `rider.js`. The falling body had up to 260 N, twice what the best swimmers hold. While he is under he does not make for his board.

Measured with falls put at five moments (as he falls by himself, in the lip, on the face, ahead of the foam, in the roller), four seeds each, only those the white water caught, each followed for 40 s, so that the next waves of the set reach him too. Release 19 / now:

| | time under, first wave: median, s | longest of all, s | longest time under in 40 s: median, s | longest of all, s | carried by the first wave, m |
|---|---|---|---|---|---|
| Nazaré | 13.6 / 9.6 | 15.9 / 14.9 | 15.4 / 10.8 | 17.8 / 14.9 | 36 / 36 |
| Mavericks | 5.1 / 4.3 | 7.9 / 7.0 | 10.5 / 9.6 | 13.9 / 11.9 | 9 / 9 |
| Teahupo'o | 4.7 / 4.4 | 7.2 / 5.7 | 6.8 / 6.3 | 8.8 / 8.1 | 14 / 14 |
| Pipeline | 2.6 / 2.6 | 4.8 / 4.8 | 3.8 / 3.7 | 5.9 / 7.7 | 14 / 14 |
| Steamer Lane | 2.5 / 2.5 | 3.7 / 3.7 | 2.5 / 2.5 | 3.8 / 3.8 | 6 / 6 |

Carried: until the front is 1.2 lengths `L` ahead of him. The share of his time under that he spends in calm water (turbulence below 0.05 m/s) fell from 31% to 17% at Nazaré and from 12% to 6% at Mavericks.

Against what surfers tell: 10 to 20 s for each wave and about 15 s at Nazaré, which fits; some 20 s and nearly 30 s have been reported for the worst, which he never reaches. At Mavericks the first wave holds him too short. He mostly comes down behind the front (a quarter to nine tenths of `L`), goes at half its speed for a second and a half, and it is gone; the next wave of the set, which meets him afloat, can take him 60 m. No account with a measured distance under water was found, so nothing says how far he should go.

## The same seconds over and over

"Loop 6 s" (`play.tools.loop`, for the pause page to give it a place; L on a keyboard) puts him back 6 s and lets him ride them again and again (`src/play/loop.js`). At the end, or 0.9 s after a fall, he is back at the begin, in a slow start of 1 s; the finger stays where it is. After a fall the end lies 2 s past the place where he fell. Each round begins in the same state to the last digit, and going back takes no loading: the state there is kept.

The lines of the last three tries lie on the wave, the older two fainter (`Earlier.behind` in `earlier.js`). A small table says for the last four how far his way over the ground turned from the one side to the other, the hardest pull to the side (speed times how fast the way bends, over 0.3 s), how long he rode and how much of his speed he kept; the most of each is yellow. A loop has no card and counts for no best. A new wave, the menu or the switch ends it.

## Steering on a surfboard: six laws, and the edge as the hill allows

What a thumb to the side means is his choice, in Settings and, in the middle of a ride, by the button beside the clock: Bite (where it begins), Force, Line, Press, Lean or Curve (`src/ride/laws.js`, the list `src/play/lawlist.js`; the log keeps the number of the law in `asks`). All of them end in an edge, how far the board is laid over against the water; docs/RIDE.md, "Laws" and "The edge a rail is given". Without a thumb no law asks for anything.

**The circle of a full thumb in Curve goes with his own speed, and with nothing else** (the user, 31 December: "different control tuning for different locations is not a good idea ... scale the curvature with instantaneous (slightly filtered) rider speed, not location speed. That way muscle memory transfers better"). It is `circleOf()` in `src/ride/laws.ts`: 15 m and 2.2 s times his speed through the water, one square to the other, and he follows that speed over .3 s (`SWIFT` in `rider.ts`). So fast, a full thumb turns him by about 26 degrees a second on every wave, behind the boat too, and slow it is a circle of 15 m. The live view ("full thumb, circle") shows how large it is at the moment.

The 2.2 s are fitted once, over ten breaks together, to what a full thumb asked there before. Before, the circle was fixed for the ride, 2.7 s times the speed of the wave: 18 m at Steamer Lane, 46 at Nazaré. Expert, thumb held from .5 s after standing, how far he has turned after 2 s against no thumb, half (.6) and full: Rincon 17 and 28 degrees before, 15 and 24 now; Steamer 21 and 33, then 17 and 25; Sunset 18 and 26, then 19 and 27; Pipeline 19 and 29, then 20 and 32 (8 waves each). At the giants (20 waves each, full thumb, s that he stands of 3.5): Waimea 1.9 and 2.0, Mavericks 2.1 and 1.8, Jaws 1.7 and 1.8, Nazaré 1.9 and 1.8.

**Light on the water, the circle opens** (`LIGHT` in `src/ride/laws.ts`). Curve divides by the load: heavy, less edge makes the same turn. It did so below 1 g as well, so in the moment when the board was light and the rail held least he laid it over further, by himself, under a still thumb, and hid the limit. Now it counts the load softly as no less than 1 g: "got" is then wider than "asked", in the scene too, and he may take the thumb back. Expert, thumb .6 held, how much the edge that is asked grows from .4 s on at the median of 12 waves: Mavericks 9 degrees before, 2 now; Jaws 14 and 2, Waimea 6 and 0, Nazaré 4 and 1; Sunset 12 and 10, for there it is his speed that grows.

At Expert a full thumb asks for 37 degrees of edge in Bite and Press, and Line goes no further (52 until release 43). In Bite and Press the edge grows evenly from the middle of the pad to the rim; Force, Lean and Curve, and all six with help, keep `.6 u + .4 u^3` (`even`, `shape`). With help the most is what water and feet hold at that moment.

**How much a full thumb asks for: do not search there again.** Tried on the hull of 48.2, a step less and a step more, five starts, 60 waves. There is no best value: less asked is longer up and duller, more asked the reverse, evenly. How much he wants is for his thumb to say. (docs/audit/17.md has the bounds and the breaks.)

| Full thumb | today | less: seconds up, whole turn | more: seconds up, whole turn |
|---|---|---|---|
| `MOST`, edge in Bite and Press | 37 deg | 31: +.23 s, -1 deg | 43: -.15 s, +1 deg |
| `PULL`, share of what the rail can give, Force | 1 | .8: +.23 s, -2 deg | 1.2: -.15 s, +1 deg |
| `TILT`, lean out of the face, Lean | 43 deg | 37: +.15 s, -1 deg | 49: -.14 s, +1 deg |

**"Edge as speed and hill allow"** (`waits`), on unless he switches it off, is a choice beside the laws and goes with each of them: Settings, and the last line of the list in a ride. Down a steep face he lays the board over with the hill, not ahead of it. It is kept like the law, stands in the log (64 more in `asks`), and fades out as the help grows.

### Which frame for what

One frame is made in one place, `src/ride/frame.js`: square to the water under him (n, followed over 1.5 m of his way), his nose laid in the face (t), and to his right in the face (b). What the water really gives the board, in g, is measured in it (P, over .1 s). No law reads the plumb line, and none assumes one g.

| What | Counted in | Zero means | Why there |
|---|---|---|---|
| Edge he has; Bite, Force, Press | n and b: atan2(P.b, P.n) | the water pushes square to itself | the same on every slope, light and heavy |
| Load | P.n | as good as weightless | the lip and the pit show in it at once |
| Turn in the face; Curve | P.b, and the slope beside it: g along b | straight on in the face | what the rail turns and what the slope turns stay apart |
| Line | the angle in the face from straight down it | straight down | there the slope turns him by g along b / speed, exactly. On the map steep water was 13 degrees off that at the median |
| Lean | n, about his way against the wave laid in the face | square to the face | the wave stands still there. Slower than some 1.5 m/s against it, that way turns into his nose, evenly |
| Share of a rail the hill allows | slope across the board, speed | level across | it is about the bottom of the board and the water |
| Speed | through the water | | rails and fins know no other |
| Help: how far the wave carries him | from straight in | | it is about the whole wave, not the water under him |
| Where his body stands (`aims()`) | n turned about t by the edge he goes for | square to the water | only the edge is a wish and comes over in his time; the water turning under him turns the aim with it at once |
| **Only here a plumb line:** the table of reflexes | that same direction, told as an angle from upright | upright | the table was found that way. It is a way to say a direction, nothing is reckoned in it |

The live view draws in the same frame: the marks of the six laws stand on n, t and b, from the numbers of that step (`law.nx` to `law.tz`, `law.head`, `law.way`). When a law changes its frame, its picture changes in the same commit.

## Back a few seconds, and on from there

"Back 5 s" on the pause sheet (Backspace on a keyboard) and "Ride from here" in the replay after a fall go back into the ride and give it to the thumb again, in the slow start that a wave begins with. The rest of the last try is the earlier line. Such a ride counts for no best.

While he rides, the game keeps the whole state of the ride each half second, for the last 30 s (`src/play/moments.js`): the board and he, what he feels and means to do, the wing, his training of the moment, the clock, and what the controls remember. Going back takes the last one kept before that moment and goes over the rest, half a second at most, with the thumbs as they were logged; before, the whole ride was gone over from its start. Older moments still are. About 450 lists with 3000 numbers; keeping them takes a tenth of the time of one step of the ride, 1 step in 60.

It is exact: put back, the same thumbs give the same ride to the last digit, for the surfer, the wing, the surf foil and a paddled start (`tests/play/moments.test.mjs`). The sea needs nothing kept, it is a function of time. Not kept: the fall itself (its body and the way back out hold their state where it cannot be reached), the spray and wake that are only drawn, which hints have been shown, and the finger: if a button was held then, it counts as let go.

## Climbing back on

He climbs on beside the board, never from under it: his chest at most half a metre from the rail where he will lie, no more than 0.8 m/s against the board, the board within 10 degrees of the water it floats on (on the slope of a wave too) and quiet under his hands. Until then he swims out from under it, turns it level and stops it from turning round. Measured on level water from 225 places around the board, seven craft: his climb used to spin it at up to 11 to 21 rad/s, and he had to try again in 0 to 8% of them; now 5.3 at most (the lounger), and always at the first try. It takes him a little longer: half of the climbs are done in 4.1 s on a shortboard (3.9 before), 6.0 s on the lounger (4.6), 5.7 s on the wing board (4.8); the slowest on the lounger takes 9.5 s, as before.

It was 22 s for a while, in one start of the 225: the overturned lounger drifted off at 0.9 m/s and he swam after it at 0.8. The hull judged a patch of the board to be in the water by its bottom, also when that was on top: overturned, every board floated with all its thickness under and had almost no drag. Now the lower side counts. Set gliding at 1 m/s and left alone, after 3 s: overturned lounger 0.25 m/s (0.90 before; right way up 0.20), shortboard 0.15 (0.40; 0.45), longboard 0.39 (0.66; 0.55). Nothing changes for a board that is not overturned.

## Under a wave with the board in his hands, as he is drawn

`ride.pose().hug` says what he does (`turtle`, `duck`, `up` or null) and `src/play/hold.js` makes the figure of it: his hands are at the rails 0.35 m ahead of the middle, he lies along the board on the side of its deck, and his middle is where the ride has it. Under the rolled board he hangs below it. Pressing it under he bends down to it, one knee near the deck and the other leg up, the flatter the closer he is. In the ride he is a point and can pass through the board for a moment; the figure stays 13 cm off the deck. Torn away, he is drawn as in any other fall. A replay keeps it.

## What the simulated riders did

They see what a player sees, 265 ms late, and move only two thumbs. Six runs each of every task, stand-in physics. They show that a scheme can be ridden, not that it is easy or fun.

- **Learn and Ride:** every scheme does every task 6 of 6, except: Catch the fall never finished the surf carve (it stays up, but slowly); One thumb in Ride did not keep a surf foil flying on flat water (0 of 6); Hips and shoulders did 4 of 6 there.
- **Raw:** staying up works 6 of 6 except One thumb (surf 3, surf foil 5). Surf carve: Two feet 5, Hips 5, Catch 4, The bar 3, One thumb and Look 0. Rough water: Two feet, The bar and Look 6, Catch 4, Hips 1, One thumb 0. Foils carve and hold height 6. Pumping mostly fails: surf foil 0 to 3, wing 0 to 4.
- **Expert:** mostly standing, holding a foil's height and taking gusts. **No scheme finished a carve. One thumb on a surfboard cannot be ridden at all.** Pumping: surf foil 0 or 1, wing 2 to 5.
- **Nobody touching:** Learn and Ride stand by themselves on every board. In Raw he falls after 2.4 s on a surfboard and about 6.6 s on a wing foil. A surf foil on quiet water lasts 15 to 20 s even then, so Raw is not "catch every fall" there.
- **Without strokes** a surf foil sinks on flat water after about 6 s, and a wing in light wind does not lift off in 40 s.
- **Turning back takes time.** After a full change of thumb the board stops turning the old way after 1.0 to 1.4 s, because the body has to swing across first, and leaning starts with a small dip to the other side. That is how balance works. It may still feel late.

## What only a person on a phone can tell

Whether it is fun, whether the delay above feels like weight or like lag, whether the two thumbs feel like a body, whether thumbs hide the board, the true delay from glass to picture, and Safari's own edge swipes and system gestures. Chromium was checked, an iPhone was not.

**Ask while playing:** What did it feel like you were holding? Whose fault was the last fall? Would you pick these controls tomorrow? The page asks these and copies the answers with the measures. It keeps settings in this browser and sends nothing.

## Known limits

- Stand-in: a surfboard turns half as hard again as its bank gives, a foil follows the slope of the water by itself, all work of a quick leg stroke becomes thrust, water currents are ignored, a fall is only a balance lost. The tests for terminal speed on a slope and for a steady current belong to the real ride and are not here.
- The wing's axes in `pose()` are taken as x = the way it pulls, y = chord, z = span. `View.wing()` is the one place to change.
- The stand-in does nothing with `action`.
