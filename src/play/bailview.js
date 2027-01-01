import { takeBalance } from '../ride/balanceloss.js';

// Key by the actual departing body so a seek, retry or another scope
// cannot inherit an unrelated solve. Never write this to a ride log.
const losses = new WeakMap();
export function keepBalance(b, r, span) {
  const loss = takeBalance(r,span);
  if (loss) losses.set(b,loss);
}
export function balanceAt(b, t) {
  if (!b || !Number.isFinite(t) || t < b.from - 1e-9 || t > b.end + 1e-9 || t-b.from > 0.8) return;
  const loss = losses.get(b);
  return loss && !b.swims(t) ? loss : undefined;
}
const views = new WeakMap();
export function observeFall(scope, body) {
  views.set(scope, { body });
}
export function forgetFall(scope) {
  views.get(scope)?.draw?.(null);
  views.delete(scope);
}
export function clearFall(scope) {
  if (scope) views.get(scope)?.draw?.(null);
}
export function liveFall(scope, t) {
  const view = views.get(scope);
  if (view?.draw) {
    const b = view.body();
    view.draw(b?.marks(t) ?? null, balanceAt(b,t));
  }
}
export function fallView(scope) {
  return views.get(scope);
}
