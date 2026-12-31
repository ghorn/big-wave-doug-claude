# Leaving the board

What the rider does when he bails out, and what happens to him when he did not want to. Code: `src/play/bail.js` (what he chooses, what he does), `src/play/rag.js` (his body), joined in `src/play/game.js`. Tests: `tests/play/bail.test.mjs`, `tests/play/ways.test.mjs`.

From the console: `play.game.bail()` while he rides, or `play.game.bail('dive')` to look at one move (`dive shoulder hip seat roll ball flat feet back away sit slide tuck rag`). After it `play.game.body` says what he did: `.move`, `.why` (the words on the card), `.saw` (what he went by), `.most` (deepest, m), `.hitSpeed` (m/s).

## The button, standing on a board

No table of moves: `leaves` in `src/play/bail.js`. Each wish has a weight that grows from nothing with its reason, and what he does is their mean (`LEAVES`).

- **Where to**: beside a wave toward the wave, so that the board is not between him and it; the faster he goes, the more off the back, so that the board runs on; without a wave where he looks. Where the wave and his look both count they may pull against each other: off the back is what is left then, and nothing flips from one side to the other. Always to a side of the board, the nearer one.
- **How**: in water deep enough (from 2.8 to 4.8 m) and with himself in hand he dives or curls up into a cannonball. Head first only if he looks about where he goes, not fast (gone from 10 to 15 m/s), and if he reckons with time for it: from his push and the slope under him he takes how long he will be in the air, under 0.6 s the dive fades and at 0.35 s it is gone. Under 3.5 to 1.8 m of water flat and wide, on a face with his head to the wave. Spinning or tipped over: feet first, stretched, and from 8 to 13 m/s on tucked up instead, for straight legs trip him.
- **The push**: he bends for 0.06 s at most, his legs stretch, his arms swing up, and the board gets the same push the other way, so it shoots off under him. It ends when he is quick enough off the deck, after 0.21 s with the bend at the latest. With one foot on the deck he has nine tenths of it [A], with none he has none, and pulls his legs up. Behind the hull the water does not run at his feet.
- **On the way** he balances with open arms and soft legs, and is in the shape he goes in with about 0.12 s before the water.
- **Out of control** there is no other move: the faster he turns over, the less he can do, half at 9 rad/s, and his push with it. What is short of time or grip comes out half done. A foot that hits his own board turns him over.

Measured on 157 different bails at eleven breaks, the same starts before and now: of 116 with a wave beside him 9 and 68 end on the sea side of his board, 94 and 21 on the beach side; trunk head down at the water 49 and 15, 37 and 3 of them meant so; head down and on the ground 12 and 0. Blows from the board 10.7 and 10.8 N s in the mean, over 15 N s 2 and 8. Up after 8.7 and 8.0 s. Of 384 made up cases 375 land as meant (`tests/play/ways.test.mjs` asks for 95 %).

A push without a firm end, up to 0.38 s with the bend, halves the blows from the board (5.2 N s) and changes nothing else that can be told from chance. It is not in: `tests/play/bailhold.test.mjs` asks for less than 0.22 s.

The twelve that end head down and did not mean to are cannonballs, ten of them at 13 to 16 m/s: he is upright until his feet touch, then the water pulls them from under him (traced on five of them). Leaning back in time for his feet instead of his trunk was tried and is worse (48 of 124 head down): he cannot stop the turning in the air and goes over backwards.

Pictures from the game, before and now: [bail-button.jpg](bail-button.jpg). The weights are our own judgement; what surfers do: [BAIL-PLAN.md](BAIL-PLAN.md).

He looks once, when he leaves. The lip only counts as a wall so far, not how long it still takes.

The table below still holds for the wing, the foil, the rope and for who lies on the board; its rows for one who stands on a board, and the three speed tables, are what was before.

## The choice

`choose(s)` is one function. It is asked once, at the moment he bails. From top to bottom, the first that fits:

