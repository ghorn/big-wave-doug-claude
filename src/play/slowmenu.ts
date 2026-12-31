// What the menus of the ride have in common, that of the views (viewlist.js), of the laws (lawlist.js) and of the speeds (slowmo.js): while one is open he rides on very slowly, READ, or nobody could read it, and a touch beside it closes it.
//   const flow = createFlow()     how fast time runs, never by a jump: flow.go(goal, real) once a picture, real: s of the player since the last one => the pace now, 1: normal; flow.pace; flow.jump(p): at once, for a new ride
//   beside({ open(), mine(target), pad(x, y), close() })     pad: is there a thumb pad? Then the menu stays, for he steers on; and a touch on the bare water closes it and does nothing else. Without pad every touch closes it, and does there what it always does
// Only the clock of the page changes its pace (main.js). The steps of the ride are as long as ever, so the same thumbs give the same ride.
export const READ = 0.1, DOWN = 0.25, UP = 0.5; // s of the player until time has slowed down, and until it is back: slowly enough to find the thumb again
export function createFlow() {
  let from = 1, to = 1, at = 1, pace = 1;
  return {
    get pace() { return pace; }, jump(p: number) { from = to = pace = p; at = 1; },
    // By equal shares, not by equal steps: from 0.1 to 0.2 is as much to the eye as from 0.5 to 1. Turned round half way, it goes on from where it is
    go(goal: number, real: number) { if (goal !== to) { from = pace; to = goal; at = 0; } if (at < 1) { at = Math.min(1, at + Math.max(0, real || 0) / (to < from ? DOWN : UP)); pace = at < 1 ? from * (to / from) ** (at * at * (3 - 2 * at)) : to; } return pace; }
  };
}
export function beside({ open, mine, pad, close }: { open(): boolean; mine(target: Node): boolean; pad?: ((x: number, y: number) => boolean) | undefined; close(): void }) {
  addEventListener('pointerdown', e => {
    const at = e.target as Element; if (!open() || mine(at) || pad?.(e.clientX, e.clientY)) return; close();
    if (pad && !at.closest?.('button, a, input, select, label, [data-no-ride]')) e.stopImmediatePropagation(); // on the rope a touch beside the pads lets go: not this one
  }, true);
}
