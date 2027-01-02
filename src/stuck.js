// The net under the loading screen. tools/pages.mjs copies this file into both pages, so that it is there when no other file answers: a service worker that is asleep, a line that a phone cut while the page was away.
// It looks at the loading screen once a second. Nothing new for 8 s of the page being seen: written down, with what can be learned about the cause. No file of code for 12 s: the page is opened again, once. After 25 s: a button, Start again.
// Start again does what closing and opening the app does; a second time, or where the kept copy does not answer, it also puts that copy out of charge, but only with a line to fetch it anew.
{
  const box = document.getElementById('loading'), sw = navigator.serviceWorker, KEY = 'doug-stalls', AGAIN = 'doug-again', SEEN = 8, CODE = 12, ASK = 25;
  const get = (s, k, or) => { try { return JSON.parse(s().getItem(k)) || or; } catch { return or; } }, set = (s, k, v) => { try { s().setItem(k, JSON.stringify(v)); } catch { /* private browsing, or full */ } }, local = () => localStorage;
  const limit = (p, ms, or) => Promise.race([Promise.resolve(p).catch(e => 'failed: ' + (e && e.message)), new Promise(r => setTimeout(r, ms, or))]);
  const born = Date.now(), tries = () => get(local, AGAIN, []).filter(t => Date.now() - t < 6e5 && t <= Date.now()), before = tries().length; let was = '', quiet = 0, last = performance.now(), away = 0, one = null, button = null, going = false, renewed = false;
  const q = s => box.querySelector(s)?.textContent || '', up = () => box && !box.hidden && !box.classList.contains('ready'), state = () => q('.what') + '|' + q('.foot > b');
  const keep = () => { if (one) { const L = get(local, KEY, []).filter(x => x.id !== one.id); L.push(one); set(local, KEY, L.slice(-20)); } };
  // What can be asked about the kept copy, each with a limit: that one of them never answers is what we want to know.
  const ask = async o => { const t = performance.now(), took = async (p, ms) => { const r = await limit(p, ms, 'no answer'); return r === 'no answer' || /^failed/.test(r) ? r : Math.round(performance.now() - t) + ' ms'; };
    const [reg, store, ping] = await Promise.all([sw ? limit(sw.getRegistration(), 3000, 'no answer') : null, window.caches ? took(caches.keys(), 3000) : 'none', took(fetch('manifest.webmanifest').then(r => r.arrayBuffer()), 4000)]);
    const s = w => w ? w.state : 'none'; o.worker = !sw ? 'not possible' : typeof reg === 'string' ? reg : !reg ? 'none' : `active ${s(reg.active)}, waiting ${s(reg.waiting)}, installing ${s(reg.installing)}`; o.charge = sw ? sw.controller ? 'in charge' : 'not in charge' : ''; o.store = store; o.ping = ping;
    if (window.caches && !/no answer/.test(store)) { const k = await limit(caches.keys(), 2000, []); o.release = Array.isArray(k) ? k.filter(n => /^wave-lab-/.test(n)).join(' ') : ''; } keep(); return o; };
  const ended = how => { if (one && !one.end) { one.secs = Math.round(quiet); one.end = how; keep(); } };
  const again = async (hard, how) => { if (going) return; going = true; ended(how); set(local, AGAIN, [...tries(), Date.now()].slice(-9)); if (button) { button.disabled = true; button.textContent = 'Starting again'; }
    // A new version that waits is taken with it. (Not at the top of every start: a browser may never let it take over that is asked while the page is only just being opened.)
    const reg = sw && await limit(sw.getRegistration(), 2000, null); if (reg?.waiting) { const over = new Promise(r => sw.addEventListener('controllerchange', r, { once: true })); reg.waiting.postMessage('update'); await limit(over, 3000); }
    let fresh = false; if (hard && navigator.onLine && sw) { const r = await limit(sw.getRegistration(), 2000, null); if (r && r.unregister) await limit(r.unregister(), 2000, null); fresh = true; try { sessionStorage.setItem('wave-lab:afresh', '1'); } catch { /* then without */ } } // the files stay until the new copy is there
    const u = new URL(location.href); if (fresh) { u.searchParams.set('again', Date.now()); location.replace(u.href); } else location.reload(); setTimeout(() => { going = false; location.replace(u.href); }, 6000); };
  const offer = () => { const host = box.querySelector('.in'); if (!host) return; if (!button) { button = document.createElement('button'); button.type = 'button'; button.className = 'stuck'; button.textContent = 'Start again'; button.onclick = () => again(before > 0 || /no answer|failed/.test(one?.ping + one?.store + one?.worker), 'started again by hand'); } if (button.parentNode !== host) host.append(button); };
  const tick = () => { const now = performance.now(), dt = Math.min(1.5, (now - last) / 1000); last = now; /* a page that was held up, or away, has not been waiting */ if (document.hidden || going) return; if (!up()) { ended('went on'); one = null; quiet = 0; button?.remove(); return; }
    const s = state(); if (s !== was) { was = s; ended('went on by itself'); one = null; quiet = 0; button?.remove(); return; } quiet += dt; const code = /^Fetching the (game|new version)/.test(q('.what')), first = !document.body.classList.contains('rehearsing');
    if (quiet > SEEN && !one) { one = { id: born + '/' + Math.round(now), at: new Date().toISOString().slice(0, 19), text: q('.what'), part: q('.foot > b'), since: Math.round(now / 1000), online: navigator.onLine, away, tries: before, page: box.dataset.page, name: window.RELEASE }; keep(); ask(one); }
    if (one) one.secs = Math.round(quiet); if (one && quiet > SEEN + 1 && Math.round(quiet) % 5 === 0) keep();
    if (code && first && quiet > CODE && navigator.onLine && !before && !box.classList.contains('bad')) again(false, 'opened again by itself'); else if (quiet > (before && code ? CODE : ASK)) offer(); };
  if (box) setInterval(tick, 1000); document.addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden) { away++; keep(); } }); addEventListener('pagehide', () => ended('page left'));
  // Listen before the game's modules load. Activation and the worker's
  // message describe the same change, so one path owns the reload.
  const net = { again, get quiet() { return quiet; }, get list() { return get(local, KEY, []); } };
  window.stuck = net;
  if (sw) {
    let controlled = !!sw.controller;
    const renew = () => {
      if (renewed || going) return;
      renewed = true;
      ended('new release');
      // A rehearsal can be using temporary settings. Save only a playable game.
      try { if (!up()) net.save?.(); } finally { location.reload(); }
    };
    sw.addEventListener('controllerchange', () => { if (controlled) renew(); controlled = true; });
    sw.addEventListener('message', e => { if (e.data === 'renew?') { e.ports[0]?.postMessage('yes'); renew(); } });
    sw.startMessages?.();
    // Use the existing registration. No startup step awaits this check.
    const flags = new URLSearchParams(location.search);
    if (controlled && !flags.has('hold') && (location.protocol === 'https:' || flags.has('sw'))) {
      net.check = sw.getRegistration().then(r => {
        if (r?.waiting) r.waiting.postMessage('update');
        else if (r && !r.installing) r.update().catch(() => {});
        return r;
      }).catch(() => undefined);
    }
  }
}
