# How the steering is judged

The seven asserted rows were run on a frozen copy of je41 with its four laws (bite, accel, line, press) at both levels: none broken. Nine laws broken on purpose each fail. `lean` and `curve` did not exist yet.

`ED` = ``, the trial scripts.

## 1. What each result may be used for

| Kind | May | May not |
|---|---|---|
| Asserted | Stop a release: "this law is broken" | Say a law is good, or rank laws |
| Measured | Explain a complaint, show a change | Fail anything, or become one total score |
| Tactic | Say "possible", "steerable", "not found in N tries" | Fail anything, or say "impossible" |
| Owner's ride | Decide. Give new moments to measure | Be averaged with others, or overruled by numbers |

Seconds survived is never a result.

## 2. Starting states

| State | Make it | Use |
|---|---|---|
| **S1** straight down | `slope({ angle })` (`src/ride/synthetic.js`), `createRide({ kind: 'surf', gear: 'gun9', ocean })`, `reset({ start: 'stand', speed, heading: 0 })`, 0.6 s without thumb. Hills 10, 16, 22 degrees; 8, 11, 14 m/s | Rows 1 to 7. All laws mean the same here |
| **S2** across | Same, heading ±45 degrees, 10.5 m/s, hills 14 and 20, then 8 s of the gentle servo in `gate.mjs` (a harder one threw him at Expert). Holding thumb = its mean in the last second. Calm = edge moved under 3 degrees in that second | Rows 3 and 4 |
| **S3** real moment | `Game` at Sunset, prone, gun9 (`ED/sun.mjs`), led by a servo or by `Game.lead()`. `Game.keep()` every 1.5 s, from 3.5 s after `plan.release` | Measured and tactics only |

The real wave has no steady state: compare **twins**: the same moment ridden twice, with different thumbs.

A bench gives the ride the value after the curve of the pad, 0.35 a + 0.65 a^3 for a thumb `a` of the way out (`src/input/touch.js`): a bench thumb of 0.6 is 0.79 of the pad, 0.3 is 0.55. Say which one a number means.

| Trap | Do |
|---|---|
| An unknown law name silently rides as the old Turn law | Check `ride.law` against the law's `log` number |
| `Game.put()` does not restore a fall | Set `G.state = 'ride'` after it |
| Controls memory is lost | Pass `parts: [controls]` in the input |
| `G.pose` shows the previous run after `put` | Read `G.b` |
| Full Learn help as long as he lies or holds the rope; it goes as he straightens up, and within half a second after the rope (`learnt()`, `ride.gets`) | Take no moments before |
| A bench that lets him off the rope in another way than the game may ride with full help and call it Expert: 700 rides were | Every bench first prints the help in force (`ride.wise`) for one ride at each half second, and does not run if that is not the setting it is meant to measure |
| Saves point to live objects | Between processes keep the recipe (`src/play/scenes.js`) |

Steer through `new Controls({ scheme: 'one', real: true, assist: 'ride' or 'expert' }).step(...)`. Path = direction of `ride.V`; nose = `headingNow()`; edge = the board's side axis (`ride.R[2], R[5], R[8]`) against the water's normal. Never a law's own `asked` or `got`.

**The change of rail**, measured and never asserted: `node tools/rails.mjs [law,law]`. At Sunset, Expert, from the same moments low, in the middle and high on the face: .8 s of a thumb of .6 to one side, then the same to the other for 1.6 s. It tells the edge of the board and how far his way has turned .5, .75, 1 and 1.5 s after the change, and how many are still on their feet, without and with "Edge as the hill allows". It is what a rider means by "a top turn throws him".

## 3. THE ASSERTED LIST

Hill only, both sides, both levels. "Least": smallest margin beyond the limit, four laws.