| When | Move | Words |
| --- | --- | --- |
| out of control, see below | rag doll | – |
| bodysurf, water under 1 m | stays flat | Stayed flat, it is shallow |
| bodysurf | tucks a shoulder, out the back | Tucked a shoulder, out the back |
| bodyboard | slides off the back; if the board goes sideways, rolls off the side it comes from | Slid off the back, leash in hand / Rolled off the side, leash in hand |
| wing | lets the wing go, jumps clear | Let the wing go, jumped clear |
| surf foil | jumps clear | Jumped clear of the foil |
| on the tow rope, no lip within 1.5 s | lets go, sits down; if he goes sideways, falls on the hip | Let go and sat down / Let go, fell on the hip |
| lying on the board | under the lip a dive if deep enough, else slides off the back, or rolls off the side if the board goes sideways | |
| water under 2.5 m, falls more than 1.8 m | feet first, knees bent, arms round the head | Feet first, shallow reef |
| water under 2.5 m | flat on his back, arms and legs wide | Fell flat, shallow reef |
| water has his middle or his head within 0.35 s (from below, from the wall or from the lip) | ball: no time to turn over for a dive | No time to dive, tucked up |
| else | by where he faces and where he goes, next part | |

Out of control (`LOST`), any one of: 0.9 rad (52°) away from balance, turning over at 4 rad/s, 0.35 s without the board under him, board nearly on its edge. A fall he did not ask for has no move, see "A fall nobody asked for". If he asks for it when he is already out of control, he gets his hands to his head and no neat move.

## Where he faces and where he goes

Two level directions decide: where his chest looks when he leaves (his turn is counted in), and where he goes over the water. If the lip is near, a face is within 2.5 m, or he is under 4 m/s with a face behind the board, the way he wants is bent toward the face. The angle between chest and wanted way (`way`) picks the move:

| | ahead, up to 70° | sideways, 70 to 125° | backwards, over 125° |
| --- | --- | --- | --- |
| lip within 1.5 s, and a face within 2.5 m or he is under 8 m/s | dive under the lip | over the leading shoulder, under the lip | ball |
| under 4 m/s, no face within 2.5 m | dive out over the back; no wave there: feet first | on the hip | falls off backwards |
| 4 to 8 m/s | dive | over the leading shoulder | seat first, bent forward |
| 8 to 11 m/s | dive | on the hip, feet ahead | ball |
| over 11 m/s | ball | on the hip, feet ahead | ball |

He stands half turned, so on a normal ride his chest is about 50° off his way: that is ahead. No move makes him turn round first. The aim of each (where head and chest should point when he lands) is worked out from the two directions; the push and the turn he can make are the same for all, and his speed and spin come with him.

**On a foil** he always wants to fall flat and away from it. He goes to the side the deck looks to, or off his heels if it is level, but never ahead of a board that slides that way. If he goes backwards from where he looks, he falls on his back head first; if he goes where he looks, his feet lead and he falls back; sideways, he lands on his side.

**In the air** he holds a ball, a seat or a hip fall until he turns faster than 6 rad/s; then he opens up, which slows the turning. Nothing else slows it.

**Landing.** Feet that are still wet from a low deck are no landing, and going in head first, feet that skim a rising face are none either: then his hands, head or trunk count.

What came out (`TABLE=1 node tests/play/ways.test.mjs`): eight ways to face, eight ways to go, seen from his chest. On the face the first column says where the chest looks: down it, up it, or along it. A star: he did not land as the move means.

**Flat water, 3 m/s**

| chest | ahead | ahead right | right | back right | back | back left | left | ahead left |
|---|---|---|---|---|---|---|---|---|
| any | feet | feet | hip | back * | back | back | hip | feet |

**Flat water, 8 m/s**

| chest | ahead | ahead right | right | back right | back | back left | left | ahead left |
|---|---|---|---|---|---|---|---|---|
| any | dive | dive | shoulder | seat | seat | seat | shoulder | dive |

**Flat water, 14 m/s**

| chest | ahead | ahead right | right | back right | back | back left | left | ahead left |
|---|---|---|---|---|---|---|---|---|
| any | ball | ball | hip | ball | ball | ball | hip | ball |

**A face of 35 degrees, 3 m/s**

| chest | ahead | ahead right | right | back right | back | back left | left | ahead left |
|---|---|---|---|---|---|---|---|---|
| down | back | back | back | back | back | back | back | back |
| down right | hip | hip | hip | back | back | back | back | back |
| right | dive | dive | hip | hip | hip | hip | hip | dive |
| up right | dive | dive | dive | dive | dive | dive | dive | dive |
| up | dive | dive | dive | dive | dive | dive | dive | dive |
| up left | dive | dive | dive | dive | dive | dive | dive | dive |
| left | hip | hip | hip | hip | hip | hip | hip | hip |
| down left | back | back | back | back | back | back | back | back |

**A face of 35 degrees, 8 m/s**

