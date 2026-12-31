// Atlas layout shared by the baker, the CPU query code and the GPU shaders.
export const COLS = 200;            // surface samples across one section, back tail -> front
export const META = 200;            // extra column: per-row metadata
export const WIDTH = 201;
export const ROW_V = 63, ROW_T = 99, ROWS = 200;  // rows of "face goes vertical" and "lip touches down"
export const T_PRE = 6, T_POST = 14, POST_K = 5;  // section time units, sqrt(L/g)
export const WRAP = 450; // metres from the middle of the reef where the bend of the crests starts to level off, so that swell far away runs straight
export const SETTLE = 60; // metres over which a broken wave slows down to the speed of a surge
export const LM = { crest: 44, tip: 78, cave: 130, toe: 176 };   // landmark columns
export const C0 = 1.0;              // offshore phase speed / sqrt(gL)
const LOG_K = Math.log(1 + POST_K);
export function rowOf(tau: number, td: number) {
  if (tau <= 0) return ROW_V * Math.max(0, 1 + tau / T_PRE);
  if (tau <= td) return ROW_V + (ROW_T - ROW_V) * tau / td;
  const x = Math.min(1, (tau - td) / T_POST);
  return ROW_T + (ROWS - 1 - ROW_T) * Math.log(1 + POST_K * x) / LOG_K;
}
export function tauOf(row: number, td: number) {
  if (row <= ROW_V) return T_PRE * (row / ROW_V - 1);
  if (row <= ROW_T) return td * (row - ROW_V) / (ROW_T - ROW_V);
  return td + T_POST * (Math.exp((row - ROW_T) / (ROWS - 1 - ROW_T) * Math.log(1 + POST_K)) - 1) / POST_K;
}
