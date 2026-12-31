// The player's choices, kept on the device in one record: that of the ride (pick in main.js, which writes it whole). A page beside it, craft.html, reads the ones that are his there too and writes back only those.
//   kept() => the record, {} if there is none or it cannot be read;     keep({ pace: 0.5 })     these and no others
export const KEY = 'wave-lab:play';
export const kept = (): Record<string, unknown> => { try { return JSON.parse(localStorage.getItem(KEY)!) || {}; } catch { return {}; } };
export const keep = (part: Record<string, unknown>) => { try { localStorage.setItem(KEY, JSON.stringify({ ...kept(), ...part })); } catch { /* private browsing */ } };