| # | Start, thumb | Property and tolerance | Why any sane law | Not for | Least |
|---|---|---|---|---|---|
| 1 Turn | S1, ±0.5 for 1.2 s | Path has turned at least 2 degrees to that side, on that edge | Otherwise there is no steering | Before 1 s: he first swings the wrong way, like a bicycle. Slow or steep water | 7.7° |
| 2 More is not less | S1, 0.25 and 0.6 for 1.2 s | 0.6 turns him no less; 2 degrees back allowed, equal allowed | Nobody can learn a thumb that reverses | Thumb above 0.6: the rail may slide, the rim lets go | 9.4° |
| 3 Hold | S1: 0.5 for 1.1 s, then hold or lift. S2: holding thumb or lift | 1 s later the holder has at least 3 degrees more edge | Owner: holding an edge means holding thumb | How constant the edge is, how long he rides | 7.7° |
| 4 Let go | The lifted twins of row 3 | After 1.5 s at least half the edge is gone and the nose is within 10 degrees of the path | Owner: release and he weathervanes | Which way he then runs. Real wave: a bump can lean him | 37 points; 9° |
| 5 Opposite thumb | S1: 0.5 for 1.1 s, then -0.5 or lift | 1 s later at least 3 degrees less edge than the lifted twin | He must be able to undo a turn, not just wait | How fast he reaches the other edge | 16° |
| 6 Helped keeps its word | S1, ±1 for 1.2 s | He does not fall | Printed on the setting: "no harder than the water can hold" | Expert. Hills over 22 degrees, under 8 m/s. Never lengthen it | no falls |
| 7 Honest rig | S1, 0.5 for 2.6 s, twice, another law ridden in between | Same place to the last bit, finite numbers, the named law really ran | Without it nothing else counts | – | exact |

**Falls** before the moment of judging are "unjudged", not broken. More than a third unjudged = "not shown". From S1 that is red: sane laws hardly fall there (at most 2 of 18). From S2 it is not: the servo may be at fault (accel at Expert, 2 of 4).

**Print** the margins. After a narrow failure watch the ride before touching law or limit.

**Test of the test**, run with every change to the suite:

| Broken law | Must fail | | Broken law | Must fail |
|---|---|---|---|---|
| sides swapped | 1 2 3 5 | | letting go ignored | 3 4 |
| thumb ignored | 1 3 5 | | cannot leave its first side | 5 |
| nailed upright | 1 3 5 | | thumb is a rate of lean | 4 |
| folds back past 0.3 | 2 | | no limit at Helped | 6 |
| memory outside the save | 7 | | | |

**A new row** needs a surfing situation where breaking it is wrong for every law.

## 4. The measured list

One table, a row per law and level, last release beside it. No pass mark, no green or red, no total. The tool always exits with 0.

| Number | Unit | How |
|---|---|---|
| Usable thumb | share of the pad | S1 and S3: thumb where 90% of the most turn is reached. Near 0.2 = a switch |
| Turn by thumb | degrees at 1.2 s | S1: 0.1 to 1; left beside right |
| Delay; wrong-way swing | s; degrees | S1, thumb 0.5: until the path has turned 2 degrees; most the other way |
| Same thumb, other place | degrees, mean ± spread | S1: 12 places (even hill: near 0 expected). S3: 12 moments, beside `bite` |
| Edge over time | degrees at 0.5 to 4 s | S1, fresh thumb 0.3. Shows winding up or fading |
| Run-away | ratio | S3: effect against the twin at 2 s / at 1 s |
| Rail to rail | s | S1, opposite thumb: until flat |
| Bump | degrees; s | S2, ridge of 5, 10, 20 cm (`ED/bumpy.mjs`): thrown how far, back when. **Near zero is a warning: he must bump around** |
| Weight while turning | degrees | S1, thumb 0.4, fore/back ±0.5 |
| Steep start | falls of 12 | 30 to 45 degrees, 4 to 7 m/s |
| First bottom turn | degrees, falls | Sunset, from standing up. Marked "with Learn help" |
| Cliffs | degrees at 1 s | S1: 0.25 against 0.27 |

First values (S1, 16 degrees, 11 m/s): delay 0.6 s, wrong way 2.8 to 4.5 degrees, usable thumb 1 at Helped, 0.8 at Expert.

Four horrible laws pass every asserted row: `switch`, `moody`, `winder`, `late` (`ED/attack/bad.mjs`). Keep them; this table must show each up.

## 5. Tactics

From S3, the same moments for all laws (law switched at the fork, 0.5 s to settle):

