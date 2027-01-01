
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
  if (view?.draw) view.draw(view.body()?.marks(t) ?? null);
}
export function fallView(scope) {
  return views.get(scope);
}
