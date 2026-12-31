# Riding: surfing, surf foiling, wing foiling

`src/ride/` puts a rider on the water. It reads the ocean and never changes it: nothing outside the folder imports it, and it imports nothing outside (`tests/ride/oneway.test.mjs`). Riding comes out of forces. There is no rail, magnet, script or "if gust" rule.

```js
import { createRide, neutral, GEAR, REASONS } from './src/ride/index.js';
import { oceanFor, airFor } from './src/ride/ocean.js';
const ride = createRide({ kind: 'surf', gear: 'short', ocean: oceanFor(field), air: airFor(windFor(field)), stance: 1 });
ride.reset({ x, y, z, heading, speed, start: 'prone', t });      // prone, tow, stand, kneel, swim
ride.step(t, dt, intent);                                        // any dt up to 1/20 s; 480 sub-steps a second inside
ride.pose(out);  ride.info;
```

`x` shoreward, `y` up, `z` right facing shore. Heading 0 is +x, positive toward +z. `speed` is over the ground. SI units, radians.

| Kind | Gear |
|---|---|
| `surf` | `short` 1.86 × 0.50 m, `gun` 3.05 × 0.52, `tow` 1.72 × 0.41 with straps; lying down for the whole ride: `boogie` 0.88 × 0.45 with a child of 17 kg, and `body`, a body surfer of 80 kg with swim fins and no board |
| `surffoil` | `easy` 1550 cm², `freeride` 1180, `fast` 700, `tow` 700 with straps, `pump` 1525 (1.75 m wide) |
| `wing` | `school` 1550 + 6 m² on a board of 1.98 × 0.81 m, 160 l; `easy` 1550 + 6 m² on 1.85 × 0.74 m, 128 l; `freeride` 1180 + 5 m², `freeride4` 1180 + 4 m², `fast` 700 + 4 m² |

Foil boards are 1.42 × 0.53 m. A gear can also be an object of parts; `straps: [front, back]` puts the feet, in metres ahead of the middle of the deck. **The first ride on a gear takes 0.4 to 0.8 s**, while its reflexes are learned; do it on a loading screen. Later rides reuse them.

## Intent

Every field is clamped; missing or broken ones are neutral.

| Field | Range | Meaning |
|---|---|---|
| `roll` | -1..1 | lean, + right. With `G` at 1 he obeys only a lean that this speed can carry |
| `fore` | -1..1 | weight, + nose: 0 is where this board runs well at this speed. Below about 8 m/s back is slower; above it back is faster but less steady, forward slower and in the end over the nose. With `G` at 1 half of the forward push is held back at speed; on a foil in flight, ride height |
| `crouch` | 0..1 | 0 tall, 1 low; also bobs the hips while kneeling. Moving it is how one pumps |
| `twist`, `hip` | -1..1 | throw of the upper body |
| `look` | heading or null | where to go; for the wing the course to hold |
| `line` | -1..1 or null | surfboards only: lean that way, + to the rider's right, and go along the wave as far as it carries him; 0 keeps the line he has. Then `roll` is not read. Without a wave in front of him, on the rope, or lying down it is a lean like `roll`. null (Raw, Expert): not used |
| `sheet`, `wingYaw`, `wingTilt` | 0..1, -1..1, -1..1 | how hard the wing pulls, 0 open; held forward or back; canted up |
| `action` | 1 while held | what the moment asks for: climb on, stand up, let the rope go, drop or take the wing. Paddling while prone needs no button |
| `deed` | a word or null | change of stance, given for one step: `letGo`, `stand`, `lie`, `flag`, `grab`, `climb`, `bail`. It is done only if it is the word in `ride.deed` now (`bail` always, if `ride.bails`). Use this or `action` for one deed, not both |
| `cmd` | bits | for tests: 1 paddle, 2 stand up, 4 jump, 8 let go |
| `assist` | `G`, `B`, `H`, `S`, `R` 0..1 | the big help, see below: small bumps, leans held back, foil flaps; bank held as an angle (1) or a rate (0); foil height held; how far he follows a wind shift with the sheet at once; `R`, 1 if missing: share of his reflexes |

## Pose

`board.p` is the lowest point of the bottom at mid length, `board.deck` the middle of the deck, both in the world. `rider.feet[0]` is the front foot, on the deck. `wing.q`: x the leading edge, **y the way the wing pulls**, z along the span; `wing.bar` is that x axis in the world. `mode` is `prone`, `kneel`, `stand`, `tow`, `swim` or `fallen` (the first 1.5 s after a fall). Standing up shows as `kneel` with `crouch` running, climbing on as `swim`.

`info.tack` is +1 when the wind comes from the rider's right, -1 from the left, 0 when no wing flies.

**Changing sides (patch 30).** When the wind has clearly come from the other side for 0.3 s, he lays the wing flat over his head and down again on the other side, 0.7 s in all; `info.tack` changes at the start of that. His arms turn the wing by at most 6 rad/s (all three [A]). Before, the wing was mirrored in one step (135 to 178 degrees in a frame), and in a weak wind from behind it whirled: it followed the felt wind without delay, and by moving changed the felt wind itself.

### For instruments

`info` also holds, for the last `step()` (means over it; the objects are the same ones each time):

| Field | Unit | What |
|---|---|---|
| `forces.hull`, `.foil`, `.wing` | N, `{ lift, drag }`, null for a part he lacks | drag: along the flow this part meets, + holds him back. lift: all the rest, square to the flow, so side force too; for hull and foil + is up. The hull counts what the deck and his limbs meet in the water, the foil counts the mast |
| `power` | W | wing force times the board's velocity over ground; 0 without a wing |
| `apparent` | m/s, `[x, y, z]` | wind less his own speed, at the wing, or at his body without one |
| `breach` | m | height of the hull (`height`) at which the first tip of the foil comes out, banked as he is now. Level it is `height + foilDepth`. 0 without a foil |
| `weight` | N | rider and gear |
| `doing` | a word | `paddling`, `kneeling`, `standing up`, `dropping`, `on the face`, `in the tube`, `on foil`, `under tow`, `flat water`, `airborne`, `swimming`, `climbing on`; null before the first step |

A word goes once it has been wrong for 0.25 s. `in the tube` was tried with 61 riders each set under the lip at Teahupo'o and Pipeline: it was on in 96 and 99 % of the moments with water over him, and goes within about a third of a second after. `on the face`: surface steeper than 0.15 and more than 2 m/s through the water; `dropping`: steeper than 0.3 and sinking faster than 1 m/s and 0.12 of his speed; `in the tube`: water 0.3 m or more above his centre of mass while his board rides the lower sheet, looked for ten times a second. These limits are chosen, not measured. Nothing in `meter.js` acts on the ride.

## Laws

**Bodies.** The board with fins or foil and the feet is one rigid body; the rest of the rider is a point mass on a leg, 0.55 to 0.95 m long. He has three levers:

- **Feet.** The leg pushes at a point on the deck that he can move 0.35 m fore and aft (0.45 with a wing) and 0.15 m sideways, on boards wider than 0.5 m 0.3 of the width (the 0.15 is assumed, the scaling is geometry). Beyond the grip his feet slide; after 12 cm he is off.
- **Hips.** He throws his trunk (6 kg m²) forward, back or sideways, with up to 200 and 90 N m, and at most 0.9 and 0.6 rad. With a wing overhead he cannot bend sideways.
- **Straps**, if any, let his feet hold a board that the water has let go, with up to 110 N m in pitch and 40 in roll.

The equations are solved implicitly in velocity, so stiff water forces stay stable.

