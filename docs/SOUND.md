# Sound

Everything is made in code. No recordings. **Nobody has judged it by ear yet**: it was built from pictures of the sound and from numbers. `soundtest.html` plays every sound at a tap, old beside new, each with a name to say back.

## Where it is

| File | What |
|---|---|
| `src/play/sound.js` | The mix: what the ride tells it, how loud everything is, the one-off sounds, waking up on a phone |
| `src/play/surf.js` | Broken water: loops of thousands of bubbles over noise |
| `src/play/crash.js` | Water that lands, and the character of each break |
| `src/play/gearsound.js` | Board, wing and wind in the ears, and what the ride tells of them |
| `src/play/undersound.js` | The fall, under water, coming up, the first breath |
| `src/play/motor.js` | A jet ski: engine and jet |
| `src/play/toysound.js` | The toys |
| `src/play/heard.js` | The same sound again for the film of a ride |
| `soundtest.html`, `soundtest/` | The listening page. `old.js` is `sound.js` of release 22.1, for comparison only |

All loops are made while the page loads, a few milliseconds at a time. A touch before they are done makes the rest at once.

## The wave

1. **It lands.** One of three sounds: a clap with a boom (thick lip over a hollow), thunder in several pieces (a very tall wave), a soft crumble. Bigger waves are lower. It is heard after distance / 340 s.
2. **The roar grows** in about 2 s, 6 to 8 dB softer than the landing at the five breaks measured.
3. **Pieces go on landing** while the wave peels, never in step.
4. **The foam stays.** Its hiss fades with a time of 6 s.
5. **At Nazare, Mavericks, Jaws and Waimea** other breakers are heard far out now and then.

`BREAK` in `crash.js` holds the character of each break.

## Board, wing, wind

- **Hiss**: water torn along the bottom, louder and brighter with speed, fuller when a rail bites. Silent in the air. A foil that flies leaves only a trace.
- **Chop**: bumps under the hull. Their loudness follows how hard the load on the hull really jumps (`Feels`, `shake`): median 0.32 of a man's weight on a ride at Nazare, 0.10 at Pipeline.
- **Slap, landing, start**: three of each. What a rail throws up comes down half a second later.
- **Wing**: it beats when it is not full (less than 2 to 7 degrees from the wind) or flagged, quicker and harder with the felt wind. A quick rise of its pull is a swish.
- **Wind in the ears**: the felt wind, 46 dB for ten times the wind; each ear has its own whirls.

A foil that comes down after flying slaps the water once, harder the faster it sank (estimated). It is worked out from the height in sound.js, so film and replay have it too.

## Tube and spit

- **Inside** the open highs of the wave go and its middle comes forward. The board, its slaps and the spit come back from the walls: a dense answer of 0.32 s, first after 7 ms (left) and 10 ms (right). The wave's steady roar does not go through it: an echo of a steady sound rings at fixed notes.
- **Spit**: told from the blasts the ocean draws (`Spits`, `src/spit.js`), each once, louder when near. Until release 22.2 the game never played it.

## The fall and under water

