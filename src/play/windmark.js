export const windSeen = (wind, cam) => Math.round((Math.atan2(wind[2], wind[0]) - Math.atan2(cam.target[2] - cam.eye[2], cam.target[0] - cam.eye[0])) * 57.3); // degrees, clockwise from straight away from the eye
export function createWindMark(box) {
  const arrow = box.firstElementChild, knots = box.lastElementChild;
  return (wind, cam) => { arrow.style.transform = `rotate(${windSeen(wind, cam)}deg)`; const k = Math.round(Math.hypot(wind[0], wind[2]) * 1.944) + ' kn'; if (knots.textContent !== k) knots.textContent = k; };
}
