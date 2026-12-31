# For any coding agent (Codex, Claude, others)

Read in this order before you change anything:

1. `CLAUDE.md`: the rules of the project (they hold for every agent).
2. `docs/HANDOVER.md`: where things stand, what the owner wants, what is decided, what comes next.
3. `docs/GIT.md` and `docs/RELEASE.md`: branches and releases.
4. For the ride: `docs/CONTROLS.md`, `docs/FRAME.md`, `docs/EVALUATE.md`. For the water: `docs/SEA.md`, `docs/WHITEWATER.md`.
5. `docs/handover/NN.md` (some on their own branches): what each earlier worker left open.

Short form of what goes wrong most:

- Edit `x.ts`, then `node tools/types.mjs make x.ts` (or edit `x.js`, then `node tools/types.mjs back`). Both files are committed and must agree.
- Lines are very long. Never print whole lines of `src/ride/rider.ts`, `src/play/main.ts`, `src/play/game.ts`, `src/news.js`; use `grep -o` or `cut`.
- After any change of the ride: `node tests/play/scenes.make.mjs`, `node tests/play/starts.make.mjs`, then `node tools/types.mjs back`. Recorded data is never merged by hand.
- Before every commit of a merge: `git grep -n -E '^(<<<<<<< |>>>>>>> )'` must be empty, and `node tools/check.mjs --strict` clean.
- The repository is public. No private word, photo, film or name of the owner or family goes in.
