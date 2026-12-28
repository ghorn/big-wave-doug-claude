// Starts a page that an installed older version does not know: <script type="module" src="src/whole.js" data-start="./game.js">, a path seen from here. Opened by its address, such a page would get its own file from the network and the rest from
// the old copy: old code, new data. So the old copy is put out of charge, every file is asked for afresh past the browser's own cache, and the page opens again; once it runs it installs the new version as on a first visit.
const page = new URL(location.pathname, location.href).href, sw = navigator.serviceWorker, start = document.querySelector('script[data-start]').dataset.start, KEY = 'wave-lab:afresh', note = v => { try { return v === undefined ? sessionStorage.getItem(KEY) : v ? sessionStorage.setItem(KEY, v) : sessionStorage.removeItem(KEY); } catch { /* private browsing */ } };
const knows = async () => { for (const n of await caches.keys()) if (n.startsWith('wave-lab-') && !await (await caches.open(n)).match(page)) return false; return true; };
let again = false; const bar = (await import('./loading.js').catch(() => null))?.start;
try {
  if (sw?.controller && !await knows()) { note('1'); await (await sw.getRegistration()).unregister(); again = true; } // the old files stay for other pages still open with them; the new version clears them away
  else if (note() && !sw?.controller) { note(''); const list = JSON.parse(/FILES = (\[[^\]]*\])/.exec(await (await fetch('sw.js', { cache: 'no-store' })).text())[1]); let n = 0; const say = () => bar?.at('code', n / list.length, `Fetching the new version, ${n} of ${list.length} files`); if (bar) bar.coded = true; say(); await Promise.all(list.map(f => fetch(f, { cache: 'reload' }).then(r => r.arrayBuffer()).then(() => { n++; say(); }))); again = true; }
} catch (e) { console.info('could not ask for the files afresh', e); }
if (again) location.reload(); else try { await import(start); } catch (e) { // a file that did not come, or a browser too old
  console.error(e); if (bar && !(e instanceof SyntaxError)) bar.lost(); else { const at = id => document.getElementById(id), f = at('fail'); if (!f) throw e; f.hidden = false; at('failText').textContent = 'The game could not be loaded. Check the connection and try again.'; at('reload').onclick = () => location.reload(); }
}