| chest | ahead | ahead right | right | back right | back | back left | left | ahead left |
|---|---|---|---|---|---|---|---|---|
| down | dive | dive | shoulder | shoulder | seat | shoulder | shoulder | dive |
| down right | dive | dive | shoulder | seat | seat | seat | shoulder | dive |
| right | dive | dive | shoulder | seat | seat | seat | shoulder | dive |
| up right | dive | dive | shoulder | seat | seat | seat | shoulder | dive |
| up | dive | dive | shoulder | shoulder | seat | shoulder | shoulder | dive |
| up left | dive | dive | shoulder | seat | seat | seat | shoulder | dive |
| left | dive | dive | shoulder | seat | seat | seat | shoulder | dive |
| down left | dive | dive | shoulder | seat | seat | seat | shoulder | dive |

**A face of 35 degrees, 14 m/s**

| chest | ahead | ahead right | right | back right | back | back left | left | ahead left |
|---|---|---|---|---|---|---|---|---|
| down | ball | ball | hip | hip | ball | hip * | hip | ball |
| down right | ball | ball | hip | ball | ball | ball | hip | ball |
| right | ball | ball | hip * | ball | ball | ball | hip | ball |
| up right | ball | ball | hip | ball | ball | ball | hip | ball |
| up | ball | ball | hip | hip | ball | hip | hip | ball |
| up left | ball | ball | hip | ball | ball | ball | hip | ball |
| left | ball | ball | hip | ball | ball | ball | hip * | ball |
| down left | ball | ball | hip | ball | ball | ball | hip * | ball |

372 of 384 land as meant. The stars on flat water count eight times, once for each way he can face.

## A fall nobody asked for

He starts from his true pose, speed and spin, and tries what he can (`wishes` and `FALLS` in `src/play/bail.js`). All at once, each as strong as its reason: at first his arms reach out, further on the side he tips to; the sooner the water has him (within some 0.3 s), the more he covers his head; fast over deep water he makes himself small, where it is shallow he lies flat and wide. The angles of his joints are the mean of these wishes, so there is no moment at which one shape follows another. He is late by about 0.15 s, less when he was leaning over for a while and felt it coming. He has half of his strength at most, and half of that when he turns over at 5 rad/s: thrown hard, he does next to nothing. It moves only his limbs; his way and his turning stay what they were. In the water it fades into being tossed about, as before.

Feet that are wet on a low deck are no landing: his trunk, head or hands have to be in. Before, 170 of 193 falls counted as fallen in at once for that reason, and in half of them everything was over after 0.01 s.

Measured on 38 different falls of a surfboard, standing: depth 4.0 m in the mean, 6.9 s until he is up, blows from the board 5.1 N s in the mean, 1 of them over 15, near the board 0.22 s, 4 go in head down and none of these to the ground. He starts from where his feet stood one step before (`measure`): the ride has let go of him by then and has both his feet at one point under him, to swim. (Until then every fall and every bail began with his feet together, up to 0.46 m beside the middle of the board.) At that moment he turned by 40 degrees in the median and 71 at most; now by 4, and 10 at most. In pictures, before and after: `docs/bail-falls.jpg` for falls over the nose, `docs/bail-start.jpg` for the button. He does not push the board away yet. All numbers in `FALLS` are our own judgement.

## Where it comes from

Read in full:

- **Butt first, far from the board.** OMBE, "how to fall" (Nico Palacios): jump away from the board, backside first like a cannonball, protect the head, never in front of the board.
- **Curl up in the hold-down, land like a cat, a straight drop when bailing at the take-off but not over very shallow reef.** Big wave surfers quoted on bigwavesurfing.com (Andrea Moller, Nathan Florence).
- **Foil: get away from it, fall flat, not head first.** Windance (Nick Caccavo): fall flat on the side away from the foil, let the wing's power go first, never dive head first near the board. Duotone's foil help warns that jumping off can make the board spin.
- **Bodysurf: not out through the back of a wave that breaks on the shore**, it throws you over with it. WAW Handplanes.

Known only from search results, the pages could not be opened: never head first into the base of the wave (The Inertia, Matt Bromley); butt first and chin tucked (SurferToday); fall flat over reef (Seabreeze); a head first dive down the face that saved a bodysurfer at Pe'ahi (WSL).

Our own judgement, no source found: which move goes with which angle, and all numbers in `LOST` and `CHOICE`; sitting down when he lets go of the rope; throwing the wing downwind (one school lets beginners just let go, others keep hold); sliding off a bodyboard with the leash in hand.

Where the sources and the game differ:

