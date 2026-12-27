# Kinds of wave

No two waves at a break do the same thing. Each break has a short list of kinds in [`src/kinds.js`](../src/kinds.js), and wave `i` draws one from its number and the seed, so the same settings always give the same waves.

**What is known and what is assumed.** That these kinds exist, how they look and which swell brings them comes from surfers, forecasters and researchers, linked below. Nobody has published counts. Every share, and almost every length, size and angle in the table, is an estimate. So are the ends of the swell slider and how far a break moves out as it grows.

| Break | Kind | Share at slider -1 / 0 / 1 | What it does |
|---|---|---|---|
| Teahupo'o, 180° / 210° / 240° | Square tube | 28 / 48 / 29% | Main kind. Runs left, shuts down at the end of the reef |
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
| Nazaré, 330° / 305° / 280° | First Peak | 41 / 52 / 41% | Main kind. The falling pyramid |
| | Capped, then backed off | 25 / 10 / 6% | Drops a cap of foam, leans back and runs on |
| | Wall and closeout | 8 / 13 / 27% | Less crossing, squarer lines on west swell ([Mechanics of Nazaré](https://blog.geogarage.com/2018/12/mechanics-of-nazare.html)) |
| | Second Peak, Third Peak | 15 / 15 / 12% | 150 and 325 m up the beach. Spacing of 150 to 200 m read off a figure in the [2026 preprint](https://doi.org/10.5194/egusphere-2026-2778) |
| | Hollow left | 1 / 3 / 7% | Beside First Peak ([account of McNamara](https://ioa.factsanddetails.com/article/entry-46.html)) |
| | Small one between sets | 10 / 7 / 7% | |

Shares are for size 100%. Size shifts some of them (`big`), the middle of a set favours big kinds and its ends small ones (`set`). **Set variation** scales the share of every kind but the main one, so at 0 every wave is the main kind and the swell angle changes nothing.

## How it works

A wave carries its own direction `dir`, reef line slope `tan`, place `zp` and `dx`, furthest break time `limit`, and `fast` and `after`: beyond `fast` metres from the peak the reef line runs at `after` times its slope. A small `after` drops the rest of the wave almost at once; a large one turns a straight wall back into a shoulder. The slope changes smoothly over about 12 m. Two extra vectors per wave carry this to the GPU.

- **Waves never cross.** The search bound is worked out from the wave atlas for the swell in use, and old whitewater slows down by place, not by age (see [where waves end](FLOOR.md#where-waves-end)). Tests try every pair of kinds at the ends of the sliders.
- **Cameras** follow each wave's own direction and length. They never chase a part that falls all at once, watch a closeout for as long as a usual ride, and take longer to turn when the next wave runs the other way.
- **For a game**: `field.wave(i)` has `kind`, `name` and `dir`. `setBreak(key, { swell: 0.5 })` sets the angle, `{ kind: 'backdoor' }` makes every wave that kind, as does `?kind=backdoor` in the address. The benchmark uses the main kind only.

## Not built

These need new solved sections, a second swell or a second break clock, and are not imitated:

- Nazaré's crossing swell: peaks half a wave apart in neighbouring lanes, both sides breaking together, Big Mama further out.
- Waves that break twice: Second Reef roll-in at Pipeline, the Outer Bowl at Mavericks, a capped wave standing up again inshore, the second stand-up of a normal Mavericks right.
- Backdoor's narrower tube: it uses the same sections as the left.
- Early-season sand closeouts, washthrough sets on giant days, double-ups, storm days.
- The west bowl's crest bending back toward the surfer beyond what the reef line gives.
- Water speeds on a capped wave are made to follow the section really shown (`src/pace.js`). Across the surface they are off by 0.6 to 1.4% rms, 0.05 of sqrt(g L) at the worst point (18% and 0.21 before); on shoulders at the end of the reef by 3 to 7% (19 to 22% before) within one slice, and by 9 to 16% (19 to 39% before) when the slope along the reef counts too. Along the surface they are approximate.
- Period does not change the shares, though long periods favour the left at Pipeline and slabs at Mavericks.
