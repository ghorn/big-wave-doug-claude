# The wipeout

From the fall to the page after the ride. The code: `src/life/verdict.js` (word, slow motion), `src/life/plunge.js` (view under water), `src/play/held.js` (seconds without air), joined in `src/play/main.js`.

## Time line

Seconds of the player after the fall. Measured by stepping the page at 60 pictures a second, a rider swept off the board.

| | release 21 | now | bail or gentle rider, now |
|---|---|---|---|
| word lands, slow motion begins | 0.0 | 0.6 | 0.35 |
| speed of the world under one half | 0.13 | 0.73 | 0.50 |
| full speed again | 1.55 | 2.15 | 1.92 |
| view goes under water | 1.73 | not by the clock, see below | the same |

`VERDICT.beat` is the wait before the slow motion, `VERDICT.dive` the shortest time of the slow motion spent above water, `PLUNGE.delay` the wait after it.
These are the times on a wave of about 5 m. All of them are multiplied by `lasts()` in `src/life/verdict.js`: 0.7 up to 1.5 m and for the gentle rider, 1.25 from 8 m on. The least stay under water goes from 2 s on small waves to 3.1 s from 5 m on; how long he is held down beyond that comes from the water alone.

Once the view is back above it stays there for 2.6 s before it may go under again (`PLUNGE.rest`). Before, it could flip after half a second.

A tap ends the wait and the slow motion from 0.25 s after the fall. The button >> is there from the first moment, as before.
With reduced motion there is the word and no slow motion.

## The washing machine

What the water does to a body is worked out in `src/ride/ocean.js` (eddies, air), `src/play/rag.js` (his limbs) and `src/play/bail.js` (what he does himself). The wave is only read.

Three things made it feel calm, though the strength of the turbulence was right:

1. Small eddies died out within a metre or two of the surface, so what was left deeper down only carried him along. Now the energy that reaches his depth is shared out over all sizes again. In a tank with 0.85 m waves the turbulence at the plunge point is nearly the same from top to bottom.
2. The largest eddies were up to three times as long as the water is deep. Now twice, fading from once on.
3. As soon as he turned slowly he stood up in the water and swam. Now he stays limp or curled up as long as the water about him is rougher than 1 m/s (rms), 9 s at most. That is our own judgement, after what big wave surfers say they do.

Only for a body in the water, not for a board. Eleanor keeps the old, gentle water.

Falls without a thumb, one for each spot, so chance plays a part. Spin in rad/s, middle value (6.3 is one turn a second):

| | wave | face under, before | now | deepest, before | now | spin, before | now |
|---|---|---|---|---|---|---|---|
| Nazare | 10.6 m | 10.2 s | 12.2 s | 8.0 m | 8.5 m | 0.5 | 1.0 |
| Teahupo'o | 5.3 m | 5.9 s | 6.6 s | 2.9 m | 3.4 m | 0.3 | 1.0 |
| Mavericks | 7.7 m | 3.9 s | 2.8 s | 3.3 m | 3.3 m | 0.7 | 1.2 |
| Pipeline | 4.2 m | 4.7 s | 4.5 s | 4.7 m | 4.3 m | 1.6 | 1.4 |
| Steamer | 1.6 m | 2.3 s | 1.7 s | 1.9 m | 1.6 m | 1.7 | 1.9 |
| Jaws | 12.4 m | not measured | 11.5 s | | 7.6 m | | 0.7 |
| Waimea | 10.5 m | not measured | 10.6 s | | 5.4 m | | 0.9 |

At Mavericks he falls near the shoulder and the wave lets go of him early.

## What is seen and heard down there

`rough` is how fast the water tears at him, in m/s (rms), as his body feels it. `Plunge.wild()` makes `foam` of it, 0 to 1: nothing below 0.5 m/s, all from 1.4 m/s on, less the deeper he is, measured by the height of the wave. Everything below follows from these two. So a small fall and calm water look as before, and Eleanor has no foam.

- Clouds of foam rush past, in the same draw call as the specks and bubbles (`src/life/depths.js`). They swing in eddies as fast as the water is rough. At most 190, 150 or 110 of them (high, medium, low).
- The water itself turns milky (`uAir` in `src/under.js`): fine bubbles throw the light about.
- The light comes and goes, about once in two seconds, as holes in the foam pass overhead. An estimate.
- The eye opens wider, or it would be black. Surfers do tell of blackness; this is for the picture.
- The view is thrown up to 16 cm and 4 degrees about. "Steady camera" in the settings, under Picture & sound, stops that, the rolling over and the changing light. It is on from the start where the device asks for reduced motion.
- The roar grows with `rough`, and dull blows come every half second to every few seconds (`thud`). How loud is by feel.