- **The cannonball goes down the face**, though one guide says never in front of the board. In the game the empty board slows down and climbs, and on that side he met it least (measured on four waves). He goes to the side of its track, not ahead of it.
- **Diving through the face under the lip** is what surfers do; one source warns of the base of the wave. He goes in at his own height, and never over less than 2.5 m.

## His body

Fifteen points, held by bones of fixed length, with joint limits; weights of the parts after de Leva (1996). Four small steps in each 1/120 s when he strikes the water, is thrown about or has the board close, else two.

- **Leaving.** One push with the legs, at most 2.8 m/s, over 0.2 s. His feet can only press on the deck and hold by rubbing. Straight down the water holds the board; along the deck nearly nothing does, so a hard push that way only shoots the light board off. He therefore mostly jumps up from it, and gets 0.3 to 1.4 m/s in all (seen on three waves). It may pass his middle by up to 0.35 m, which is all the turning he can make. His way and his spin come with him.
- **In the air** only weight and a little drag. Tucking up speeds up a spin, by itself.
- **In the water** every limb and both halves of the trunk have drag by the side they show, a blow when they get wet (added mass), lift by their volume, and the water's own speed and push. Foam carries less. A tucked body shields itself.
- **A limb that cuts through the surface** is as wet as the part of it that is under water, and the water has hold of it there, not at its middle. (Before, a shin counted by its middle: ankles 10 cm deep felt nothing at any speed.) It drags a hollow of air behind it, so nothing sucks at its back: its coefficient is 0.5 (1 + g d / V²), d the depth of its lower end, and never more than under water, where it is about 1.4 for a shin; slow, nothing changes. Source: B. Perry, *Experiments on struts piercing the water surface*, Caltech E-55.1 (1954), eq. 9 and fig. 14: 0.49 to 0.59 on round struts 6 and 13 mm thick, upright, ventilated all the way down, 3.7 to 6.1 m/s. For thicker limbs at higher speed it is carried over [A]. With one thickness of water over its upper end the limb is under water and stays as it was, smoothly between [A]. Head and trunk are no struts and stay as they were. Measured on 183 different falls at all 11 places, the same falls before and after: head down 10 and 9, none of them on the ground; 3.6 m deep both; 6.6 and 6.5 s until he is up; carried 31 m both; 1.8 turns in the water both; blows from the board 6.1 N s both.
- **Muscles** pull him toward a shape and can neither move nor turn him as a whole. A rag doll has 7 % of them, a quarter once he comes to.
- **Hands and feet in the water** steer a little (at most 80 N m) and pull (at most 260 N). This is what brings him up, with his lift.
- **The bottom** stops him. **The board** gets the opposite of his push and of every bump, shared by their weights (`extBoard` of the ride; at its middle, so it is not turned by it). The leash pulls on his ankle, on a bodyboard on his hand.

He only reads the ocean. No random numbers: the same start gives the same fall, and a recorded ride bails at the same step.

On flat water at 14 m/s the starfish stays within 0.2 m of the surface, a ball goes to 0.7 m, a straight body to 2.3 m. At 4 m/s the ball goes to 1.7 m.

## When it is over

He counts as up when his head has been out for 0.35 s and he is upright, or for 1.5 s in any case; 14 s in the water at the most. Then `body.done` is true and the old swimmer goes on. To take over earlier, set `game.body.taken = true`.

## Lying down

A bodyboarder slides off the back. A body surfer has no board: he and the hull of the ride are one, so the ride goes where his body goes and he swims on from there. A small rider (`falls.size`, `falls.gentle`) has less lift from the lungs, by weight, and a vest of 60 N (our guess).

## Back to the board

He has a leash after every start, also behind the ski; it breaks at a pull of 1500 N. After a tow start he does not climb back on while the ski is about: it comes for him, see below. With a leash he always got back in 28 bails on three waves, in 0 to 8 s. Before, he failed in 16 of the 28: a wrong sign in the ride turned the board upside down when he tried to right it.

## The ski fetches him, if it can

After a tow start the ski comes for him (`src/play/fetch.js`), after a bail and after a fall. It is moved by the clock of the ride, reads the water and does not change it. Nobody throws dice for the end: the driver asks the ocean when the next white water will be there. Tests: `tests/rescue.test.mjs`, `tests/wayout.test.mjs`.

