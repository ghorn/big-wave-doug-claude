# Where should Mavericks break? About 150 m further in: a shift of the ground, no new solve

M measured in our waves and our survey map (dev f03bbea, size 1, main peak). O our solver. R read. I inference. Nothing changed.

- **Our wave (M):** crest 9.9 to 10.3 m above still water, face 12.5 m, lip thrown in 16 to 17 m of water: crest over depth .62. Along the line it falls to .5 after 60 m, .4 at 180 m.
- **The section already is this ledge.** It was solved for 16.6 m of water, a climb, and a shelf 9.1 m deep. The survey has just that, further in: at z 0 the bottom rises from 16 m (x 60) to 9 to 10 m (x 150), at z -40 from 16 m (x 100) to 7 m (x 200): 1 in 10 to 1 in 13. Solved with 1 in 2, so the solved climb is far steeper than the survey's.
- **Yardstick (O):** the same wave (8.5 m coming in) over a climb of 1 in 13: with a trough before it as in our section it breaks 71 m in from the foot, in 11.2 m, crest 11.2, face 11.7; without trough 162 m in, in 8.3 m, crest 10.7. The higher one (10 m) 146 m in, in 8.3 m; a smaller one (7 m, no trough) did not break on it. So: 8 to 11 m of water, x 130 to 200.
- **Written (R, Tissot):** a long slope from about 100 ft, then an "abrupt inner reef at 20 ft depths", where the lip is thrown "on the Corner"; Second Bowl at 10 to 15 ft. Our 20 ft spot is at x 200, z -40. FLOOR.md calls it "probably the Cauldron" and our take-off "checked against a published profile", but does not name the profile. That contradiction is open. No depth at the take-off was found anywhere else.
- **It is not impossible where it is:** with a deep trough in front the solver also broke such waves on level bottom at .64 to .77.

## Two places

| | depth under the lip, each 20 m along, 0 to 180 | crest over depth |
|---|---|---|
| now | 16 16 17 17 18 18 19 19 19 21 | .62 to .40 |
| A: 150 m in | about 11 11 11 12 13 14 16 17 20 20 | .95 to .77 for 60 m, .66 at 100, .42 at 180 |
| B: 240 m in, 100 m to the left | 11 11 11 10 10 11 9 10 10 10 | .83 to 1.00 all along |

A keeps the peak on the ledge, but after about 80 m the line still runs off into deep water. B lies on the reef for the whole wall, but its peak misses the ledge's steep part. I would take A for the peak, and look at B only if the wall matters more.

## What would have to move

The game counts everything from the wave. So one line, `at` in FLOORS (src/floor.js), moves the ground under it; the wave, its look, start, plans, cameras and the rider do not change.
- **Move with the ground by themselves (I):** depth, bed, rocks, drawn coast, underwater view, the map's ground. The lip line on the map stays with the wave, so it comes to lie on the ledge.
- **By hand:** the near-land grid (`mavericks` in src/ground.js, x 177 to 673: minus 150), the place in data/coast.json is on the map and should stay; the camera from the shore (9.5 L in: 207 m, may stand over other ground); boats and people who wait by depth; the two boils; tests that name depths or rocks.
- **The rocks are the real cost.** The nearest is now 544 m from the peak, then about 400 m. White water meets them after 30 s in place of 45 (M), about twice as high, because our slowing line (`surge`) is worked out from the wave and not from the depth. It must start sooner, or every fall ends on the rocks. This is also where 13 and 25 (wipeouts) must look.
- **The bluff** stands about 100 m nearer of 830 m, so a little larger behind the wave: the only visible change from the usual cameras. It must be looked at.
- **15's let-go:** counted from the wave, so unchanged (I; 15 should confirm).

## What it brings, and what not

- True to the place: a face that grows in the last 4 s is what a wave does that crosses this ledge at 15 m/s in 5 to 6 s. The late growth 5 found is then right and no fault.
- It does NOT make paddling in easier: the rider sees the same wave.
- Look: no change of the wave itself. Frame time: not measured, nothing is added; more ground and rocks may come into view.

Advice: A, but only with the slowing line set anew and pictures before and after from shore, lineup and follow. If nobody misses it, it is not urgent: no player can see that the water is 16 m deep.
