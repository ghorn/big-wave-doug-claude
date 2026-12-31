const KEY = 'ditch-chalk-1', WAIT = 60;
export const sizeOf = face => face.toFixed(1);
export function createChalk(place, storage = null) {
  let all = {}, top = -Infinity, who = '', since = 0, shown = null; try { const o = JSON.parse(storage?.getItem(KEY) || '{}'); for (const k in o) if (Number.isFinite(o[k]?.y) && typeof o[k].who === 'string') all[k] = { y: o[k].y, who: o[k].who.slice(0, 20) }; } catch { all = {}; }
  return { get all() { return all; }, see(g, real, name) { const D = place(); if (!D?.L) { top = -Infinity; return; } const k = sizeOf(D.L.face);
    if (D.L !== shown) { shown = D.L; top = -Infinity; D.chalk(all[k] || null); }
    if (!real) return; if (g.state === 'ride') { if (g.mode === 'stand' && g.pose && g.pose.board.p[1] > top) { top = g.pose.board.p[1]; who = name; } since = 0; return; }
    if (top === -Infinity || g.state === 'over' && ++since < WAIT) return; const y = Math.round(top * 100) / 100; top = -Infinity; if (y <= 0 || all[k] && all[k].y >= y) return; all[k] = { y, who }; D.chalk(all[k]); try { storage?.setItem(KEY, JSON.stringify(all)); } catch { /* not kept then */ } } };
}