| Tactic | Start | Reached when he then stands 1 s more |
|---|---|---|
| Bottom turn and climb | lower third of the face | up by half the face in 4.5 s |
| Drop | above 0.6 of the face | down by a third |
| Turn back | shoulder, over 8 m/s | nose round by 45 degrees |
| Linked | on the face | the goals above in a row; report the link that breaks |

Print how far he got. Height: `faceOf()` in `src/play/ridelog.js`.

| Player | What |
|---|---|
| **Searcher** | Every 0.3 s tries 11 thumbs 1.7 s ahead in the true ride, takes the best (`ED/tactics/d.mjs`); no tuning per law. Where he fails: guided search, 96 courses (`ED/tactics/c.mjs`). Repeat a found course 16 times with ±0.12 s, ±20% |
| **Hand** | A fixed crowd: `createHand` (`tests/play/hand.mjs`), 0.25 s late, shaky; 6 strengths x 2 dampings; half aim at a heading, half at a height. Result: share that reach the goal |
| **Nobody** | No thumb. A goal he reaches too proves nothing |

| Searcher | Hand | Reading | Next |
|---|---|---|---|
| yes | yes | Possible and steerable | Give it to the owner |
| yes | no | Possible, not steerable. Hands manage with another law: this law's fault. With none: the hand's | Look at delay, run-away, usable thumb |
| no | yes | The searcher is too weak | Start him from the hand's course |
| no | no | "Not found in N tries" | Another law finds it: watch both rides. None: drop the start for all |

"Hand yes" = a quarter of the crowd; always show the share.

Of the 25 Sunset waves, build on 4 and report on 6 others.

## 6. The form for the owner

After a ride, taps only. Saved with law, level and ride.

1. Did he do what you asked? **always / mostly / no**
2. What was wrong? (any, or none) **late / too much / too little / wrong way / kept turning after I let go / thumb did nothing / bump unfair / too stiff**
3. Who ended the ride? **me / the wave / the controls**
4. Ride this one again? **yes / no**

Look up each tap under 2 in part 4. If the numbers show nothing, a measurement is missing. A shared ride carries the thumb ten times a second (`src/play/thumbs.js`), so within one release the seconds before a complaint can be ridden with another law.

Note beforehand which law the numbers favour. If the owner disagrees, the numbers are wrong.

## 7. What we knowingly do not test

- Fun.
- Crest, lip and foam in the asserted rows: Helped's reading of the wave shows only in S3.
- How long a held thumb rides, left equal to right, any exact heading.
- Falling at Expert: it is allowed.
- The phone's own delay. Other boards, foil, wing.

## 8. Build order

| When | What | Who |
|---|---|---|
| First hour | `ED/final/lab.mjs` becomes `tests/ride/hill.mjs`, `ED/final/gate.mjs` becomes `tests/ride/steer.test.mjs`: one test per row, law and level, over `LAWS`. Says at once which laws are broken; about 1.5 min for six | A |
| Then | The nine broken laws as a test of the test | A |
| Same day | `tools/steercard.mjs`: usable thumb, turn by thumb, delay, edge over time, bump (hill); then the S3 rows | A |
| Same day | The form | B |
| Next | `tools/tactics.mjs`: nobody and hand first (seconds a start), then searcher (40 s a start) | B |
| Last | Moments from the owner's rides as measured starts | both |

`lean` and `curve` join by being in `LAWS`.

## Disagreements settled

| Question | Decision | Why |
|---|---|---|
| What is no thumb? | Lifted = board flat on the water, for all laws | Already so in `src/ride/laws.js`; the owner's plainest sentence. **Tell the owner**: running straight across then needs some thumb |
| Assert on the real wave? | No | One lump decides a pair |
| Hold: edge within a fixed band? | Measured; twin asserted | A band is the constant-thumb test again |
| Letting go across the hill? | Asserted | One shared zero now; all four hold it |
| Opposite thumb: against holding or lifting? | Lifting | A law stuck on one side passed the other form |
| Bump, shove, cliffs? | Measured | They test the body, or forbid intended steps |
| Assert tactics? | No | A failed search proves nothing |
| Player tuned per law? | No | The crowd's strengths cover it |