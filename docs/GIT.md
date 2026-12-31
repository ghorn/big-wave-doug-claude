# How we work together

One repository, `ghorn/big-wave-doug-claude`.

| Branch | What it is | Who pushes |
|---|---|---|
| `main` | the published site, one commit per release | the lead only |
| `dev` | the newest tree; the next release is cut from it | anybody, by merging a branch that has passed its checks |
| `wNN-topic` | one worker's work on one thing (NN: the worker's number) | that worker |
| `rel-NN` | a release being tested; only cures for it | the lead, and whoever cures |

## A piece of work

1. `git fetch origin && git switch -c wNN-topic origin/dev`
2. Work, commit in small steps, push early: `git push -u origin wNN-topic`. A branch that is not finished is welcome; its name shows what is being done.
3. When it is ready: `git fetch origin && git merge origin/dev`, mend the clashes yourself (you know your part best), then `node tools/types.mjs back`, `node tools/check.mjs --strict`, `node tools/test.mjs` with the words of what you changed, and an eye on it in the browser if it is to be seen.
4. `git push origin wNN-topic:dev`. Refused, because somebody was faster: step 3 again. Never with force.
   Pushing in these forms is allowed in `.claude/settings.json` (the owner's decision, 31 Dec): `git push -u origin wNN-topic`, `git push origin wNN-topic:dev`, `git push origin dev`. `main`, force and deleting are refused there for everybody but the lead. Use exactly these forms, one command by itself.
5. Tell the lead in a few lines: commit, what the player will notice, what you did not check. What changes how it rides or looks in a big way: tell the lead **before** step 4, with the branch name, and wait for a yes.

## So that branches do not clash for nothing

- `tools/pages.mjs` writes `sw.js`, `src/sizes.js`, `CHANGELOG.md` and a line in the pages: **do not commit those**, except for a file that is new or gone. They are written once, for the release. `git checkout -- sw.js src/sizes.js CHANGELOG.md manifest.webmanifest index.html play.html` if you did not mean to change them.
- `tools/types.json`: in a clash take either side and run `node tools/types.mjs back`.
- Lines are long here. `git merge` with a clash in one long line: `python3 tools/merge.py FILE` cuts the lines, merges again and puts them together.
- `src/news.js`: only the lead writes it. Put your line for the player in your message.

## Nothing private

The repository is public. Nothing personal about anybody, no photographs or films that somebody sent, no addresses or keys. `node tools/audit.mjs --all` looks for the usual ones.

## A release

`rel-NN` is cut from `dev`; work on `dev` goes on at once. Idle workers run on `rel-NN` at the same time: the tests in four parts (`node tools/test.mjs --part 1/4`), `tools/check.mjs --release`, and the site in the browser. What fails is cured on `rel-NN` and merged back; what is not ready waits for the next release and never holds this one up.
