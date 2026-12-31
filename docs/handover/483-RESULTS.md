# 48.3: not green, not published (31 December 2026, 19:47 UTC)

48.2 is live. The owner decided: 48.3 goes out only when it is green. Candidate: commit b1bb868b (`dev` c0a58f4c plus news, report and stamp).

## The whole suite on b1bb868b
All 498 test files ran, in two halves: 3105 tests counted, 10 known reds (`tests/known-red.json`), and **7 new red tests in 6 files**, all seen twice with the same numbers:

| Test | What it says | Notes |
|---|---|---|
| play/tracks: Curve, ride; Curve, expert | pose 7 deg, 8 m/s, heading .6, thumb .5: asked 1.27, got 1.58 | the other poses and laws pass; worker 30: green in 48.1 and 48.2 |
| play/whole: nazare, he is whole in the picture | front view, out at the left .15 s (402x874) and .12 s (1366x1024) | |
| play/covered: pipeline, over the shoulder | hidden by the lip 1.0 of 26 s, .77 s at a stretch upright, .45 s on its side; limit .35 | since `w17-upright`. Worker 30, 12 other waves: hidden less than before in all (1.4 % for 1.8 %), so perhaps this one wave |
| play/fall: pipeline, he bails and no view leaps | shoulder view across, picture 67: the eye is in the water | |
| play/arm: on a steep wall the hand slows him and he keeps his way | side -1: heading .98 without the hand, .75 with it | |
| play/weight: over the tail the same thumb turns him further | .621 against .703 | the board or frame may have changed what this should ask |

No cause has been traced. Whether each is a fault of the game or of the test's premise is open; do not loosen a test to find out. Not compared on 48.2 by us for fall, arm and weight.

`play/drift` takes 387 s and passes; with `--limit 280` it is cut off. Use `--limit 900`.

## Browser
- Green on the built candidate: `tests/browser/site.mjs --only pages`, all pages, first and second visit.
- NOT repeated on the final commit: `places.mjs`, rides by touch, `craftend.mjs`, `craftfilm.mjs`. They were green shortly before the last joins.
- Never tried: a real phone or Safari.

## To put it out
Mend, run the whole suite and all browser checks on the exact new commit, stamp the news with the true time, then HANDOVER.md section 5.
