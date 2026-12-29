// Mischief on the title page, the part that is always there: it waits for a finger on the water or on the small round button and then fetches mischief.js, which does the rest. Until then it costs one listener and one button.
//   const prank = createPrank({ ... });  prank.start(): the title stands.  Each frame of the title: const L = prank.take(o, dt): null, or the ride as it goes on under the player's hand.  prank.stop(): the page is left, or a ride begins
export function createPrank(parts) {
  const { stage, title } = parts, body = document.body, wait = []; let M = null, coming = null, B = null;
  const here = () => body.dataset.state === 'home' && body.dataset.page === 'title' && !body.classList.contains('options') && !body.classList.contains('panel-open') && !body.classList.contains('rehearsing');
  const load = () => coming ||= import('./mischief.js').then(m => { M = m.createMischief({ ...parts, here, button: B }); return M; }, e => { coming = null; wait.length = 0; console.warn('no mischief', e); });
  const touch = (k, e) => { if (M && !wait.length) return M[k](e); if (k === 'move' && wait.at(-1)?.[0] === 'move' && wait.length > 40) return; wait.push([k, { pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY, timeStamp: e.timeStamp, pointerType: e.pointerType, buttons: e.buttons }]); };
  let down = 0; stage.addEventListener('pointerdown', e => { if (!B || !here() || e.button) return; down++; touch('down', e); load(); });
  addEventListener('pointermove', e => { if (B && (down || M) && here()) touch('move', e); }, { passive: true }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (!down) return; if (e.isPrimary || down > 0) down = Math.max(0, down - 1); touch(k === 'pointerup' ? 'up' : 'cancel', e); });
  title.busy = () => !!M?.busy; // so that a poke in Watch does not bring the menu back
  return {
    start() { if (B) return; const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('./mischief.css', import.meta.url).href }); B = Object.assign(document.createElement('button'), { type: 'button', id: 'prank' }); B.setAttribute('aria-expanded', 'false');
      B.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8.600 5 3.600l5 2.900M17 8.600l2-5-5 2.900M12 6.300a7.100 7.100 0 1 0 0 14.200 7.100 7.100 0 0 0 0-14.200zM8.600 11.300l2 1M15.400 11.300l-2 1M8.500 15.300c1.900 2.200 5.100 2.200 7 0"/></svg><span>Mischief</span>'; B.onclick = () => load().then(m => m?.tray()); document.head.append(css); title.box.querySelector('.dock').append(B); /* the last of the round ones */ addEventListener('resize', () => M && requestAnimationFrame(M.layout)); },
    take(o, dt) { if (!M) return null; try { const L = M.take(o, dt); for (const [k, e] of wait.splice(0)) M[k](e); /* what the finger did while the file was on its way */ return L; } catch (e) { console.warn('mischief', e); try { M.stop(); } catch { /* then without */ } return null; } } /* whatever goes wrong here, the title goes on */, stop() { wait.length = 0; M?.stop(); }, load
  };
}
