// Minimal Chrome DevTools driver on Node's built-in WebSocket. No packages to install.
// Uses $CHROME, or a browser already on this machine.
import { spawn } from 'child_process'; import { existsSync, readdirSync, mkdtempSync, rmSync } from 'fs';
import { homedir, tmpdir } from 'os'; import { join } from 'path'; import { fileURLToPath } from 'url';
const root = fileURLToPath(new URL('../..', import.meta.url));
export function findChrome() {
  const c = [process.env.CHROME, '/opt/pw-browsers/chromium'];
  for (const d of [join(homedir(), 'Library/Caches/ms-playwright'), join(homedir(), '.cache/ms-playwright')]) if (existsSync(d)) for (const v of readdirSync(d).sort().reverse()) if (/^chromium/.test(v)) for (const s of readdirSync(join(d, v))) c.push(join(d, v, s, 'chrome-headless-shell'), join(d, v, s, 'Chromium.app/Contents/MacOS/Chromium'), join(d, v, s, 'Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'), join(d, v, s, 'chrome'));
  c.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium');
  const f = c.find(p => p && existsSync(p)); if (!f) throw new Error('No Chrome found. Set CHROME=/path/to/chrome.'); return f;
}
// A test that is stopped, or falls over, takes its browser and its server with it: left alone they go on drawing for hours.
const ours = new Set(); process.on('exit', () => { for (const p of ours) p.kill('SIGKILL'); }); for (const [how, code] of [['SIGTERM', 143], ['SIGINT', 130], ['SIGHUP', 129]]) process.on(how, () => process.exit(code));
export async function serve(port, tries = 5) { // without a port: any that is free, for another test may hold the one drawn by lot
  if (!port) for (let i = 1; ; i++) try { return await serve(8900 + Math.floor(Math.random() * 9000)); } catch (e) { if (i >= tries) throw e; }
  const p = spawn(process.execPath, [join(root, 'tools/serve.mjs'), port], { stdio: ['ignore', 'pipe', 'inherit'] }); ours.add(p);
  await new Promise((ok, no) => { p.stdout.once('data', ok); p.once('exit', () => no(new Error('server exited'))); }); return { url: `http://127.0.0.1:${port}/`, stop: () => p.kill() };
}
// PATIENCE=5: wait five times as long for a page, on a machine that is busy with other work. No check is looser for it.
export async function launch({ width = 1280, height = 720, dpr = 1, software = process.env.SOFTWARE === '1' || (process.platform === 'linux' && process.env.SOFTWARE !== '0'), args = [], mobile = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'wave-chrome-'));
  const p = spawn(findChrome(), ['--headless=new', '--no-sandbox', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--hide-scrollbars', '--mute-audio', ...(software ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : []), ...args, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] }); ours.add(p);
  const ws = await new Promise((ok, no) => { let s = ''; p.stderr.on('data', d => { s += d; const m = /DevTools listening on (ws:\S+)/.exec(s); if (m) ok(m[1]); }); p.once('exit', () => no(new Error('chrome exited\n' + s))); });
  const list = async () => (await fetch(`http://127.0.0.1:${new URL(ws).port}/json`)).json(), first = (await list()).find(t => t.type === 'page'), attach = async target => { const sock = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok, no) => { sock.onopen = ok; sock.onerror = no; });
  let id = 0; const wait = new Map(), errors = [], on = {};
  sock.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w.no(new Error(m.error.message)) : w.ok(m.result); return; }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text + ' ' + (m.params.entry.url || '')); on[m.method]?.(m.params); };
  const send = (method, params = {}) => new Promise((ok, no) => { const n = ++id; wait.set(n, { ok, no }); sock.send(JSON.stringify({ id: n, method, params })); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  const size = (w, h, d = dpr, m = mobile) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: d, mobile: m }); await size(width, height);
  const evaluate = async (f, ...a) => { const src = typeof f === 'string' ? f : `(${f})(${a.map(v => JSON.stringify(v)).join(',')})`; const r = await send('Runtime.evaluate', { expression: src, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const until = async (expr, ms = 120000) => { ms *= +process.env.PATIENCE || 1; if (/play\.game\.(state|begun)/.test(expr)) expr = `!document.body.classList.contains('rehearsing') && (${expr})`; /* the game plays a ride by itself behind the loading screen, src/play/rehearse.js: what is waited for is the player's own */ const t = Date.now(); while (Date.now() - t < ms) { if (await evaluate(expr).catch(() => false)) return; if (errors.length) throw new Error('page error: ' + errors.join('\n')); await new Promise(r => setTimeout(r, 100)); } throw new Error('timed out waiting for ' + expr); };
  const shot = async (file, type = /jpe?g$/.test(file) ? 'jpeg' : 'png') => { const r = await send('Page.captureScreenshot', { format: type, ...(type === 'jpeg' ? { quality: 90 } : {}) }); const { writeFileSync } = await import('fs'); writeFileSync(file, Buffer.from(r.data, 'base64')); };
  return { sock, send, size, evaluate, until, shot, errors, on, goto: url => send('Page.navigate', { url }) }; }, page = await attach(first), { sock, send } = page;
  // tab: a second page of the same browser, with the same calls
  return { ...page, tab: async () => { const { targetId } = await send('Target.createTarget', { url: 'about:blank', newWindow: true }); return attach((await list()).find(t => t.id === targetId)); }, close: async () => { await Promise.race([send('Browser.close').catch(() => {}), new Promise(r => setTimeout(r, 3000))]); /* it may go without an answer */ sock.close(); await new Promise(r => { p.exitCode !== null ? r() : p.once('exit', r); setTimeout(() => { p.kill('SIGKILL'); r(); }, 4000); }); try { rmSync(dir, { recursive: true, force: true }); } catch {} } };
}
