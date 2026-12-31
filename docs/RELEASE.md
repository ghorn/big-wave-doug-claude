# Making a release

Every step must pass; a step that was skipped is written down with the reason.

1. Join, then `node tools/types.mjs back`, `node tools/pages.mjs`, `node tools/check.mjs --strict`: nothing wrong.
2. News: first entry of `src/news.js` and `src/news.ts` (name, `at`, plain words). If the ride changed: say what the player will feel.
3. **Controls report (Settings > Controls > How the controls work): is it still true?** Look at everything that changed in the control code since the last release (rider, mind, prone, index, reflex, foil, wing, input). Every diagram, equation, sign, frame and limit in the report that this touches is read again and mended; only then is its stamp renewed. `node tools/check.mjs --release` refuses a release whose control code is newer than the report. (Until the report is in: the same question for docs/CONTROLS.md, docs/RIDE.md and docs/LIMBS.md.)
4. The live controls view (`?scope=steering`) shows the same names and signals as the report.
5. `node tools/check.mjs --release`, and the tests of what changed (`node tools/test.mjs word word`).
6. In the browser on the built site: a clean first visit of `play.html`; Ride, Next wave and the menu at Sunset Beach and Steamer Lane.
7. Publish the site only (no tests, docs or tools), then compare the live files with the built ones.

Not before a release (user, 30 Dec: "can we cut down on checks that aren't yet valid, like controls on giant waves?"): all tests: they run on the published tree as soon as it is out, and what they find goes out as a small release (39.1); controls on the giants (Mavericks, Nazaré, Jaws, Waimea, Teahupo'o, Pipeline), parked until the edge holds at Sunset Beach. A parked test is called `name.parked.mjs`, so no run finds it, and says in its first line when it comes back.

## Only the plan

A small release (31.3, 31.4 ...) that changes nothing but `PLANNED` in `src/news.js` and `src/news.ts`, with one line of news ("The plan has changed"): steps 1, 2, the page check of step 6 and step 7 are enough, no rides. `git diff` against the last release must show only the news and what `tools/pages.mjs` writes. Every full release brings the plan up to date too: what went out leaves it, times are looked at again.
