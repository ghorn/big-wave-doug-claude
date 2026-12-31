// The splash of src/crowd.js: it is there and covers the landing, is the same every time the same moment is drawn, goes with its switch, leaves the picture's state as it was, and blends at most half a screen at medium.
// node tests/browser/splash.mjs [place ...]     about 3 min on a slow machine
import { launch, serve } from './cdp.mjs';
const AT = { waimea: [['channel', 34], ['channel', 36], ['follow', 35.3]], jaws: [['channel', 36], ['channel', 38], ['follow', 37.3]], pipeline: [['channel', 47], ['channel', 48], ['follow', 47.6]], teahupoo: [['channel', 34], ['channel', 35], ['follow', 34]], mavericks: [['channel', 60], ['channel', 61], ['follow', 60.6]], nazare: [['channel', 57], ['channel', 57.5], ['channel', 59], ['follow', 58.5], ['follow', 60]], steamer: [['channel', 59], ['channel', 61.4], ['follow', 60.6]] };
const s = await serve(), only = process.argv.slice(2); let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', t); };
for (const k of only.length ? only : Object.keys(AT)) {
  const b = await launch({ width: 960, height: 540 }); try {
    await b.goto(`${s.url}index.html?break=${k}&paused=1&hold=1&t=3&bare=1&map=0&quality=medium`); await b.until('window.wave && wave.hold', 300000);
    const R = await b.evaluate(`(async shots => {
      const M = await import('./src/crowd.js'), W = wave, e = W.engine, gl = e.gl, w = gl.canvas.width, h = gl.canvas.height, use = gl.useProgram.bind(gl), off = gl.disable.bind(gl), out = [];
      const P = e.program(M.CROWD_VS, M.CROWD_FS.replace('o=vec4(tone(c)*a,a);', 'o=vec4(uCore>.5?0.:4./255.,uCore>.5?4./255.:0.,0.,0.);'), ['aQ']), real = e.programs.crowd;
      const draw = (cam, t) => { e.render(t, cam); const p = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, p); return p; }, differ = (a, c) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - c[i]) + Math.abs(a[i + 1] - c[i + 1]) > 12) n++; return n / (w * h); };
      for (const [name, t] of shots) { const cam = W.view(e.field, name, t, undefined, { yaw: 0, pitch: 0, zoom: 1 }), a = draw(cam, t), again = draw(cam, t), cuts = e.cuts; e.cuts = new Set([...cuts, 'burst']); const none = draw(cam, t); e.cuts = cuts;
        const state = [gl.getParameter(gl.DEPTH_FUNC) === gl.LEQUAL, gl.getParameter(gl.DEPTH_WRITEMASK), !gl.isEnabled(gl.BLEND), !gl.getError()].every(Boolean);
        let on = false; e.programs.crowd = P; gl.useProgram = p => { on = p === P.p; gl.colorMask(on, on, on, on); use(p); }; gl.disable = x => { if (!on || x !== gl.BLEND) off(x); }; gl.colorMask(true, true, true, true); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        e.render(t, cam); gl.useProgram = use; gl.disable = off; gl.colorMask(true, true, true, true); e.programs.crowd = real; const p = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, p); let rim = 0, core = 0; for (let i = 0; i < p.length; i += 4) { rim += p[i] / 4; core += p[i + 1] / 4; }
        out.push({ name, t, same: differ(a, again), seen: differ(a, none), state, rim: rim / (w * h), core: core / (w * h) }); }
      return out; })(${JSON.stringify(AT[k])})`);
    for (const r of R) { const at = `${k} ${r.name} ${r.t}`; say(r.same === 0, `${at}: the same moment, the same picture`); say(r.seen > 0.01, `${at}: it changes ${(100 * r.seen).toFixed(1)}% of the picture`); say(r.state, `${at}: depth, blending and errors as before`); say(r.rim < 0.5 && r.core > 0.01, `${at}: blended ${r.rim.toFixed(2)}, solid ${r.core.toFixed(2)} screens`); }
    if (b.errors.length) say(false, `${k}: ${b.errors.join(' | ').slice(0, 400)}`);
  } catch (x) { say(false, `${k}: ${x.message} ${b.errors.join(' | ').slice(0, 400)}`); } await b.close();
}
s.stop(); process.exit(bad ? 1 : 0);
