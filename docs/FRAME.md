# The frame for steering and balance: a proposal

From the player, word for word: "Energy management is true but a red hering. The control system must have some assumption that the surfer is upright rather than accelerating. I think we need some frenet like frame to do our calculations in. Perhaps different frames for different features. Tell the control threads"

I read the code for it (lead-hull51). He is right. Places where the plumb line or "one g, not accelerating" is built in:
 a) rider.ts slopes(): fall = atan(sin(lie) / max(.4, gload)). It takes gravity's side part and divides it by the load he measures: right only for somebody who does NOT slide or accelerate down the slope. A flat board pushes along the slope's normal however hard, so the answer is the slope itself. Light at the lip (.5 g) a slope of 27 deg becomes 42. (13 found this too.)
 b) rider.ts edged(): c.path = got / G + tan(cross), c.edge = atan(path) - cross. got is the bend of his path in the HORIZONTAL plane, divided by 1 g. So "the edge he has" is right only without vertical acceleration; in the pit (1.5 g) and over the lip (.5 g) it is wrong, for the laws and for the live view.
 c) lat[0] = tilt() = atan2(v . a, v[1]): the lean of his body from the world's vertical; the reflex table steady(U / sqrt(load), bank, lie, gload) and its gains are found about a steady turn on a plane.
 d) edged() returns cross + lead + edge as one angle from the plumb line, about the horizontal heading; with the nose steeply up or down these are turns about different axes and do not add.
 e) curve(): Vr[0], Vr[2] only: a turn up or down a steep face is seen shortened.

THE PROPOSAL: one frame, made in ONE place (src/ride/frame.ts, pure, no memory), used by all. It is the frame of a path on a surface (Darboux; Frenet turned so that it knows the surface):
   n  the water's normal under him, smoothed over a board length or two
   t  his way in the surface; b = to his right, in the surface
   P  = a - g: what he feels, his whole acceleration (vertical too) less gravity, as MEASURED from the forces, in g. Pn = load, Pb = side push of the rail, Pt = drag
 From it, with no plumb line anywhere:
   edge he has      = atan2(Pb, Pn). Zero whenever the board only pushes square to the water, on any slope, light or heavy. This is "the axis that gives no turning" he asked for on 30 Dec
   turn on the face = a . b = Pb + g . b: the rail's part and the slope's part, clean. g . b is the weathervane
   load coming      = Pn = normal curvature x v^2 + gravity's part along n: it falls over the lip and grows in the pit; known ahead from the wave's shape, needs no .6 s smoothing
   balance          = his body lies along P, not along the plumb line. For a wished edge e the body's aim is n turned by e about t. How fast that aim turns comes from the frame's own turning (n rolling about t as he crosses the face: torsion x v), which is what `lead` guesses today
 DIFFERENT FRAMES FOR DIFFERENT FEATURES, each written down: the rail and its slip: way through the WATER. What slope and load come next: way against the WAVE (there the wave stands still). Line: over the ground or along the wave, say which. Balance: P. Fore and aft: P in the plane t-n. Weathervane: g in the surface. Trim of the display and words like "left/right": heading.
 The laws then: Bite = edge about t from n. Force = Pb in g. Press = offset over the rail across P. Curve = the rail's part of the turn on the face per metre. Lean = the body from its own aim, not from the plumb line. Line = heading in its frame.

 CHECKED WITH THE FORCES (worker 9, 31 Dec 09:12), and corrected:
   In the player's top turn the code believes an edge of 7 to 12 deg, the hull's forces give 29 to 35; at 6.92 s it believes 0, true 21. atan2(Pb, Pn) follows the board's roll within 1 to 8 deg until the fall. Take the HULL'S force alone for P, not the whole acceleration (air).
   Balance is NOT "body along P": the leg force runs along his body also while he falls. It is A = acceleration of the board under his feet - g, the weight he feels at his feet: 27 deg off his body just before he falls. The aim of the body, n turned by the wished edge, stands.
   b to the right is t x n, so the text-book signs of bend and torsion turn round. Pn by curvature needs his speed against the WAVE and misses the wave's own growth; bend() in src/ride/index.ts has both.
   The reflex table (c) was learned on level water at 1 g. It comes back from a push at .5, 1 and 1.6 g and on 40 deg; only 6 m/s together with 1.6 g grows. So the gains are not the fault, the target is.

