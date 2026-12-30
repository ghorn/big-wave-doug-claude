# On the rope behind the ski

Up to release 33 he hung on the rope for 1.0 s (Mavericks) to 1.5 s and the thumb did nothing. Now, on a surfboard with a tow start:

- **The way in is longer.** The wave, the place and the moment to let go are chosen as before. When they are chosen the start is moved back along the way of the ski (`runIn` in src/play/spots.js): 4.5 s, on every wave and when the same wave is ridden again (with 2 or 3 s a thumb held out threw him off the rope now and then at Nazare and Jaws). Finding a wave takes no longer than before. The ski starts at 0.6 of its speed, ahead of the wave, and gathers the rest evenly. At the full speed from the start he hung high on the face all the way, and at Nazare 2 to 3 of 14 fell on the rope with no thumb at all; now none of 14, and none of 12 at the other seven breaks.
- **The ring on the ski rides on the water** (`floats` in src/ride/index.js): 1 m above it, as the ski goes over the swell. Before it kept its height, which is right for a second and wrong for five.
- **The thumb is a place beside the ski** (Learn and Helped, src/play/ropeline.js). Full thumb: he aims for 24 degrees off the way of the ski, about 4 m to the side; measured 13 to 17 degrees after 3 s at Mavericks and Nazare, 15 to 23 at the release. No thumb: behind the ski. It gives only how he leans. The board, its edge and the rope do the rest, and the rope pulls only when it is taut.
- **The driver looks back** (`drives` in src/ride/index.js). With a ski that drove straight on, a thumb held along the wave put him 3 to 5 m too far out on the shoulder when he let go, and he ran off the wave: at Steamer Lane 1.9 s after the release instead of 25. Now the driver goes the other way when his man swings out, up to 1.5 m/s, so that his man stays at the place on the wave the start was chosen for. On fast waves (ski from 13 to 17 m/s and more) he does less of it, down to 0.8 m/s: at Nazare a ski that swerved more threw his man off, and at Jaws one that held its line did.
- **He comes off his edge before the usual moment to let go** (`eases`): over the last 2.2 s he asks for less. With a full thumb he still stands 15 to 23 degrees off then. Tapping Let go earlier is his own affair: then he goes as he stands.
- Raw and Expert lean as they always did, and keep the short rope: on the long one, with no thumb, they rode 5 s at Mavericks after the release instead of 12.
- Calm (body C in src/play/bodies.js) keeps the short rope and the dead thumb of release 33: on the long rope he fell with no thumb at all, 6 of 8 at Mavericks and 5 of 8 at Jaws and at Nazare. Why is not found yet.
- On fast waves (ski over 13.5 m/s) only the semi-gun, which is suggested there, gets the long rope. The fish, the shortboard and the tow gun fell on it at Nazare and Jaws, some with no thumb at all; the other boards have not been tried with these numbers.
- An old recording has no `rides` in its start: it has the old rope and a dead thumb, and plays as it was.

The eye (`towed` in src/play/camera.js) looks mostly along the way of the ski, so that his way out to the side is to be seen, and it rises where the driver would stand before him. The rope is drawn straight when it is taut and hangs by what is left over.

Test: tests/ropeside.test.mjs.
