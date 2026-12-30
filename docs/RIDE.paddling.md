### Paddling (to be appended to docs/RIDE.md)

`paddle()` in `src/ride/prone.js` pushes, `paddles()` in `src/play/body.js` draws; both read the same count of strokes (`k.stroke`, `pose.rider.arms`).

**Why the board rocked.** The strokes used to push straight ahead through the middle, so they rolled nothing. Lying down he corrected his balance too hard and shook the board by himself: on glassy water a touch grew into 20 degrees to each side with a period of 0.7 s. Short boards and guns did it, the longboard did not. No angle is clamped now; three things are truer:

- his trunk lies across the deck and turns with it: 1.2 kg m2 about his long axis, and 12 about the vertical while he is slow [A, from the usual figures for a man of 80 kg]. At planing speed the second one is left out: with it nose and tail begin to swing and he rolls over, which nobody has looked into [A];
- he corrects more gently while the board is slow [A];
- each hand pushes where it is, beside the rail and below the deck, only while it pulls, and presses down a little as it goes in; the arm in the air weighs on its side. He knows his own strokes and moves his weight a few cm against them, 0.24 s ahead [A].

Release 32.1, hands off, the middle stroke of 20 s (`node tools/strokes.mjs .`); the chop is a regular wave from the side, 15 cm high, 2 s long in time:

| | roll, flat | roll, chop | nose swings, flat | nose swings, chop | speed, m/s |
|---|---|---|---|---|---|
| fish | 7.5 | 9.6 | 12.3 | 13.6 | 1.78 |
| shortboard | 6.6 | 8.1 | 10.7 | 11.2 | 1.84 |
| semi-gun | 3.8 | 6.6 | 7.6 | 8.3 | 2.08 |
| longboard | 2.3 | 5.0 | 5.9 | 6.5 | 2.09 |
| gun | 3.2 | 7.0 | 5.1 | 5.5 | 2.07 |

Degrees from side to side. Before the change the board rolled 31 to 42 on flat water, the longboard 0. In a shorter chop, 1.5 s, it is 10 to 16.

Not measured again since; with the softer arms of the first try (95 N, the hand 10 cm under the board in the middle of the pull): paddling back out at Pipeline after a fall, three tries of 150 s, shortboard: 41 degrees before, 3 to 7 now in the middle stroke (one stroke in ten still 15 to 16, in foam and chop). Thrown 5 times, before 10; semi-gun 5 times, before 4. Too few tries to tell the two boards apart.

**Measured by others.**

- Nessler and others 2019, *Electromyographic analysis of the surf paddling stroke across multiple intensities*, J Strength Cond Res, 12 recreational surfers in a flume ([pdf](https://www.csusm.edu/surfresearch/documents/nessler-2019.pdf), read): 36 strokes a minute for each arm at 0.6 m/s, 54 at 2.0; used as `beat`. **Their boards rolled 27 degrees from side to side per stroke at 0.6 m/s and 45 at 1.9.** Ours is far steadier on purpose: a very good paddler, not an average one.
- The same paper quotes others on competitive surfers: 1.1 m/s over 400 m; 1.6 to 1.77 m/s over 15 m; 1.89 m/s in a trial of 10 s. Ours goes at sprint pace all the time, 1.78 to 2.09 m/s by the board: the shorter ones at the top of what was measured, the longer ones 10 % above it.
- Volschenk 2021 (thesis, only the summary read, no link kept): in a sprint the cycle and the entry get shorter and the pull longer.
- Two sources could not be opened: Springer s12283-025-00524-5 (trunk and board in sprints) and Bond University (phases in sprints).

**From coaching, not measured.** Fingers in first ahead of the head, elbow high, forearm turned down early, hand 15 to 25 cm deep and straight back along the rail, out at the hip with the elbow first, relaxed forward close over the water, legs together and still ([Rapture Camps](https://www.rapturecamps.com/learn-to-surf/paddling/paddle-technique)).

**Guessed [A].** The share of the phases (in to 0.14 of the cycle, pull to 0.62, out at 0.68), how hard he presses down, 115 N of thrust on average. 95 N gave speeds nearer to the measured ones (1.63 to 1.93) and steadier boards, but he then missed waves he should catch, so it went back to 115.