HOW WE KNOW IT IS RIGHT, before any ride: invariance. (1) Board flat on a plane of any tilt, let slide: edge 0, no wish to lean, at every tilt and load. (2) Tilt the plane AND gravity together: nothing he does may change. (3) Let water and rider be lifted or dropped with a steady acceleration, gravity changed to match: nothing may change. (4) Nose up, across, down the same slope: the same edge asked gives the same Pb / Pn. If any of these fails today, that is the fault, shown in a minute, without a thumb. Imperative properties, so they may stay as tests.
 Then the top turn from the player's film, 22's scenes, and bottom / middle / top alike: the same thumb must MEAN the same at all three.

HONEST: this alone need not cure the fall. 17 measured that the rail gave only 38 to 49 deg where slope + edge asked for 56; that is the rail letting go, which stays physical. But we cannot judge the cures while the measuring stick bends with the load. So this comes FIRST. "Squares" (17's A) is a patch on (a) and (d): hold it. "Body apart from the board" (B) falls out of the frame by itself. The switch (13's) stays as comparison. Not negotiable: no timers, no switches, seen in 3D, judged at Expert; a branch on lead-hull51, not dev.

WHO:
 17 leads: frame.ts, the six laws in it, one page in docs/CONTROLS.md "which frame for what". Say within the hour if you see it otherwise; challenge it, I may be wrong in a sign or a term.
 13: slopes(), edged(), the aim of the body and its turning (instead of lead), the rail law in the frame.
 9: the check of the physics: P from the forces, not from differences; the reflex table and its gains (c): about what are they linearised, what do they do at .5 g and 1.6 g and on 40 deg. The energy question goes to the bottom of your list.
 22: the four invariances as small scenes, first on today's code: numbers for how wrong each is. Then the top-turn scenes on 17's branch. The energy work stops.
 28: draw it: t, n, b at the board, P as an arrow through his body, and his body against P (in balance = on top of it); the edge as the angle between n and P seen along t. Where the live view shows an angle from the plumb line today, change it with 17's branch. "Height + speed" waits.
First numbers (22's four on today's code) please by 09:45 UTC, 17's plan with them.

THE PICTURE (owner, 31 December 2026): "Don't show anything that's not currently valid. The vis should show the exact active controller and nothing more, nothing less." So the old edge is never drawn beside the new one. When a law moves into the frame its picture moves with it, in the same commit. Old against new: numbers in tests and docs only.

THE EDGE THAT SPEED AND HILL CAN HOLD UP (13, 31 December; a study, branch `w13-slow`). One sentence with two parts, `givenOf()` in src/ride/rider.ts: the hill takes water from the lower rail (`FIRM`), and no rail holds him in a circle tighter than `ROUND` = 1.5 lengths of his board. **1.5 is ASSUMED.** No measured turning circle of a longboard was found. What there is: shortboards at 6.2 to 8.8 m/s turn by 1.7 to 1.9 rad/s, mean over the turn (table in LIMBS.md, [Shormann and in het Panhuis 2020](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0232035); that page confirms that it is the angle of the whole turn over its time, its tables could not be read). Speed over rate is a radius of 3.3 to 5.2 m, so 1.8 to 2.9 lengths if the boards were 1.8 m, which is not known. The middle of a turn is tighter than its mean, so 1.5 is not against it, and it says nothing of long boards.

OPEN FAULT: HIS LEAN WHILE HE GETS UP (17, 31 December). Until he stands, the thumb's lean is handed to his balance as an angle from the plumb line and not from the lean of a flat board (`rises()` in src/ride/rider.ts). On a slope that is wrong by the slope across him, up to 9 degrees. Righted (branch `w17-rises`), he stays up just as long, but turns less. Second ride, waves 48 to 59, six starts, 504 rides a side, on top of the lean and the tipping measured in the frame: seconds -.00 (-.02 to +.02), way turned -.5 degrees (-.9 to -.1), Steamer lying -1.3 (-2.4 to -.3). On the first waves it had come out at +.8. The rule was that he may not surely turn less, so it stays out. Why a right measure costs turn is not known. Whoever takes it up again looks for that first, and does not simply ride it again.