| Phase | What the driver does | When it ends |
| --- | --- | --- |
| `post` | Keeps near him where it stays calm for the next 6 s, never nearer than 19 m, mostly on the shoulder. If there is no time before the next wave, he looks for a place that stays calm for 15 s and lets it go by. If it was the ski that towed him, it is that one which turns round. If the foam carries the man off, he follows 2.5 s ahead of where he is, so that he is near when it lets go of him. While the man is under and there is time, he comes to 15 m, on the side the waves come from and with the bow to the shore, and stays there: so the ski need not turn round before it can leave with him. From there he may go in at once (before, he first had to be 14 m off). | He has seen him, and the time is enough |
| `come` | Goes in at up to 16 m/s and passes 1.35 m beside him, on the far side as the camera has it. | Beside him, or too late: he turns off and is back at `post` |
| `wait` | Stands with the sled at his side until he has his breath. | He takes hold; now and then the hands slip. With 1.7 s to spare the ski stays and he tries again after 1.2 s |
| `grab` | 2 s, and longer if he is more than 3 m off. | He lies on the sled |
| `away` | 14 s only out of the way of the next wave and of what would throw them up (what lifts them faster than 2 m/s counts by the square of it, so he goes round it, slowly over it, or lets it pass), then along the calmest way to the channel, at most 15 m/s. If white water has them for 1 s he is washed off, and it begins again. | |

**Is the time enough?** The way there, 2.6 s to get on, and a way out, against the moment the next white water reaches him. The driver wants 0.8 s to spare, and 0.4 s less for every wave that has broken over the man, down to -0.6. He goes by two looks at the sea in a row, for yes and for no. A wave that would lift the ski faster than 6 m/s while it stands beside him counts like white water: there he does not go in. The way out is looked for on 12 straight lines. If none stays clear for long, he goes only with 2 s to spare: then he finds a bent one or runs ahead of the foam. Falls showed that it goes wrong when the wave comes less than about 1 s after they leave, hardly ever with 2 s. While foam has the man, the driver sets off so that he is there when it has passed.

