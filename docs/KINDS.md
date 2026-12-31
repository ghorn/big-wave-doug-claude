# Kinds of wave

No two waves at a break do the same thing. Each break has a short list of kinds in [`src/kinds.js`](../src/kinds.js), and wave `i` draws one from its number and the seed, so the same settings always give the same waves.

**What is known and what is assumed.** That these kinds exist, how they look and which swell brings them comes from surfers, forecasters and researchers, linked below. Nobody has published counts. Every share, and almost every length, size and angle in the table, is an estimate. So are the ends of the swell slider and how far a break moves out as it grows.

| Break | Kind | Share at slider -1 / 0 / 1 | What it does |
|---|---|---|---|
| Teahupo'o, 180° / 210° / 240° | Square tube | 28 / 48 / 29% | Main kind. Runs left, curls round the end of the reef and shuts down in the pass: slot, almond, round cave, bean ([how](TEAHUPOO.md)) |
| | South wave | 55 / 22 / 6% | Peaks further up the reef, longer and more open ([WSL](https://www.worldsurfleague.com/posts/266359/what-makes-teahupoo-tick)) |
| | West bowl | 5 / 17 / 40% | Bigger, thicker, shorter, near the channel ([Stab](https://stabmag.com/news/west-bowl-bomb-cleans-up-teahupoo-lineup/), [Wavelength](https://wavelengthmag.com/confessions-teahupoo-first-timer/)) |
| | Too west: closeout | 2 / 6 / 20% | Bowl and wall break together. Uncommon on most days ([WSL](https://www.worldsurfleague.com/posts/411567/teahupoo-essentials)) |
| | Small one between sets | 10 / 7 / 5% | |
| Pipeline, 340° / 310° / 280° | First Reef left | 20 / 47 / 74% | Main kind |
| | Backdoor right | 45 / 30 / 10% | From the same peak the other way. More with north in the swell and shorter periods, fades when big ([WSL forecast](https://www.worldsurfleague.com/posts/564496/official-surfline-update-world-champions-ready-to-be-crowned-in-more-solid-swell-at-pipeline), [guide](https://www.hawaiiansouthshore.com/blogs/waves-of-the-north-shore-series/waves-of-the-north-shore-series-4-pipeline)) |
| | Straight and too fast | 25 / 14 / 8% | The left straightens on north-north-west swell (same forecast) |
| | Small one between sets | 10 / 9 / 8% | |
| Mavericks, 305° / 287° / 268° | Ledge right | 52 / 50 / 37% | Main kind. Fast bowl, then a shoulder |
| | Smaller, on the inside | 30 / 23 / 10% | |
| | Squared-up section | 8 / 10 / 17% | A wide front at once, then a shoulder. Swell swinging south of west ([Surfline](https://www.surfline.com/surf-news/sean-collins-analyzes-mavericks-1_62313/)) |
| | Open slab | 3 / 8 / 27% | A travelling tube; half of them pinch shut |
| | Wide set, Second Bowl | 6 / 7 / 6% | Misses the ledge, breaks 40 to 90 m along and further in ([Tissot](https://briantissot.com/2014/12/21/what-lies-beneath-the-waves-reef-and-marine-life-of-mavericks/)) |
| | The left | 1 / 2 / 3% | Short, shuts down in seconds |
| Nazaré, 330° / 305° / 280° | First Peak | 41 / 52 / 41% | Main kind. The lip falls the whole face over a wide stretch and comes back up as a white wall ([NAZARE](NAZARE.md)) |
| | Capped, then backed off | 25 / 10 / 6% | Drops a cap of foam, leans back and runs on |
| | Wall and closeout | 8 / 13 / 27% | Less crossing, squarer lines on west swell ([Mechanics of Nazaré](https://blog.geogarage.com/2018/12/mechanics-of-nazare.html)) |
| | Second Peak, Third Peak | 15 / 15 / 12% | 150 and 325 m up the beach. Spacing of 150 to 200 m read off a figure in the [2026 preprint](https://doi.org/10.5194/egusphere-2026-2778) |
| | Hollow left | 1 / 3 / 7% | Beside First Peak ([account of McNamara](https://ioa.factsanddetails.com/article/entry-46.html)) |
| | Small one between sets | 10 / 7 / 7% | |

Shares are for size 100%. Size shifts some of them (`big`), the middle of a set favours big kinds and its ends small ones (`set`). **Difference between waves** (`sets`) scales the share of every kind but the main one, so at 0 every wave is the main kind and the swell angle changes nothing.

## How it works

A wave carries its own direction `dir`, reef line slope `tan`, place `zp` and `dx`, furthest break time `limit`, and `fast` and `after`: beyond `fast` metres from the peak the reef line runs at `after` times its slope. A small `after` drops the rest of the wave almost at once; a large one turns a straight wall back into a shoulder. The slope changes smoothly over about 12 m. Two extra vectors per wave carry this to the GPU.

Off the end of the reef `limit` falls from slice to slice, down to a wave that never breaks. It must not stop in between: a slice held in the middle of the throw is a lip frozen in the air, and until this was changed every kind had one, for 5 to 14 s. Now a limit inside the throw climbs with time (`PASS` in `src/field.js`, the same in the shader), so each slice throws, lands and shuts at about its usual speed; the break runs on slower and slower and ends some metres further on. Tested for every kind: no slice stands still in the throw for 2 s while the wave has a quarter of its height. The rates are chosen, not measured.

- **Waves never cross.** The search bound is worked out from the wave atlas for the swell in use, and old whitewater slows down by place, not by age (see [where waves end](FLOOR.md#where-waves-end)). Tests try every pair of kinds at the ends of the sliders.
- **Beside the reef** at Jaws and Waimea Bay (`onward` in `src/breaks.js`) a wave does not sink after a while. White water goes on losing height; where the wave did not break it keeps its height across the deep water and breaks at the shore. Its break clock is let go when the crest is 60 m (Waimea) or 110 m (Jaws) from the waterline, more for a taller wave and less for a lower one, so at the usual size the face goes upright some 40 m out in about 3 m of water at Waimea, and 65 m out in 3 to 5 m at Jaws. Between the two the wave is made lower, or a half-thrown lip would stand in the air all the way in. That is chosen, not calculated: in truth such a wave shoals, bends and spreads, and its height and the moment it breaks follow the bottom.
- **Cameras** follow each wave's own direction and length. They never chase a part that falls all at once, watch a closeout for as long as a usual ride, and take longer to turn when the next wave runs the other way.
- **The longest wait** (assumed, for the visitor): where chance would send nothing worth riding for 3 minutes, a clean wave of the main kind takes the place of a poor one. Worth riding: it throws, has 0.6 of the size asked for, and runs for 3 s. This never or almost never happens on the usual sliders, and to at most 3 waves in 1000 with set variation 150% and a 24 s period. `{ lull: 0 }`, or `?lull=0` in the address, turns it off; another number is the longest wait in seconds.
- **For a game**: `field.wave(i)` has `kind`, `name` and `dir`. `setBreak(key, { swell: 0.5 })` sets the angle, `{ kind: 'backdoor' }` makes every wave that kind, as does `?kind=backdoor` in the address. The benchmark uses the main kind only.

**Which kinds spit** is not a setting: it follows from how each wave shuts ([Spit](SPIT.md)).

## The look of Mavericks

Set against one clip of a grey winter day with waves of 10 to 15 m. The clip is not stored here.

| | Read off film, by eye | Here | Kind |
|---|---|---|---|
| Height at the first hook | 10 to 15 m | 13.3 m | Computed |
| Height down the line at that moment, share of the peak: 30 m | 0.65 to 0.85 | **0.94** | Ledge, fitted |
| 80 m | 0.35 to 0.5 | **0.60** | Ledge, fitted |
| 100 m | 0.3 to 0.45 | 0.39 | Ledge, fitted |
| Hook to landing | 1 to 1.5 s | 2.0 s, from vertical face to landing | Solved |
| Height of the splash | 0.9 to 1.2 of the wave | 0.82 to 0.84 | Drawn |
| Landing to that height | 1.5 to 2.2 s | 1.1 s | Drawn |
| Teeth on the lower edge | 0.1 to 0.25 H deep, 3 to 8 m wide | up to 0.27 H deep, 2 to 8 m wide, finer ones on them | By eye |

Bold figures miss. A steeper ledge fits the shoulder better but the water then no longer keeps up with the surface within the limits of the tests. Film was slowed down by an unknown amount, 1.2 to 4 times, worked out from falling water, so its times are good to a third.

By eye, not measured: streaks on the face, darkness under the lip, torn foam round the crest, mist, sky and water colours. The streaks are dark ripple marks with gaps between, stretched along the water's own labels, so they climb the face and go over with it. On flat water the troughs of the chop are darkened instead, which is what a boat's low view shows. They have no height and are not felt by `contact()`. Between the falling curtain and the splash the solved section leaves a gap; thick low spray hides it from a boat, but it is only spray: nothing there has a shape or can be ridden into. The curtain is drawn white on both sides over the last 0.7 clock units (1.1 s) before it lands. Aims for the light were ratios to the sky: whitewater 1.1 to 1.3, flat water 0.75 to 0.85, face 0.4 to 0.6, cave 0.15.

The ledge belongs to the clock of each slice, so every kind but `wide` gets it in the same way. `wide` misses the real ledge but still stands up as if on one.

## How fast the lips run

A lip that peels at an angle a runs along the reef at C / tan a, and a rider who keeps up moves at C / sin a in all, where C is the wave's own speed shoreward. All speeds here are along the reef, in C.

**No peel angle has been found published for any of the four breaks, nor timed rides.** The papers marked * were read only as other works quote them.

| Source | What it says | Along the reef |
|---|---|---|
| Walker 1974*, in [Bancroft's thesis](http://joas.free.fr/studies/bei/g2s/bancroft_thesis.pdf) | About 50° is typical of many Hawaiian sites, with wide scatter at each | 0.84 C |
| The same | Lowest angle that can be surfed: 30° at about 2.4 m. A hypothesis, from sites such as Pipeline, Sunset and Ala Moana | 1.73 C |
| Hutt, Black and Mead 2001*, in [Lewis 2015](https://www.coastalconference.com/2015/papers2015/James%20Lewis.pdf) | Lowest angle by skill: learner 70°, standard turns 50°, professional 27° | 0.36, 0.84, 1.96 C |

Surfers' own speeds: at most about 12 m/s, worked out from aerial photographs (Walker*, also in [Dally 1990](https://icce-ojs-tamu.tdl.org/icce/article/download/4469/4150/18763)); 9.3 m/s as the mean of top speeds and 12.5 m/s as the highest, by GPS in contests elsewhere ([Farley 2012](https://pubmed.ncbi.nlm.nih.gov/21986691/)). Said, not timed: rides at Pipeline often last seven seconds ([Tissot](https://briantissot.com/2020/04/13/surfing-the-reef-at-banzai-pipeline/)), most at Mavericks 15 or less ([Physics of Mavericks](https://physicsofmavericks.yolasite.com/mavericks-and-physics.php)).

Ours, medians of 60 waves of each kind. Wall: from the peak to where the rest shuts down, or 90% of the reach. Needed: the least steady speed that makes the whole wall, fingers and sections included, passing each place before the lip has fallen 0.82 of its way and never more than 2 clock units ahead of it.

| Kind | Peel angle | Wall | Lip runs for | Needed |
|---|---|---|---|---|
| Teahupo'o: square / south / west | 30 / 43 / 28° | 135 / 126 / 107 m | 7.3 / 10.4 / 5.4 s | 1.25 / 0.90 / 1.15 C |
| Pipeline: First Reef / Backdoor | 35 / 30° | 139 / 86 m | 9.5 / 5.1 s | 1.25 / 1.15 C |
| Pipeline: straight | 12° | 104 m | 2.1 s | 2.85 C, a closeout |
| Mavericks: ledge / squared | 45 / 34° | 180 / 203 m | 12.4 / 9.5 s | 0.80 / 1.35 C |
| Nazaré: First Peak / wall | 42 / 13° | 225 / 153 m | 12.4 / 2.4 s | 0.90 / 1.48 C |

Share of all waves whose whole wall can be made at a steady speed (400 waves at each break, usual settings):

| | 0.4 C | 0.6 C | 0.84 C | 1.0 C | 1.2 C | 1.43 C | 1.73 C |
|---|---|---|---|---|---|---|---|
| Teahupo'o | 0 | 0 | 6 | 29 | 66 | 94 | 94% |
| Pipeline | 0 | 0 | 2 | 22 | 57 | 77 | 85% |
| Mavericks | 1 | 5 | 61 | 91 | 96 | 97 | 99% |
| Nazaré | 0 | 2 | 33 | 84 | 88 | 92 | 98% |

So the lips run no faster along the reef, for their C, than experts' waves do. The angles themselves stay chosen, not measured.

C itself fits the speed of a solitary wave, sqrt(g(h + H)), in the depth each section was solved for: 0 to 9% below it, at most 3% above. Over the surveyed bottom Pipeline runs about 8% faster than that, since it breaks in 4.2 m of water and was solved for 5.3 m. Small waves run too fast at every break, because all waves of a break share one C. No measured speed of a breaking wave at these four places was found.

## Not built

These need new solved sections, a second swell or a second break clock, and are not imitated:

- Nazaré's crossing swell: peaks half a wave apart in neighbouring lanes, both sides breaking together, Big Mama further out.
- Waves that break twice: Second Reef roll-in at Pipeline ([how it could be done](SPIT.md#not-built-second-reef)), the Outer Bowl at Mavericks, a capped wave standing up again inshore, the second stand-up of a normal Mavericks right.
- Backdoor's narrower tube: it uses the same sections as the left.
- Early-season sand closeouts, washthrough sets on giant days, double-ups, storm days.
- The west bowl's crest bending toward the shore more than the main kind's does. The bend (`lead`) is one number for the break.
- Water speeds on a capped wave are made to follow the section really shown (`src/pace.js`). Across the surface they are off by 0.6 to 1.4% rms, 0.05 of sqrt(g L) at the worst point (18% and 0.21 before); on shoulders at the end of the reef by 3 to 7% (19 to 22% before) within one slice, and by 9 to 16% (19 to 39% before) when the slope along the reef counts too. Along the surface they are approximate.
- Period does not change the shares, though long periods favour the left at Pipeline and slabs at Mavericks.
