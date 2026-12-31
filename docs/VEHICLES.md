# Experimental craft: e-foil, jet ski, surf kayak, dinghy

Behind `?craft=efoil|ski|kayak|sail`. Code in `src/craft/`; nothing of the surfing, foiling or loading of today knows of it. [M] measured, [C] maker's or shop's claim, [F] forum log, [T] textbook, [D] derived here, [A] chosen here.

## Numbers and where they come from

### E-foil
- Boards 1.72 x 0.71 m, 100 l, and 1.98 x 0.76 m, 159 l [C: boattest.com/fliteboard.md]; whole package 18 to 34 kg, take-off about 20 km/h [C: fliteboard.com/faq]. Battery 1.65 to 2.1 kWh, 9 to 14 kg; mast 28 or 32 inches; at most 3.9 kW at the shaft [C: Lift manual]. Front wings 900 to 1826 cm2, aspect 4.7 to 7.4 [C: eu.fliteboard.com/pages/wings].
- Propellers, rider of 80 kg, board 22 kg, battery 14 kg [M: efoil-holland.com, prop comparison, 2023]. 5.9 x 7 inch: 398 N standing still at 4282 W, top 40.5 km/h; 1.33 kW at 23.2 km/h, 1.96 kW at 30.5, 5.05 kW at 37.8. 7.25 x 5 inch: 544 N at 4025 W, top 31.8 km/h. Builders' logs: 1.6 to 2.0 kW to take off, 1.1 kW at 25 km/h [F: foil.zone].
- Out of the water the screw runs up and the power collapses; when it is back in, the thrust surges and upsets the pitch [F, log: foil.zone/t/25588].

### Jet ski
- Small one: 2.83 x 1.17 m, 194 kg dry, 60 or 90 hp [C: Sea-Doo Spark, 2026 spec book]. Large one: 3.37 x 1.24 m, 326 kg, pump of 155 mm [C: Yamaha VX]. Deadrise 16 degrees [press: GTI].
- 0 to 48 km/h in 2.4 to 3.6 s, top 85 km/h for the large one [M and press: boattest.com, jetdrift.com]. Greatest acceleration, mean of five: 0.31 to 0.55 g [M: SAE 2005-01-1176].
- Nozzle turns 23 degrees each way on a GP1300R, 14 to 19 on a SuperJet [C: service data].
- 50 to 5 mph: with a reverse bucket 143 to 178 ft in 4.8 to 5.3 s, coasting about 250 ft in 7.5 s [M: boatingmag.com]. Without throttle the steering is gone; the engine takes up to 1.25 s to run down [M: people.well.com/user/pk/spa/PWC-steering.pdf].
- Not found: static thrust with a source, roll inertia, a published model.

### Surf kayak
- 2.26 x 0.56 m, 7.5 to 10.5 kg, about 189 l [C: Murky Water Reaction].
- Blade 0.060 m2, drag coefficient 1.70 broadside [M: arxiv.org/abs/2312.08035]. Elite men in long racing boats: 63 strokes a minute, 225 N at most and 118 N on average for 0.56 s; 124 a minute, 274 and 171 N for 0.37 s [M: Gomes et al. 2015].
- Racing hull of 87 kg: 3.1 N at 1 m/s, 11.6 at 2, 28 at 3, 50 at 4 [M: thesportjournal.org]. A 3.5 m slalom kayak: 1.44 m/s at 47 W, 2.49 m/s at 492 W [M: PMC6226066]. For surf kayaks nothing was found.
- Eskimo roll: righting moment some 200 N m at first, then 400, over 600 for a moment [reckoned from film, its authors think too large].

### Dinghy (ILCA 7)
- 4.23 m long, 3.81 at the waterline, 1.37 wide, hull 59 kg, 79.5 kg with spars and foils, sail 7.06 m2.
- Resistance upright, 160 kg in all, at 2 to 9 knots: 7, 16, 33, 68, 115, 157, 187, 221 N [M, read off a plot: Day 2017, Ocean Engineering, strathprints.strath.ac.uk/59980].
- Sail, lift and viscous drag by apparent wind angle 0, 7, 9, 12, 28, 60, 90, 120, 150, 180 degrees: CL 0, .862, 1.052, 1.164, 1.347, 1.239, 1.125, .838, .296, -.112; CD .043, .026, .023, .023, .033, .113, .383, .969, 1.316, 1.345 [T: ORC, used by Day]; induced drag on top.
- Hiking 704 to 740 N m held by one sailor [M: Lancaster 2018]; his weight at most about 0.96 m from the middle line [Day]. Made good upwind 2.3, 3.6 and 3.8 knots in 5, 10 and 15 knots of wind [model: Day].
- Areas of daggerboard and rudder, and how it lies upside down: not found.

## How it is made

- `craft.html?craft=efoil&place=steamer` (from `play.html?craft=…` one is sent there): a page of its own on the same engine, `src/craft/page.js`. The game fetches none of it. Address: `place` (a break, `open`, `flat`), `rider`, `stance`, `size`, `wind`, and the graphics settings of the game.
- `run.js`: an outing without a screen. Fixed steps of 1/120 s; the two thumbs, the round button and the help go into a log, rounded, and the log alone gives the same outing again to the last bit (tests/craft/).
- `mesh.js` draws what is new, `view.js` is the eye, `crafts.js` the list. A craft is a class with `begin, step, pose, info, over, deed, at` and its words for the pads.

## The e-foil: our model

The surf foil of `src/ride/`, unchanged: hull, foil, mast, legs and reflexes. Added is one force at the place of the screw, 0.10 m over the fuselage and 0.11 m behind the mast, along the board.
- Screw of 0.15 m, thrust and torque falling in straight lines with the advance; motor with a limit of torque, 10.5 N m, of power, 4 kW, and of revolutions; battery of 2 kWh. The revolutions are a state of their own, so in the air it runs up and pulls nothing, and grips again when it is wet. Foam pulls less by its share of air.
- Set by the measured one: 405 N standing (398), 1.31 kW at 22.9 km/h (1.33 at 23.2), 1.94 kW at 27.2, top 38 km/h (37.8 to 40.5). At 31 km/h it needs about a third more than was measured: the wing here is large and made for slow flight.
- What the rider does about it is his: he feels the change of the thrust after a quarter of a second and puts his weight forward against it, up to 0.28 m; with help he presses the trigger no faster than he can lean. Nothing holds him up besides. Lying he does not paddle.
- Take-off as the makers teach it: lying to about 20 km/h, then up. The button offers it from 5.5 m/s on, chosen by trials: at 3 m/s he fell in 10 of 20 starts.
- Trials of 25 s at power 0.6, 0.75 and 1, straight and in turns: no fall in 18 on the lagoon and none in 18 on the open ocean, 4 of 18 at Pipeline and at Steamer Lane, each with its cause. Kept among the breaking waves for 45 s he falls in 11 of 12 at Pipeline and Mavericks, 12 of 12 at the Wedge, 5 of 12 at Steamer Lane.
- Left out: the wash of the screw on the rear wing, the turning moment of the motor on roll (about 2 N m at cruise), a folding screw.