**How shallow.** A ski needs 1 m of water: its draught and 0.6 m under it, or the jet draws in sand (owner's manuals, from search results: Yamaha 60 cm, Kawasaki 80 cm, BRP 90 cm). Where it is shallower he can stand (`.stands`), and the page says so.

**Chance**, the same for the same fall: how soon he sees him (0.6 to 2.4 s; in 12 of 100 cases 5 s more; within 25 m of him 0.4 of that), how well he guesses the next wave (one standard deviation: 15 %), whether the hands hold (they slip 5 times in 100 in calm water, more in foam).

**How it moves** (`createHull`, for whoever drives a ski): 5.5 m/s2 of thrust, less in foam; brakes with 5; turns with 6 at most and no tighter than 4.5 m. It lies as the water under hull and sled does, but it is no cork: the water lifts it with 15 m/s2 at most, with up to 40 when it planes up a clean face, and it falls with 9.8. So it digs into a steep front of foam and comes up through it.

**What one sees of the driver** (`.look`, `.wave`, `.act`; drawn in `ski.js`): he looks at the man while he waits and comes. When he turns off, and every 7 s while he waits within 90 m, he raises his right arm for 2.4 s. If there is no time to go in and nothing near yet, he drives in a circle 13 m wide.

**The board.** With the leash on it stays tied to him until he takes hold of the sled. Then the leash is off and the board is left behind; it is not carried on the sled. We found no source for what crews usually do with it.

**What the page says** comes from `game.fetch`: `.waves` (waves over his head), `.runs` (the driver turned off when he was near, and the wave was there within 12 s), `.missed` (hands slipped), `.lost` (washed off the sled), `.took` (s from the fall until he lay on it). The words: `rescued()` in `src/play/words.js`. If the ski has not got him after 150 s and the leash is still on, he swims to his board.

**Measured.** 20 falls at each place, the same ones before and after the driver stopped waiting for what he need not wait for, without the page, watched for 110 s; all were fetched. s until he lay on the sled:

| Place | mean, before | mean, now | middle, now | longer than 60 s, before / now | washed off again, before / now |
| --- | --- | --- | --- | --- | --- |
| Mavericks | 37 | 31 | 32 | 1 / 1 | 1 / 0 |
| Jaws | 53 | 32 | 33 | 9 / 3 | 1 / 2 |
| Nazaré | 31 | 27 | 18 | 1 / 0 | 0 / 0 |
| Waimea | 51 | 31 | 36 | 9 / 0 | 8 / 0 |
| Teahupo'o | 18 | 16 | 12 | 0 / 0 | 0 / 0 |

These falls are spread over the first 17 s of the ride; how early he falls decides much. 80 other falls, not looked at while the numbers were chosen: 79 fetched, mean 27 s. In 20 falls in the page itself (five places, bail after 1.4, 4, 7 and 12 s) all 20 were fetched, after 11 to 91 s, 13 of them within 30 s. What is left of the waiting is mostly the foam: while it carries him off, at Mavericks for 10 to 17 s with each wave, no ski can take him.

**The way out, measured.** Teahupo'o, 24 falls after 2 to 14 s, 40 s each on the sled (12 of them not looked at while the numbers were chosen): never lifted faster than 6 m/s, never washed off. Mavericks and Waimea, 8 falls: 4.5 m/s at most.

The numbers in `DRIVE`, `NERVE`, `POST` are chosen. Told by crews: 7 to 18 s between waves is all the time there is, and a way out has to be clear before the next one (Mark Healey, yeti.com, from a search result); passes that fail before the next white water (Mavericks, abc7news.com, 2018). How often a pick-up works we found nowhere.

## How deep, how long

In the game, 63 bails on tow starts: 1 to 3 m in the middle, 6.4 m at the deepest; 2.5 to 3 s without a breath in the middle, 4.5 s at the longest.

- Nobody seems to have measured it on surfers. We found no study.
- Stated without a measurement: 20 to 50 feet, 6 to 15 m (Wikipedia, "Big wave surfing").
- Seen on video or told: 20 s under at Mavericks (Bianca Valenti, 2023, from a search result); another surfer there reached 100 s after his fall, after three hold-downs, all in all and not in one breath (ABC7, 2018).
- Measured, but of bubbles in storms at sea and not of men: clouds over 10 m deep on average, over 30 m at the most (drifting buoys, 2024, doi 10.1029/2023JC019753).

So the worst falls in the game are more likely too short and too shallow than too deep. The likely reason: the water has no lasting whirls under a broken wave that would hold him down. We have not made up for that, because he only reads the ocean.

## Watched in motion

Each fall was looked at in the game itself, ten pictures a second, by day at medium. What came of it:

- **Dive**: his feet come up behind him as they leave the deck (`leap`), then he stretches. The drawn shoulder rises with the arm, so a straight arm was drawn bent, a ring over his head; `pose()` in `rag.js` now reaches farther by as much.
- **Rope**: he used to sit down on his own board, up to 1.1 s, as it goes as fast as he does. Now he steps off to the side of his heels and sits down beside it.
- **Hand wing**: it hung in the air. Now it blows downwind, turns its nose to the wind, sinks at 2.6 m/s and lies on the water. Its path is drawn, not worked out from forces.
- **Open sea**: there is no picture from below there, so the view stays above the water after a fall (`plunge.js`).
- **Rag doll**: at a real loss of balance he lies in the water at once. Only the rag doll asked for from the console, on a man who stands well, goes down on his knees first.
- **His own foil board**: with the true floating board in open water, 96 falls at 0.5 to 5 m/s in eight directions, he was over the deck for 0.9 s once, 0.3 s twice, and never stayed.

## What is weak

- On real waves 6 of 76 bails (three waves, tow start) do not land as meant: one dive, one seat, two feet first, two balls.
- Falling on the hip while he already turns at 2.5 rad/s misses its pose now and then (11 of 87).
- Off a surf foil on a steep face he lands half upright, not flat. Rolling off a low board he has no time to get onto his side.
- The body surfer's move does not look at the angle between chest and way.
- Falling flat, stepping back and feet first can still touch the empty board (up to 0.5 s, summed over all fifteen points; dive and ball hardly at all).
- Cost on the slow test machine, alone: 0.09 to 0.27 ms a step once warm, 0.25 to 0.31 over the first bail after loading, and up to 6 ms for the single first step. Not measured on a laptop.
- The board is not turned by his push, only moved.
- The foil is only kept away from by the jump. It does not cut or stop him.
- The page has no drawing for a body surfer's gear yet ("no such board: body").
- The lounger has no ride, so no move.
- The depth he goes by is under him and half a second ahead, not all along his way.
- Water is asked at three places on him in turn, not at every limb.
- The ski is no body: it follows the water and does not leap or slam, and nothing knocks it over. White water only takes thrust from it, and the man off the sled.
- He is never washed up on the beach: in none of the falls we watched did he get into water under 1.5 m deep.
- It can stand between him and the camera for a moment. It is not in the replay of the last seconds, which ends at the fall.
