# Handover, 31 December 2026, about 19:15 UTC

From the lead and 28 workers to whoever goes on. "The owner" is the person this game is made for; they play it on an iPad and an iPhone and judge by feel.

## 1. Where it stands

- **Live:** see `src/news.js` on `main`'s site; https://ghorn.github.io/big-wave-doug-claude/play.html (`main` = the built site only, one commit per release).
- **48.2 is live. 48.3 is NOT published and must not be until it is green** (the owner's decision, 31 December 19:10 UTC). The candidate is `dev` at c0a58f4c plus the release commit b1bb868b (news, report, stamp); later commits on `dev` are handover text and tools only. What failed and what was not run: [handover/483-RESULTS.md](handover/483-RESULTS.md). Trace those first, then section 5.
- **Next: 48.4**, section 4.
- All workers have stopped. Their notes: `docs/handover/NN.md`. Workers 5, 6, 7, 9, 16 and 22 could not push their last branches without the owner's word in their threads (`w05-handover`, `w06-wedge`, `w06-steamer`, `w07-buttons`, `w07-drift`, `w07-covered`, `w09-*`, `w16-keep`, `w22-judge`, `w22-look`): `git fetch` and look whether they have come.
- History before 31 December 00:30 UTC is not on GitHub: its content is all in `dev`, and it holds words that must not be public.

## 2. What the owner wants (in force)

**The core of the game is surfing: controls and physics first.** Graphics never hold a release up.

- Physical and realistic, never arcadey. Bumps, wobble and earned falls stay; the owner loves them. A fall is unfair only if nothing sensible during the whole ride could have prevented it.
- **No scripts.** No timers, latches, switch conditions or special cases in the control laws; smooth nonlinear transitions of measured states. No helper turns the wish to the other side of a held thumb.
- **One tuning for every place.** Nothing is tuned by location, wave size or wave speed; scale only with the rider's own, slightly filtered speed and state.
- **Every feature is seen in 3D while it acts, and the view shows exactly the active controller**, nothing more, nothing less. Every filter or limit between thumb, wish and deed shows raw beside filtered.
- If you hold an edge, you hold thumb. Let go and he weathervanes to straight in, as fast as the slope pulls. This is the main feedback.
- Lean, load and turn are measured in ONE frame on the surface (docs/FRAME.md), not from world vertical. The owner found this fault and asks for a deep audit of similar bad assumptions in controls and physics.
- **Six steering laws** (Bite, Force, Lean, Curve, Press, Line) at **Expert only**. Bite is the default and the owner's favourite ("responsive, with physical feedback, so you don't ask for way too much"). All six stay candidates: tune each one's pure idea, no ranking. Curve may become an easy mode later.
- **How to judge a controller:** never by how long a constant thumb survives, and never by a few dozen falls. Tracking, how soon the board answers, predictability, authority, manoeuvres by a searcher and by a human-like thumb, top turns (docs/EVALUATE.md). Assert only what is absolutely imperative. "More thumb never means less turn" is NOT a law: falling or stalling from too much thumb can be right.
- Start at the right place, on the tow rope if real paddling is not possible there; never a hidden push called paddling. No rope by default at Sunset, Rincon, Steamer where true paddling works.
- White water rule: looks better and is not dearer: in. Dearer and one cannot tell: out. No adaptive graphics, only presets the player chooses.
- What a player has chosen in the settings is kept, always.
- No code for old rides: a ride plays only in the release that made it; films play everywhere.
- Text for the player: short, only what they cannot find by themselves. No pop-up advice. In the changelog say whether a change is physics or controls.
- New crafts (e-foil, jet ski, kayak, dinghies, skiff, catamaran) are a side thread marked "early look"; they never hold a release up. They share the views, wind and share page of the surfers; no second system.
- Characters should come near to the best games. Blender and CC0/public-domain models are allowed without asking. Never copy a film character or brand.
- Smaller releases, more often, about every hour or two while the owner is awake. Report measured facts, name what was not tested. If you told them something wrong, correct it.
- Longer rides are not a goal in themselves; do not compromise realism for them.

**Loved, do not change without asking:** the in-ride place name lettering, the menu logo, the bumps, the thin outline of the rider under water, the camera button at the thumb (one column).

## 3. How the thing is built

Browser game, plain ES modules, no bundler, no dependencies at run time. TypeScript twins (`.ts`) with committed `.js`.

- Water: a potential-flow tank worked out beforehand becomes sections in an atlas; at run time a wave is a pure function of time, the same in `src/field.js` (CPU) and the SURFACE part of `src/shaders.js` (GPU). Change both or neither. Open sea `src/` OpenSea, boat wake `src/wake.js`.
- Coordinates: x toward the shore, y up, z to a surfer's right facing the shore. Quaternions x, y, z, w.
- Ride: `src/ride/rider.ts` (body and board), `laws.ts` (six laws), `frame.js`, `hull.ts`, `index.ts`. Rides are deterministic; every input is logged (`tools/ride.mjs FILM` reads a shared film).
- Game: `src/play/game.ts`, `main.ts`, `spots.ts`, `paddles.ts` (start lists), `ditch.ts` (Doug's Ditch, perfect waves of any size: the best test stand for controls), `grip.js`.
- Crafts: `craft.html`, `src/craft/`. Report for the player: `tools/controls-report.mjs`, `src/play/report-*.ts`.
- Useful addresses: `?scope=steering`, `?law=bite|accel|tilt|curve|press|line`, `?place=steamer`, `?break=ditch`, `?ella=new`, `?doug=new`, `?light=1`.

Commands: `node tools/check.mjs --strict` (25 s), `node tools/test.mjs [--jobs N] [--part k/4] [--limit s] [word ...]` (slow files need `--limit 260`), `node tools/pages.mjs` last, after any change of files or news. Pictures: `node tools/look/ride.mjs REPO OUT place 874x402 thumb sec ...` (needs a Chromium, see tests/browser/cdp.mjs). Judge the picture at 874x402, iPhone landscape. One browser run at a time.

Every bench must first print the law, help (0), hill rule (on), place and board, and refuse if they are not as asked. `roll: 0` without `line` rides no law at all: a trap. Write the rule for deciding before you see the numbers.

## 4. Next: 48.4 and after

Join in this order, each with its tests; the branches are on GitHub unless the table says otherwise.

| What | Branch | State and what is decided |
|---|---|---|
| Bail: real push, cannonball or dive | `w18-bail` | yes. Then: the push ends when his feet leave the deck (no fixed .21 s; the test bailhold should ask that something is seen within .1 s and he gets off), and marks in 3D |
| Steering while he lies on the board | `w28-lying` (has `w13-lying`) | yes |
| Curve: circle by his own speed | `w28-curve` (view), `w13-circle` ced25da5 = circle c + limit A | c + A for the owner to feel. Known price: a thumb held 5 s on a small wave falls more, since the circle draws in as he slows. If that spoils it, try the power 1.25 instead of 1.5 (same 28 degrees at Steamer's speed). Take the unused circles out; words in `lead-cword` |
| Force: text in the report; going back cuts the plots at once | `w28-force`, `w28-back` | yes. In a clash of report-stamp or types.json take either, then `controls-report.mjs read`, `types.mjs back` |
| The edge is heard near its limit | `w26-rail` | yes; the owner should hear the level first (SILK, TEAR, CHAT in sound.js) |
| Hand touches the wave | `w11-reach` + `w02-hand` | yes, after the hips of 11 |
| Arms in the calm ride, leash hoop, hips and knee in the lowest crouch | `w11-arms`, put it onto today's dev | arms yes; the leash stands up behind his foot like a wire hoop and should trail on the water |
| Ring on the rope: two marks | `w27-twomarks` | yes; look at it on a phone |
| New Ella and Doug | `w32-models` 8e39a4d | trial behind the switch until the owner says yes; then the other riders |
| Look width by what he sees | worker 22, words in its note | wanted: removes the last number that knows the wave's size |
| Fore and aft lean from the frame | `w17-fore` | yes after a second look at all six laws |
| Hull with ends (finite length), air for legs and body | worker 9 | judge with riders first; `play/fullturn` then leaves known-red.json; then the "too slow" rule goes |
| True paddling for other boards at Steamer and Rincon | worker 5 | try the longboard's own start list with each board first; where it does not carry, close the card and say so; a full search after `w13-lying` is in |
| Let go later at Pipeline, Teahupo'o, Jaws | `w15-start`, `w07-covered` | wants its camera tests green (rider covered by the lip) |
| Big falls | `w25-bigfalls`, `w25-foambody`, `w25-tests` | finished on an older dev |
| Old white water with a truer slope | `w10-bore` | first shape failed the blind look (a snowdrift); a small rolling front must stay at the foot |
| Mavericks breaks some 150 m farther in | worker 4 | as one piece with starts and bottom |
| Grey domes at Jaws | `w08-body` | won its blind look 12 to 0 |
| Doug's Ditch: "your best", notes | `w33-notes` | per size and steepness |

**The most important open question: top turns.** The owner says the controllers are not good at them. Worker 17's study: a searcher makes nearly every one, a human-like thumb only about 10 %; he rolls over. The suspect: the reflex table mixes "straight across a slope" and "turn" by a share that is CUT AT 1, while turning down a slope the true share is about 1.6. Branch `w17-turndown` takes only that cut away. It counts only if the share of made turns rises on real waves; that run was not finished. This comes before everything in the table that is not already done.

Do NOT take: `w17-rises` (failed on new waves), lumps in the Ditch, Jaws foam 77d9983 (7 to 12 % dearer), finer crisper rims on the splash heads ("torn paper"), old `wake27-*`, `menus*`, `worker20-*`, `lead-hull*` (all joined long ago or replaced).

Known red tests and why: `tests/known-red.json`. Also open: `play/covered` at Pipeline since the new frame; `drift` at Nazaré; seenui on crafts ("word", "work").

## 5. Putting a release out

1. News in `src/news.js` and `.ts` (newest first, times strictly falling), `node tools/controls-rides.mjs "release N"`, `node tools/types.mjs back`, `node tools/controls-report.mjs read`, `types.mjs back`, `node tools/pages.mjs`, `check.mjs --strict`, `check.mjs --release`, commit, push to `dev`.
2. In a clean clone: `node tools/site.mjs $PWD /tmp/site-N` (look at every LOOK line; set `BWD_PRIVATE_WORDS` to the private word list the owner keeps). "ODD missing src/game.js" is usual.
3. `node tests/browser/site.mjs /tmp/site-N /tmp/site-LAST --only pages > check.txt` (6 min, must end in "all well"). The last site is the content of `main`.
4. `sh tools/publish.sh /tmp/site-N N MAIN7 check.txt "message"`: one plain commit on `main`, waits, compares every live file.
5. Tell the owner in a few plain lines: what they will feel, what to try, what is not in, what was not tested.

## 6. Questions the owner has not answered (do not press)

- Sunset with Bite or Press: do top turns feel better? Does the last part of a turn feel late since 48.3 (.1 to .2 s)?
- New Ella and Doug: the right direction for all riders?
- "Run everything" (Settings) on the phone, about 8 minutes, and paste the report.
- Is the dark patch beside the pad gone in shared films on iPhone and iPad (48.3)?
- Does the kayak now hold itself up too easily in white water? Are the title page's records wanted?

## 7. How the quality was kept (please keep it)

- Measure before and after on the same waves, many of them, pairs, with ranges; rule before numbers. A cause is told to the owner only after a second, independent test.
- Looks are judged blind: new and old side by side, unnamed, by lookers who do not know which is which. Then cost is measured in the ride view.
- Wrong ideas are taken out again and written down, not tuned until they pass. Never loosen a test to make it pass; ask what it should really guard.
- The one who builds is not the one who judges.
- After a release, compare the live files with the built ones and play every page to its end once.