- **He hits**, goes in with a cloud of air that thins out over 3 s, and the world above goes dull within about a quarter of a second. The picture crosses the surface in single frames, the ear does not.
- **`bury`**, strength: the wave lands on him, heard from 30 m in front: the crash of this break and the white water that stands up there. Once in 3 s at most: the picture may tell it again while he lies under the same wave (Teahupo'o: five times in a third of a second).
- **Thrown over with the lip**: nothing is heard of him while he flies. `fall` comes when the water has him (Waimea: 0.48 s after he lost the board), the wave on him 0.28 s later.
- **Taken again** by the next white water while he swims: no sound of its own. At Mavericks the roar grows by 12 dB in the second before, by 3 dB more when it has him, and stays.
- **Rolled about**: water full of air in surges, now more at one ear and now at the other, louder and brighter with the churn; under it the weight of the surf above. It never goes quite still.
- **Wave after wave** goes over him while there is white water near, every 2.6 to 5.8 s. While he is held down the view may look on from above for some 3 s; that is no new going under.
- **`thud`**, strength and side: something hard strikes him. **`surface`**: his head breaks through and it runs off him. **`gasp`**: noise through a throat, in, a catch, out. A test makes sure that no voice is in it.
- **No bubble is heard alone.** `drips` in the test looks for blips that stand out of their surroundings: such a row was heard as "doop di doop".

A hold-down at Nazare rendered from a real ride: moments with a tone more than 20 dB over the noise 4.3 % before, 0 % now.

## The rail

What his rail does, from the forces of the ride and never from what is pressed (`carve.js`: `rail`, `slip`, `grab`), so a replay, a film and any new way to steer have it by themselves. Not with a foil.

- **`press`**: g that the water pushes across his way. The hiss of the hull again, half as fast, 390 to 520 Hz: low and dense, lower the more he has on it. Under some 0.1 g nothing, that is trimming.
- **`skid`**: the board points away from its way. Nothing at 6 degrees, all of it at 15, from 0.6 m/s across. The pressing gives way and the water tears off in rags.
- **`grab`**: once, as a slide ends and the rail holds: a dull pull that swells within 50 ms.
- **How it really goes**, Sunset, release 39, keys held left and right by a program: 1 to 7 degrees off his way nearly always, over 10 for 1 to 5 % of the time, in slides of 0.1 to 0.5 s; 0.5 to 1.3 g in hard turns. Fins hold to some 20 degrees and have let go at 30 (hull.js).
- **How loud**, two of those rides mixed with and without it, a quarter of a second at a time, against sea and board: at 0.3 to 0.5 g 8 to 9 dB under, at 0.5 to 0.8 g 4 to 6 under, over 0.8 g 6 under. It lifts 250 to 900 Hz by 2 to 4 dB there, the whole by about 1. A third ride, with short flicks near a louder sea: 10 to 12 under. At Nazare 14 to 17 under: the sea has it. A full slide put into a recorded ride: about 3 to 4 dB under; no ride had one.
- Every level, colour and threshold is by judgement.

**Close to letting go** (`near`, 0 to 1, Expert only, not on a foil and not where the thumb has no law): a quiet chatter, `GEAR.chat`. `nearly` in carve.js takes `ride.info.carve.law.near`; as long as that is not told, `use` (asked / holds) from 0.7 to 1.1. It sounds only while water really pushes on the rail (0.05 to 0.25 g), and a slide takes its place. Small dull puffs, about a dozen a second, in runs with gaps: with a beat it would be a motor. No recording of a rail was found: speed, colour and level by judgement.

Tow start, law Bite, a thumb that goes out to three quarters in 2.2 s: near rises to 0.7 and lasts 0.5 s at Sunset and at Rincon. There 12 to 15 dB under everything else, in its own range (400 to 2000 Hz) 9 to 12. With near 1 put into the same rides, over 0.6 g: 9 under, in its range 5 to 7. With a key, all at once: he tips over within some 0.3 s, before the rail carries anything, and it says nothing. A warning needs a load, or it would only repeat the thumb.

With `law.near` itself (0.8 to 1.2 of what the rail holds, over 0.15 s), the same slow thumb, one ride each at Sunset and Rincon, Expert. "Warned": near over 0.5 with more than 0.1 g on the rail. The level is the middle of those moments, dB against everything else.

| | warned, s | level |
| --- | --- | --- |
| Bite | 0.2, 0.4 | -15, -11 over 0.6 g |
| Accel | 0.3, 0.3 | -20, -11 under 0.3 g |
| Line | 0, 0.5 | Rincon: -16 under 0.3 g, -3 from 0.3 to 0.6 g |
| Press | 0, 0.3 | Rincon: -14 over 0.6 g |
| Tilt | 0.2, 0.3 | -15, -12 under 0.3 g; Rincon -4 from 0.3 to 0.6 g |
| Curve | 0, 0 | near stayed 0 |

So it stays a quiet sign and never covers the sea; the level is left as it was. In several rides near went to 1 with hardly anything on the rail: there it is silent, and he goes over without a warning.

## How much of the hold is used

He hears how much of what the edge holds he uses, before he asks for too much. Two numbers of the ride (`grip.js`), told unsmoothed in every picture, the same the view of the controls shows: `used` (`gripOf`), his lean against the water as a share of the most that board and feet hold at this speed; and `tips` (`balanceOf`), how far he is off his balance as a share of what his feet can catch. Every surfboard; not a foil. Told, they take the place of `near`, which goes by what is asked, for the chatter.

One thread, three voices, and a slide (`skid`) takes over from all of them:

| used | what is heard |
| --- | --- |
| under 0.1 | nothing: he trims |
| 0.1 to 0.45 | `silk`: the hiss of the hull a quarter faster, in a narrow range round 2000 Hz |
| from 0.25, plain from 0.6 | `tear`: water that tears, 50 to 100 short soft shreds a second, none in step, brighter the nearer the end |
| from 0.65, full at 1; or his balance from 0.5, full at 0.9 | `chat`, the chatter of the rail |

- **It does not ask for a push on the rail**, only for speed (1.5 to 4 m/s) and water under the board: near the end with little on the rail is just when it must be told.
- **It follows** the edge with 20 ms, all other voices with 60; the balance over 0.1 s.
- **Which number warns, and when.** By a program, tow, Expert, eight seas at each place, thumb out to 0.6 or all the way and held, 24 rides for each line; falls from the edge or the balance only. How long before the fall it was over the mark without a gap, s, middle one, in brackets what a quarter had less than; and how much of calm riding it is over it:

| | falls | edge over 0.6 | edge over 0.9 | balance over 0.6 | calm: edge, balance over 0.6 |
| --- | --- | --- | --- | --- | --- |
| Sunset, Bite | 9 | 1.7 (0.9) | 0.26 | 0.4 (0.2) | 12, 9 % |
| Sunset, Curve | 6 | 0.1 (0) | 0 | 0.2 (0.1) | 3, 6 % |
| Steamer, Bite | 17 | 1.1 (1.0) | 0.17 | 0.1 (0.1) | 4, 4 % |
| Mavericks, Bite | 23 | 0.3 (0.1) | 0 | 0.35 (0.2) | 4, 5 % |
| Mavericks, Curve | 19 | 0.1 (0) | 0 | 0.24 (0.2) | 4, 5 % |

So the tearing is plain from 0.6 and does not wait for the end, and the chatter goes by whichever is nearer to its own. On the giants the warning is short, whatever one listens to. A fall by the lip or the end of the wave has nothing to do with it, and it says nothing. A wider count by the maker of the two numbers, six laws and 227 falls, most of them on giants, saw less of the edge: over 0.6 for 0 to 0.1 s before the fall.
- **No rattle for nothing.** Rough water shakes the balance number. Raw, in calm riding at Nazare with no thumb (eight seas, 60 s), it brought up the chatter 1.1 times a second, 50 times for less than a tenth of a second. So the ear is told it over 0.1 s: 0.15 times a second, once so short, 3.5 % of the time. With a slow thumb of 0.3 there, 0.5 times a second and 11 % of the time: there he really is near it. Jaws 0.05 and 0.4, Mavericks 0.07 and 0.3, Sunset 0.07 and 0.13, Steamer 0.01 and 0.04 times a second. The price: a tenth of a second of the warning.
- **How loud**, one ride at each place, the number led slowly from 0 to 1.2, against everything else, dB, middle of the moments:

| used | Sunset | Mavericks | Steamer | from 1500 to 3500 Hz |
| --- | --- | --- | --- | --- |
| 0.2 | -22 | -24 | -20 | -16 to -19 |
| 0.4 | -15 | -13 | -13 | -9 to -12 |
| 0.6 | -13 | -11 | -9 | -7 to -11 |
| 0.8 | -7 | -4 | -6 | -1 to -7 |
| 1.0 | -7 | -4 | -4 | -1 to -5 |

As those rides really went, thumb slowly out to 0.75 and back, he used 0.2 to 0.6 of it and it lay 16 to 27 dB under. The peaks of the whole did not change. What is told lies over 500 Hz, where the speaker of a phone still gives something. Not tried: a phone, headphones, anybody's ear. Colour, levels and thresholds by judgement; no recording of a rail was found.

## A wave takes him

`heap` (carve.js, 0 to 1) is the water a board pushes before it between lying in the water and running on it, some 3 to 8 m/s. Most of it while he gathers speed, a fifth of it when he only rides slowly. It sounds through the voice of the rail (`press`), higher (up to 680 Hz). Thresholds and level by judgement; not with a foil.

The bigger the wave, the fuller the rush: a third at 0.5 m, all of it from 4.5 m. With one level for all it lay 3 to 4 dB OVER the sea at Steamer. And what is thrown up as he stands (`takeoff`) grows with his speed, 0.24 to 0.6.

One start at each place, from the first stroke to the first bottom turn, steered with real keys by a program, each sound mixed with and without itself, quarter second by quarter second:

| against everything else, dB | Sunset 4.3 m | Steamer 1.8 m | Rincon 2.7 m |
| --- | --- | --- | --- |
| strokes, best 50 ms, wave still far | 0 | +1 to +5 | +3 |
| strokes, wave behind him | -10 to -19 | -4 to -10 | -10 to -18 |
| a wave takes him | -5 to -9 | -2 to -7 | -2 to -8 |
| standing up | -5 | +3 | 0 |
| the first turn on the rail | -9 to -14, at 0.6 g | -9 to -12, at 0.4 g | -4 to -8, at 0.9 g |

Every stroke takes 32 to 58 ms from a tenth to nine tenths, peak -29 to -32 dB: no shot in it.

**The lip behind him.** It landed once, loud, before he stood; the pieces after that were covered by the roar beside him. Now, less than 14 m from the break (2.5 times its height on a tall wave), a big piece comes after two to four small ones, and for half a second before it the roar draws breath by up to 4 dB: a gap and not more loudness, for at Sunset the peaks are near full. How often and how deep: by judgement; no measurement of surf heard from the wave was found.

On tall waves the big piece was far too strong at first: 10.7 dB over the roar at Jaws, and 0.41 % of the time over -1.5 dB. Now it is reckoned from at least twice the height away, and from 5 to 11 m it loses up to 4 dB. Tow starts, nobody steering, moments over 3 dB above the roar around them, without and with the big piece, and the time over -1.5 dB:

| | without | with | over -1.5 dB, % |
| --- | --- | --- | --- |
| Pipeline | 4 in 15.7 s | the same, he stayed over 30 m off | 0 |
| Teahupo'o | 5 in 8.5 s | 5, one of them 1.4 dB stronger | 0.03, 0.02 |
| Waimea | 0 in 4.2 s | the same, he stayed over 30 m off | 0 |
| Mavericks | 3 in 19 s | 5 | 0.05, 0.06 |
| Jaws | 2 in 4.7 s, up to 5.9 dB | 1 of 8.5 dB | 0.03, 0.06 |

`tests/big-piece.test.mjs` keeps it there: it takes the samples, filters and gains the mixer really uses and works out each landing against the roar, 4, 8 and 13 m away. One alone may be 6 dB over it at most.

Thunder (Waimea, Mavericks, Jaws, Nazaré) has more weight in it than a clap, and the first cure looked only at 8 and 11 m: at 3 to 6 m a landing still stood 7 to 9 dB over the roar. Now 5.8 at most from 3 m up.

Waimea seemed to have no landings at all. It was the ride: he stayed over 30 m from the break. Within 12 to 15 m they stand out by 5.3 and 6.5 dB, the first lip among them.

Do several fall together? By the sum of all of them over half a minute, at eight sizes of wave, the loudest moment is at most 0.3 dB over the loudest one alone: they need no gap. The 8.5 dB at Jaws above was not found again; its cause was not cleared up. In the last ride there it was 4.3.

The first lip (`lip`) had been left out of all this: at the places of thunder it stood about 9 dB over the full roar and was pressed against the limiter. Now it too is reckoned from at least twice the height away, and thunder is 2.3 dB softer in it: 1.4 to 6.8 dB. Paddled starts, one ride each, nobody steering:

| | loudest tenth of a second, dB | the second before | that second over -1.5 dB, % | whole ride, % |
| --- | --- | --- | --- | --- |
| Waimea | -4.4, now -7.0 | -18.0 | 6.2, now 1.0 | 0.75, now 0.12 |
| Mavericks | -5.8, now -8.1 | -19.0 | 3.4, now 0.7 | 0.78, now 0.26 |
| Jaws | -8.1, now -9.4 | -18.6 | 0.6, now 0.2 | 0.14, now 0.09 |

In the same rides at Sunset and Pipeline nothing changed; 5 m from a clap it is up to 1.3 dB softer.

## A jet ski

`sound.motor({ d, side, speed, gas }, who)` each frame while one is there, `null` when it is gone; told of no more, it fades by itself after 0.3 s. `who` is `'tow'` (pulls him in, fetches him) or `'toy'`; only the nearest is heard. `d` is measured from the rider, like everything else he hears.

- **Engine**: a row of dull knocks, one for each firing, no two alike, 50 to 200 in a second. It takes 0.3 s to turn faster and 0.6 s to calm down.
- **Jet**: water full of air, with the hull slapping through it. It carries more of the sound than the engine.
- **Steady at a steady gas**: both loops had slow swells (jet 12 dB, engine 5, a quarter of a second at a time), the same in every tow, like gas given and taken. `calm` takes most of them out: on the rope it swung by some 7 dB, now by 3.
- **Its water twice**: the jet's loop is 5.9 s long. On the way home he sits some 2 m from it for half a minute, and the same splashes came again every few seconds: pieces of 1.5 s were up to 0.59 alike (0 nothing in common, 1 the same; two pieces of surf 0.07). Now a second one runs with it, 0.84 as fast, both at 0.71: under 0.3 there in a real ride at Sunset, 0.46 to 0.28 for the ski alone, as loud as before. No new sound to make, one more player while a motor is near.
- **Level on the rope** (release 37 and this step, whole tows, both ears, the ski apart from the sea): Steamer 4 to 6 dB under the sea, nearest to it 2.5 s after he lets go, 2 dB under; Nazare some 10 to 11 under (worked out from a ride with the ski 2 dB louder). 4.5 s after he lets go 8 and 13 under. Of release 36, before this step: Mavericks 8 to 10, Sunset 5 to 10.
- **`toy('knock')`**: its hull hits him, hollow and dull.
- Its two loops run only while a ski is near. In a tow at Nazare it adds about 1 dB to the whole.
- Off the water (`air`, seconds) the engine races, its outlet is free and the jet is gone; back in the water it is caught within a fifth of a second. Without gas nothing races. By judgement, not measured.
- Each landing (`hits` goes up, `hit` in m/s) is one `hull` blow, strength (hit / 9.5) ** 0.5 and 14 / (14 + d) for the distance. Below 2 m/s it fades, at 0.5 it is gone: eight rescues at Nazare had 0 to 6 landings each (21, eight of them under 1.5 m/s, up to three within a second), four at Mavericks 1 to 3, all 2.5 or more. In a real rescue at Nazare the loudest 20 ms stood 2 to 5 dB over what was there before. The landing is told with the ski's state, so replay and film make it again by themselves; a replay that is dragged past one does not.
- The hand-over (`Hands` in gearsound.js, times from handover.js): `clasp` as the hands meet, softer when they slip, `pat` as he slaps the sled. Two real rescues at Nazare: clasp 7 and 8 dB over the noise before it, pat 3 and 9.
- All its rpm and levels are guessed. A search summary of a paper by Kirkby and Davies gives a broad peak at 250 to 500 Hz for such craft; the paper itself could not be opened.

## How far from real surf

One spectrum measured in the air was found: a plunging wave of about 1 m (Dallas and Tollefsen 2016, DRDC-RDDC-2016-R150, shown as figure 1 in Chambers and James, Surf Wave Parks, ACOUSTICS 2018). Read off the figure, so within some 3 dB; how far the microphone stood is not told there. Octaves against the loudest, dB:

| Hz | 63 | 125 | 250 | 500 | 1000 | 2000 | 4000 | 8000 | slope above 1 kHz |
|---|---|---|---|---|---|---|---|---|---|
| measured | -2 | 0 | -7 | -12 | -15 | -20 | -25 | -32 | about -8 dB an octave |
| Pipeline until step 11 | -7 | -5 | -4 | 0 | -5 | -4 | -6 | -9 | -4.5 |
| Pipeline now | 0 | -1 | -2 | -3 | -8 | -12 | -16 | -26 | -8.8 |

The middle is kept 5 to 9 dB fuller than measured on purpose: a phone's speaker has nothing else. Even so the wave alone loses 10 dB there (4 before).

Loudness to the ear (dBA) while it breaks, against before: step 12 alone took 3.5 to 5 dB from the wave, on headphones too. Since step 15 it is within 1.3 dB of before. Step 17 takes back the lowest part of that for big waves: the same loudness, but near full level half as often. On a phone's speaker (assumed: nothing below 500 Hz, 12 dB an octave) the wave alone is 1.7 to 2.5 dB quieter than before, a whole ride 0.5 to 0.7 dB. So no switch for phone or headphones: it would win back a dB or two.

The five that were most synthetic, worst first:

1. **The wave hissed**: far too much above 1 kHz. Cured in step 12.
2. **Hard edges in its spectrum** at 360 and 1250 Hz, where the bubble sizes ended. Cured in step 12: the sizes thin out to both sides (`mid`, `wide`).
3. **Pieces that land** were two sounds over and over. Since step 14 there are three recipes of each kind, and the two ears take different ones: six different sounds, each at another pitch and colour.
4. **The straw** (`sip`, `slurp`) was noise swept through a narrow filter. Since step 14 it is made of spurts of air and small bubbles (`gearsound.js`), three of each, as loud as before.
5. **The board's hiss** was even: above 2400 Hz its loudness varied by 1.9 dB from one 50 ms to the next, the wave's by 2.9 dB. Since step 13 it is 2.7 dB: water tears off in shreds. A hard edge at 2100 Hz is gone too.

For 3 to 5 no measurement of the real thing was found. The order is a judgement from numbers and pictures, not from hearing.

## Between two waves

In a trough the game tells a wave of no height. Until step 17 the sea fell silent then (-80 dBFS for two seconds, Mavericks after a fall). Now `sound.js` remembers how big the sea is (it forgets in some 45 s), and when that, heard from `AFAR` (300 m, a choice), is louder than what is near, that is what plays: -33 dBFS there now. A pause is told by no wave **and** no wind, and is silent.

## The boat he surfs behind

- `Boat` and `BOAT` in motor.js, told as a third ski: `sound.motor({ d, side, speed }, 'boat')`, d to the stern. main.js does it wherever `engine.field.table` and `engine.field.boat(t)` are there. gas may be left out.
- A V8 with its outlets under water and the wash behind the stern. 3000 turns a minute at 5 m/s, all shares and levels: guessed, not measured.
- Behind the real boat (?place=boat, Learn, 4 m from the stern): ride -24 to -26 dBFS, his board alone some 10 dB under it, replay within 1 dB of the ride, and after a fall the boat drives off and fades. The first wash swung by 6 dB from second to second, as surf does. The slow swing is now taken out of its loop (`calm`), the engine leads, and the whole second-to-second swing is under 3 dB. Loudest line 7 to 8 dB over what is beside it, at 125 Hz. Not heard by anybody yet.
- Its two loops are made when the first boat is there, some 2 ms with each update, and nowhere else. The slowest update took 11 ms, once, early on.
- When the boat is put back for the next ride there is no swoop: a jump of more than 5 m is no movement. If a ski is nearer than the boat, only the ski is heard.

## The e-foil's motor

`sound.motor({ d, speed, rpm, watts, wet }, 'efoil')`; `hum` in src/craft/efoil-look.js tells it. wet: how much of the screw is in water, 0 to 1.

- **`whine`**: no notes but four narrow bands (3, 6, 12 and 24 a turn), each unsteady, so that it is a whirr and no tune sliding with the trigger. Its strongest line stands 10 dB over its surroundings, a pure tone 20.
- **`screw`**: fine water at the screw and off the mast.
- **Level**, the motor alone against wind and board on open water without waves: deep at 8 m/s 12 dB under, pulling hard 10 under, without power 17 under. While the screw draws air it races and stands 2 dB over: that is meant to be heard.
- **From sources**: riders hear hardly more than the water off the mast when the motor sits on the shaft ([foil.zone](https://foil.zone/t/takuma-efoil-mods/7426/20)); the whine of an electric motor comes with the load ([Trek, on bicycles](https://trekbikes.com/gb/en_GB/electric-bike-motor-noise)). Both from a search's summary, not read in full. No level of an e-foil was found: orders and levels are guessed.
- Made only where there is one, about 100 ms in all, in pieces of under 2 ms once the code is warm; in the first making single pieces took up to 8 ms (measured in Node on the test machine, not on a phone).

## The steam engine of Doug's Ditch

- `Train` and `trains` in motor.js, told as `sound.motor({ d, side, speed, load }, 'train')`: d to the chimney of the first engine (`chimney(t)` in src/life/ditch.js), load how many engines pull. main.js does it wherever `engine.site` has a train; with `?canal=plain` and at every other place there is nothing.
- **`blast`**: four beats to a turn of the driving wheels, for two cylinders ([trains.com](https://www.trains.com/?p=194527), from a search's summary). The wheels are 0.85 m from the axle, so 6.7 a second at 8.9 m/s and 10.3 at 13.8. The four of a turn are not quite alike. A beat lasts as long at every speed, so the loop is made for the speed, in steps of 25 %, and played within 13 % of it. Rendered in Chromium: 6.75, 10.2 to 10.4 and 14.6 a second for 6.7, 10.3 and 14.7.
- **`roll`**: wheels on rails, steam that leaks, and the engines behind the first. A bigger wave needs more of them; each beats for itself, so together they are a roar, reckoned from their number and distance.
- **Level** against surf at 6 m and the board, by itself: 2.5 dB under at 2 m of wave (engine 42 m off), 7 dB under at 4 m (60 m off), 15 under at 8 m (100 m off). In rides on the page the engine was 85 m off at 4 m and 48 m at 2 m, a moment after the start, so it is softer there than these figures.
- **Guessed:** colour, length of a beat, every level. A paper with measured steam trains (Welsh Highland Railway) could no longer be fetched. The pictures' puffs do not keep time with the beats. No whistle. Heard by nobody yet.
- About 100 ms to make, in pieces of up to 7 ms (Chromium on the test machine, not a phone), only at the Ditch and again when its speed changes by a step.

## What it costs

Measured in the real page without drawing, Pipeline, the 20 s after a fall: 0.04 ms of the page's thread per picture, 0.5 ms at most (1.0 before `ahead` in sound.js). What a fall and the ski need is copied for the player beforehand, one piece with each update, about 4 s after the first touch; before that three pieces came in the pictures of the impact. The sound's own thread: 4 % of one core here on the title, 5 % in a ride, 10 % with everything at once. A phone is slower, by how much was not measured.

At most five toys sound at once. A new one takes the place of the faintest, if that has died away below what the new one begins with.

## Small things, and hers

- `sound.toy(kind, strength, side, far)`: `far` in metres from him. Loudness 4 / (4 + far), as the jet ski: 10 m is 11 dB less, 60 m 23 dB less. Farther is also duller, and later by 340 m/s. Below a hundredth it is not played.
- Savannah, against a breaking wave of 1.2 m at 12 m, best third of an octave below 5 kHz: straw 8 dB over it, empty glass 12, page 5, earbud about 3 (22 before step 18: a thump that peaked at 0.57). Her music is 5 dB quieter since step 18. All these levels are choices.

Straw, page and the bud going in are up to twice as loud when the sea is loud (`CLOSE` in sound.js), or they drown in it. Tried in the real game with real presses on her buttons, small Pipeline and Nazare: in their best third of an octave the straw stands 1 dB over the breaking sea, the empty glass 8 to 12, the page and the bud some 4 at Nazare. A page turned in the very moment the wave spits is not heard.

## When nobody rides

The steady sounds keep the last level they were told. So somebody has to go on telling them. A replay tells again what heard.js wrote down while he rode (`Heard.tell`): each sound as long as ever, in slow motion only farther apart; held or at its end it is quiet (`HUSH`), dragged it goes on from the new place. It is seen from outside, so heart, bubbles, gasp and the dull world under water are left out, and so they are in a film from outside. On the title the sea of the next wave is heard from 650 m (`FAR` in main.js), coming up over some seconds after the first touch: about -40 dBFS, some 25 dB under a ride at Waimea. If nobody tells them anything for 1.5 s they go quiet by themselves (`hush` in sound.js). Until release 24 the last roar of a ride stood still in the air on the title and all through a replay: -29 dBFS, for as long as one stayed. The same call gives the title's jet ski its motor. When a replay is shut he is laid back into the water: that is not told as a second fall (`once` in main.js).

## No loop comes round

A loop left to run is heard as a rhythm. Each steady sound stays in one place of its water for some seconds, then goes on from another, in a soft change of 0.9 s (`turn` in `sound.js`). Likeness of a minute of steady sound with itself 2 to 25 s later, the worst (1: the same again), before and after: wave 0.19, 0.15; board 0.34, 0.06; wing 0.75, 0.09; under water 0.68, 0.19.

On a small speaker that gives nothing below 450 Hz there remain, of the whole: wave -10 dB, board -1, wing -1, under water -6. The heart is not heard there.

## On a phone

- **Silent switch**: obeyed, where Safari knows `audioSession` (`ambient`).
- **Taken away** (a call, an alarm, the assistant): every update looks whether the player runs and its clock goes on, and asks again once a second, without a touch. If it never answers, the next touch makes a new one.
- **"Running" but silent**: known of Safari (WebKit bug 276016). It is stopped and started again; if that fails, the next touch makes a new one.
- **He leaves the app.** Heard on an iPhone with 45: a beep like a saw as the sound ends. Until then it went down only once the page was hidden, never quite to 0, and the player was stopped by a timer 250 ms later, which a sleeping page may never run. The guess, not proven: the phone stops the page in the middle of a sound and its last piece is repeated. Now, at the first sign (`blur` on a phone, else `visibilitychange`, `pagehide`, `freeze`), it goes down to a true 0 within 25 ms, told to the player at once so that no timer is needed for it, and the player is stopped right after. Recorded from a real player in Chromium, posing as a phone: stopped 29 ms after the sign, before 308.
- **He comes back**: up from 0 in some 0.3 s. Single sounds that had begun and the loudness of before are thrown away; the next picture says what is there. Beside another app (iPad) the page is seen without focus: back with the focus, a touch, or after 4 s in which the page plainly goes on. On a computer another window in front changes nothing.
- **From sources**: WebKit stops the player of a page in the background ([231105](https://bugs.webkit.org/show_bug.cgi?id=231105), [237878](https://bugs.webkit.org/show_bug.cgi?id=237878)); on return it can say "running" and stand still ([276016](https://bugs.webkit.org/show_bug.cgi?id=276016), open), or stay "interrupted" ([web-audio-api 2585](https://github.com/WebAudio/web-audio-api/issues/2585)). A beep, or which sign comes first, is in none of them.
- `tests/wake.test.mjs` plays all this with a stand-in player. **On a real iPhone or iPad: not tried.**

## The film of a ride

`heard.js` makes the same sound a second time. It hands on only the parts it knows: a new kind of node in `sound.js` must be added there, or the film is silent. `tests/film-sound.test.mjs` finds that.

## From sources

| What | Value | Source |
|---|---|---|
| Note of a bubble of radius r (m) | about 3 / r Hz (used: 3.26 / r) | Minnaert 1933; Moss et al. 2010, eq. 1 |
| How fast it dies away | 0.13 / r + 0.0072 r^-1.5 per s | Checked against Moss et al. 2010, eq. 2: 0.14 / r, and the same power for the second part |
| Sizes in a breaking wave | r^-3/2 below 1 mm, r^-10/3 above | Deane and Stokes 2002, Nature 418, 839 |

Moss et al. 2010: Sounding Liquids, ACM Transactions on Graphics, <https://gamma.cs.unc.edu/SoundingLiquids/soundingliquids.pdf>.

## Estimated

Everything else: loudness against height and distance, the share of noise, all of `crash.js`, `gearsound.js`, `undersound.js` and `toysound.js`, the characters of the breaks. Only one measured spectrum of surf in air was found, see "How far from real surf"; Bolin and Abom 2010 (J. Acoust. Soc. Am. 127, 2771) could not be read.

## Listening for phrases that come back

Whole rides were compared with themselves, shifted by 1 s to a minute, in 24 bands (1 = the same again). At Steamer nothing came back (0.07). At Waimea, after the fall, everything did after 5.9 s, and after 11.8, 17.7 and so on (0.63); behind the boat after 7.7 s (0.53): the jet of the ski and the wash of the boat were the only steady sounds that ran round in one loop, and he is pulled along beside that jet for half a minute. Now they go on from another place every few seconds, as the others do: 0.19 and 0.13, single pieces that come again by chance. Loudness as before (middle -18.8 and -18.7 dBFS at Waimea), no clicks at the changes. No tone stands out in any of the rides, 11 to 13 dB over its neighbours at most, as noise does; a planted "doop di doop", 6 dB under the sea, showed with 14. No steady beat was found, but the search for beats did not find the planted one either, so that says little.

## In time with the picture

The great landing was heard when the lip began to throw, not when it came down: 2.3 s too early at Nazare, 2.1 at Waimea, 2.6 at Jaws, 1.6 at the Wedge. Now `src/play/lip.js` asks the clock of the wave when that slice is down (`falls()`), and the blow, and the roar after it, wait for that. Checked in the shape of the water: the gap under the edge of the lip closes within 0.1 s of it at Nazare and Waimea. A wave that only spills, one that is down already when he comes, and water without such a clock are heard at once. The distance still counts to the edge where it breaks, which by then has run on, so the blow is a little louder than its place would make it.

Paddling had no sound. Now each hand that goes in is heard (`dip`), told by the same moment that throws the drops, so it is one picture behind the hand: 10 strokes in 7 s of paddling, 10 sounds, and as strong as the hand was fast. No note in it: it comes about a hundred times a minute. The arms of other surfers make none.

The ski beside him after a fall: -15 to -21 dBFS in most seconds, the wave he rode -9 to -14, both at Waimea. So it is 6 to 9 dB under the wave, and its level was left alone.

## The lip on its way down, and the sea before it

Landing against the clock of the wave, in the shape of the water: Pipeline within 0.05 s and Teahupo'o within 0.05 s, at 8, 20, 40 and 70 m along the wave. At Jaws and Mavericks within 0.1 s, measured more coarsely.

Between the throw and the blow it was quiet for some two seconds. Now a hiss swells and opens until the blow (`fall`, 0 to 1, from `src/play/lip.js`): at Waimea the band from 1 to 5 kHz rises by 7 dB in the last second, the blow adds 11 dB to the whole. It is told as a state, so slow motion, a pause, the replay and the film follow it.
Source for the balance: C. Dallas and C. Tollefsen, Physical mechanisms underlying the acoustic signatures of breaking waves, Canadian Acoustics, 2015 (https://jcaa.caa-aca.ca/index.php/jcaa/article/download/2779/2502/3433), 13 plunging waves of about 1 m heard in air from a beach: at the break 50 Hz rises by 12 dB, everything above 1 kHz only by 6 to 7. So much of the hiss is there before. No measurement of the fall alone was found: its length is that of the fall, but its loudness and its curve are by judgement.

Before the first wave broke, a break was all but silent (-57 dBFS at Steamer). Others of its kind now break some 300 m off from the start, at 0.6 of its height and a little more: -47 to -52 there.

A paddling hand against that sea, mixed as for a film with and without the hands: about -34 dBFS; 1 to 4 dB over the sea with the wave beside him, 13 to 19 while it is still far. It was up to 26, so the hand was made 1.6 dB softer. A finished film file was not made.

The boat's weight (its three sizes) is heard: the small one has 1.5 dB less engine and 2 dB less wash, and turns a little slower. The big one is as before.

## No shots

"The paddling sounds sound like gunshots", said a player, and rightly: the hand was there in 6 to 10 ms over all pitches, up to 11 dB over the wave at Steamer. How loud it was had been measured, how fast it came had not. A sound that has all pitches at once, within some 5 ms and far above the sea, is a shot whatever it is meant to be.

Now `soft` in `KNOCKS`, `BLOWS` and `TOYS` says how long the softest of a kind swells. In `N.knock` it gets shorter with the strength, so only what falls hard is sharp. Peak at the player's ear, ms from a tenth to eight tenths of it, and its loudest 5 ms against the sea at Steamer (wave of 1.5 m at 20 m) and Mavericks (9 m at 30 m), dB, before and after:

| sound, strength | peak | ms | Steamer | Mavericks |
| --- | --- | --- | --- | --- |
| paddling hand 0.8 | 0.21, 0.033 | 6, 51 | +11, -5 | -5, -21 |
| slap 0.3 | 0.26, 0.077 | 1.6, 19 | +11, +1 | -5, -15 |
| slap 1 | 0.64, 0.33 | 4, 6 | +18, +15 | +2, -2 |
| land 0.4 | 0.41, 0.26 | 2, 19 | +17, +13 | 0, -3 |
| land 1 | 0.89, 0.58 | 9, 7 | +23, +19 | +7, +2 |
| fall 0.5 | 0.50, 0.35 | 2, 13 | +17, +15 | 0, -2 |
| fall 1 | 0.85, 0.62 | 2, 8 | +24, +20 | +7, +3 |
| clasp | 0.38, 0.10 | 1.6, 12 | +15, +4 | -1, -12 |
| pat | 0.51, 0.13 | 2.7, 11 | +17, +6 | +1, -11 |
| thud 0.5, under water | 0.54, 0.35 | 1.9, 8 | +13, +8 | +7, +2 |

The toys, the ski's landing and the crack of the lip at Pipeline and Teahupo'o were softened in the same way. `tests/shots.test.mjs` refuses a new sound that starts like a shot. The numbers say how it starts and how loud it is, not what it is taken for: nobody has listened yet.

## Still water

On a flat sea there was next to nothing: -63 dBFS in 2 m/s of wind. So every touch stood out. Now water laps (`GEAR.lap`, 11 s, `levels().lap`): soft washes of noise 0.3 to 1.25 s apart, each 0.05 to 0.17 s in rising, over a fine hush. No bubbles in it: a lone one has a note, and notes in a row are a tune. More wind, more of it; at speed the board's hiss takes over; high on a foil half; none in a pause, under water or on the title. The wind in his ears stays as it was measured, and so it is all but silent in light air. Whole level, dBFS, before and after:

| state | before | after |
| --- | --- | --- |
| he sits, wind 2 m/s | -62.7 | -47.1 |
| he sits, wind 6 m/s | -48.2 | -41.9 |
| wing at 6 m/s, wind 9 | -36.2 | -35.8 |
| foil up at 8 m/s, wind 9 | -40.0 | -40.0 |
| Steamer, wave of 1.5 m at 20 m | -32.9 | -32.5 |

No tone stands out by more than 1.5 dB where he sits, and nothing comes round (0.18 at most). How loud it is and how often it laps: by judgement.

## Slow motion

The ride's clock runs slower, the player's does not. The sound used to be told every 45 ms of the ride: at 0.1 times the speed twice a second, with up to 467 ms in between, so its loudness went in stairs. Now either clock will do: 20 times a second at every speed (`tests/slow.test.mjs`). What follows the ride (the lip on its way down, the pieces that land, the paddling) comes slower.

And the sea goes deeper and duller, as in a film (`slowed`): nothing at 0.75, 2 semitones at 0.5, 6 at 0.25, 8 at 0.1. It slides there with a time constant of 0.08 s. Middle of the sound at Steamer: 313 Hz at full speed, 258, 208, 172; as loud as before within 1 dB; no click at any change. His own short sounds, voices, animals and engines keep their pitch. How fast time ran is part of the state (`pace`), and heard.js writes it down: a replay and a saved film, which go by the player's clock and so are slow where he was slow, go deeper at the same places. A replay that itself runs slower adds to that (`sound.pace(p)`). By judgement.

## Rincon and Sunset Beach

In the table of breaks before the places themselves, under the keys `rincon` and `sunset`: Rincon crumbles softly in many small pieces, much like Steamer Lane; Sunset claps, with more of the deep and others breaking far out. By judgement, from what kind of wave each is.

Rincon ridden in release 34 from the start, 45 s: -20 to -29 dBFS second by second once he is on the wave, peak 0.66, no page errors. Gulls call there every 43 s or so, 60 to 120 m off (the usual recording); no sea lions, for none is placed there.

At their planned size, measured through the mixer: Rincon 4 m roars at -22.6 dBFS, like Steamer of that size; Sunset 6 m at -16.4, like Pipeline and Waimea, with the lip 1.4 dB under the roar, and it pulses most.

## Small things people do

`ember` (he draws on a cigarette), `sigh` (he lets the smoke out: breath, no voice), `cone` (a hand goes into a paper cone). Made, not recorded. Peaks 0.03, 0.03, 0.045: 1, 4 and 4 dB over still water, far under any wave near by.

`chord`: his ukulele, one stroke down, C major: G4, C4, E4, C5, 0.15 s from the first string to the last. Made as a plucked string is commonly made in numbers (Karplus and Strong, Digital Synthesis of Plucked-String and Drum Timbres, Computer Music Journal 1983): a short soft noise runs round, a little duller at each turn. The one sound here that is meant to have notes: each within 5 cents, never played higher or lower (`steady`), not even in slow motion. Peak 0.03 at strength 0.6: 10 dB over the small sea of the title, 3 dB under a sea of 6 m; it sinks into the small one after some 0.6 s and is gone in 2 s. How the box and the nylon sound: by judgement.

`peel`: a piece of an orange pulled off, moist and soft, 0.23 s. `duck`: a crab lets itself drop in a child's bucket, legs down the side and the shell, 0.12 s; it comes every 4 to 18 s, so it is the softest short sound here, and three different ones take turns. No note in either (tests/snack-sound.test.mjs). At strength 0.6, loudest 50 ms against the title's sea of 2 m: peel 0 to 3 dB under, duck 5 to 7 under; against 6 m 18 and 24 under, on the rope 24 and 29: not heard there. Made by judgement.

Sunset Beach ridden in release 35, 50 s: -13 to -29 dBFS, peak 0.92, over 0.9 for 0.0006 % of the time. The first lip came down 3.3 m high and 44 m off: 2 dB over the second before. It lands within 0.1 s of the wave's clock at 0 to 40 m along the wave.

Release 38, rides of 80 s with paddling, rope, ride, fall and the way back, real page, low quality. No long loop comes round (likeness at any distance 0.12 or less). Riding, middle quarter second: Rincon -24 and -28 dBFS, Sunset -19 and -21, Nazare -14; centre of the sound 430 to 480, 210 and 200 Hz: the small wave is 10 to 13 dB softer and an octave higher. On the rope they are closer, -23, -23 and -19: there he hears most of all the water under his own board, faster at Rincon than when he rides. Swimming at Rincon -45 to -48.

## A dolphin breathes

`puff`, told as `event('puff', puffed(d), side)`, d in metres, at the moment its back breaks the surface; from 60 m on it is silent. Made, not recorded: out in 0.29 to 0.39 s, strongest after 0.05 to 0.1 s, and at once in again, longer, 15 to 16 dB softer. No note in it. The loudest 50 ms at 4, 10, 20 and 40 m: -34, -41, -45, -50 dBFS. Still water with a small wave far off is -45, a wave of 2 m at 40 m -35, the ride itself -22: it is heard between two waves, and near by.

- **Measured** (bottlenose dolphin): out 0.25 to 0.44 s, in 0.38 to 0.75 s, with no gap told of; most air some 20 to 40 l/s out, 10 to 18 in ([Fahlman 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4890674), [Fahlman 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5792913), [Frontiers 2026](https://www.frontiersin.org/journals/marine-science/articles/10.3389/fmars.2026.1748534/full); there too: the jet is strongest after 0.05 and 0.1 s, a usual breath is "quiet to medium"). It breathes 2.7 times a minute, 0.8 to 6.5.
- **Not found**: its spectrum in air, and how loud it is at a distance. Both are by judgement.

## Real recordings

Animals made by formula were never good enough, so gulls and sea lions are real: `data/gulls.mp3` (185 kB, 6 takes, 31 s) and `data/sealions.mp3` (64 kB, 5 takes, 13 s), mono, 32 kHz. Both come from field recordings which their makers have put into the public domain. Links, names, licence and date: [NOTICE](../NOTICE).

- **Which parts.** Gulls, seconds of the source: 2.05-4.6, 9.05-17.75, 51.65-54.4, 63.85-65.65, 161.0-166.3, 189.75-197.2. Sea lions: 16.3-19.75, 157.5-159.55, 59.95-60.85, 66.4-69.4, 69.6-71.2.
- **What was done.** The hum below 380 Hz (gulls) and 170 Hz (sea lions) is taken out, what lies between the calls is turned down by up to 18 dB, each take is brought to the same loudness, its ends are faded, 0.3 s of quiet stands between two.
  `python3 -I tools/recordings.py` does it again from the sources, and says whether the files come out the same.
- **When** (`src/life/cries.js`). Every half minute or so, never regularly, one in five left out. Mavericks and Nazaré: from one of the gulls in the picture, if there is one. Steamer: the sea lion that puts its head up, and those that lie on the rocks, 130 to 230 m off, now and then a gull. Other places: none. Never under water. A pause ends them.
- **How** (`src/play/takes.js`). Fetched during the ride, only at such a place and only while the sound is on; then kept. No network: no gulls, all else as ever. At most two at once, 7 % lower to 6 % higher each time, not the same take twice running. A replay and the film have them too, at the same moments.
- **How loud.** Told by distance. They stand a few dB over a quiet sea and drown in the breaking wave, as they do. Alone, the loudest 50 ms: a gull at 80 m -26 dBFS, at 50 m -24; a sea lion at 30 m -24, at 180 m -32. The sea there was at -20 to -25 in all while he floated at Mavericks and -8 to -16 while he rode; at Steamer -25 on the wave and -45 after it.
- **From where not.** freesound, OpenGameArt and xeno-canto refuse automatic assistants; BigSoundBank (CC0) asks that a person downloads. That is respected. Of others only recordings by whoever uploads them are used: the licence of anything else on archive.org is often simply untrue.

## What the tests can catch

`tests/surf.test.mjs`, `crash.test.mjs`, `gearsound.test.mjs`, `undersound.test.mjs`, `motor.test.mjs`, `train-sound.test.mjs`, `toysound.test.mjs`, `cries.test.mjs`: beeps (a tone more than 20 dB over the noise round it), seams, spikes, a knock that rings on, loudness out of bounds. They cannot say whether it is good.

## Weak points

- Wing and foil were ridden in the real game with a few blind presses of keys, 20 s each (flat lagoon, Waimea). No tone stands out; a foil in quiet flight is at -51 dBFS there, a loose wing at -32. Nobody who can ride it has listened.
- How fast loose cloth beats is a guess, and so is how a tube answers.
- No ride deep in a tube was at hand: the tube was tried with made-up numbers.
- The roar's loop is 9.7 s long; nobody has listened for its return.
- People's calls, dolphin and saucer are silent until they convince. For the voices recordings are wanted: see "Real recordings".
- Gulls and sea lions were chosen and cut by their spectrograms and levels, not by ear. The gulls of Mavericks are European ones; their relatives there sound much alike, but a birder may notice.
- A gull's long call stays where it began, though the bird flies on for 9 s.
- Not heard on an iPad, a phone or headphones.
- `pane`: the small ball against the glass before the player's nose. It had the sound of the beach ball. Close, hard, over in some 25 ms, no ring.
