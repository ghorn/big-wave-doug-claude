# The iPhone on a Mac: what to measure first

The game's own test (Settings, Speed tests, Run everything) can only say how long a picture takes. It cannot see what the phone spends on it: the chip slows down when there is little to do, so low and medium cost the same ms, and a saving looks smaller than it is. For heat and battery the question is how much work there is, and that only a Mac on a cable shows.

## What the player does once
1. iPhone: Settings, Apps, Safari, Advanced, Web Inspector on. Unlock it, plug it in, tap Trust.
2. Mac: Safari, Settings, Advanced, "Show features for web developers". The game, opened from the Home Screen, then stands in Safari's Develop menu under the phone's name.
3. Mac: install Xcode from the App Store (large, so the evening before). Open it once and let it finish. If it asks for Developer Mode on the phone: Settings, Privacy & Security, Developer Mode, and a restart.

Steps 1 and 2 are as WebKit's own pages say. Not confirmed: whether Instruments may record Safari's graphics process on a phone without a build of ours, and whether it asks for an Apple account. That is the first thing to try. If it may not, points 1 and 5 fall away; the others need Safari alone.

## What is measured, in this order
1. **Work of the graphics chip in a picture, at a fixed clock.** Instruments, Metal System Trace, 10 s each at Steamer, Sunset and Mavericks, on low, medium and high: ms for corners, ms for pixels, share of the time the chip rests, its clock. This tells whether low saves him anything, and whether corners or pixels are the dear part.
2. **Long pictures.** Safari, Timelines, 60 s from the start of a ride through a fall to the next one, at Pipeline, Waimea and Jaws. Every picture over 20 ms: is it script, or waiting for the graphics? None is allowed.
3. **The first touch.** The same, on the title and on the sailing boats: how long the browser takes to open its sound. If it is more than one picture, it has to be opened differently.
4. **Memory left behind.** Safari, Timelines, JavaScript allocations over three rides, for the short stops when it is cleared away.
5. **Heat.** Instruments, Power Profiler or Thermal State, 10 minutes of riding at 60 and at 30 pictures a second, and 5 minutes of the title page. This settles whether the title may draw 30.
6. **One part after the other left out**, with 1 running: the water's colour, its corners, his figure (today's and the new one, `?doug=new`: work a picture, and how many pixels are worked out twice, because his shader throws pixels away), the painted hulls of the sailing boats (`src/craft/paint.ts` does more work a pixel), the skin with more corners.

## What the agent on the Mac needs
This repository, Xcode with its command line tools (`xcrun xctrace list devices`, `xcrun xctrace record --template 'Metal System Trace'`), and somebody who holds the phone awake and taps Start. Timelines can be exported from Safari as a file. For ms: always the same preset, screen at half brightness, not charging hot from before, Low Power Mode off.
