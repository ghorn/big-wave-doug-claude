// The wind beside the speed: an arrow the way it blows as the picture is seen, up is away from the eye, and its knots. One for the ride and for the other craft.
//   const mark = createWindMark($('breeze')); about eight times a second: mark(wind, cam)          the box holds an svg with the arrow pointing up, and a span
interface Eye { eye: ArrayLike<number>; target: ArrayLike<number> }
export const windSeen = (wind: ArrayLike<number>, cam: Eye) => Math.round((Math.atan2(wind[2], wind[0]) - Math.atan2(cam.target[2] - cam.eye[2], cam.target[0] - cam.eye[0])) * 57.3); // degrees, clockwise from straight away from the eye
export function createWindMark(box: Element) {
  const arrow = box.firstElementChild as SVGElement, knots = box.lastElementChild!;
  return (wind: ArrayLike<number>, cam: Eye) => { arrow.style.transform = `rotate(${windSeen(wind, cam)}deg)`; const k = Math.round(Math.hypot(wind[0], wind[2]) * 1.944) + ' kn'; if (knots.textContent !== k) knots.textContent = k; };
}
