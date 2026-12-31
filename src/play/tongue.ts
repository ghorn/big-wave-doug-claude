// When somebody on the title speaks, and which line it is. He says far less than what happens to him would allow, never the same twice within AGAIN lines, and goes on with what he has begun: a thread is a few lines that only make sense in their order, days apart if need be. Words only, no screen: tests/tongue.test.mjs.
export const AGAIN = 40; // lines of one man before one of them may come back: about twenty minutes; with 20 Thomas had three of them twice in ten
// What the tongue remembers of everybody
export interface Told { said?: Record<string, string[]>; thread?: Record<string, Record<number, number>> }
export const GOES_ON = 0.6; // so often he goes on with his thread where he could: with 0.4 hardly anybody came to its third line, the one that explains it
// kept: what stays from visit to visit, { said: { who: [...] }, thread: { who: { n: how far } } }; save(): it has changed.
export function createTongue(kept: Told, save = () => {}, random = Math.random) {
  let quiet = 0; const said = (who: string) => { const all = kept.said && typeof kept.said === 'object' && !Array.isArray(kept.said) ? kept.said : kept.said = {}; return Array.isArray(all[who]) ? all[who] : all[who] = []; };
  const speaks = (who: string, text: string) => { const l = said(who); l.push(text); if (l.length > AGAIN - 1) l.splice(0, l.length - AGAIN + 1); quiet = random() < 0.4 ? 2 : 1; save(); return text; }, fresh = (who: string, list?: string[] | null) => { const l = said(who), left = (list || []).filter(x => !l.includes(x)); return left.length ? left[Math.min(left.length - 1, Math.floor(random() * left.length))] : null; };
  // The next line of a thread that is open: one that he has begun before a new one. A first line with '<' is no line: it is what he, or the table he speaks from, must have said lately for the thread to begin. When all are told they begin again.
  const next = (who: string, threads?: string[][] | null) => { if (!threads?.length) return null; const T = kept.thread ||= {}, at = T[who] ||= {}, from = (i: number) => threads[i][0][0] === '<' ? 1 : 0, open = (i: number) => at[i] === undefined ? !from(i) || said(who).includes(threads[i][0].slice(1)) : at[i] < threads[i].length; const go = threads.map((_, i) => i).filter(open); if (!go.length) { if (threads.every((t, i) => at[i] >= t.length || from(i))) T[who] = {}; return null; } const i = go.find(i => at[i] !== undefined && random() < 0.7) ?? go[Math.floor(random() * go.length)], n = at[i] ?? from(i), text = threads[i][n]; if (said(who).includes(text)) return null; at[i] = n + 1; return text; };
  return {
    // Something happens to him: a line, or null, and after each line at least one thing goes by in silence. sure: this one he does not let pass (his 5th swim). threads: he may go on with one of them instead.
    remark(who: string, list: string[], { sure = false, threads = null }: { sure?: boolean; threads?: string[][] | null | false } = {}) { if (!sure && quiet > 0) { quiet--; return null; } const text = threads && random() < GOES_ON && next(who, threads) || fresh(who, list); return text ? speaks(who, text) : null; },
    // Somebody else speaks to him: nobody talks at once, so he holds his tongue at the next thing.
    other(who: string, list: string[]) { const text = fresh(who, list) || list[0], l = said(who); l.push(text); const most = Math.max(1, list.length - 1); if (l.length > most) l.splice(0, l.length - most); quiet = Math.max(quiet, 1); save(); return text; },
    get quiet() { return quiet; }
  };
}
