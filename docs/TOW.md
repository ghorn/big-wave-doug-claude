# On the rope behind the ski

Up to release 33 he hung on the rope for 1.0 s (Mavericks) to 1.5 s and the thumb did nothing. Now, on a surfboard with a tow start:

- **The way in is longer.** The wave, the place and the moment to let go are chosen as before. When they are chosen the start is moved back along the way of the ski (`runIn` in src/play/spots.js): 4.5 s on the first wave, 2 s on every later one and when the same wave is ridden again. Finding a wave takes no longer than before. The ski starts at 0.6 of its speed, ahead of the wave, and gathers the rest evenly. At the full speed from the start he hung high on the face all the way, and at Nazare 2 to 3 of 14 fell on the rope with no thumb at all; now none of 14, and none of 12 at the other seven breaks.
- **The ring on the ski rides on the water** (`floats` in src/ride/index.js): 1 m above it, as the ski goes over the swell. Before it kept its height, which is right for a second and wrong for five.
- **The thumb is a place beside the ski** (Learn and Helped, src/play/ropeline.js). Full thumb: the rope stands off 32 degrees from the way of the ski, about 5 m to the side. Half a thumb: about 2.5 m. No thumb: behind the ski. It gives only how he leans. The board, its edge and the rope do the rest, and the rope pulls only when it is taut.
- Raw and Expert lean as they always did on the rope.
- Calm (body C in src/play/bodies.js) keeps the short rope and the dead thumb of release 33: on the long rope he fell with no thumb at all, 6 of 8 at Mavericks and 5 of 8 at Jaws and at Nazare. Why is not found yet.
- An old recording has no `rides` in its start: it has the old rope and a dead thumb, and plays as it was.

The eye (`towed` in src/play/camera.js) looks mostly along the way of the ski, so that his way out to the side is to be seen, and it rises where the driver would stand before him. The rope is drawn straight when it is taut and hangs by what is left over.

Test: tests/ropeside.test.mjs.
