// Today at this place with this craft: a word during the ride at the moment he passes his longest, and one sentence after it that compares. Only seconds, told as whole ones, so that the word, the card and its stars (score.js, ring.js) never disagree.
// It only reads the ride. Kept on this device, gone the next day; the numbers of the whole day are in day.js, the bests of all days in score.js.
//   const here = createHere({ storage });   here.begin('surf/steamer', { whole, ever: seconds of the best of all days });   here.frame(seconds, free) => a line, once for today and once for all days, or ''   here.end(seconds, far) => a sentence or ''. far: for a small child, how far she came, in words: she is told only what is glad, a new longest or how far she rode, never what is short of another ride
//   whole: false for a ride taken up again from the middle: nothing is said and nothing kept. free: false while another line stands there: this one waits for LATE seconds and is then left out
const TODAY = 'His longest here today', EVER = 'His longest ride here'; // told in the words for the rider, words.js
const KEEP = 'ride-here-1', WORTH = 5, LATE = 4, date = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, ok = v => Number.isFinite(v) && v > 0 ? v : 0, some = n => `${n} ${n === 1 ? 'second' : 'seconds'}`;
export function createHere({ storage, now = () => new Date() } = {}) {
  const shop = () => { try { return storage ?? globalThis.localStorage; } catch { return null; } };
  const load = () => { try { const o = JSON.parse(shop()?.getItem(KEEP)); if (o?.day === date(now()) && o.at && typeof o.at === 'object') return o; } catch { /* below */ } return { day: date(now()), at: {} }; };
  let key = '', on = false, best = 0, last = 0, ever = 0, line = '', since = null;
  return {
    begin(k, { whole = true, ever: e = 0 } = {}) { const a = load().at[k]; key = k; on = whole; best = Math.round(ok(a?.best)); last = Math.round(ok(a?.last)); ever = Math.round(ok(e)); line = ''; since = null; },
    frame(seconds, free = true) {
      if (!on) return ''; const s = Math.round(seconds); // the best of all days is worth its word also when that of today has had one
      if (ever >= WORTH && s > ever) { if (line !== EVER) { line = EVER; since = seconds; } } else if (!line && best >= WORTH && s > best) { line = TODAY; since = seconds; }
      if (since === null || !line) return ''; if (free) { since = null; return line; } if (seconds - since > LATE) since = null; return '';
    },
    end(seconds, far = null) {
      if (!on || !(seconds >= 1)) return far && seconds >= 1 ? `He rode ${far}.` : ''; on = false; const s = Math.round(seconds), D = load(), had = best; D.at[key] = { best: Math.max(ok(D.at[key]?.best), seconds), last: seconds }; try { shop()?.setItem(KEEP, JSON.stringify(D)); } catch { /* not remembered */ }
      if (far !== null && !(had && s > had)) return far ? `He rode ${far}.` : ''; if (!had) return ''; if (s > had) return `${some(s - had)} longer than any here today.`; if (s === had) return 'As long as the best here today.'; if (s > last) return `${some(s - last)} longer than the last one.`; return s * 2 >= had ? `${some(had - s)} short of the best here today.` : ''; // far shorter: nothing that would rub it in
    }
  };
}