An old fault went with it: the camera opens in deep water, but only the water was drawn so, not the man, the board, the leash and the bubbles. They were too dark, more so the deeper they were. This changes every view under water, not only wipeouts.

Drawing one picture under water at Nazare, medium quality, 1024 x 700, in software: 1153 ms before, 1208 ms now (middle of 19). Not measured on a phone or an iPad.

## Above, until the wave has dealt with him

`LAND` in `src/life/plunge.js`. The view never goes under by the clock:

- Broken water has to land on him first: the water on top of him has broken, is still rough (0.3 m/s or more), and he is under it.
- Then the white over his place is watched for 1.6 s of the ride's clock on waves from 3 m, 2.2 s from 10 m. Only then the view goes under, and only if he is under.
- If nothing breaks over him it never goes under. He slides over the back and comes up.
- Below 3 m, and for the gentle rider, only if he has been held under for 2.2 s.
- Once he is up and has had air for 1.2 s that is over. A new wave has to land on him anew.

On waves from 3.2 m the view changes with the word to one from far in front (`FRONT`): the whole wave, and he small under it. It goes along with him over the water but never up with him, and does not lean in. On an upright screen it stands 15 % further off, looks higher, so that he sits lower and the wave over him, and creeps in less (`FRONT.tall`).

It begins only once he is in the water: the first second is the near view (`FRONT.first`), and it creeps in on him, 48 to 36 degrees in 2.4 s, so the wave grows. If no wave stands or comes within 60 m (`stands()`), as when he is left behind, there is no such view at all.

It ends (`ends()`) when the wave has been past for 0.4 s, or when white water has lifted the eye itself for 0.5 s and only foam is in the picture. Then the eye goes under if he is more than 0.8 m down, or back to the usual view.

## His shape in the water

While the eye is over the water and he is under it, his figure is drawn once more where water or foam hides him (`ghost()` in `src/play/body.js`): a flat soft shape in his true pose. Clear just under the surface, a smudge at 2 m, gone at 4.8 m. Dark while the surface over him is white (the first 2.5 to 7.5 s after the wave has broken there), pale and thinner in clear water. It wavers more in rougher water and swells a little with distance, or from 30 m he would be a few thin pixels. His board has one too, fainter; the leash has none. Both are drawn before him and his board, against the water alone, or they would lie over what is out of the water. Their brightness follows the light of the day (`dayOf()`). Ripples cut into both within 34 m of the eye; they are noise that moves, not the drawn foam itself. `engine.cuts.add('ghost')` turns it off.

## The white water from above

The view stays down with him until he comes up himself; a second wave over him does not bring it up. Then it is outside: he and his board in the foam, and the white wall. `WASH` in `src/life/plunge.js` holds the numbers. (Until release 23 it cut up to the foam while he was still deep. A judge of 18 falls found 2 to 3 s of empty foam there, with the seconds counting on.)

- Only on waves from 3.2 m on, and only once the slow moment is over. Smaller falls stay short. Never for Eleanor.
- It comes up when he has air, when his hips are within 0.25 m of the surface, or when he has been close under it for 1.2 s. It goes down again only if a wave takes him more than 2 m under, without air, after 3.2 s outside.
- When he comes up it is seen from there too: wide at first, then close. 3 s after his first breath the usual view from above comes back.
- The eye tries ten places round him, now and two seconds later: free sight of the spot, and best with a white wall standing behind him, seaward or landward. Then it stands low, about 2 m over the water, with a narrower angle (38 degrees), so that the white stands over the horizon and he before it.
- The roar is that of the open air then. The heartbeat is only heard under water.

Measured, seconds after the fall, near view, from in front, under, outside: Nazare 0, 1.0, 3.5, 13.6. Waimea 0, 1.0, 4.0, 9.9. Mavericks 0, 1.0, 3.3, 12.5. Pipeline 0, 0.8, 2.7, 6.7. In thick water (Nazare, Mavericks) the eye is up to 30 % nearer to him, or he is black on black.

### Sources

- Strength: van der Zanden and others 2016, J. Geophys. Res. Oceans, doi 10.1002/2016JC011909: root of k over g h, mean over time, is about 0.043 at half depth over the bar crest, and about 0.08 in the smaller tanks of Ting and Kirby 1994 and Govender 2002, as they quote them. Read in the paper itself.
- Size of the eddies, a fifth to a third of the depth: Svendsen 1987, from memory, not looked up again.
- How long people are held down: nobody has timed it with care. Reports give 5 to 15 s for most waves and 20 to 30 s for the worst at Mavericks and Nazare. Example: Bianca Valenti, 20 s, Mavericks, December 2023 (Yahoo). Seen in search results, not read in full.