| Part | Law | From |
|---|---|---|
| Planing lift | per lane, thin aerofoil of low aspect, angle read at a quarter of the wetted length from the tail, `C = ½π·AR/(1+AR)`; plus crossflow | flat plate against Savitsky 0.96 to 1.26; surfboard CFD at 6 m/s, before the dry deck: lift 0.93, drag 1.23 times theirs in the mean (patch 27); with it lift 1.33 |
| Slam | rate of change of the added mass `ρπ/8·beam²`, with the part that comes from the board turning. While the board presses into the water it works both ways: where the wet part grows more water is met, and where it grows shorter less, and the push falls by as much, at the most by all that the front edge meets at the board's speed, and never so far that the water pulls [A: open to the air at tail and rails] (this last limit is an assumption: it acts in 12.7 % of all steps at Nazaré, 10.0 % at Jaws and .7 % at Sunset, and keeps back 13.7, 12.1 and .7 % of what would be given; Mottard's tank, below, bounds it and does not prove it, being steady planing). On standing chop of 1 cm the mean push is now .993 to 1.016 of that on calm water, before 1.015 to 1.122, and the water takes energy from the board every time. Where the board moves away from the water there is no such term | von Karman, theory. Both signs as in [Zarnick 1978](https://www.archive.org/download/nonlinearmathema00zarn/nonlinearmathema00zarn_bw.pdf), app. A; none on the way out: tests of [Tveitnes 2001](https://theses.gla.ac.uk/2890/), 7.2 |
| Rails | rounded, 6 cm, so a banked board has a shape to lie on | assumed |
| Buoyancy | sunk volume × (g + acceleration of the water) | exact for gentle fields |
| Drag at rest and paddling | `30 v²` surfboards; hump of 97 N at 2.9 m/s or 147 N at 2.3 m/s foil boards | reported 35 v²; reported model |
| Foil lift | `a = 2πA/(2+√(A²+4))`, near the surface `1 - 0.45·exp(-(h/c)^0.7)`, lag, stall from 12° to 16° | tank tests, read |
| Foil drag | `0.010 + CL²/(0.65πA) + 0.9(CL-0.85)²` | fitted to tank tests; the fittings' drag is probably low |
| Ventilation | mast from 15° leeway, tips when they come out | onset reported, loss of lift assumed |
| Wing | adjusted kite polar; he tips it into air that climbs or meets him as he drops, by feel, in 0.15 s | **no measured hand-wing polar was found** |
| Leg | springs at 1 Hz, damping 0.25, push up to 3.2 weights, less in a crouch (below) | spring assumed, push measured |
| Hips, straps | see above | assumed, within what a strong adult does |
| Paddling | 115 N mean stroke, fading to nothing at 4.5 m/s | assumed; gives 1.7 to 2.1 m/s |
| Swimmer | 50 N of spare buoyancy, drag, added mass, leash that breaks at 1500 N; 110 N toward the board, up to 90 N m to turn it over | assumed |

**Answer to the thumb (patch 29).** The lean he aims for follows the asked one through two equal poles, 7 /s on a surfboard, 4 on a foil, 3 with a wing. He knows how the board must run while he leans over: for every speed the trained table also holds the roll, slip, turning and foot that belong to a lean that grows at 1 rad/s, and to one that speeds up at 1 rad/s², worked out from the same measured answers as his reflexes. So he steers the board out from under him at once and catches it again, instead of leaning only as fast as the correction of an error makes him. No force is added: everything still goes through where his feet press, at most 0.15 m off the middle. Before, the table knew steady turns only. With full help full thumb asks for 0.45 (board, from 6 m/s on; less below) or 0.7 (foil) of the lean his feet could hold; on a face that falls to one side the limit is meant against the water, so he may lean further down the face than up it. All these are chosen. With a wing the old way is kept: in chop the quicker one made him fall a little more often.

*What is left is nature's.* A body 1 m above the board falls over with a time of about 0.15 to 0.3 s, and to lean right the board must first go left. For the linear model of `short` at 7.5 m/s the best regulator we found, with the feet inside their reach, needs 0.35 to 0.4 s for 63 % of the lean. Time in s to 10 / 63 / 90 % of the lean of the body on a slope of 0.35 rad, thumb 0.7, full help:

| | 4 /s (before release 3) | 7 /s | now |
|---|---|---|---|
| `short`, 8 m/s | .15 / .80 / 1.23 | .13 / .65 / 1.08 | .07 / .33 / .53 |
| `short`, 14 m/s | .12 / .82 / 1.15 | .12 / .62 / .90 | .08 / .40 / .67 |
| 9 ft (gun shape), 8 m/s | .23 / .83 / 1.23 | .17 / .67 / 1.10 | .08 / .37 / .57 |
| 9 ft (gun shape), 14 m/s | .20 / .90 / 1.25 | .17 / .68 / 1.00 | .10 / .47 / .78 |

His trunk turns with the thumb (`twist`) within 0.12 s. *Real surfers:* with sensors on the board, experienced ones do a bottom turn of 1.7 ± .9 rad in .9 ± .4 s at 7.2 m/s, with 0.8 ± .2 rad of roll, and a cutback of 2.7 ± .6 rad in 1.1 ± .4 s; intermediates 0.9 rad in .9 s with 0.6 rad of roll (Gately and others 2017, [MRS Advances](https://doi.org/10.1557/adv.2017.107)). Helped, ours leans up to about 0.5 rad here and turns more slowly than that. No measured time from rail to rail was found.

**Reflexes.** For each gear the program finds steady straight runs and turns at several speeds and banks, measures how forces change around them, and computes the best linear feedback (LQR). It uses only what a rider feels: lean, height, slip, leg length, pressure, the bend of his trunk. Half of the difference between the water at the tail and at the front he answers at once. He follows the mean surface, not each ripple, at about 8 rad/s. The lean he aims for follows from slope, drag, pull, and the curve of his path. They are whole at every setting of the help (patch 40). Until then `assist.G` cut them too, to 0.7 at Helped, 0.3 at Raw and 0.2 at 0: with a fifth of them he rocked from rail to rail and fell within two seconds on water without a bump, whatever the player did. `assist.R` (0 to 1, 1 where it is missing) is the share he uses; only the scheme "Catch the fall", where the player is the balance, asks for less. A foil never gets less than 0.7 of the fore-and-aft part.

**What `assist.G` does.** It changes what he feels and how he answers, never the sea or its picture.

| | `G` 1 | 0.625 | 0.125 | 0 |
|---|---|---|---|---|
| Share of the reflexes | 1 | 1 | 1 | 1 |
| How far a lean that his speed cannot carry is held back (surfboard and foil differ in the limit) | 1 | 0.7 | 0.3 | 0.2 |
| Share of small bumps that board and foil feel | 0.25 | 0.53 | 0.91 | 1 |
| Flaps on the foil | full | 0.57 | shut | shut |

*Falls with whole reflexes (patch 40).* Falls a minute on the open face, before and after, thumb still or 0.3 to either side, 90 rides each, release 19: Mavericks Learn 1.7 and 1.7, Helped 3.1 and 2.2, Raw 29 and 13, Expert 83 and 15; Nazaré Learn 1.2 and 1.2, Helped 5.2 and 4.5, Raw 56 and 29, Expert 89 and 39; Pipeline Helped 0.7 and 0.7, Raw 7.5 and 4.2, Expert 37 and 8.8; Steamer Helped 1.0 and 0.4, Raw 9.5 and 6.0, Expert 28 and 7.5. These are counts on the waves of that day, no goals. (The first figures given with patch 40 came from a bench that did not tell the controls that he rides a surfboard: they then steered it like a foil. Counts of falls and of saved rides given for patches before 40 may have the same fault and were not all measured again.)

*A sign before a fall (`shaken()` in `src/play/body.js`).* When the board rolls to and fro under him he goes low, with both arms straight out. It is only drawn; nothing in the forces changes. The measure is the roll of the board without what is slower than 0.3 s, as a mean over 0.7 s: it begins to show at 0.13 rad and is whole at 0.24. Boards only; on a foil it was not measured. Chosen among some 25 signals on 1000 rides on 5 waves, by how well each tells a moment 1 s before a fall on the open face from one with no fall in the next 3 s (0.5: not at all, 1: always).

*How good it is*, on 750 rides with other seas: 0.65 to 0.72, his strain alone 0.49 to 0.68, all signals together 0.73 to 0.85. So many falls cannot be seen a second ahead in what he feels. Share of the open-face falls that a shake above 0.18 announced at least 0.7 s ahead: with a steady thumb Learn 31 %, Helped 12 %; with the thumb thrown from side to side 61 and 81 %, but then it also shows for 28 and 42 % of the time without a fall.

*What it is good for.* When the player lets the thumb go 0.25 s after the sign, falls in the next 5 s went from 83 to 57 of 173 at Learn and from 118 to 64 of 179 at Helped, with a thumb that had been thrown about; with a steady thumb from 31 to 29 of 38 and from 24 to 20 of 39. Not tested: whether letting go at any other moment helps as much.

*Small waves (patches 43 and 44).* Two things of our own spoiled waves of waist height, at Steamer Lane at 0.5 to 0.85. First, the help that takes the small bumps away laid its patch over 10 m of water. The whole face of such a wave is 3 to 4 m long, so the help took the wave for a bump, he felt a slope of about 0.1 where the water had 0.3 to 0.4, and was left behind. Now the patch shrinks with the wave below 6 m of size [chosen by trials]; larger waves are as before.

Second, while the thumb rests he turned after his line up to 1.66 times as fast on small waves as on one of 10 m. A longboard at 6 m/s does not follow that: with Helped he leaned on after it and rolled over slowly, without any bump. A short board does follow, and when made slower it lost the wave (worker 13 found that). Turning only the last bit of the way slowly did not help. Now the limit goes down with the square of the board's length, to half for 2.79 m, and only below full help, whose lean limit already holds him [chosen by trials with the longboard and the short board]. Steamer Lane, Helped, seconds on the open face of all rides together and falls there, the second line with 0.6 of the thumb to either side for one second:

| board, size of the wave | rides | before | now |
|---|---|---|---|
| longboard, 0.7 | 60 | 380 s, 43 falls | 973 s, none |
| the same with a push | 120 | 567 s, 87 | 1023 s, 24 |
| longboard, 0.85 | 60 | 414 s, 38 | 1064 s, none |
| the same with a push | 120 | 713 s, 78 | 1299 s, 5 |
| semi-gun, 1, with a push (not used to choose) | 60 | 448 s, 19 | 620 s, none |
| funboard, 1, with a push (not used to choose) | 60 | 458 s, 9 | 709 s, none |
| short, 1, with a push | 60 | 527 s, none | the same ride |

The first four lines have release 20's boards, the last three the true ones below. The other levels are as before: Learn has full help, and Raw and Expert do not keep a line. Many of the smallest waves still leave him behind.

*The dry deck.* The deck of a planing board is dry and its bottom feels the whole depth it runs at. Until now the model let a board be carried by no more water than its own thickness displaces, and between 1.5 and 3 m/s it took the lying body's buoyancy away as well, so a lying surfer had to push through a hump of drag that is not there. Now a surfboard's bottom gets the pressure of the full depth, `ρ·g·d`, as its deck falls dry: from 1.5 (assumed) to 2.5 of `U/√(g·d)` ([reported](https://doi.org/10.1016/j.oceaneng.2022.112590) for flat transoms, read from the abstract only), and only while the nose is out of the water (blend of ±3 cm, assumed). A strip of half a beam at the tail carries nothing, because there the pressure is that of the air: this was derived from Savitsky's formula. The hollow makes waves too; the part of that drag which already sits in the pressure on the slanting bottom is not counted twice. The form was changed three times after looking at drag tables, never after looking at rides. *Tried and dropped: a thin sheet.* It looks better to let the water that runs over a dipped nose fill the hollow only as deep as the nose is under, since at speed it has no time to get deeper. But then a board could run with its whole nose under at almost no price, with 0.91 of the drag of the CFD at 1200 N (the blend: 1.08), and behind a boat 10 of 52 rides ended in a fall with hardly a warning (the blend: none of 52). What is missing for it is the drag of a nose that ploughs; without a measurement of that the blend stays. *Only under pressure.* The hollow counts only where the bottom presses into the water, in full from 0.05 rad on (assumed; 0.025 and 0.1 give nearly the same turns). Until then it also pushed where the bottom draws away, as half a board does that is laid over and swings round, and drove him along in slow steady turns with up to 232 N out of nothing. A test now asks that no steady turn on still water does that. *Laid over.* Against a flat plate towed with 0 to 15 degrees of roll (Savitsky, Prowse and Lueders 1958, NACA TN 4187, Table I) the lift is within 8 % for all wetted lengths of 1.8 beams and more, with nothing fitted to it; below 1.3 beams it is up to 19 % off. No measurement was found for more roll, nor for one at the speeds of surfing, where the weight of the water counts. *The rail that bites.* The same report towed plates with thick edges: from a few degrees of roll on the water clings to the edge that is down and sucks it to its own side, into the turn; with more yaw to that side it presses instead. The hull takes where from its Figure 26 and how hard from all 46 rows of its Table II at trims of 6 and 12 degrees and up to 7 of yaw: 3.9 % of the planing lift, about 1 % uncertain. Assumed: that it goes on beyond 15 degrees of roll, and that a round rail pulls like a square one (it should hold the water longer, so this is more likely too little). No measurement of a rounded edge was found. *Stalling.* A lean held on until the board stops rolls it over, with this hull as with the one before: with the clock for "too slow" off, 240 and 238 of 240 such rides ended so. This hull keeps more speed, so that clock starts later and more of them are called a fall.

Lift of a flat plate over Savitsky's at 2, 3 and 4 beams of wetted length: at 5 m/s and 10 degrees 1.12, 1.09, 1.01 (before 1.06, 0.86, 0.65); at 3 m/s and 14 degrees still only 1.13, 0.87, 0.58. Drag of a lying short board at 3 m/s 127 N at 7 degrees (before 232 N at 20; Savitsky about 114), at 5 m/s 185 (192), at 8 m/s 188 (182), his arms still.

*Against it:* in the ten poses of the surfboard CFD the lift is now 1.33 times theirs, where it was about 0.9. An earlier, simpler trial was left out for that reason (1.19). Drag over lift does fit them, 0.18 to 0.25 against 0.18 to 0.24, and in nine of the ten poses Savitsky's formula gives still more lift than the model. The two sources disagree, and the height of the board over the water in those poses is read by eye from a figure. That study gives neither width, rocker nor rails of its board and no measurement (read again 31 Dec): with a board of 46 cm instead of our 50 the lift is 1.17 of theirs. The drag at equal lift hardly depends on the width: 1.05 of theirs, 1.34 before the dry deck. The lift is too high where the nose is low (1.4 at 4 cm over the water, 1.04 to 1.09 at 20 cm); in rides at Sunset, Steamer and Mavericks the nose is under 20 cm in 2 to 4 % of the time. *Not covered:* foil boards, the floating board of a wing and the lounger. Their floating drag was fitted without a dry deck and has to be fitted again first.

*Three numbers for the instruments,* read by nothing in the ride: `ride.info.nose`, m that the deck at the tip stands over the water; `ride.info.runs`, speed over `√(g·d)` at the deepest place of the board: above 2.5 the water stays off the deck, below it closes over the low rail first, at 1.5 it is closed (a gun in a full lean falls from 6 to 2.4 in the two seconds that end one second before it turns over, while his balance still reads .8); `ride.info.brace`, how much harder than now his legs push for the bend he sees coming, in shares of his weight.

*Where he stands when slow.* Carrying 83 kg on flat water the shortboard's lowest drag is now 150, 165 and 172 N at 5, 6 and 7 m/s (178, 176, 174 before), at 6 to 8 degrees of trim where it was 10 to 12. With his weight 0.21 m forward at most (`STRIDE`) he stood at 11 degrees at 6 m/s and near 20 at 4, and small waves left him behind; now it is 0.3 m forward, 0.21 back as before [A, by trials]. Steamer, full thumb for 3 s and let go, with help, rides of 24 that lasted: old hull 22, new hull without his step forward 9, with 0.21 m 20, with 0.3 m 23, with 0.4 m 23. The 0.3 m are his own step only, with help, on small waves. The thumb keeps its 0.21 m each way: with 0.3 m under it half a thumb forward at Expert put the nose of the `tow` board under at Jaws, Mavericks and Waimea in 19 of 24 rides, with 0.21 m in 10, before the new hull in 6.

*Open with this hull (31 Dec), noted, not mended.* All against release 45.
- *The nose goes under more often with the weight forward on big waves.* The `tow` board, Expert, towed in, 32 waves each at Jaws, Mavericks and Waimea, falls over the nose: no thumb 23 before, 18 now; a quarter of the thumb forward 20, 30; half 40, 53. With half a thumb he stands 0.6 to 0.9 s shorter in the mean. No source says whether a real board does so.
- *The hardest change of rail has less in hand.* `gun9` at 14 m/s, 45 degrees across an even slope, Helped, 0.6 s without a thumb and then a full one to the other side: he falls from 24 degrees of slope on, before from 34 on. The board goes from one rail to the other in 0.4 s, he gets light (0.3 of his weight) and tips over. Without the dry deck it is from 32 degrees on, so that is most of it.
- *Behind the boat a late hand has less in hand.* A calm hand at Expert, 36 starts, 24 s: 0.2 s late 33 stay up (32 on the version just before the hull), 0.25 s 21 (27), 0.3 s 6 (16).

*Tried with patch 40 and left out: bent knees.* A crouch held for the whole ride (0.7 or 0.85 instead of 0.4) made little difference at Mavericks (18 and 12 falls in 90 rides against 21) and more falls at Nazaré (28 and 41 against 18), where his legs then have too little way left to give. Weight back that also bends the knees did no better than weight back alone.

*Faces that fall away to the side.* Running straight across a slope is not a turn, though board and rider bank against the water in the same way. The steady states for it are found on their own, on level water with a steady side pull, and joined to those of the turns by how much he turns. His corrections are those of the turn with the same bank: ones trained on the slope itself did worse in chop. (Up to patch 7 these states were stretched from the turns in first order, which is wrong at 0.5 rad of side slope: he expected to sway forward, and fell.) Training takes about 1 s per surfboard in Node, once.

*The trunk turns with the board (patch 35).* His trunk (1.5 kg m² about the upright axis) hangs on a stiff twist of the legs, so a board that is swung round has to take it along. While the reflexes were computed, that was missing: they took a board that turns 1.8 times as easily, foresaw the yaw twice too fast, and on a foil swung him from side to side in smooth water. Now 0.9 kg m² of the trunk count as part of the board there. The 0.9 is an estimate [A]: with all 1.5 he is steadier still on an even flight, but comes down after 8 s of pumping, because the twist lets go while his legs are unloaded. A wing foiler is left as he was: there the correction made him fall when he sailed close to the wind. Only what the reflexes believe has changed; every force on board, foil and rider is the same.

*Measured* on made water, slope 0.1 rad, 40 degrees across it, 60 rides of 15 s, chop of 0.11 and 0.16 m rms; how many stand, before and after: `easy` 59 and 36, now 60 and 45; `swift` 42 and 22, now 57 and 41; `fast` 12 and 1, now 40 and 6. Surfboards hardly change. In rides on the game's biggest waves no clear difference showed.

*Strength of the legs (patch 36).* Until now both legs pushed 3.2 weights at any depth of crouch. Measured on 59 men of 84 kg in the isometric squat: 1579 N above their weight at a knee of 120 degrees, 1035 N at 90; on 17 of them 820 N at 65 (Lynch et al. 2021, Sports 9:140). With the weight added that is 2.9, 2.26 and 2.0 weights. Legs that give way hold somewhat more: 9.5 % (squat, PMC8854263) to 15 % (leg press); taken as 10 %. Which leg length belongs to which knee is geometry with shares of 1.8 m [A].

*Bracing for a bend (patch 36).* Where the face bends, his path throws him up, or lets him drop. His springy legs alone gave way until they folded. Now he looks 0.4 s ahead, ten times a second, at three heights along his way over the wave, judges the bend from them, and has his legs push that much more, or less, when he gets there. That is no new strength: the limit above holds. The times are possible for people: early preparation for an expected push begins 0.4 to 0.5 s before it and the later part 0.1 to 0.15 s (abstract of "Early and late components of feed-forward postural adjustments to predictable perturbations"; Krishnan et al. 2011, Exp Brain Res 212:47, say a few hundred and about 100 ms); a light is answered after 0.17 s (arm muscle) and knee extensors gain force fastest 0.06 s after they start (both read in abstracts only). The look ahead itself, 0.4 s, the 0.3 s between the three places and the 0.1 s of build-up are estimates [A]. With 0.15 s between the places he braced for the chop as well and did worse on the game's biggest waves, so 0.3 was chosen there and on the made bends. He judges the shape of the water as it stands now and carries it on with the wave; he does not know the future. No bracing with a wing, nor where the water has no `height`; `assist.G` scales it like his other reflexes.

*Measured* on made water, chop 0.08 m rms, 30 rides each, bends over 4 and 8 m, standing before and after. Slope 0.5 to -0.1 across: `semigun` 2 and 24, now 28 and 29; `short` 3 and 24, now 26 and 27; `tow7` 1 and 16, now 5 and 15 (now he falls over the nose); `swift` 1 and 15, now 0 and 19. Slope 0.15 to 0.6 straight down: `semigun` 3 and 24, now 17 and 28; `tow7` 11 and 28, now 30 and 29; `swift` 0 and 10, now 3 and 21. On the game's biggest waves (70 rides each) no clear change.

*Getting to his feet.* On a surfboard he rises from lying in 0.55 s (assumed) while hands and body hold him to the deck. From then on he balances on his feet with the trained reflexes, still crouched, and stretches as he goes. Rising, he steadies the board more firmly and at the bank he will want standing. (Up to patch 8 he stayed fixed to the deck for 0.85 s until fully upright: the board rolled under him meanwhile and he stood up falling.) A start lying down is set to the height of the water under the whole board, as a standing one is.

*Small bumps.* A smooth patch of second order is laid through the water at 12 points, 10 m by 6 m around the board, for height and flow. For a surfboard four of them are measured anew every 1/60 s, left and right together; the others ride along with it from the last two times, lifted as the sea under him climbs. What stands above or below it counts only by that share. On single sine waves at `G` 1 he feels about 0.1 to 0.6 of the height of those 1.5 to 8 m long, 0.7 at 10 m, 0.9 at 15 m and all from 30 m. From about 30 m on slope, swell and flow of the wave stay whole; of a wave 10 m long he feels 0.7 of the height but 0.44 of the slope, at 20 m 0.96 and 0.79. At Mavericks and Nazaré the patch has the slope of the same wave without chop to 0.02 to 0.03 (median; the real surface is 0.08 to 0.12 off). Near a lip the patch does not fit, and the help fades there within 0.15 s. What the patch misses by 0.25 to 0.55 m or 1.1 to 2 m/s counts as a lip (chosen between what big chop and a thrown lip show). The board then stands off the drawn water by up to 16 cm (Teahupo'o), 19 cm (Pipeline), 27 cm (Mavericks) and 29 cm (Nazaré), 95 %; at most 50 cm. The acceleration of the water, which sets its pressure, is that of the patch too, followed with the water over 0.1 s; the acceleration of the small bumps, read at one point, counts only by their share.

*Bumps under water.* What the help takes out of the flow at a wing is the bump above that wing, faded with depth; so front and tail feel less difference too.

*Flaps.* Small flaps on the front wing (0.15 rad) and tail (0.3 rad), as on hydrofoils that steady themselves, hold height, pitch and roll with forces of the water. Real boards for surfing have none: this is help, not realism. He keeps his feet for balance meanwhile. They let go while he pumps, and on a wing board they wait for 1.0 to 1.2 times the lift-off speed. A flap brings the stall nearer by about half its angle (assumed), so it adds about 0.4 to the most the wing can lift, not 0.8.

**The thumb on a surfboard (`src/ride/laws.js`).** One of six laws, his choice, turns the thumb into an edge against the water; feet, weight and water do the rest, the same for all. Bite: the edge itself. Force: the push of the rail to the side, in g. Line: the way across the wave. Press: how far his middle is out over the rail. Lean: how far he leans out of the face. Curve: turn for each metre of way. At Expert Bite, Press and Line ask for 37 degrees at most (`MOST`), whatever the water holds; with help the most is what it holds. No thumb is no edge in all six. What he is given of that edge down a steep face: "The edge a rail is given" below.

**Falling** needs a physical failure that lasts: feet slipping, leg folded, thrown off, lean past 1.15 rad, board over, water taking him. `info.reason` names it: `nose`, `tail`, `rail`, `flip`, `slip`, `legs`, `launch`, `swept` or `none`, in words in `REASONS`.

**Starts.** Lying down, he slides back as the board begins to plane, and his feet land where that speed needs them. He comes up in line with the force that carries him, not square to the board.

**Going along the wave (`line`).** It is steering, not a force: it only chooses the heading that the lean then works for, as `look` does. Ten times a second he looks at 20 heights of the water ahead and behind (`eyes.js`) and finds the crest, how fast it gains on him and how steep the front is. A front of slope s gives s x weight x wave speed; drag D takes D x his own speed; so he stays with the wave up to the heading with cos = D / (s x weight). With D = 0.35 of the weight (measured on this hull at 15 m/s) that is the furthest a full thumb goes. Low on the face or with the crest falling back he may turn less, high up or caught by it more. The thumb itself is a lean, at once, as hard as the thumb is over; the wave only sets where the turn ends: from there on he comes upright (1 /s per rad still to go, looking 0.5 s ahead), and past it he turns back. So half a thumb takes him as far as a full one, but more gently. Until patch 29 the thumb set a heading and a slow loop (0.2 to 0.8 /s) made a lean of the error. These gains, and how slowly he changes his mind (0.6 sqrt(size / g), or he chases the chop), were chosen by trials and are not measured on surfers. Without it a held thumb is a held lean: he turns past the line of the crest, climbs over it and is left behind.

**Climbing on** is the one simplified move: he is guided back in 2 s while the water still carries part of him, and his hands hold both rails.

**Holding a course with the wing.** Its pull turns the board all the time. He meets that with the place where he holds the wing, forward or back (0.6 of the course error, and a slow sum of it, 0.1 /s), and only partly by aiming off. Until patch 13 he leant for it instead; that looked to him like being dragged over, so he let the wing out by some 10 degrees and half of its pull was never used. Held further forward it heads him *up* here: the board first gives way to the pull and he leans in against it, as with a bicycle. Windsurfers are taught the opposite for a sail; for a hand wing on a foil this is a result of the model, not checked against anybody. How close to the true wind of the last 3 s he aims goes by his speed: see *Up into the wind*. The board may leave the water only from 1.1 to 1.35 times the lowest flying speed: lifting off with nothing in hand, he fell in the next lull. All these numbers are chosen.

**The ground.** Ends of the board, fin, wing tips and tail wing rest on `bed()` like on a stiff spring (40 kN/m, rubbing 0.5; chosen). A fall within a second of a hard touch has the reason `reef`. A surfer or surf foiler who stands with less than 2 m/s through the water for 0.7 s ends with `slow`.

## The adapter

`oceanFor(field)` finds the nearest sheet of `field.layers()` by up to three steps, so a rider in the tube touches the sheet he is on. Three things the ocean does not give are made up here: the water's acceleration (finite difference), the share of air in foam (from turbulence, at most 0.4) and the eddies (sines scaled to the turbulence). `{ turbulence: false }` leaves the eddies out.

`line` also needs `height(x, z, t)`, the top of the water there, and `size`, a rough height of the waves in metres. An ocean without them still works: `line` is then a lean. Looking costs about 0.02 ms per frame on average.

`synthetic.js` has exact waters for tests: `flat`, `slope`, `sine`, and `steady` or `gust` wind.

## A board on a steep face: what limits it

*Trim.* At 15 to 16 m/s the board runs at a pitch of 0.15 to 0.17 rad. Its least drag is at about 0.20 to 0.22, so he rides flatter than the best angle, not nose-high; that costs 0.05 to 0.1 of the weight. The angle is large because the bottom curves up at the tail. Of himself he stands no further back than 0.24 m, as then so little is wet that chop throws him; the player can (`fore`).

*Friction (patch 73).* The coefficient is that of a smooth plate with a turbulent boundary layer, by the [ITTC 1957 line](https://dome.mit.edu/handle/1721.3/48875?show=full), 0.075 / (log10 Re - 2)^2, for the speed through the water at each place and half the board's length (an estimate of what is wet of it when it planes [A]; twice the length gives a tenth less), in sea water of 15 degrees (1.19e-6 m2/s): about 0.0031 for a small board at 8 m/s, 0.0027 for a gun at 14. Before it was 0.0035 at every speed, without a source. No allowance is made for a rough bottom, and no measured friction of a surfboard was found, so the real one may be higher. On Mavericks the parts of the gun's drag were, in shares of the load at 13.3 m/s before this change: friction 0.18, planing lift leaning back 0.045, crossflow 0.052, fins 0.027, together 0.31; so friction was more than half. With the line his mean speed is 0.3 to 1.2 m/s higher there and at Waimea (partly because he lasts longer), 0.1 to 0.2 on smaller waves. Of ten comparisons of 24 waves (Mavericks, Waimea, Pipeline, Steamer; no thumb and half a thumb) none got shorter by more than 0.1 s; Waimea with half a thumb held went from 8.4 +- 0.4 to 10.2 +- 0.6 s.

*A bent bottom against a towing tank.* [Mottard 1959](https://ntrs.nasa.gov/citations/19980232090) (NASA Memo 1-25-59L) towed a surface that is flat across and bent along in a circular arc with a radius of 20 beams, much like a board's rocker. Put at the same trim, speed and wetted length in 39 of its rows, wetted length 0.7 to 6.4 beams, this hull gives (trim of the tail: lift, drag, drag for the same lift, all as shares of the tank's): level: 0.90, 0.89, 0.98; 6 degrees: 1.10, 1.09, 0.98; 12 degrees: 1.07, 1.14, 1.06; 18 degrees: 1.11, 1.18, 1.07. Nothing was tuned to it. So the bend is not why the hull drags more for its lift than the two CFD studies below, and the tank gives no reason to lower the drag. *Left out:* in the tank the water piled up ahead, so that the wetted length was about 0.25 to 0.3 beams longer than the still waterline gives; here the hull is wet only up to the waterline. So at a given depth and angle it lifts too little, and rides a little deeper than a real one. (`tests/ride/tank.test.mjs`)

*Drag against published figures.* [Oggiano 2017](https://www.scitepress.org/Papers/2017/64884/64884.pdf), CFD of a 1.65 m surfboard without fins at 8 m/s, read by eye from its Figures 12 and 14: lift/drag about 8.8 at 130 N of lift, 7.2 at 200, 6.6 at 245, 4.4 at 270. This hull without fins at 8 m/s, at its best pitch: 7.1 at 130 N, 5.9 at 260, 4.2 at 785. A flat plate by Savitsky's formulas: 9.4, 8.3 and 6.9. The angles cannot be compared, as the zero of that board's angle is not given. See the next point for a source with fins and full weight. With full weight, fins and the rider's air the whole is 0.38 of the weight at 15 m/s for `short` and 0.36 for `tow`; 0.31 and 0.32 standing back.

*Weight on the tail as a brake.* On even slopes, Helped, the foot moved from its usual place to full back: the short board's falls from 9.0 to 8.9 m/s on 14 degrees, but on steeper slopes both boards end up faster: 12.5 to 13.7 and 15.9 to 19.1 m/s for the short one, 12.2 to 14.0 and 15.1 to 19.7 for the gun. Only the first second brakes, while the nose comes up. Savitsky's formulas for a flat plate, 800 N, 0.40 m wide, say the same. Drag as a share of the weight with the load 0.9, 0.5 and 0.25 m from the tail: at 6 m/s 0.15, 0.23, 0.34; at 9 m/s 0.16, 0.16, 0.18; at 13 m/s 0.22, 0.16, 0.14; at 16 m/s 0.28, 0.19, 0.14. So standing on the tail is a brake for a slow board. A fast one it lifts out of the water: less wet board, less rubbing. The plate is flat and has no fins, so the comparison is of the trend, not of the numbers.

*Drag against a second CFD (patch 27).* [D'Ambrosio 2020](https://doi.org/10.3390/proceedings2020049068): a 1.904 m surfboard with fins, 6 m/s, lift and drag against angle and height of the nose, read by eye from its Figures 3 and 4. It carries 70 kg with a drag of 0.18 to 0.19 of the weight at any angle from 6 to 12 degrees. `short` stretched to the same length, put in the same 21 poses, had 0.93 of that lift and 1.78 times that drag. The excess came from one term: the drag of a board that floats, 30 v^2, known from paddlers at 1 to 2 m/s, was used at every speed for the part of the weight that still floats. That drag is mostly waves, and a hull that passes its own wave speed leaves them behind. Now it grows as before to 0.5 sqrt(g L), about 2 m/s, the usual place of the last hump, and falls off beyond [the shape of the fall is A]. Drag is then 1.23 times theirs, lift unchanged. The rest may be the rocker, which that paper does not give: with 4 cm at the tail for 5.5 it is 1.16.

Least drag over weight with fins, no rider's air, `short` at 1.904 m and 700 N:

| m/s | 4 | 6 | 8 | 12 | 16 |
|---|---|---|---|---|---|
| to patch 26 | 0.27 | 0.28 | 0.24 | 0.21 | 0.19 |
| now | 0.21 | 0.22 | 0.22 | 0.20 | 0.19 |

A flat plate by Savitsky, `short`'s width, needs 0.14 to 0.10 from 11 to 20 m/s; what is above that is rocker, fins (0.04 at 13 m/s and more) and skin. At speed the rider's air is 0.09 of the weight at 15 m/s and 0.17 at 21.

Speed he settles at on a plain slope, m/s, neutral stance; - where he sinks:

| slope | 0.2 | 0.25 | 0.3 | 0.4 | 0.5 |
|---|---|---|---|---|---|
| `short`, before | - | - | 10.7 | 15.1 | 18.8 |
| `short`, now | - | 8.3 | 12.6 | 17.0 | 20.3 |
| `gun`, before | - | 3.1 | 7.4 | 13.1 | 16.8 |
| `gun`, now | 5.7 | 9.9 | 12.6 | 16.4 | 19.5 |

*Real speeds.* Contest surfers by GPS: highest speed 9.3 +- 1.8 m/s on average, 12.5 at most ([Farley 2012](https://pubmed.ncbi.nlm.nih.gov/21986691/), small waves). An instrumented surfboard: 5 to 10 m/s (Paine, as told in [lecture notes](https://topex.ucsd.edu/ps/fluids.pdf)). Tow surfers at Nazare: 18.5 to 21.2 m/s, as quoted by a surf site from GPS, not checked. None gives the slope he was on, so they show the order only. Not found or not readable: measured drag of a towed board in N.

*Side pressure.* To bank against a face he presses up to 0.15 m off the middle line (assumed). At 15 m/s and more `short` and `gun` need 0.12 to 0.15 of that at a bank of 0.4 rad, so there they cannot hold a high line and turn downhill. `tow`, narrower, has room to spare.

*How steep.* At 0.75 rad on a still face most runs end in a fall, mostly over the nose.

*Speed along the crest.* On a wave that moves at C the face gives weight x slope x C and drag takes D x U; keeping his place asks for U² = C² + v², v along the crest. This is a power balance with the measured drag, not a ride. m/s along the crest, neutral / standing back; in brackets the heading in rad:

| C, m/s | Board | slope 0.4 | 0.5 | 0.6 | 0.7 | 0.9 |
|---|---|---|---|---|---|---|
| 15.3 | tow | 5.3 / 8.6 | 9.6 / 12.7 | 12.5 / 15.9 (0.69 / 0.80) | 14.8 / 18.5 | 18.5 / 22.9 |
| 15.3 | short | 2.4 / 9.2 | 8.7 / 12.9 | 11.4 / 15.7 (0.64 / 0.80) | 13.5 / 18.0 | 16.8 / 21.9 |
| 15.3 | `easy` | none | 0.8 | 5.7 (0.36) | 8.0 | 11.3 |
| 17.0 | tow | 2.5 / 7.6 | 8.5 / 12.5 | 11.9 / 16.0 (0.61 / 0.76) | 14.6 / 18.9 | 18.7 / 23.7 |
| 17.0 | short | none / 8.3 | 7.3 / 12.5 | 10.5 / 15.6 (0.55 / 0.74) | 12.9 / 18.1 | 16.6 / 22.4 |
| 17.0 | `easy` | none | none | none | 5.9 | 10.2 |
| 10.1 | tow | 7.6 / 9.1 | 10.2 / 11.7 | 12.5 / 14.2 (0.89 / 0.95) | 14.2 / 16.1 | 16.8 / 19.4 |
| 10.1 | short | 7.3 / 9.6 | 9.7 / 12.2 | 11.6 / 14.6 (0.85 / 0.97) | 13.3 / 16.4 | 16.1 / 19.3 |
| 10.1 | `easy` | 6.5 | 8.6 | 9.8 (0.77) | 10.9 | 12.7 |
| 11.1 | tow | 7.2 / 9.1 | 10.4 / 12.2 | 12.9 / 14.7 (0.86 / 0.92) | 14.4 / 16.7 | 17.3 / 20.2 |
| 11.1 | short | 6.8 / 9.5 | 9.7 / 12.7 | 11.7 / 15.0 (0.81 / 0.93) | 13.8 / 16.8 | 16.4 / 19.9 |
| 11.1 | `easy` | 6.0 | 8.0 | 9.4 (0.70) | 10.6 | 12.7 |

## What works, and what does not

Measured on this state; descriptions, not targets, and no test asserts these figures.

**Made water**

| Case | Result |
|---|---|
| Smooth still slopes at 0.3 / 0.45 / 0.6 / 0.75 rad, headings 0, 0.5 and 1, 8 to 18 m/s, 10 s: runs of 18 still standing | short 14 / 17 / 18 / 0, gun 17 / 18 / 16 / 1, tow 13 / 16 / 17 / 2, `freeride` 18 / 18 / 12 / 1, `fast` 18 / 12 / 0 / 0. The losses at 0.3 are no falls off a steep face: nearly along such a slope too little pull is left to plane, and he stops. Standing back (`fore` -1): short 14 / 18 / 9 / 0, gun 13 / 15 / 15 / 5, tow 15 / 18 / 18 / 8, `freeride` 18 / 16 / 8 / 0, `fast` 18 / 0 / 0 / 0 |
| Bumps at 14 m/s, 2 to 8 m long | 5 cm: 10 s, with one gun and one fast-foil run ending at 9. 10 cm: 4 to 10 s |
| Held turns | short: hold at 10 m/s with half lean, at 14 with full lean; at 7 m/s and below they end in a fall in 2 s. Gun: hold from 7 m/s |
| Slopes at 7 m/s | a surfboard needs a slope of about 0.27 to keep planing |
| Foil on sine waves, 1.5 to 10 m high | 21 of 36 cases for 8 s |
| Wing, steady wind, `G` 1, lift-off | `easy` from 7.25 m/s, with light pumping at 7.0; `freeride` from 7.75, with pumping hardly less. Below that the floating board stays at its own bow wave: at 7 m/s the wing pulls about 100 N, the drag at 1.9 m/s. A published model gives 5.75 m/s for a 3.5 m² parawing. `freeride4` comes up from about 8.75, `fast` from 10. Once up, they fly on to the end of a 22 s run (every quarter of a m/s tried; a few near the upper end of each wing's wind still fail) |
| Wing in 6 m/s | never up. With a gust to about 8 m/s for 12 s and 10 cm pumping: flies 6.7 s, 3.7 of them after the gust (mean of 12, 4 falls). The same without pumping: 6.8 and 3.2 s, no fall, but he gets up about 1 s later |
| Wing in strong wind | `easy`, `freeride` to 11 m/s, `freeride4` to 11.25, `fast` to 12; above that he falls at the start, the pull is more than he handles |

**On the newer sea ("joined-1": rebuilt waves, rougher water, uneven breaking edge), patch 12.** All tables below this one were measured on the older waves and no longer hold for it. `G` 1.

| | Mavericks | Nazaré | Pipeline | Teahupo'o |
|---|---|---|---|---|
| Early starts on a held course, not fallen when the wave ends, of 120 (six boards and foils) | 43 | 30 | 114 | 99 |
| The drop, towed, median to the fall: `short` / `gun` / `tow` / foil `freeride` | 1.5 / 1.5 / 1.9 / 1.4 s | 1.1 / 1.1 / 1.3 / 1.2 s | 3.7 / 2.5 / 3.9 / 3.5 s | 2.0 / 2.5 / 2.2 / 1.9 s |
| Heading 1 s after full thumb, `tow` (patch 11) | 15 (6) deg | 12 (4) | 13 (4) | 14 (5) |
| What a board on the water would have to follow at wave speed, rms (older sea) | 0.9 g (0.8) | 3.4 g (1.4) | 0.4 g (0.4) | 0.4 g (0.4) |

At Nazaré the small waves end the rides: without them the same drops last 4 to 6 s. The water there falls away faster than he can fall for a third of the time. At Mavericks they last no longer without them; the wave breaks over him.

**Game waves, the last 1 to 2.4 s before the break.** The rider only holds a course. Runs of 12 that did not end in a fall, `G` 1, and the mean time. The others end because the break overtakes him: **runs last 2 to 5 s even when nothing goes wrong**.

| Gear | Mavericks | Nazaré | Pipeline | Teahupo'o |
|---|---|---|---|---|
| short | 12, 3.4 s | 11, 4.6 s | 12, 2.0 s | 12, 2.5 s |
| gun | 12, 3.7 s | 10, 4.4 s | 12, 2.1 s | 10, 2.3 s |
| tow | 12, 3.7 s | 11, 4.4 s | 12, 2.0 s | 12, 2.5 s |
| foil `easy` | 12, 3.0 s | 8, 3.4 s | 12, 1.8 s | 12, 2.2 s |
| foil `freeride` | 12, 3.3 s | 10, 3.9 s | 12, 1.9 s | 11, 2.3 s |
| foil `fast` | 7, 2.5 s | 9, 3.7 s | 12, 2.0 s | 9, 2.2 s |

**Game waves, early starts**: as soon as the face carries a board, 20 starts, course 14 to 40° off straight in. Not fallen, mean and longest time.

| Gear | Mavericks, 5.5 s ahead | Nazaré, 8.4 s ahead | Pipeline, 2.2 s ahead | Teahupo'o, 3.0 s ahead |
|---|---|---|---|---|
| short | 17, 5.9 / 11.5 s | 12, 7.6 / 15.1 s | 20, 2.7 / 6.1 s | 20, 4.0 / 7.5 s |
| gun | 14, 5.3 / 11.5 s | 15, 6.5 / 15.1 s | 19, 2.6 / 6.4 s | 16, 3.8 / 7.0 s |
| tow | 18, 6.1 / 11.5 s | 9, 7.2 / 15.1 s | 20, 2.6 / 5.8 s | 19, 3.9 / 7.0 s |
| foil `easy` | 14, 6.2 / 10.5 s | 16, 7.2 / 13.7 s | 20, 2.4 / 5.7 s | 19, 3.8 / 7.3 s |
| foil `freeride` | 18, 7.0 / 11.6 s | 17, 8.6 / 14.3 s | 20, 2.5 / 5.8 s | 20, 3.9 / 7.3 s |
| foil `fast` | 10, 6.0 / 11.2 s | 12, 8.5 / 15.1 s | 20, 2.6 / 7.6 s | 18, 3.7 / 7.4 s |

With less help (same starts, measured with a slightly different patch): at `G` 0.625 short 12, 9, 20, 20 and `easy` 10, 6, 18, 17; at 0.125 short 1, 2, 12, 11 and `easy` none anywhere.

The clock of these runs stops at 15 s. Even without a fall the wave ends sooner: the break runs along the crest at 17 to 20 m/s (median) while the wave itself comes in at 10 to 17, so he would need 20 to 26 m/s over the ground. 
The board figures above were measured with all twelve points of the smooth patch taken anew each time; with four they move by no more than their scatter.

**Game waves, the drop on the big two.** Start 3.3 √(H/g) before the break (about 2 s), half way up the face (slope 0.6 to 0.7), heading 0.2, held; runs go on after the break has passed him. 16 starts each, median time to the fall, `G` 1; none falls in the first second.

| Start | Mavericks short / gun / tow | Nazaré short / gun / tow |
|---|---|---|
| towed at wave speed, rope let go after 0.5 s | 4.9 / 4.8 / 5.0 s | 6.5 / 6.3 / 7.0 s |
| lying at 0.8 of wave speed, up at 0.6 s | 4.3 / 2.9 s | 6.2 / 5.4 s |

Lying starts get to their feet in all 64 cases at `G` 1. With little help (`G` 0.125) the medians are 1.9 to 2.9 s towed at Mavericks, 1.3 to 1.9 at Nazaré, and 1.6 to 2.3 s from lying.

**Where to start for a long ride.** Not where the game begins any more: since release 43 he starts at the peak, at every break (docs/TAKEOFF.md). This is the search for the longest run, as it was. The best place differs from wave to wave, mostly from 20 m on the far side of the peak to 25 m on the near side. For each point along the crest take the moment the break arrives there less the lead (8 s Mavericks, 11 Nazaré, 2 to 2.7 Pipeline, 2.6 to 3 Teahupo'o), move along at 9 to 12 m/s, and start where that lasts longest. Speed: the wave's divided by the cosine of a heading of 0.4 to 0.6. A pilot who holds the steepest part of the face then rides, until he falls or leaves the wave, 7 to 9 s on average at Mavericks, 5 to 7 at Nazaré, 5 to 5.5 at Pipeline, 5 to 6 at Teahupo'o (16 starts each); the longest were 17, 23, 9 and 10 s. At Mavericks and Nazaré most end over the back: with a drag of 0.36 to 0.39 of his weight at 16 m/s an early face of 0.3 does not carry him along fast enough. At the other two the lip catches him.

Wings on waves (gear `fast`, wind 8.5 m/s along the crest, heading held, 12 starts, runs of 8 s), median time to the fall in s; the ranges are over sheet 0.25 to 1:

| | Mavericks | Nazaré | Pipeline | Teahupo'o |
|---|---|---|---|---|
| wind from behind, open / drawn in | 4.0 / 3.9 to 4.8 | 5.2 / 5.6 | 5.1 / 4.8 to 5.0 | 4.2 / 4.6 |
| wind against, open / drawn in | 3.5 / 3.3 to 3.4 | 1.6 / 1.8 to 1.9 | 4.1 / 4.0 to 4.1 | 4.1 / 3.6 to 4.0 |

The same foil without a wing lasts 4.2, 7.3, 4.6 and 4.4 s. So drawing in costs no time any more. (Up to patch 9 half drawn in he fell to leeward after 0.7 to 1.4 s with the wind against him, at Nazaré also with it behind: at 14 m/s the felt wind is 19 m/s, the pull grew faster than he could lean against it, and he went on drawing in while it dragged him over.) Now he draws in more slowly the stronger the felt wind, from 11 m/s on, and eases the wing while it drags him to leeward; both figures are chosen, not measured. Full sheet then pulls about 130 N on flat water at 6.7 m/s, and 50 to 100 N on a slope of 0.2 at 11 to 12 m/s.

Why he falls when he gets no help:

- **Chop.** Along his course at Nazaré the surface accelerates by -3.1 to +5.1 g (5 and 95 %) and falls away faster than gravity a third of the time. No board stays on that. Mavericks: -1.4 to +3.4 g. Without chop the short board holds in 46 of 48 starts and the tow board in 47 of 48.
- **Foils on hollow faces.** The water at the tail wing rises, and runs forward, faster than at the front wing. At Pipeline this changes by up to 0.6 m/s in half a second, the edge of what his feet can balance.
- **The gun** puts its nose under on steep faces, also without chop.

Other limits: the hull's drag at equal lift is 1.2 of one surfboard CFD (width assumed) and 0.8 to 1.0 of a flat plate by Savitsky, heeled: no source found (tests/ride/hullcfd.test.mjs); spray, the lip's blow on the board and broken boards are not modelled; pumping while kneeling costs more than it gives; the board's edge does not bite the way a real rail does.

**Starting with the wing (patch 14).** Flat water, wind square to the course with the game's own gusts, 10 winds each, 40 s, full help.

| | 14 kn | 16 | 18 | 20 | 25 |
|---|---|---|---|---|---|
| Started flying at 8 m/s, still on his feet at the end, `easy` / `freeride` / `freeride4` | 10/10/10 | 10/10/10 | 10/10/10 | 10/10/10 | 10/10/10 |
| of the 40 s in the air (median) | 20/9/8 s | 40/40/11 | 40/40/40 | 38/38/40 | 31/33/37 |
| From the knees: flies and stays up, `easy` / `freeride` / `freeride4` | 0/-/- | 3/0/- | 6/2/- | 7/3/4 | 0/-/1 |

From the knees it takes a method: point 20 degrees below square to the wind, get up with the wing high and half drawn (`wingTilt` 0.4, `sheet` 0.4; so he gets to his feet in 10 of 10), and only then draw in fully with the wing lower (`sheet` 1, `wingTilt` -0.4). With the wing full on from the first moment he is pulled over. In 25 kn a real rider would take a smaller wing. The `fast` set falls within 10 s in any of these winds.

**What holds him down in light wind, and pumping (patch 16).** `easy` (6 m² wing, 0.155 m² foil, 80 kg), measured in this model unless a source is given.
- *The hull is not the brake.* It needs 72 to 77 N at every speed from 2.5 to 4.7 m/s, and lifts off near 3.9 m/s. Less induced drag (0.9 for 0.65) would save about 10 N. Steady wind on flat water, wing full and low, helped: no flight at 6.5 m/s, 17.6 s at 7 (13.6 kn), 4 s at 7.5, at once at 8. This is the wind at the wing; in the practice water it is 0.87 of the figure at 10 m, so 13.6 kn there is 15.6 kn in a forecast.
- *The course decides.* He gets up when he points 1 to 1.3 rad from dead down wind. Deeper the wind he feels dies; square to it, from rest, he is pulled over.
- *The hands.* With trim help 0.6, of 60 starts (7 to 10 m/s, 0.7 to 1.45 rad) 36 fly with `sheet` 1 and `wingTilt` -0.4, 18 with `wingTilt` 0, 12 with `sheet` 0.68, 6 with both.
- *Pumping the wing* takes it lower: see "Pumping the wing" below. (Until patch 24 strokes with the sheet only lost pull.)
- *Pumping with the legs* (0.25 at 1.5 Hz) shortens the start at 7 m/s from 17.6 to 10.9 s and does not lower the wind he needs.
- *Mended:* below 4 m/s he steered with the wing only for a course asked through `look`. With the thumb at rest he now does so for the course he keeps. In the game's practice water from the knees at 16 to 20 kn, by the method above: 10 of 48 fly for 2 s, before 4 of 48. Most still fell over at 2 to 3 m/s in chop and gusts; see the next point.
- *Tipping over while slow (patch 18).* It is not the chop: with the wing let out he stands or kneels 40 s in the chop of 16 kn, with that wind or without, in 47 of 48 runs. He falls when the wing pulls. His feet could press 0.15 m off the middle, a figure for a surfboard 0.5 m wide, also on this board of 0.74 m; now it is 0.22 m. Practice water with gusts, 16 to 20 kn, by the method above, from the knees and standing at 2.5 m/s, 144 runs of 40 s: falls 31, before 74; flights of 2 s 59, before 41. In flight nothing changed. Still open: who stays on his knees with full pull in a steady 16 to 18 kn is lifted off by foil and chop, and falls nearly always.

Holding a course, steady wind 8 and 10 m/s, `easy` and `freeride`, half sheeted in: 75 degrees off the true wind he settles 6 to 8 degrees low, at 90 and 120 within 6, at 150 within 3 (10 m/s) to 18 (8 m/s, too slow to fly). Asked for 45 or 60 he sails at 81 to 86. (Up to release 25; since then see *Up into the wind*.) Without the limit of 80 degrees `freeride` and `easy` can be brought to about 60 to 75 for a while, then they lose their speed and fall. Real wing foilers are said to reach 50 to 60 (assumed, no measurement at hand). He makes 7.9 to 9.3 m/s square to the wind (patch 13: 6.1 to 7.3) and leans 15 to 25 degrees against the pull.

### The six laws side by side (release 45, Expert)

Sunset, 76 moments (32 at the foot, 24 half way up, 20 high), the same moments for all, thumb held 2 s; "small" is 55 % of the way to the rim, "large" 79 %. Nose: degrees more than with no thumb after 1 s, foot / half way up / high. Without the edge as the hill allows; "with it" where it says so.

| | Bite | Press | Line | Force | Lean | Curve |
|---|---|---|---|---|---|---|
| nose, small thumb along the wave | 16 / 14 / 14 | 14 / 13 / 15 | 13 / 8 / 7 | 10 / 10 / 12 | 11 / 10 / 11 | 11 / 6 / 5 |
| nose, large thumb along the wave | 26 / 22 / 20 | 20 / 19 / 20 | 19 / 15 / 16 | 17 / 17 / 19 | 19 / 16 / 19 | 17 / 10 / 8 |
| edge asked, small thumb | 20 / 20 / 20 | 23 / 23 / 23 | 20 / 15 / 12 | 16 / 17 / 18 | 16 / 15 / 16 | 11 / 11 / 6 |
| down from high, large thumb: thrown, of 15 who stay up with none | 13 | 14 | 13 | 14 | 15 | 5 |
| the same with it | 8 | 8 | 8 | 9 | 9 | 1 |
| unlike Bite: nose after 1 s, median of all | | 1.9 | 5.2 | 3.5 | 3.7 | 9.5 |

- **The first half second is the same in all six.** The edge has moved 5 degrees after .3 s at the foot and .4 to .5 s higher up; the nose goes 2 to 7 degrees the wrong way first and is back after .65 to .75 s. That is the balance, he steers the board out from under himself to lean, and not the law.
- **Letting go is the same too:** half of the edge is gone after .3 s. The nose stays 4 to 6 degrees off his path and he keeps the way he has; none of them swings him back down the wave.
- **Force and Lean are nearly one ride** (1.3 degrees apart after 1 s), and so are Bite and Press (1.9), though Press asks for up to 17 degrees more or less as he crouches.
- **A large thumb along the wave high up** ends 8 to 16 of 20 rides within 2 s, mostly over the crest and out, not in a fall; 5 of the 20 end with no thumb as well.
- **After that, in the frame** (`src/ride/frame.js`, docs/CONTROLS.md "Which frame for what"; the table above is from before it): Force takes its load and Line its angle from the face, and Lean is a lean about his way against the wave. Falls within 2 s of 41 moments at Sunset, thumb .3, .6, 1 along the wave / the same down it, before -> after. Lean: 5, 7, 15 / 15, 20, 37 -> 5, 7, 12 / 10, 17, 24 (a full thumb down at the foot 13 -> 0 of 16). Force: 5, 7, 12 / 4, 19, 24 -> 5, 7, 14 / 9, 18, 24. Line: 5, 7, 10 / 16, 21, 23 -> 4, 6, 10 / 16, 20, 23. Curve: 5, 4, 12 / 2, 6, 22 -> 4, 4, 12 / 2, 9, 27: the load is told a tenth lower than before, truly, so it asks for more edge. Bite and Press do not read the frame and ride as before.
- **On water of 45 to 75 degrees** (43 moments at Pipeline, Teahupo'o and Mavericks, chosen as still to be saved) 3 stay up for 2 s with no thumb, and no law does better. On an even hill of standing water he falls at 50 degrees within 1.5 s in nearly every case, at 60 and 70 in all. Such water does not rise to meet him as a wave does, so that says little about a wave.

### The edge a rail is given (setting "Edge as speed and hill allow", on unless he switches it off)

At Expert a thumb back down from high on the face threw nearly everybody. Followed force by force: coming off the climb the board still slides sideways down the face, 4 to 7 degrees against the water. The bottom meets the water at `trim cos e - slide sin e`, so that slide presses the old rail and starves the new one. He leaned for 1.1 g to the side, the water gave .1, the board was steered on under him and turned over. Not the cause: how far out his feet reach, how quickly he changes edge, shoulders first, weight by the thumb.

    1 / tan(given) = 1 / tan(wished) + FIRM slide / trim,   FIRM = 4
    slide = 0.2 s * g * sin(slope across the board toward that rail) / speed

`trim` is what he feels of it, over the same metres of water as the slope (`k.trimF`), not every ripple. The slide is the one the hill gives the board in .2 s, not the one it has at this moment: counted with that one, the bottom turn from one rail to the other stood still at first. It counts toward the rail that is down. So at most a quarter of the water is lost to it, more thumb is always more edge, and the wish of the law stays as it is. The same line everywhere, for both rails, with no case, clock or memory (`givenOf` in `src/ride/rider.js`). How strong: from high on the face, 169 moments (Bite, thumb held, three boards) he gets 40 degrees round at a full thumb in 64 without it, 93, 113, 125, 137, 144, 146 with FIRM 1 to 6; it takes the gun 1.10 s, then 1.13 to 1.50 s. At .6 of the thumb it saves nobody more and costs .1 to .5 s. So 4. With help it fades out as the help grows; there his lean is held already.

Sunset, Expert, starts at the peak, FIRM 4, falls in 2.5 s without and with it, thumb .3 / .6 / 1 as the bench gives it, which is 55, 79 and 100 % of the way to the rim:

| Law | down from half way up, of 20 (5 fall with no thumb) | down from high, of 17 (7 fall with no thumb) | bottom turn from the other rail, .6: degrees after 1 s and 1.8 s |
|---|---|---|---|
| Bite | 9, 18, 20 then 3, 6, 6 | 15, 17, 17 then 8, 13, 14 | 13, 40 then 11, 35 |
| Press | 11, 17, 20 then 4, 6, 6 | 16, 16, 17 then 10, 13, 14 | 6, 36 then 4, 30 |
| Line | 9, 15, 20 then 3, 5, 6 | 15, 16, 17 then 8, 13, 14 | 5, 33 then 4, 29 |
| Lean | 8, 17, 20 then 4, 5, 9 | 14, 17, 17 then 7, 14, 14 | 5, 29 then 4, 26 |
| Force | 8, 18, 20 then 4, 5, 7 | 14, 17, 17 then 7, 14, 14 | 1, 29 then 1, 27 |
| Curve | 4, 6, 13 then 4, 2, 3 | 6, 9, 12 then 7, 5, 5 | 2, 26 then 1, 24 |

High on the face most still fall at .6 and more; with FIRM 6 it was 9 of 17 at .6 with Bite. In chop, with the trim as he feels it, the edge given moves by .5 degree or less from picture to picture at Sunset and .9 at Nazare (95 of 100), the most 1.9 and 2.2; the board is no more restless than without at Nazare, a little more at Sunset. No source we found names this; it follows from the water of our model. `docs/rail-grip.svg` is one such moment, `tests/ride/slide.test.mjs` and `tests/play/railgrip.test.mjs` hold it.

**Slow, the same rule (13; a study, not released).** A full thumb asked 37 degrees at every speed. Leaning so he stays up on a circle of `speed^2 / (g tan e)`: 2.2 m at 4 m/s, on a board of 2.8 m. It cannot come round so fast, and he fell inward before he had turned. On a smooth slope of 12 degrees, 2 s: longboard at 4 m/s, full thumb, down after .9 s, turned 4 degrees; at 8 m/s he held and turned 80. The rule above gets one more term:

    1 / tan(given) = sqrt(1 / tan(wished)^2 + (ROUND g length / speed^2)^2) + FIRM slide / trim,   ROUND = 1.5

A plain sum with 1 length holds everywhere too, but takes a third of the turn at 8 m/s; the square leaves 66 of the 80 there and 63 of 67 at 10. A gun of 3 m still throws him at a full thumb from 4 to 7 m/s. Real waves, Expert, Bite, thumb held from the moment he stands, never let go before 6 s; mean seconds on his feet, and the most he turned (median, degrees), without the term and with it. + is along the wave, - down it:

| | starts, speed | thumb 1 | -1 | .5 | -.5 |
|---|---|---|---|---|---|
| Rincon, longboard, paddled | 7, 4.2 m/s | 1.19, 11 then 4.13, 75 | 1.20, 14 then 2.30, 58 | 4.55, 65 then 5.13, 71 | 2.14, 44 then 2.52, 44 |
| Steamer, longboard, paddled | 9, 4.3 | 1.13, 22 then 3.02, 63 | 1.39, 20 then 2.24, 69 | 3.62, 51 then 4.14, 53 | 2.15, 58 then 2.84, 64 |
| Rincon, gun, set on the wave | 40, 11.1 | 2.75, 60 then 2.93, 58 | 3.36, 109 then 3.48, 106 | 3.74, 48 then 3.78, 47 | 4.13, 108 then 4.25, 115 |
| Steamer, gun, set on the wave | 40, 8.5 | 1.92, 61 then 2.41, 58 | 3.45, 126 then 3.67, 125 | 3.22, 50 then 3.31, 48 | 4.11, 120 then 4.27, 121 |

The price: in the first second he turns less, the longboard at half a thumb 9 degrees for 12 and 10 for 15, the gun at a full one 1 to 3 less. With 2 lengths he stays up a little longer still and turns less at first. `ROUND` is assumed: see FRAME.md for what is measured. Few paddled starts, and none on the gun.

**From lying to his feet (13, with 5).** A thumb held down while he got up did nothing for half a second, then asked for the whole edge, and late in the rise his raw weight followed it as well, as the help faded. Now the same law has the thumb from the moment his feet take him over (`rises` in `src/ride/rider.ts`): its edge comes in by how far he has straightened up, 0 lying to 1 at three quarters of the way, and he rises into that lean. Nothing else of the thumb moves him then. It is his posture and not a measured share of weight: hands and feet are one contact while he rises. Without a thumb every ride is the same as before. With one held from the first stroke his way is 3 to 6 degrees further round 1 s after he stands (full thumb along the wave: Rincon 17 for 14, Steamer 28 for 22, Sunset 21 for 18). Mean seconds of 4 on his feet, before and after: full 3.97 and 3.75, 3.20 and 2.99, 3.80 and 3.47; half 4.00 and 4.00, 3.99 and 3.88, 4.00 and 4.00; full down the wave 2.28 and 2.22, 1.12 and 1.88, 2.98 and 2.98 (7, 9 and 9 paddled starts). The view of the controls draws the law from then on.

### A thumb as a lean, and as a line along the wave

`node`, the game's own starts and controls at Learn, 16 waves on four seeds that were not used for choosing the numbers. Median seconds on his feet; these figures belong to one state of the ocean and are no test. Thumb: off / short pushes toward the open side / held full.

| | lean | `line` |
|---|---|---|
| Pipeline, towed, `short` | 6.4 / 5.8 / 6.1 | 8.6 / 8.6 / 8.6 |
| Pipeline, towed, `tow` | 5.6 / 5.6 / 6.1 | 8.5 / 8.5 / 8.5 |
| Pipeline, towed, `gun` | 5.0 / 5.3 / 5.6 | 6.6 / 6.6 / 6.5 |
| Teahupo'o, towed, `short` | 5.4 / 5.4 / 5.3 | 5.7 / 5.7 / 5.6 |
| Mavericks, towed, `tow` | 7.9 / 7.7 / 7.7 | 7.3 / 7.1 / 7.6 |
| Mavericks, towed, `gun` | 5.7 / 5.6 / 6.1 | 5.7 / 5.7 / 6.0 |
| Nazaré, towed, `tow` | 1.8 / 1.8 / 1.9 | 1.8 / 1.8 / 1.7 |
| Pipeline, lying, `short` | 5.2 / 5.0 / 5.0 | 5.0 / 5.0 / 5.0 |
| Teahupo'o, lying, `short` | 4.1 / 4.1 / 4.1 | 4.2 / 4.6 / 4.5 |
| Mavericks, lying, `gun` | 3.3 / 3.9 / 4.2 | 4.1 / 4.2 / 4.0 |

It is a clear gain only for towed starts at Pipeline; elsewhere the differences are within the spread of 16 waves, at Mavericks with the `tow` board perhaps a small loss. Surf foils gained nothing and keep the lean. At Teahupo'o the front ahead of the unbroken wave slopes 0.2 to 0.3 while the wave runs 10 to 12 m/s: that is less than the drag of the board asks for, and even pointing straight at the beach he slows from 10 to 8 m/s and is left behind.

**How fast along the wave (patch 17).** Speed along the crest as a share of C, the speed of the wave, on game waves, towed starts, `short` at Pipeline and Teahupo'o, `tow` at Mavericks and Nazaré. Figures of the model on these waves, not laws.
- *What sustains itself:* 0.5 to 0.6 at Pipeline and about 0.6 to 0.7 at Mavericks, and only 0.3 to 0.7 sizes ahead of the crest on a slope of 0.35 to 0.45 with the lip 1 to 3 s behind; at Teahupo'o 0.1 to 0.3; at Nazaré too few such moments to tell. Lower on the face, where he may still go faster, he lives on speed he brought and loses it.
- *What can be carried for some seconds:* 0.75 to 0.8 for 4 s at Pipeline when the tow brings him in at 15 to 16 m/s instead of 12. With hindsight and free choice of heading, trim, place and moment (96 plans a wave) the best 5 s are 0.66 at Pipeline (0.55 to 0.77), 0.44 at Teahupo'o.
- *What stops him:* the drag. A push of 5 % of his weight, a test only, gives 0.1 more over 5 s at Pipeline and Teahupo'o and 2 s more. There is no source for less drag, see above. By power alone, with drag 0.35 of the weight, unbroken places for about 1.0 exist for 5 s at Pipeline and Mavericks, at Teahupo'o for 0 to 0.6; he does not stay in them.
- *The tow:* 1.3 times the speed gives 0.70 for 0.48 in the first 5 s at Pipeline and 0.58 for 0.37 at Teahupo'o. At Mavericks and Nazaré he already comes in at 18 to 21 m/s, and more makes him fall.
- *A full thumb* now rides higher and points further round than no thumb, which rides as before; half a thumb is half way. The numbers (`FAST`) come from a search of 380 settings on 32 waves, and are not measured on surfers. On 32 other waves each, first 5 s, none / full: Pipeline 0.48 / 0.52, Teahupo'o 0.39 / 0.42, Mavericks 0.42 / 0.49, Nazaré 0.37 / 0.38. He does not stand longer for it: at Pipeline 5.7 s for 7.2, about the same at the others.

- *Pumping turns* (patch 18, tried and not found): 204 rhythms of lean and legs, 0.9 to 2.6 s, swinging the heading by 0.15 to 0.3 rad and the height by 0.15 to 0.5 m, carried him no further than the straight line at Pipeline and Mavericks (checked on 80 other waves each). His legs give 280 W for long, the drag takes 3800 W at 12 m/s. Large turns from bottom to top were not reached.

### One law for a held thumb on small waves (patch 71)

A thumb held on a small wave means an angle up the wave, larger for more thumb (`HOLDS` in rider.js), and he leans that way less and less as he nears it. How much he may correct is one number, by the help G (`HOLDS.mends`). The pair is [0.2, 0.6], so Learn and Helped both have all of it; the numbers under *Helped* below are for the pair [0.65, 1], with none there, and are why it was not taken: whoever wants the thumb obeyed to the end has the switch "Let go and the board runs free". With none he never goes for a lean against the thumb, and who holds it on climbs too high, slows and goes out over the back, each time alike. With all of it: no higher than the line on which the wave carries him, and he may lean the other way for it. Raw and Expert have no such law, there the thumb is the lean; big waves keep the old one. Steering and weight only, no force is added. On short boards he also steps forward when slow, for a small wave is lost by speed. All numbers are chosen by trials after seeing results [A].

*Learn,* against release 32, 12 waves, thumb .25 and 1, seconds gained: Steamer short, steering 1.4 +- 1.0, held 3.5 +- 1.3; longboard 0.0 +- 0.1 and -0.4 +- 0.2; Pipeline -0.1 +- 0.2 and -0.2 +- 0.1; Waimea and Mavericks 0. He still goes for a lean against the thumb about half of the time, only in fewer and calmer swings. Sixteen settings with next to none of it all lost the wave early at Steamer.

*Helped,* 16 waves, thumb held to the end: against it 0 % of the time (release 32: 44 to 73 %). The ride ends after 7.5, 6.3 and 4.7 s for .25, .5 and 1 on the longboard at Steamer (release 32: 28 s), 5.8, 5.3 and 4.4 on the short board (19 to 20), 7.3, 6.3 and 5.2 at Pipeline (10), within a second or so of each other. Let go in time and he comes down and rides on.

### One law for a held thumb on small waves (patch 72)

A thumb held on a small wave means an angle up the wave, larger for more thumb (`HOLDS` in rider.js), and he leans that way less and less as he nears it. How much he may correct is one number, by the help G (`HOLDS.mends`). None below 0.2. All of it from 0.6 on, so at Learn and Helped: no higher than the line on which the wave carries him, and he may lean the other way for it. Raw and Expert have no such law, there the thumb is the lean; big waves keep the old one. Steering and weight only, no force is added. On short boards he also steps forward when slow, for a small wave is lost by speed. All numbers are chosen by trials after seeing results [A].

*Learn,* against release 32, 12 waves, thumb .25 and 1, seconds gained: Steamer short, steering 1.4 +- 1.0, held 3.5 +- 1.3; longboard 0.0 +- 0.1 and -0.4 +- 0.2; Pipeline -0.1 +- 0.2 and -0.2 +- 0.1; Waimea and Mavericks 0. He still goes for a lean against the thumb about half of the time, only in fewer and calmer swings. Sixteen settings with next to none of it all lost the wave early at Steamer.

*Helped,* 16 waves, thumb .25 and 1 held to the end: the ride goes on for 28.1 and 28.5 s after the press on the longboard at Steamer, 23.5 and 23.1 on the short board, 9.7 and 9.3 at Pipeline; he goes for a lean against the thumb 34 to 69 % of the time (release 32: 44 to 73 %). *Never against the thumb* was tried (`mends` [0.65, 1]): 0 %, but then even a quarter thumb held on ends the ride over the back, after 7.5 s on the longboard and 5.8 on the short board. Whoever wants that has the switch for the edge (`asks` 'edge').

*The edge under the thumb, and who can ride it.* Short board at Steamer, 24 fresh waves, seconds, edge off and on. A made player who only watches the angle of the nose, .3 s late: 21.2 +- 1.7 and 12.7 +- 1.1. One as late who steers by his place, that is how far he is before the steep water and how fast that grows: 24.7 +- 0.9 and 22.6 +- 1.3 (longboard 29.1 and 27.7). So with the edge on an angle is not enough, he must watch where on the wave he is; without it the law does that for him.

### Easing and pulling the wing (SHEET34)

The front hand carries the wing and stays where it is. The back hand sheets: pulled in, it powers the wing up; let out slowly, it takes the power away [1]. Drawn in too far the wing gets less effective [1], and in light wind there is a fine line between too little and too much [2]. That the wing turns about the front hand follows from this; the guides do not say it in those words. No published figure was found for the angles, for how fast a hand sheets, or for where the pull acts between the hands: those are assumptions here, marked [A] in the code.

In the ride (src/ride/hands.js, SHEETS):
- The thumb sets the angle between the chord and the wind he feels: let go about 1 degree (it luffs), in its middle 9, full 18. The same at every speed and with every help. His lean and gusts may still make him let out more.
- His hand draws in at 0.8 rad/s at most, that is 0.5 m/s at 0.62 m from the front hand [A], and slower the harder the wing already pulls: at 200 N hardly at all [A]. Without that limit the pull rose by 170 N in a tenth of a second and took the board from under him.
- The wing turns about its front handle, 0.3 m ahead of its middle and 0.2 m toward him. Forward and back stay the business of the other axis.
- What the angle gives in pull, and where it stalls, is up to src/ride/wing.js.

#### Pumping gets him up (LAUNCH)

Guides tell him to pump with a strong amplitude, the back hand dosing the power [3], and with an in and out motion paired with a circular one; that is said to be worth about 3 knots [2]. In the ride, quick pulls and eases, both ways within a second or two, swing the wing by up to 24 degrees about a deeper hold [A], less and less from 4 to 6 m/s as the board rises 0.24 m clear; beyond that each of them is a plain pull or ease. Nothing is counted: until patch 46 0.6 s above 5.4 m/s switched the strokes off until he was slower than 3.5 m/s, so whoever went on pumping in a light wind rose and sank again. Now he stays up as long as he pumps, and rises in the same winds as before. The hand alone, by the plain law, did not lift him from rest in 12 or 15 knots.
Tried and left out: drawing the whole wing in with both arms, 0.3 m a stroke. It kept him flying in 10 knots, but did not lift him from rest, and it moved the wing by a third of a metre each time.

Sources, read 30 December 2026. [3] was read in part through a summary.
[1] https://www.mackiteboarding.com/news/duotone-wing-academy-powering-and-depowering-your-wing/
[2] https://www.mackiteboarding.com/news/wingsurfing-light-wind-pumping-techniques/
[3] https://www.gong-galaxy.com/en/blogs/how-to/pumping-to-launch

### Pumping the wing (patch 25)

Before SHEET34; what it says about strokes in flight no longer holds, see above.

Quick strokes of `sheet`, in and out within a second or two, beat the wing. No input is new: a single pull or release does what it did before.

*Source.* Two water-channel studies of a sail section pitching about an axis near its front edge, at the cadence of windsurfers (about 1 Hz, 0.5 m sweep in 5 m/s, Strouhal number St = f A / U near 0.1): arXiv 2603.20734 (sail, aspect 2.4, still stall at 20 degrees and lift coefficient 1.34) and arXiv 2412.12878 (NACA 0018, aspect 1.5, stall at 16 degrees, 1.0). Both find: past the still wing's stall the mean lift rises with St, to about 60 % more at St 0.22 and at 0.27; the stall comes at a larger angle; drag is higher by 0.15 to 0.25 in the first, without a clear trend in St, and lower in the second. Both print curves, not a law.
*Law here.* Greatest lift = still value x (1 + 2.45 St) [the straight line is mine, through 60 % at St 0.245], St no larger than 0.27; the stall angle moves with it; drag coefficient + 0.15 from St 0.06 on, nothing below 0.02 [A]. St comes from the real speed of the trailing edge across the wind (turning of the chord and movement of the arms), as its mean over 4 chords of wind [A]. The stall goes by the angle of attack over the same 4 chords, lift by the angle of the moment, so a quick turn or gust can lift above the still limit for a moment.
*Doubt.* The tests were at Reynolds number 12 000 to 14 000, on rigid sections. A hand wing works at some 800 000 and gives way. Below the stall the first study also finds more lift, without a trend; that is left out. The mass of air that swings with the wing (about 9 kg) is left out: it takes no part in the mean.
*Hands [A].* A full stroke swings the wing 24 degrees, and while he beats he holds it 4 degrees deeper than the raised limit. Gain in flat water with strokes of 0.35 at 1.5 Hz: St 0.19. Strokes are steadier at 1.5 Hz than at 1.

Flat water, steady wind, wing low, 0.2 to 0.6 rad below square to the wind, trim help 0.6; 4 s of plain pull first, then strokes. Lowest wind in which he flies within 40 s on most courses:

| Set | still wing | pumped |
|---|---|---|
| `easy` (to patch 27; now see below) | 7 m/s | 6 m/s |
| `freeride` | 8 m/s | 7 m/s |
| `freeride4` | 9 m/s | 7.5 m/s |

With no gain in lift in the law the starts at 6 and 7 m/s vanish: they come from the measured lift, not from the hands. Hard strokes from a standstill pull him over nearly every time in more than 7 m/s; so does a full pull. In flight in a dying wind pumping stretches some flights and ends others in a fall; it is no sure way to stay up.

Practice water with its chop and gusts, `easy`, standing start, full trim help, 24 starts of 40 s. The method: wing high and half drawn for 4 s, then low; `sheet` up to 0.7; from 6 s on strokes 0.65 +- 0.35 at 1.5 Hz; 0.7 once he flies.

| Wind (forecast) | still 0.7: flew / fell | still 0.85 | pumped |
|---|---|---|---|
| 12 kn | 0 / 0 | 0 / 0 | 5 / 2 |
| 14 kn | 0 / 1 | 0 / 1 | 11 / 10 |
| 16 kn | 4 / 1 | 10 / 6 | 15 / 9 |
| 18 kn | 8 / 6 | 10 / 9 | 10 / 18 |
| 20 kn | 7 / 17 | 5 / 16 | 8 / 18 |

*What threw him in chop: how he stood (patch 28).* The tables above are older; they were made with the nose always up. Up to patch 27 he rode every foil board from 2 m/s on with the nose 7 degrees up, so half the deck was out of the water. Roll stiffness at 2.5 m/s, N m per rad, level / nose up: 1.98 × 0.81 m 450 / 310, `easy` 300 / 210. A board of 95 l, which barely floats him, is the other way round: 50 / 80. On boards 2.05 m long or more he fell every time, on flat water too: with the nose up they could not be kept level. Now, on a board with 15 % more buoyancy than the weight on it [A], he stands as flat as leaves the tip of the nose 4.5 cm out of the water [A]; other boards stay as they were. Riders are taught the same: ride flat until the board feels light and fast, then weight on the back foot.

Falls of 60 starts of 40 s, 14, 16 and 18 kn with gusts, the game's own helps, before -> after; the pilot is that of the start bench, not a person:

| | flat | chop, fetch 1 km | 2 km | practice water, 6 to 8 km |
|---|---|---|---|---|
| Learn, `easy` | 3 -> 2 | 7 -> 3 | 9 -> 4 | 17 -> 6 |
| Helped, `easy` | 7 -> 0 | 21 -> 6 | 28 -> 18 | 43 -> 30 |
| Learn, `school` | 2 | 3 | 3 | 7 |
| Helped, `school` | 0 | 7 | 9 | 15 |
| Learn, from the knees, `easy` | 6 -> 1 | 52 -> 31 | 54 -> 30 | 53 -> 33 |
| Learn, from the knees, `school` | 4 | 4 | 4 | 5 |
| Learn, `freeride` | 7 | 40 | 38 | 48 |

*The price.* With the deck level `easy` lifts off in 7.4 m/s with a still wing (was 7.0) and 6.6 pumped (was 6.2). With `fore` at -0.3, weight on the back foot, it is 7.0 and 6.2 again, but held all through the start in chop that costs 42 falls for 6. So: level while slow, back only as she gets light.

*Tried and left out, all worse the stronger they were:* stepping on the high rail when the low one dips; easing the wing when the board tips; lifting the nose by himself near flying speed. Bent knees at `crouch` 0.5 for 0.3 change little; straight legs (0.1) are much worse. A time step four times finer gives nearly the same. What is left between Learn and Helped is the balance dial `G`.

*Gear.* Advice for a first board is body weight plus 30 to 40 l ([Sail-World](https://www.sail-world.com/news/238007/Everything-you-need-to-know-to-start-wingfoiling), [Gong](https://www.gong-galaxy.com/en/blogs/magazine/gear-what-volume-to-choose-for-a-wing-board)), which is `easy`; `school` is bigger than that [A]. `freeride` is a second board: in chop nobody starts on it here.

*Weak points now.* From the knees on `easy` in chop. Flips just as the board leaves the water, most in 20 kn, where 6 m² is too much wing.

### Steering with the place of the wing (patch 37)

`wingYaw` +1 holds the wing 0.15 m further forward than usual, -1 as much further back [A] (0.35 m until patch 37). Its pull then has an arm about the upright: forward turns the board away from the wind, back turns it up, on either tack. That twist alone does not steer. The board turns under him first, the foil runs out to the inside and he tips out of the turn, so by itself the wing held forward ended in heading up. So he goes along with it:

- He means to turn by `HANDS.turns` (0.4 rad/s for a wing held out all the way), leans for that, and his course moves with it, at most 0.35 rad ahead of him. In practice he turns much more slowly than he means to: some 17 degrees in 4 s. When the wing comes back he keeps about the course of that moment.
- With help (B over 0.3) he brings the wing back by himself some 34 to 54 degrees before straight downwind, and as he comes up to the wind, as far as his speed allows: see *Up into the wind*.
- *Why so little.* With 0.35 m of travel, a course up to 0.6 rad ahead and an end near 80 degrees from the wind he turned 38 to 45 degrees in 4 s on flat water, but fell in 33 of 36 rides in practice chop. He fell as he came up across the wind, slowed and touched down. Each of the three limits took falls away. The last of them, 112 degrees, is gone since patch 51.
- The reflexes know what a steady twist takes (`TURNED` in the table, trained like the side pull). Without it he fell in 21 instead of 6 of 36 rides in chop. It counts only while the wing is held out: fed all the time it chased the chop and he fell more.
- While he turns on purpose he carries the wing with him. Before, his own turning looked to his hands like the wind coming forward, he drew the wing in too slowly, it hung slack and pushed him backwards. This was also what threw him after a gybe.

All the numbers in `HANDS` are chosen, not measured, and were chosen after seeing results.

*A sign put right.* The allowance for a steady side pull (`PULL`) was fed with the wrong sign, in all vehicles, since it was made. On boards without a wing it is now right. With a wing it was left out until patch 51 (now the mean of 1.5 s counts): put right it held a closer course, but in chop he then fell more often. The price was: asked for a course 75 degrees from a wind of 10 m/s he now sails up to 18 degrees below it (12 at most before), and on a floating wide board he stands a sideways pull of 145 N for a second (155 before). The wrong sign had helped there by chance.

### Up into the wind (patch 51)

What the forces allow, by the laws of wing and foil alone (perfect rider, flat water, no leeway, 7 to 12 m/s): most ground to windward at 50 to 55 degrees from the true wind. What riders say: about 60 degrees at 10 to 12 knots for a good one, 45 at close to 20 (a forum, seen only as search excerpts; "ballpark"). No measurement was found, and nothing at all for beginners. So the forces were not the limit; what the rider aims for was. Four changes in his head, no force added:

- *He leans against the pull that lasts.* The allowance for a steady side pull, left out for the wing so far, is back with the mean of the last 1.5 s; taken at once, each gust moved his feet. In a gybe the old side counts no more.
- *First speed, then height.* At 1.3 times the speed that just carries him he keeps 112 degrees off, at twice that speed he goes as close as 65 (asked course) or 70 (wing thumb, fading over the last 29 degrees). Slow and close to the wind, the board rolled away under him within a second: that was how he fell.
- *Slower up than away.* With the wing he turns up at 0.3 rad/s at most. In the first 3 s the turn is as quick as before.
- *A slip put right.* A course asked for on the other side, close to the limit, sent him back in the middle of a gybe. It never showed with the old limit.

The numbers are chosen [A], from trials on open sea; the ones below are from other seeds. Thumb held back from second 3 to 15 of a 25 s ride, then let go; `easy`, 8 and 10 m/s, 160 rides a line, degrees from the true wind:

| Help | | fell | at 9 s | 15 s | 24 s | speed at 21 s |
|---|---|---|---|---|---|---|
| learn | before | 24 | 116 | 116 | 128 | 5.8 |
| learn | now | 24 | 104 | 95 | 104 | 6.6 |
| ride | before | 87 | 116 | 115 | 131 | 5.3 |
| ride | now | 91 | 105 | 99 | 108 | 6.3 |

On flat water a held thumb brings him to 81 to 85 degrees on `easy` and 90 on `freeride` (before 113 to 119); asked for a course of 55 he sails at about 75 on `easy`. In 8 m/s with little pull `freeride` has no speed in hand and stays at 110. Gybes fall as often as before (88 and 87 of 240).

*Not solved.* In a seaway he still gains little ground to windward: he wins height with the thumb held and loses some of it after. Every closer limit tried cost falls. The board thumb kept its limit of 103 degrees: with a closer one Helped fell 55 instead of 34 times of 80. With no help the thumb takes him straight into the wind and he falls, as before.

### Up into the wind, second round (patch 54)

*What threw him close to the wind.* Nearly every fall that was looked at began alike: on a wave top only some 20 cm of the mast was in the water while he hung with 170 to 200 N against the wing. The mast bears that side pull, so it slid away, from 0.3 to 1.4 m/s; or the wing went slack, from 330 to 70 N, and he had nothing to lean against. Either way the board tipped over to windward within a second. On flat water, with the same gusts, he never fell. Three things he now does [A], none of them a new force:

- *He draws in when the pull fails* (`fill` in hands.js), as he lets out when it rises, with the same gain. Before, he only let out at once.
- *He rides deeper the harder he hangs*, by up to a fifth of the mast.
- *He tilts the board a little to windward*, so that the wing below bears some of the side pull. Racers are said to do so (forums, as search excerpts; others there say too much of it costs height). With twice the tilt he sails some 3 degrees closer still, but the falls saved are lost again.

Tried without gain: other limits on the leaning; a quicker sense of a course not reached; going closer at less speed in hand. All of them cost falls.

Thumb held back from second 3 to 15 of 25 s, `easy`, 8 and 10 m/s, open sea, 160 rides a line, seeds not used for choosing:

| Help | | fell | 9 s | 15 s | 24 s | speed at 21 s |
|---|---|---|---|---|---|---|
| learn | before | 33 | 102 | 92 | 102 | 7.0 |
| learn | now | 18 | 101 | 88 | 95 | 7.0 |
| ride | before | 77 | 105 | 97 | 106 | 6.6 |
| ride | now | 62 | 104 | 93 | 101 | 6.7 |

With no thumb, falls of 80: learn 4 and 3, ride 30 and 25. `freeride` and `light` in 9 m/s come a few degrees closer and fall about as often. Getting up is as before. With no help nothing changes: 159 of 160 fall.

*Still in the way of 60 degrees.* On flat water he makes 70 to 75 when asked for 60, and 2 m/s to windward; on open sea about half of that. What is left is balance in the waves at 6 to 7 m/s, not the forces.

### A full wing thumb goes on turning (patch 55)

A full thumb turned him 30 to 45 degrees away from the wind and then no more. Neither his balance nor the greatest lean held him: once he leans he turns at some 37 degrees a second. The help did. With the wing it ended every turn 35 to 54 degrees short of straight downwind, for there the wing hangs without a pull. The board thumb never had that stop. Now a thumb out by more than 0.7 to 0.95 takes him on through downwind and up on the other side, a gybe; with less he still ends on a broad reach. Near downwind he turns no faster than with the board thumb (0.45 rad/s): at the full 0.8 Helped fell twice as often.

`easy`, 9 m/s, open sea, thumb full from second 2, seeds not used for choosing, 144 rides a line from 90, 110 and 130 degrees off the wind; medians of the three, degrees turned:

| Help | | after 2 s | 3 s | 4 s | 8 s | fell within 8 s |
|---|---|---|---|---|---|---|
| learn | before | 13 to 39 | 13 to 53 | 12 to 50 | 14 to 40 | 24 |
| learn | now | 27 to 37 | 53 to 63 | 78 to 81 | 96 to 117 | 30 |
| ride | before | 12 to 37 | 13 to 55 | 10 to 51 | 13 to 45 | 51 |
| ride | now | 26 to 36 | 52 to 72 | 79 to 87 | 97 to 114 | 55 |

In the first second he turns some 5 to 10 degrees the other way: the foil must first come out from under him. Up into the wind: see the next part.

*How he comes out.* Full thumb from 110 degrees off the wind until 40 past downwind (4.4 to 4.7 s), then the thumb in the middle; pull 0.7; 40 gybes a line:

| | fell in it | fell in the 12 s after | slowest | flying 5 s after |
|---|---|---|---|---|
| learn, 8 m/s | 5 | 4 | 2.7 m/s | 13 of 33 |
| learn, 9 m/s | 1 | 6 | 3.5 | 17 of 34 |
| learn, 10 m/s | 2 | 8 | 4.3 | 27 of 30 |
| ride, 8 m/s | 2 | 16 | 2.7 | 6 of 25 |
| ride, 9 m/s | 2 | 16 | 3.2 | 14 of 27 |
| ride, 10 m/s | 4 | 13 | 3.9 | 22 of 28 |

The wing is over in every gybe that comes round. He changes his feet by himself, mostly 2 to 3.5 s after. With more pull (0.9) more of them come out flying in 9 m/s (26 of 34 on learn).

*Up the wind with the wing.* He leans out to windward and heels board and foil 22 to 25 degrees with him, so that the foil's lift carries the wing's side pull and the mast has almost none. Riders are taught the same: shoulders back, weight on the heels, board tilted to the windward rail ([Sroka](https://srokacompany.com/en/blogs/news/3-tips-for-going-upwind-on-a-wing-foil); [Starboard](https://star-board.com/blogs/windsurfing-how-to/how-to-foil-upwind-windsurfing-tips)). Hold the thumb into the wind on Learn or Helped and he takes it as a course: he comes up about 5 degrees a second and keeps it, further off when he is slow, for a foil pointed too high slows until the board touches down (Sroka). On the lagoon he makes good 65 to 71 degrees on Learn and 72 to 78 on Helped; [Gong](https://www.gong-galaxy.com/en/blogs/how-to/to-go-upwind) names 75 to 45 for riders. On open sea he made about 92 to 99 in up to 17 knots, and no real height (now 81 to 83, see below), and about 103 to 106 in 19, where he keeps further off because the closer course threw him. Arms and weight answer how fast the bow turns as well as how far it is off; without that he weaves, every 1.5 s, until he falls. How strongly they answer is [A], found by trials.

*Height at sea.* He loses next to nothing sideways there (0.03 to 0.05 m/s): he goes where he points. What kept him low was his head. One wave swings the bow 30 or 40 degrees away from the wind, and he forgot the course he had worked up to and began again at 100 degrees, every 5 to 10 s; and the slow sum that finds where to hold the wing took 40 s to get there. Now he keeps the course through such a swing (`PIN.keep`), finds the place three times as fast in waves (`PIN.sum`), and rides less deep when he hangs hard (`LOAD.deeper` 0.1 for 0.2 of the mast). No force is added. Thumb held into the wind for a minute, open sea, 15.5 knots, suggested gear, seeds not used for choosing, 160 rides a line:

| Help | | makes good | to windward | fell |
|---|---|---|---|---|
| learn | before | 93 to 94 deg | -0.64 m/s | 17 |
| learn | now | 82 to 83 | +0.6 | 30 |
| ride | before | 91 to 92 | -0.35 | 20 |
| ride | now | 81 | +0.8 | 38 |

So height has a price. Nearly every fall looked at was the same: close to the wind and hung out hard, he rises on a wave to 0.4 m, the mast lets go sideways, and the bow swings up from 80 to 40 degrees in half a second. Tried without gain: riding deeper (31 of 80 fell for 20), a closer course, less way for the arms, arms that answer the swing the other way (nearly all fell). In 19 knots nothing changed. The lagoon is as before.

*At Expert the thumb is a lean he holds.* On the wing it was mostly how fast he leans over (the dial B at 0.3), and let go the lean stayed. Now it is the lean itself, as on the surfboard, and let go he comes upright. A full thumb gives about 17 degrees at 7 m/s: the cut to 0.7 that a thumb had there because the lean piled up is gone. Nothing else is changed: the small chop counts in full, no flaps, no course is kept, no end to a turn. A hand that sees 0.2 s late, open sea, 15.5 knots, 48 rides a job, seeds not used for choosing, one hand for all six, of two strengths tried the one that falls less:

| Job | stay up, before / now | off what was asked, deg |
|---|---|---|
| keep a course, 20 s | 31 / 35 | 16 / 11 |
| up to the wind | 45 / 39 | 28 / 18 |
| turns to and fro | 46 / 44 | 31 / 25 |
| away from the wind | 45 / 46 | 7 / 13 |
| up and down | 44 / 42 | 14 / 10 |
| gybe | 43 / 38, but round came 6 / 25 | |
| all six together | 254 / 244 of 288 | |

So it saves no falls, rather a few more; he goes more nearly where he is asked to, but bears away less exactly. With a stronger hand 30 gybes came round before and 33 now, and 35 and 41 stayed up. *What throws him at Expert:* a piece of chop puts the mast across the water, its side force grows from 16 to 360 N within a second, his feet push the board over with 55 to 70 Nm while his body stays upright, and the board goes from under him. At Helped three quarters of that chop are taken out of the water under him (`EASY`): with that alone 42 of 48 stay up for 28.

*Along with the water under a wave, without a clock.* With less than full help he answers a slip of the board to the side only half as hard, for the water under a wave runs aside past the mast and back. That came 2 to 5 s after he had begun to fly. Now it comes with speed in hand (1.05 to 1.4 times what carries him) and 15 cm of clear air under the board, as they are at the moment (`ride.give`, 0 to 1). Expert, open sea, 15.5 knots, the five jobs without bearing away, 240 rides: 198 stay up with the clock, 200 so, 177 without any of it. Coming up from standing on flat water is the same to the hundredth of a second.

*A pull his hands do not hold.* He let the wing out once it had pulled over 350 N for a quarter of a second, and drew it in again slowly. At Expert that did nothing: 121 of 238 rides stayed up with it and 121 without. Now he lets it out by how hard it pulls, from nothing at 300 N to 0.8 rad at 500 N, and draws in as it eases (`GRIP`). Both are guesses, chosen by trials [A]. Seeds not used for choosing:

| One minute, thumb held, 48 rides each | falls before / now | mean pull, N |
|---|---|---|
| Helped, open sea, 15.5 knots | 13 / 8 | 286 / 270 |
| Helped, open sea, 20 knots | 35 / 21 | 314 / 293 |
| Learn, open sea, 20 knots | 22 / 10 | 315 / 292 |
| Helped, lagoon, 26 knots | 21 / 10 | 314 / 285 |

The price is speed, 0.1 to 0.3 m/s, and up to 0.1 m/s of way to windward. At Expert in 20 and 26 knots 125 of 240 rides stayed up before and 135 now.

*Two choices without a clock: the side of the wing, and the foot in front.* He passed the wing over in a gybe after a count of 0.1 or 0.3 s, and stepped over when seven conditions had held for a quarter of a second. Now each is a choice between two sides that rests where it is, until a push strong enough for long enough carries it over (`sides()` in math.js): for the wing the wind across his body, for the feet how good the moment is for a step (`GYBE`, `STEP`). Expert, open sea, 15.5 knots, a hand that sees 0.2 s late: of 576 rides (gybes, turns, bearing away) 416 stayed up before and 409 now, which is within chance; after 192 gybes the right foot was in front in 99 and is in 109.

*The last two clocks of the gybe.* He drew the wing in again over 0.8 s, and carried it round with his own turn for 1.5 s after he had stopped turning. Now his hands, which follow his body by about a second, keep books: what he turned on purpose is owed (`owes`) and paid off as they come after, no more and no less. And letting out counts only on the way to straight downwind; once the wing lies on the other side the same turn no longer does, so he draws it in. What had made him slow in an earlier try was something else: his hands followed the felt wind quickly only while he let out, so afterwards the wing hung 10 degrees too open. They now do so all the way round (`GYBE`). Expert and Helped, 15.5 knots, open sea, 512 rides on seeds not used before: 352 stayed up before and 365 now; after 288 gybes the right foot was in front in 142 and is in 161.

*Taking the wing again near straight downwind.* With help he keeps the course he has, but not one that hardly lifts him. Anything within 0.6 rad of downwind used to become 0.6 exactly; now the course is pushed off downwind smoothly, by 0.6 rad when he runs straight before the wind and by next to nothing from 1.2 rad on (`carries()` in rider.js). Of 792 starts, 15 to 21 knots, lagoon and open sea, 126 fell with the old rule, 128 with this one and 142 with none. At Expert it changes nothing.

*Where the speed goes* (flat water, 8 m/s, learn, pull 0.7, from 6.5 m/s). While the wing goes over, from 40 degrees before downwind to 40 after, it pulls with 10 to 20 N for some 2.2 s, for he runs with the wind. The foil drags with 70 to 85 N all the while: 95 kg lose about 1.6 m/s. The board does not touch, and the lean of 15 degrees costs little. So he comes out at 4.9 m/s, a quarter less than he went in with, by the wing thumb as by the board thumb. That is what a good rider loses. Two thirds he loses only when he drops below some 4.4 m/s: the foil then no longer carries him, the hull drags with 60 to 70 N more, and that is just what the wing pulls at 45 to 50 degrees off downwind. There he stays, at 2.5 to 3 m/s. It happens when he goes in slow, with little pull, or in waves.

*Pull matters more than which thumb.* Full gybes in waves of 8 and 10 m/s wind, learn and ride together, of 320: still flying 5 s after it 118 by the board thumb with the wing pulled at 0.7; 109 by the wing thumb with that pull; 75 by the wing thumb when it slides to the side and the pull goes to nothing. Falls 104, 119, 125.

*The pull goes on while the wing thumb is at the side (patch 64; `kept()` in src/input/schemes.js).* A pad is round: all the way at the side there is no room to pull. Who pushed the wing forward for a gybe lost the pull without meaning to. Now what he loses by sliding out is given back while the thumb is at the side (from 0.5 to 0.8 of the way out), until he lifts it, brings it back or moves it past the middle toward Ease. A thumb that goes up and down at the side is a stroke and counts whole. (The first form, patch 64, kept the highest pull and so swallowed the strokes; mended in patch 65.) The word Pull stays lit meanwhile. This reads the thumb; nothing is added to the forces. Flat water, thumb slid to the side in a quarter second, pull at the end 0: in 8 m/s he sank after 8 s (learn) and 7 s (ride), now he flies all 20 s; in 7 m/s learn flies all 20 s too, ride still sinks after 6.5 s. Full gybes in waves, 8 and 10 m/s, 320 each on seeds not used before, before and now: fell in the turn 61, 39; came round 211, 258; flying 5 s after 81, 130; fell in the 12 s after 67, 77, for more come round to fall there. That is the same as with a thumb that keeps 0.7 of the pull by itself. Into the wind it helps as well, 640 rides of 15 s with the thumb held: falls 231 before, 145 now.

### Starting on a small board from the knees (patch 67)

A board that does not float him is started kneeling on it in the water, wing overhead; he comes up on the foil and stands up then. Four things stood in the way. Kneeling he is in the water to his hips: feet, shanks and thighs are 32 % of his mass (segment masses after Winter), so they float 26 l, not 16. The search for his balance on the knees gave up when the board lay deeper than its thickness; now it may lie 0.2 m deeper. Controls let a kneeling rider pull with 0.4 of the wing at most; now with all of it. And with help he put his weight forward while slow, which is right on a board that floats him; one that does not put its nose under. That now fades out where the board carries less than 1.15 of all the weight. `ride.info.carries` is that share: below 1 he sinks at rest, and the game can say so.

Lagoon, 40 s, 24 rides each, full pull; came on the foil / stood flying for 8 s / fell. Kneeling, he stands up at 2 m/s:

| | wind, kn | Learn: knees | standing, before | Helped: knees | standing, before |
|---|---|---|---|---|---|
| `freeride` | 16 | 0 / 0 / 2 | 0 / 0 / 24 | 0 / 0 / 8 | 0 / 0 / 17 |
| | 20 | 5 / 5 / 11 | 0 / 0 / 24 | 2 / 2 / 19 | 1 / 1 / 22 |
| | 25 | 3 / 1 / 23 | 2 / 1 / 23 | 3 / 2 / 22 | 0 / 0 / 24 |
| `freeride`, 4 m² | 16 | 0 / 0 / 0 | 0 / 0 / 24 | 0 / 0 / 3 | 0 / 0 / 10 |
| | 20 | 2 / 2 / 3 | 0 / 0 / 24 | 1 / 0 / 18 | 0 / 0 / 23 |
| | 25 | 1 / 0 / 22 | 3 / 3 / 21 | 3 / 1 / 23 | 2 / 1 / 23 |

`fast` (75 l, 4 m²) never comes up, from the knees or standing. On flat water in steady wind `freeride` comes up from the knees in 6 of 6 at 18 and at 22 knots, with 4 m² at 22. So he is much steadier, but in this chop small boards still mostly do not get going, and in 25 knots he nearly always falls. People do start such boards in chop; what he lacks is not found yet.

### A foil that started clean (patch 68)

Part of what he lacked was a fault of ours. He learns his balance case by case: level, turning, and straight on across water that falls to one side. The foil was not cleared between the cases. Once it had drawn in air or stalled in one, it stayed so for all that came after, and he learned to stand on a stalled foil: at take-off speed, kneeling on `easy`, leaning back 28 degrees with the nose 21 degrees up. Wrong were the postures on sideways slopes near take-off speed: standing on `freeride` and `fast`, standing on all three surf foils looked at, kneeling on all wing sets looked at; on `fast` one turn too. Now the foil starts clean, and what he learns on level water is the same both ways (a test holds that).

Chop of 20 knots with steady wind, Learn, 24 rides each, flying and standing for 8 s, by the speed at which he stands up:

| | 2 m/s | 3 m/s | 4 m/s |
|---|---|---|---|
| `freeride`, before | 4 | 3 | 0 |
| `freeride`, now | 12 | 13 | 10 |
| `easy`, before | 21 | 10 | 2 |
| `easy`, now | 21 | 19 | 21 |

In the gusts of the lagoon the gain is smaller. From the knees at 2 m/s, flew / stood flying / fell, `freeride` at 16, 20 and 25 knots: 0/0/1, 6/6/6, 2/2/22; with 4 m2: 0/0/1, 1/1/3, 10/5/17 (the table above is from before). Standing starts on `freeride` at 18 knots: 12 falls instead of 19. Surf foils on Jaws, Nazare, Mavericks and Waimea, 120 rides: as before, for there he is far above take-off speed. In 25 knots he still mostly falls.

### After a gybe, and after touching down (measured, nothing changed)

*Falls in the 12 s after a gybe (ride).* On flat water none in 160, gusts or not; it is the waves. He is slow then: without a gybe, begun at 4.5 m/s instead of 7, he falls more than twice as often (18 for 7 % at 8 m/s, 36 for 15 % at 10). The wrong foot in front makes no difference. What the player can do, board thumb, 240 gybes a line, 8 and 10 m/s:

| | fell in it | came round | fell in the 12 s after | flying 10 s after |
|---|---|---|---|---|
| in at 4.7 m/s | 70 | 96 | 46 | 28 |
| in at 5.8 m/s | 34 | 194 | 74 | 66 |
| in at 7.0 m/s | 8 | 228 | 87 | 101 |
| at 5.8, then strokes for 4 s, 1.5 a second | 34 | 194 | 100 | 70 |
| at 5.8, then the wing thumb back until 100 degrees off the wind | 34 | 194 | 60 | 95 |
| at 7.0, then the same | 8 | 228 | 72 | 127 |

*Up again from the water.* Lagoon, learn, begun at 1.5 m/s and 135 degrees off the wind, up within 25 s, of 24: full pull held / strokes, 1.25 a second.

| knots | school | easy | light |
|---|---|---|---|
| 13 | 0 / 0 | 0 / 0 | 0 / 7 |
| 14 | 0 / 0 | 0 / 0 | 0 / 13 |
| 15 | 0 / 2 | 0 / 6 | 2 / 19 |
| 16 | 0 / 11 | 0 / 11 | 9 / 18 |
| 17 | 1 / 14 | 3 / 17 | 18 / 14 |
| 18 | 5 / 18 | 6 / 18 | 20 / 15 |
| 20 | 16 / 17 | 18 / 14 | 18 / 8 |

In the strongest winds of each set strokes throw him: at 20 knots 9 to 20 of 24 fell, holding 0 to 7. With the wing thumb held fully forward he hardly gets up at all, whatever he does: 0 of 24 at 16 knots, 1 or 2 at 18.

### A thumb most of the way forward: first speed, then depth (patch 62)

With 0.6 to 0.8 of the thumb he ended his turn 35 to 55 degrees from downwind and stayed there. In 8 m/s of wind the wing hardly pulls him on that course: he came off the foil after 10 s and floated, on flat water too. Now with little speed in hand (DEEP) he comes up again to at most 63 degrees from downwind, where it pulls. He still bears away first. In 7 m/s he sinks as before.

Open sea, 8, 9 and 10 m/s, pull 0.7, seeds not used for choosing, 15 s with the thumb held, 120 rides a line:

| | falls | flying, % at 8, 9, 10 m/s | turned after 2, 4, 8 s at 9 m/s |
|---|---|---|---|
| learn 0.6, before | 4 | 68, 75, 86 | 25, 27, 28 |
| now | 9 | 85, 90, 93 | 20, 19, 17 |
| learn 0.8, before | 24 | 54, 61, 76 | 30, 32, 41 |
| now | 24 | 69, 72, 86 | 28, 27, 29 |
| ride 0.6, before | 31 | 70, 77, 92 | 24, 25, 27 |
| now | 28 | 84, 87, 97 | 22, 19, 16 |
| ride 0.8, before | 48 | 57, 68, 86 | 28, 28, 47 |
| now | 38 | 68, 77, 93 | 27, 26, 30 |

He flies longer; how often he falls hardly changes. A stronger form (from 1.4 to 1.9 times the speed that carries him, not 1.2 to 1.5) kept him flying nearly always and cut the falls to a third, but only since he then hardly turned at all: refused. Coming up faster on the new side after a gybe, with or without the wing held back, helped on flat water and cost falls in waves: not taken.

### A full wing thumb into the wind: speed for height (patch 56)

Short of speed he keeps well off the wind (NEAR), even under a thumb held full into it; from a beam course he then even fell off by some 5 degrees. Now a full thumb lets him go close from 1.2 to 1.7 times the speed that just carries him, not from 1.3 to 2; a thumb below 0.7 changes nothing. And he judges where to stop by the turn he makes, not only by the one he means: the wing swings the board up at 60 to 80 degrees a second where he means 25.

*What it costs.* `easy`, 8 and 10 m/s, pull 0.9, open sea, seeds not used for choosing. Thumb full from second 2, degrees turned up after 4 s (median, at 8 and at 10 m/s), falls within 8 s; and falls of 25 s with the thumb held 5 or 12 s:

| Help | | from 90 | from 120 | fell in 8 s, of 192 | held 5 s, of 96 | held 12 s, of 96 |
|---|---|---|---|---|---|---|
| learn | before | -7, -2 | 15, 18 | 7 | 6 | 7 |
| learn | now | -2, 5 | 22, 26 | 14 | 18 | 24 |
| ride | before | -4, -2 | 15, 19 | 33 | 38 | 42 |
| ride | now | 0, 6 | 16, 25 | 51 | 44 | 53 |

That price is too high on learn, where he is to look after himself. So the luff is for help G below .7 to .95 only (patch 57): on learn all is as in the rows "before", on ride as in "now".

Going closer still turned him more and threw him more. A limit of 1.5 to 4 s on it saved nothing: he falls in the luff, for the board overshoots, slides to windward and turns over. Leaning sooner against the growing pull did not help, and damping the turn by his lean made it much worse.

### The set for light wind (patch 52)

`light`: 7 m² wing, 2000 cm² foil, the 130 l board of `easy`. *Sizes* [R]: about 2000 cm² for 85 kg in light wind (SURF magazine, as quoted by the size guide of Waterspeed), wings of 5.5 to 7 m² for 10 to 15 knots (Duotone); both read as search excerpts. Span, mass, tail and aspect are scaled up from the next smaller ones [A]. `suggest()` takes it below 15 knots.

The wind of a forecast is that at 10 m. At 12 knots (6.2 m/s) some 5.4 m/s arrives at his hands. On flat water in 5.5 m/s of steady wind he keeps flying on `light` and settles on `easy`; in 6 both fly, in 5 neither for long.

From rest on open water, up to 60 s; got up (flew 2 s on end) of 32 starts; pumped: 1.5 full strokes of the power thumb a second:

| Wind | learn `easy` held in / pumped | learn `light` held in / pumped | ride `easy` | ride `light` |
|---|---|---|---|---|
| 11 kn | - / 0 | - / 0 | - / 0 | - / 0 |
| 12 kn | - / 0 | - / 14 | - / 0 | - / 14 |
| 13 kn | - / 4 | - / 26 | - / 3 | - / 17 |
*Mended in patches 62 and 64.* At first he did this as soon as he flew at all, and at every level. That spoiled taking off: in the lesson "Up on the foil" 3 of 15 starts came up where 11 had. Our tables looked only at men already flying and did not show it. Now he does it only after 2 to 5 s of flight at 1.15 times the speed that carries him or more, loses it four times as fast, and not on Learn, where it had gained nothing (the lessons are ridden there, and stay as they were, bit for bit). Helped, 8 and 10 m/s, 832 rides of 22 s in all, 640 of them on seeds not used for choosing, falls: thumb into the wind 454 without it, 396 now; no thumb 183, 138. The table below is of the first form.

| 14 kn | 2 / 17 | 22 / 21 | 0 / 7 | 19 / 15 |
| 16 kn | 16 / 18 | 28 / 15 | 7 / 10 | 20 / 8 |
| 18 kn | 24 / 10 | 22 / 2 | 18 / 9 | 21 / 10 |

So: below 12 knots he does not get up at all; at 12 and 13 only by pumping. How often depends much on the gusts, for starts close in time share them: at 12 knots three lots of 32 starts gave 14, 3 and 18 (release 25), so rather one in three than one in two; at 16 knots on `easy`, held in, 16, 3 and 18. The other lines of the table are one lot each; from 14 on he holds it in, for hard strokes with so much wing pull him over (18 and 24 falls at 14 knots pumped, 1 and 12 held in). Held in at 12 knots (another 20 starts) nobody got up on either. Once up, at 12 knots with a full pull, he was in the air 98 % of 40 s (`easy` 79), with half a pull 84 (51).

*Not good.* With normal help he often comes down or falls soon after a pumped start: at 12 knots 1 of the 14 flew most of the next 10 s, and 14 of 32 fell.

### The board thumb with a wing: a turn that goes on (release 23)

*What was wrong.* With help, a full thumb of the board gave 14 to 20 degrees however long it was held: a press ended after 23 degrees, and the lean for it was cut three times over, to about 6 degrees, less than the wing's pull changes it by in chop. And when any thumb was let go he took the heading of that moment as his course. But the board had hardly begun to turn then. So he ran some 40 degrees past his course, threw himself back, lost his speed and fell.

*Now.* With help (B of 0.5 or more) the thumb asks for a turn, `intent.line`, as on a surfboard, for as long as it is held: 0.45 rad/s for a full thumb. He leans for it and the course runs before him by 0.35 rad at most. Through downwind it goes on, and up again on the other side: a gybe is a thumb held. Up into the wind it ends about where a thumb of the wing does. Let go, he first comes off the lean and then keeps the course he has. With help he goes into a turn faster than before (4.5 instead of 3 /s) and out of it as before. No force is added; board and foil turn him.

*What it costs.* With the wind astern the wing hangs slack and he loses about 1 m/s in a second. The beginner's board in 8 m/s of wind runs at 5.3 m/s and drops off its foil at about 4. So who turns slowly downwind and stays there comes down, as learners do. At 0.6 rad/s he fell more than twice as often, at 0.35 less. All the numbers were chosen by trials, after seeing results [A].

*Measured* on other seas than those the numbers were chosen on: wind of 8 and 10 m/s with chop and 8 m/s on flat water, thumbs held 1.5 and 3 s from 60 degrees off downwind, both sides, 120 rides a line, 10 s each after the thumb goes down.

| thumb | turned after 3 s, before and now (held 3 s) | falls at Learn | at Helped | at Raw |
|---|---|---|---|---|
| board, downwind | 15, 53 | 0, 10 | 21, 30 | 69, 69 |
| board, upwind | 13, 25 | 0, 4 | 16, 21 | 93, 93 |
| wing, downwind | 32, 23 | 3, 1 | 31, 18 | 76, 77 |
| wing, upwind | 31, 24 | 6, 3 | 24, 21 | 90, 95 |

The degrees are those at Learn. The wing thumb turns him less in the end because he now stops where he means to; before he ran past it and came back.

*Still slow.* A second and more goes by from the thumb to the first ten degrees, for the board must first run out from under him. Feeding him in advance what the turn needs (as on boards without a wing) saved a third of a second and doubled the falls. He still starts a turn up into the wind better than he can stay there: past square to the wind the pull grows to a quarter of his weight and he tips.

*Changing feet (`src/ride/feet.js`).* After a gybe the wind comes from his other side and he stands with the wrong foot in front, toeside. When it has been quiet for 0.7 s he steps over, once. Quiet means: no thumb turns him, he leans less than 0.12 rad for a turn and turns slower than 0.25 rad/s, `margin` is above 0.55, the wing is not flagged, and he runs at least 0.45 rad beside straight downwind. The step takes 0.6 s; in the middle of it he has 35 % of his hold across the board and 40 % along it. These numbers are assumed, not measured. Nothing is given to him for it: a bump in that moment can throw him. `ride.stance` and `pose.rider.front` (1: left foot in front) change at the start of the step, so **the stance may change during a ride with the wing**; with a board it never does. Feet and stance have no other part in the forces than this, so riding toeside is not harder here than heelside; in truth it is.

*Measured*, open sea, seeds not used before, board thumb held 4 s, 20 s in all, wind 8 and 10 m/s, 96 rides a level, with the step and without: Learn 79 changes, falls 16 and 16; Helped 68 changes, falls 37 and 34, 6 of them within 2 s of the step; Raw 12 changes (most fall before), falls 90 and 90, 3 within 2 s.

### Spilling gusts (patch 38)

In practice chop the pull of the wing swung by some 55 N about its mean, and he tipped in the gusts or slowed in the lulls after them. With the same chop but a steady wind, or the same wind on flat water, he fell about half as often. His hands let out only once he was already leaning too far, or above 350 N.

*Now.* His hands know the pull they are used to (its mean over 2 s). When it rises above 1.2 times that they let the wing out at once, by up to 0.45 rad, and afterwards draw in again at 0.7 rad/s instead of 0.2. This is a skill of the hands: no force is added, and it is less with less trim help (G) and off while he pumps the wing. The 1.2, the 0.3 rad per share of extra pull, the 2 s and the 0.7 are chosen by trial [A]. Twice the letting out made him lose speed, and he fell more; drawing in faster without letting out did not help.

### Rider and board: equal and opposite (patch 39)

What the feet push, the board gets and he gets back, exactly (1e-12 N). For turning, three small terms were missing and are now in: the place where he stands goes in a circle about the middle of a board that turns; legs that fold make him easier to turn; a foot that pushes sideways ahead of him or behind turns him the other way. Measured on 12 rides at Nazare (about 47 s, 480 steps a second), turning that came from nowhere while his feet hold: median 5.8 N m before, 1.2 N m after, of about 190 N m between feet and board; 5 % of the steps are still above 13 N m. **Not in order yet:** while his feet slip (2 % of the steps) the median is 26 N m and 5 % are above 230 N m. Only the exchange between rider and board has been checked; the sum over water, air and gravity has not. The number of falls did not change with this (96 rides each at Mavericks and Nazare).

*Thigh on calf.* A knee bent past about 130 degrees brings the thigh onto the calf, which then carries weight: 34.2 % of body weight for each leg at 152 degrees (Zelle 2007). Here it begins at a leg of 0.50 m and reaches 68.4 % of his weight at 0.44 m; the law between, a square, and the two lengths are assumed [A]. It adds to his muscles only when he is deeply crouched. Falls by a folded leg while the crouch was held at 0.7 (192 rides with the weight level): 59 with the three terms alone, 28 with this stop, 43 before the patch. The number of all falls hardly changed: 109, 103 and 96. Crouching with the weight level therefore still does not help him in chop, as it should.

### Pumping a foil on flat water

*The water.* No thrust is added anywhere. The lift stands square to the way the wing goes through the water, so on the way down it also points ahead; induced drag, lag of the lift, added mass and nearness of the surface were in the foil law before and are unchanged. [Yim and Gallaire 2026](https://arxiv.org/pdf/2603.14434), the one model of a ridden pump foil found, gets its thrust in the same way and finds the added mass to matter little; it leaves out friction and induced drag, so its power cannot be compared. [Rozhdestvensky 2023](https://doi.org/10.3390/jmse11050913) gives 6.4 m/s and 2.6 strokes a second for 80 kg, without a check against riders; that does not agree with the flights below.

*Against real flights.* [38 minutes on flat water](https://www.foilingfreaks.com/htm/records/longest-flatwater-paddle-up-pump-foil-distance-r239.htm): 14.8 km/h (4.1 m/s), 80 strokes a minute (1.33 a second), a rider said to weigh 70 kg. [78 km in 5 h 3 min](https://axisfoils.com/blogs/news/nicolas-iten-long-distance-pump-foil-record-78-km): 4.3 m/s. Both on a wing of 1750 mm; the [shops](https://wingsurfer.shop/product/axis-foils-fireball-1750/) give 1525 cm² and an aspect ratio of 20. That is `pump` here; its tail, fuselage and mass are assumed. Holding it up without pumping takes 180 W at 4.5 m/s with 80 kg, 150 W at 4.3 m/s with 70 kg: what a trained person can give for hours. No measured power of a rider was found.

*The ride.* With a rhythm of `crouch` at 1.6 a second and 80 kg he flies for the whole minute tried, at 4.2 m/s, with about 210 W from his legs. A third of it goes into induced drag, 0.3 into friction of the wing, 0.1 each into his own air, the tail and the fuselage, a little less into the mast. With 70 kg, the weight given for the record, the same pilot comes down after about 20 s; of two searches for a better one, one found a minute (3.9 m/s, 167 W, 1.46 a second) and one 24 s.

*What he does by himself* (`BEAT` in `rider.js`; surf foils only). He follows his mean height over the beat, not each stroke; the board follows 0.4 of the angle of his path, nose down on the way down; and he puts weight forward while his legs stretch and back while they fold, some 3 cm. Several independent searches for long flights ended at this same timing. It is technique, not force: without the shift of weight the flights are half as long (mean of 12 rhythms and starts 7 s for 13). The numbers come from these searches, not from measurements on riders. `fore` in rhythm adds to the shift.

*Limits.*
- The good rhythm is narrow: with 80 kg, 1.56 to 1.66 a second hold for the minute; 1.5 ends after 15 s, 1.44 after 8 s, 1.68 after 4 s. (Until 31 December his legs took each new wish, 120 a second, in one step of four and kicked the board with up to a weight; since they spread it over the four steps the band lies 0.08 a second higher, at the same speed and the same 210 to 220 W.) Real riders are surely less particular, and the record was pumped at 1.33.
- He needs eyes: the pilot of these runs pumps harder when slow and moves his weight when too low or high. If he never changes his stroke he comes down after about 5 s; without the care for height he still flies.
- He must start at 4.5 m/s or more. A start from a dock is not modelled.
- On a common pump foil (1600 cm², aspect 11, advised for 80 kg) steady flight takes 225 W and no rhythm found by searches kept him up for more than about 10 s. People do fly those for longer, so his technique, or the drag of this foil (0.65 for the induced part), is still short of life there.
- `easy`, `freeride` and `fast` do not stay up on flat water. Pumping at 1.5 a second only stretches a glide from 8 m/s: `freeride` 36 m for 28, `easy` 31 for 25, `pump` 62 for 38; `fast` loses by it. Small strokes (0.2) win nothing, and at one a second he loses.
- Linking bumps does not work yet. On single sine swells (0.3 to 1 m high, 2.5 to 5 s, 8 places to start) he either stays with one swell for the minute or comes down; he never got a whole wave length ahead. On swells of 4.7 to 6.2 m/s `pump` stays up from 13 of 24 places when pumping, 9 when still, and `easy` from 3 for none, all three at 4.7 m/s. For `freeride` pumping hardly helps (2 for 1). The pilot of these runs did not look at the wave.

### Lying down: bodyboard and body surfing

`createRide({ kind: 'surf', gear: 'boogie' })` and `gear: 'body'`. Another rider on the same gear: `gear: { set: 'boogie', rider: { mass: 30, height: 1.3 } }`; `kick: [thrust at rest in N, speed in m/s at which it is gone]` belongs to the rider too. Whatever start is asked for, he lies. `roll` leans, `fore` shifts weight (without a board: arches less), `crouch` above 0.35 puts both legs down to brake, below it lifts them out, `twist` puts one leg down and leans to it. He kicks all the time; the button only lets go of a rope or climbs back on.

*Bodyboard.* The planing law is that of the surfboards, without fins; the board is 88 x 45 x 5.4 cm, 0.9 kg (a 33 inch board on sale is [0.86 kg](https://thursosurf.com/products/reed-eps-33-bodyboard)); its rocker is taken from the drawn board. The sharp sunk edge holds like a long shallow keel, pi/2 rho h² U w (slender body theory). His centre of mass is 0.16 m behind the middle: hips 0.25 m behind it, and the centre of mass of a child of five stands at [59% of its height](https://math.nist.gov/~SRessler/anthrokids/images1975/pcc161.gif), hips taken at 50%. Shins and feet are rods that the water pushes square to them and rubs along them; one leg holds at most 0.2 of the rider's weight [A].
Results, 17 kg on flat water: drag 0.16 to 0.21 of the weight from 2 to 10 m/s; kicking 0.55 m/s with 9 N at rest. The thrust is that of [adults with a kick board and no fins](https://pmc.ncbi.nlm.nih.gov/articles/PMC6811994) (35.5 N, 0.59 m/s) by weight [A]; nothing was measured on children. So a swell of slope below about 0.17 does not carry her, and on sine swells up to a slope of 0.3 she never got carried from rest by kicking alone; once near the speed of the wave it takes her along.

*Body surfing.* The hull is his trunk and thighs, 1.35 x 0.42 m and as thick as his volume asks (985 kg/m³, lungs half full [A]); 0.3 of his mass is what he can shift [A]. He holds himself level, rolls and arches with arms and legs, with a moment that grows with speed to at most 150 N m [A]. Drag while he floats is 25 v², as measured on [towed swimmers](https://vuir.vu.edu.au/34057/1/TOR%20Elaine%20-%20thesis_nosignatures.pdf). The whole model then gives 76, 111 and 163 N at 1.6, 2.0 and 2.5 m/s; measured were 63, 103 and 185 (the coefficient comes from the same data, so this checks only that the rest adds little). Fins give 120 N at rest; men reached [158 N](https://www.researchgate.net/publication/10677199) at most. He swims 1.25 m/s with them.
**Faster than 2.5 m/s nothing was measured on people**: there it is the planing law of a board on a rounder, rougher body. It gives 0.5 of his weight at 4 m/s, a hump near 5 m/s where he is driven under when towed on flat water, and 0.37 to 0.45 from 6 to 10 m/s, planing. So he needs a steeper wave than any board does; true in kind, the numbers are a guess.

*For a small child.* The smallest rider has help that nobody else has, and it is not physics. The thumb leans her board, and the course follows from the rail; she comes upright by herself near the back of the wave and before straight in, and without a thumb she leans to keep a course along the wave. The torque that leans and rights the board (400 N m per rad) is more than her weight could give, and a twist about the board's own axis helps her below 5 m/s and in foam. She comes up like a cork (up to 1500 N) and holds on four times as firmly. The rail turns her: with a full thumb she leans 20 to 28 degrees on it and the water pushes her round with about half a g, along the wave and back. In a cutback she may go past straight in for about a second, then she comes round again, as a bodyboarder does when the speed fades and the wave catches up ([Bodyboard Holidays](https://bodyboard-holidays.com/blog/learn-how-to-do-a-cutback-on-your-bodyboard-with-bodyboard-holidays-head-coach-rob-barber/)). While the board planes outside the foam no help twists it. Angles and times are [A]; the source names none. These forces are not in the energy account, and her rides are longer than real ones. The water is everybody's. Numbers: `CHILD` in `src/ride/prone.js`. When she runs straight out on to the flat at speed she arches her back and holds the nose up, or it digs in and stops her; along the wave she does not, for there it would only brake her. Arching the back is taught to bodyboarders for speed ([Bodyboard Holidays](https://bodyboard-holidays.com/blog/how-do-i-bottom-turn-on-a-bodyboard/)); how far, and when, is [A].

*Falling.* Off the bodyboard he is a swimmer like the others. A body surfer has no board to lose: rolled over or driven under he shows as `fallen`, then `swim`, tumbles, and goes on by himself when he has been level with his head up for a moment after the first second. `pose().rider.com` is then the whole of him, `rider.glide` 0 swimming to 1 planing, `rider.lead` the arm that is ahead (+1 right). `info.bank` and `rider.lean` are the roll of his own body (patch 32; before, they read half a turn all the time, as his centre of mass lies below the middle of the hull and the angle was that of a rider over a board).

*When his ride is over.* He stays in mode `prone` when the wave has gone, and swims on, so the mode does not end a ride. Without any input on starts of the game at one break, runs of 21 to 25 s were 1 to 3 s of planing, up to about 10 s of being carried along under and in the foam, and then swimming at 1 to 2 m/s. A game that counts the ride should stop when `rider.glide` is 0 and his speed over the ground has been below 2.5 m/s, about the fastest a body was measured to be towed here, for 2 s [A].

*Limits.* For white water see below. Held in one lean on a steady hill the bodyboard turns 15 to 75 degrees, more the harder she leans, and above about 9 m/s slides back toward the fall line. The rider's feet in the pose have no meaning while he lies.

*White water.* Foam that overtakes a lying rider pushes on the sunk end of the board (flat plate, 1.15) and on the end of the body as deep as the water stands over the deck: 0.11 x 0.19 body heights, coefficient 1 [A]. What a body takes from a lip or a steep front goes by volume and area, and the strength of the hands by mass^(2/3). Tested on `bore()` of `synthetic.js`, a step of water that obeys the jump laws of shallow water. From rest, 10 s, foam 0.5 m high over 0.3 m of water (3.8 m/s, water behind the front 2.4 m/s): bodyboard 28 m at 2.9 m/s, body surfer 34 m at 3.7 m/s, neither falls. Foam 0.3 m high over 6 m of water: 10 and 16 m; it runs away under them, since water that deep hardly moves with it (by mass: C (1 - h1 / h2)). The four breaks have 4 to 15 m of water under their foam at every swell size, as the sea bed does not shrink with the swell: small foam there passes under a rider at rest, and foam above 0.8 m mostly throws them.

### A pool lounger

`gear: 'lounger'`: air tubes, 1.9 x 0.9 m as asked for; 18 cm thick, 1.6 kg, rider 70 kg and 1.7 m, all [A] and all can be replaced in `gear: { set: 'lounger', rider: { mass, height } }`. It floats 7 cm deep, 11 cm high. Drag while it floats is 32 v² (a blunt barge, coefficient 1.3 [A]); its round sides do not hold in the water, so leaning hardly turns it; the air drag area is 0.4 m² [A]. He lies and paddles with his hands (12 N, gone at 0.6 m/s [A]): 0.34 m/s. A wind of 5, 10 and 15 m/s from the side drifts it at 0.3, 0.7 and 1.0 m/s across, no measured drift was looked for. On a hill of slope 0.3 it slides at 2.0 to 2.6 m/s. Small foam nudges it, foam above about 1 m mostly throws it. The tubes are stiff here: a real one bends over the waves.

### Changing stance

`ride.deed` is the one word that fits now, or null while he is busy or can do nothing; `ride.bails` is false only for the body surfer, who has no board to leave; `ride.flagged` is true while the wing trails.

| Word | When | What happens | Time |
|---|---|---|---|
| `letGo` | on the rope | he opens his hands | at once |
| `stand` | prone or kneeling | up onto his feet | 0.55 s from prone, 1.25 s from the knees |
| `lie` | surfboard, or foil board not in flight, below 8 m/s | hands down, then his belly: his weight goes down and to where he lies | 1.05 s |
| `sit` | surfboard, he stands, under 3.5 m/s through the water (again no more over 4.2), and once he is behind the crest under 7 (8); never in white water | down onto his seat, a leg to each side: "Sitting on the board" below. From his belly, once the wave has left him, the game says "Sit up" | 0.8 s, and 0.9 s from the belly |
| `flag` | wing flying | from the handles to the handle at the front edge | 0.8 s |
| `grab` | wing flagged | back again; the pull then builds as fast as he can lean against it | 0.8 s |
| `climb` | swimming, at the rail of an upright board | onto the board, kneeling with a wing, else prone | 2.1 s |
| `bail` | any time but swimming or climbing on | he pushes the board away ahead and to the side for 0.25 s with 220 N and jumps with half his weight; then he swims. `info.reason` is `bail`. With `ride.handsOver = true` (the game sets it) the ride does not jump: it lets him go in the same step, and the game's body does the one push (docs/BAIL.md) | 0.25 s, or one step |

The times, the 8 m/s, the push and the jump are assumed [A]. None of the words is safe by itself: lying down at 6 to 7 m/s on a steep face throws him off a short board, as the weight goes down while the face still turns the board. What he gives the board in a jump he takes himself; the test checks that no momentum comes from nowhere.

*Sitting on the board (SITS).* He bends his legs, a hand on the rail, and lets himself down. From then on he is a weight of 80 kg with its middle 0.24 m over the deck (Winter's segment masses), held by the same soft grip as when he lies, of limited strength; seat, thighs and trunk float as they go under (70 l), and so do the two shanks, which also brake (a cylinder across the flow, Hoerner). How deep he sits comes out of that: the deck of the gun and the longboard lies 0.1 m under water, that of the short board 0.2 m. What keeps him up: his weight, which he puts at most 0.25 m to the side, where his hands hold the rails, and 0.16 m along the board; his hips, which take up 0.7 of the board's tilt; his trunk, which he turns against the board with at most 250 N m on his feet and 150 on his seat; his feet against the water, at most 30 N m; and thighs and shanks, which make the light board slower to roll [A for all of these]. What swing his trunk takes from the board it gives back within 0.6 s, and it holds 30 N m s at most: without that account he sat twice as often after a hard kick-out, on a momentum that came from nowhere. Nothing pulls him upright from outside. Until his feet have left the deck a second press stands him up again.
Measured on the hull of HULL51: 45 of 45 times he sat for a minute 60 m outside Steamer Lane, Rincon and Sunset, on a short board, a longboard and a gun, lifted by up to 5.4 m and rolling 19 degrees at most. 25 m inside, where it breaks, the water took him in 19 of 20 minutes at Rincon and Sunset. Asked for as he ran out on the shoulder he sat and stayed in 29 of 34 rides, at Steamer in 24 of 24 on a short board and a gun.
*Right after a kick-out.* Ridden with the player's own law and "Edge as the hill allows", 96 kick-outs each at Steamer, Rincon and Sunset, of those in which he could sit down so many sat, and so many still sat 7 s later. Bite, half a thumb: 39, 26, 19; a full one: 34, 23, 17. Curve: 28, 24, 22 and 44, 35, 31. It was worse as long as the end of the ride put another law under him, which tipped him in some 0.7 s later (worker 9 mended that). Seen from the shore his board goes 45 to 60 degrees across, but the water behind the crest goes with it: across the water it is 3 to 9 degrees. That is why he may go down so early behind the crest: with 3.5 m/s and 1.2 s it was 9 of 61. *Tried and left out:* holding the board on its trailing rail while he goes down. Against the slide over the ground 24 and 22 stayed under Bite, 23 and 31 under Curve; but no water does that to a board, and against the slide through the water it was hardly more than nothing. Waiting with the press until the board is back on the water, his weight farther back, his body leaning against the slide: none adds. Who never presses rides as before, to the last bit.
In the game a ride over the back ends as before; for as long as he still stands there "Sit down" is over Next wave, and it changes nothing in the result. Pressed too fast for it, he sits down when the board has slowed. On the shoulder the ride ends 2.5 s after he has stopped, and well.

*Flagged wing.* It trails 1 m behind the handle, turns into the wind he feels at the rate wind speed / length, and has no lift: 17, 30 and 48 N in a cross wind of 6, 10 and 14 m/s (5 m^2). The slack canopy adds a drag coefficient of 0.04 to the 0.05 of the polar [A]; no measured value was found. Riding a swell on the foil with the wing flagged lasts as long as with the wing held or without one. Pumping while flagged does not keep him up on `easy`, `freeride` and `fast`: these foils are not made for it.

*Back on the board.* He turns it over by its rail (up to 90 N m, less for a light rider [A]), swims to the rail beside the place where he will lie, and slides on from there; over the tail the board would rear up. On flat water, 5 m/s when he jumped: 1 to 14 s until he climbs, by where the board drifted. The small tow board sinks so far under him that he may slip off once before he lies still.

## Cost and tests

Plain Node, one core of a cloud machine, one frame of 1/60 s on a game wave: about 0.25 ms for a surfboard and 0.45 ms for a foil or wing (median), 0.6 to 0.9 ms at 95 %; the smooth patch costs about 0.1 ms and 0.2 ms of it. Without help the patch is not computed. On the newer sea it is about 0.55 ms and 1.2 ms (1.2 and 2.3 at 95 %): asking that sea for its surface takes longer, the ride itself does not.

`node --test tests/ride/*.test.mjs`, about 30 s. The laws are tested on made waters: mirror, moving frame, frame rate, step size, energy, weight, slope, turning, starts. On game waves only sanity is asserted: finite numbers, no living under the surface, and that reflexes outlast none.

## Paddling in is the same with every setting of help

The user, release 38: "can we make paddling in the same in all modes? I think I like how it is in learn". The waves he paddles into are tried with Learn's help, he has that help from the first stroke to the moment to stand up, and his own setting comes over the .55 s in which he gets up (`SAME` in src/play/game.js, `help()` in src/input/controls.js). He stands up by himself (`nudge`), and no button offers it (`rises`). Steamer Lane, longboard, no thumb, the same 8 waves, seconds on his feet: Learn 20 10 21 12 11 9 14 25, Helped 17 9 23 13 13 9 14 21, Raw 10 8 10 10 9 8 7 7, Expert 9 8 10 10 9 9 7 7. In release 38 he flipped before he stood on 8 of 8 waves at Helped, Raw and Expert unless the button was pressed. Test: tests/play/rises.test.mjs.

### Turning a surfboard while he lies

The thumb says how far off his way he wants to point, 3 degrees at the full thumb, and his way is where the board points, half a second late (`veers()` and `VEER` in `src/ride/prone.js`; the ride hears the thumb as `line`). So he goes on round as long as it is held, slowly, and to either side. Slow, the outer arm reaches .35 m wider; quick, when his hands find no hold, he brings his weight 3 cm over the rail. Getting up he lets go of it just as fast as the lean of the thumb comes in (`risen()`). Without a thumb nothing is changed.

Before, his way stood still from the moment he took up the thumb. Then a held thumb first of all held him against the wave, which turns him by itself: at Rincon the thumb the other way did nothing, and that is a force against the player's thumb.

Expert, Bite, the same paddled starts with the thumb held from the first stroke. Nose along the wave as he stands, degrees, and in brackets s he then stands of 4, the thumb still held:

| | no thumb | half | full | half away | full away |
|---|---|---|---|---|---|
| Steamer, before | 19 (4.0) | 18 (3.9) | 18 (3.1) | 20 (2.1) | 20 (1.5) |
| Steamer | 19 (4.0) | 23 (4.0) | 26 (3.2) | 18 (2.3) | 15 (2.0) |
| Sunset, before | 16 (4.0) | 15 (4.0) | 15 (3.4) | 17 (3.5) | 17 (3.2) |
| Sunset | 16 (4.0) | 23 (3.7) | 27 (2.2) | 15 (3.4) | 10 (3.2) |

At Rincon he lies for so short a time that it is 1 degree at most. He catches every wave with every thumb (24, 9 and 9 starts). With the full thumb kept on he stands shorter at Sunset. He starts just as upright, but he already points 10 to 20 degrees further round, and 1 to 2 m/s slower. Seven of nine then end as before, turned right round, only sooner. Two tip over .6 s after standing, at under 3 m/s, leaning more than so slow a board can hold: that is a fault of the turn on a slow board, not of this one, and is open.

Tried and out. *A foot hung in the water*: at 6 m/s it cost 2 m/s and turned him 1 degree. *The thumb as how fast he turns*: held from the first stroke he lay across the wave and missed all 9 at Steamer and at Sunset. *More lean, or sharper*: he rocks himself over at 6 m/s and more.
