// Draws the film behind the first loading screen, tall and wide, and its still pictures: src/play/film/. docs/FILM.md says what is in it and why.
//   node tools/film.mjs [tall|wide] [first last]    frames go to /tmp/film, those that are there already are kept, so several may work at once and a broken run goes on
//   node tools/film.mjs join                        dissolves the end into the beginning and writes the films and the stills
// Needs Playwright with Chromium, and ffmpeg with libx264 and libwebp. The pictures come from the lab page, with its shaders changed on the way: nothing of that is in the game.
import { createRequire } from 'module'; import { createServer } from 'http'; import { execFileSync } from 'child_process'; import fs from 'fs'; import path from 'path'; import os from 'os';
const ROOT = path.resolve(import.meta.dirname, '..'), OUT = process.env.FILM_DIR || path.join(os.tmpdir(), 'film'), DEST = path.join(ROOT, 'src/play/film');
const FPS = 24, LONG = 17, BLEND = 1.5, FIRST = 56.3, FROM = FIRST - BLEND, N = Math.round((LONG + BLEND) * FPS); // seconds. LONG: the period of the swell, so the wave after the next stands where this one stood and the end goes over into the beginning almost by itself. FIRST: half a round later, when the eye is behind the fort, the lip is in the air. BLEND seconds before it are drawn too: into those the end dissolves
// The way of the helicopter: from the sea south of the point, along the beach to the north (a), round to the land behind the fort with the big wave beyond it (b), and back. Eye, and the point it looks at, in metres: x to the land, y up, z to the south. fov: degrees from top to bottom.
const SHOTS = {
  tall: { size: [270, 480], a: { eye: [1130, 130, 1050], target: [893, 0, 250], fov: 34 }, b: { eye: [1500, 150, 560], target: [884, 18, 222], fov: 32 } },
  wide: { size: [480, 270], a: { eye: [1130, 118, 1000], target: [850, 0, -40], fov: 28 }, b: { eye: [1490, 140, 560], target: [842, 7, 98], fov: 23.5 } },
};
const PIVOT = [890, 250]; // it flies round this place
function camera({ a, b }, t) { // t in seconds from the first frame; back where it was after LONG
  const w = 2 * Math.PI * t / LONG, k = 0.5 - 0.5 * Math.cos(w), side = Math.sin(w), mix = (p, q) => p + (q - p) * k, round = e => [Math.hypot(e[0] - PIVOT[0], e[2] - PIVOT[1]), Math.atan2(e[2] - PIVOT[1], e[0] - PIVOT[0])], [r0, h0] = round(a.eye), [r1, h1] = round(b.eye), r = mix(r0, r1) - 14 * side, h = mix(h0, h1); // out a little nearer and lower than back, so it never stands still at a turn
  return { eye: [PIVOT[0] + r * Math.cos(h), mix(a.eye[1], b.eye[1]) - 5 * side, PIVOT[1] + r * Math.sin(h)], target: a.target.map((v, i) => mix(v, b.target[i])), fov: mix(a.fov, b.fov), near: 4 };
}
const LIGHT = { key: 'nazare', sunAz: 62, sunEl: 24, haze: 0.2, dim: [1, 1, 1], horizon: [0.50, 0.57, 0.64], zenith: [0.05, 0.16, 0.38], cloud: 0.15 }; // a clear morning: the sun behind the eye, on the town's side of the fort
const file = (shot, i) => path.join(OUT, `${shot}-${String(i).padStart(3, '0')}.png`);

// What the film changes in the code on its way to the page: nothing of it is in the game. Each place must be found, or the film would silently lose it.
const rep = (s, a, b) => { if (!s.includes(a)) throw new Error('not found: ' + a.slice(0, 80)); return s.replace(a, () => b); };
const LEE = 'float lee_=max(smoothstep(845.,935.,pos.x)*smoothstep(275.,300.,pos.z),smoothstep(560.,760.,pos.x)*smoothstep(385.,425.,pos.z));'; // the water south of the headland, in its shelter: the wave's shape and foam run on there, as nobody ever looks
function patch(url, s) {
  if (/src\/shaders\.js/.test(url)) {
    s = rep(s, ' vD=clamp((w.w-z)/(.8*L),-1.,1.);vPos=pos;vN=N;', ` ${LEE}N=normalize(mix(N,vec3(0,1,0),.6*lee_));body*=1.-lee_;film*=1.-lee_;resid*=1.-lee_;\n vD=clamp((w.w-z)/(.8*L),-1.,1.);vPos=pos;vN=N;`);
    s = rep(s, ' if(vC.x<.012)return;if(thread)', ' if(vC.x<.012||(p.x>540.&&p.z>270.))return;if(thread)'); // no drops off a lip that is not there
    // In the shelter each pixel is told that it is open sea, not some part of a wave. Not at the corners of the mesh: between two of them the number would run through the whole wave, its dark lip too.
    { const i = s.indexOf('export const WATER_FS'), j = s.indexOf('void main(){', i), k = s.indexOf('`', j), pick = 'float lee_=max(smoothstep(845.,935.,vPos.x)*smoothstep(275.,300.,vPos.z),smoothstep(560.,760.,vPos.x)*smoothstep(385.,425.,vPos.z));S_=vS;F_=vF;K_=vK;E_=vE;G_=vG;H_=vH;D_=vD;Q_=vQ;N_=normalize(mix(vN,vec3(0,1,0),.95*lee_));if(lee_>.5){S_=vec4(0.,20.,20.,0.);F_=vec4(0);K_=vec4(2.*uM.z,0.,3.1416,0.);E_=0.;G_=vec3(0,1,0);H_=0.;D_=1.;Q_=vec4(vPos.x,vPos.x,0.,.5);}'; if (i < 0 || j < 0 || k < 0) throw new Error('no water shader');
      s = s.slice(0, i) + s.slice(i, j) + 'vec4 S_,F_,K_;float E_,H_,D_;vec3 N_,G_;vec4 Q_;\nvoid main(){' + pick + s.slice(j + 12, k).replace(/\bv([SFKENGHDQ])\b/g, '$1_') + s.slice(k); }
    s = rep(s, 'foamy=some||', 'foamy=true||some||');
    s = rep(s, 'foam=max(foam,air.w);\n', `foam=max(foam,air.w);
 {float lee=smoothstep(845.,935.,vPos.x)*smoothstep(275.,300.,vPos.z),z=vPos.z;foam*=1.-.97*lee;
  vec2 g=vPos.xz,gx_=dFdx(g),gy_=dFdy(g);vec4 w1=hexAll(uFoam,g*.0117,gx_*.0117,gy_*.0117,FOAM),w2=hexAll(uFoam,g.yx*.041+.3,gx_.yx*.041,gy_.yx*.041,FOAM),w3=hexAll(uFoam,g*.13+.6,gx_*.13,gy_*.13,FOAM);float net=.40*w1.r+.36*w2.r+.24*w3.r,big=w1.b;
  // the long beach: lines of surf that run in, one every 55 m, and are back where they were after a round of 17 s
  float xs=z>-450.?812.+.25*z:700.+.09*(z+450.),wob=9.*sin(z*.0121)+16.*sin(z*.0053+1.)+16.*(big-.47),q=xs-vPos.x+wob,a=(q+6.4706*t)/55.,k=floor(a),p=fract(a),along=.62+.45*sin(z*.0057+k*2.4)+.25*sin(z*.0143+k*4.1)+.5*(big-.47),beach=smoothstep(-170.,-330.,z)*smoothstep(-12.,8.,q)*smoothstep(400.,240.,q);
  float front=smoothstep(0.,.05,p)*smoothstep(.36,.10,p),trail=smoothstep(1.05,.15,p);foam=max(foam,beach*max(front*smoothstep(.10,.45,along)*(.62+.55*net),smoothstep(.44,.70,net+.24*trail*smoothstep(0.,.6,along)-.06)*.55));
  // round the rocks, the stack and along the foot of the cliff: it surges up and drains, and streams away in a net
  float rocks=max(smoothstep(255.,300.,z)*smoothstep(700.,770.,vPos.x),lee)*smoothstep(1500.,1250.,vPos.x),beat=.5+.5*sin(6.2831853*t/8.5+.045*z+.06*vPos.x+3.*big),near=smoothstep(4.6,.8,depth-vPos.y+3.*(net-.47)-1.3*beat),wide=smoothstep(8.,3.5,depth-vPos.y+4.*(big-.47));
  foam=max(foam,rocks*max(near*smoothstep(.34,.60,net+.30*near),wide*.60*smoothstep(.47,.66,net+.05*beat)));}
`);
    s = rep(s, 'export const WATER_FS = `#version 300 es\n', 'export const WATER_FS = `#version 300 es\n#define FILM\n'); s = rep(s, '#define BENT\n#define fine', '#define fine'); // both scales in full hexagons: from the air the eye finds rows
  }
  if (/src\/curtain\.js/.test(url)) s = rep(s, 'bool in2=back||vS.x>TIP+.5;', 'bool in2=lee_<=.5&&(back||vS.x>TIP+.5);'); // nor the falling curtain: folded into the flat water it was a thin black line
  if (/src\/coast\.glsl\.js/.test(url)) s = rep(s, ' n=normalize(n-vec3(s.x,0.,s.y)*.6);c*=hole;', ` {float by=smoothstep(1420.,1105.,vPos.x)*smoothstep(-60.,60.,vPos.z)*smoothstep(600.,480.,vPos.z),st=smoothstep(.40,.64,.6*b1.a+.4*b3.b);vec3 pale=vec3(.275,.222,.142);c=mix(c,mix(mix(pale,vec3(.088,.098,.045),st),vec3(.112,.104,.086)*(.45+.85*texture(uFoam,vec2(vPos.x*.007+vPos.z*.007,vPos.y*.075)).a+.6*(b3.b-.47)+.25*sin(vPos.y*1.1+2.*b1.a)),smoothstep(.15,.6,side)),by*.85);hole=mix(hole,mix(1.,hole,.6),by);}\n n=normalize(n-vec3(s.x,0.,s.y)*.6);c*=hole;`);
  if (/src\/ground\.js/.test(url)) {
    s = rep(s, 'i < 46; i++) { const q = h(i >> 1, 1), side', 'i < 110; i++) { const q = h(i >> 1, 1), side'); s = rep(s, 'k < 44 && i < 900', 'k < 170 && i < 5000');
    s = rep(s, '} // the road out to it\n  return out;', `} // the road out to it
  { const paint = [[0.45, 0.45, 0.44], [0.30, 0.31, 0.32], [0.05, 0.05, 0.055], [0.30, 0.03, 0.025], [0.04, 0.08, 0.20], [0.44, 0.42, 0.36]], tyre = [0.02, 0.02, 0.02], glass = [0.03, 0.04, 0.05], way = [[1088, 206], [1046, 214], [1010, 226], [974, 226], [946, 238], [930, 262]], at = d => { for (let i = 1; i < way.length; i++) { const [a, b] = way[i - 1], [c, e] = way[i], l = Math.hypot(c - a, e - b); if (d <= l) return [a + (c - a) * d / l, b + (e - b) * d / l]; d -= l; } return way.at(-1); };
    for (let i = 0; i < 26; i++) { const [x0, z0] = at(8 + 5.6 * i + 1.5 * h(i, 51)), s = i % 3 ? 1 : -1, x = x0, z = z0 + s * (5.4 + 0.8 * h(i, 52)), y = Math.max(g(x, z), g(x + 1.5, z), g(x - 1.5, z)), c = paint[Math.floor(6 * h(i, 53))], up = h(i, 54) < 0.3; if (y < 20 || Math.abs(g(x + 2, z) - g(x - 2, z)) > 1.6) continue; out.push(['box', x, z, y + 0.35, y + 1.0, 2.2, 0.9, 0, c], ['box', x - 0.2, z, y + 1.0, y + (up ? 2.1 : 1.45), up ? 1.8 : 1.1, 0.8, 0.12, glass], ['box', x - 0.2, z, y + (up ? 2.1 : 1.45), y + (up ? 2.2 : 1.55), up ? 1.75 : 1.05, 0.78, 0, c]); for (const a of [-1.4, 1.4]) for (const b of [-0.82, 0.82]) out.push(['box', x + a, z + b, y - 0.3, y + 0.62, 0.33, 0.12, 0, tyre]); }
    for (let i = 0; i < 9; i++) { const [x, z0] = at(4 + 19 * i), z = z0 - 3.4, y = g(x, z); out.push(['tube', x, z, y - 0.5, y + 7.2, 0.13, 0.07, [0.22, 0.22, 0.21], 6], ['rail', x, z, y + 7.1, x, z + 2, y + 7.4, 0.06, [0.22, 0.22, 0.21]], ['box', x, z + 2, y + 7.3, y + 7.5, 0.16, 0.4, 0, [0.5, 0.5, 0.48]]); }
    // wind turbines on the skyline north of the town
    for (let i = 0; i < 7; i++) { const x = 1330 + 110 * i + 90 * h(i, 61), z = -3300 - 60 * i + 500 * h(i, 62), y = 60, top = 205 + 20 * h(i, 63), w = [0.55, 0.56, 0.57], a0 = 2.1 * h(i, 64); out.push(['tube', x, z, y, top, 3.2, 1.9, w, 8], ['box', x, z, top - 2, top + 2, 2.5, 4, 0, w]); for (let k = 0; k < 3; k++) { const a = a0 + k * 2.0944; out.push(['rail', x - 1, z + 5, top, x + 48 * Math.cos(a), z + 5, top + 48 * Math.sin(a), 1.5, w]); } } }
  return out;`);
  }
  return s;
}
async function serve() {
  const kind = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp' };
  const s = createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': kind[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok)); return s;
}
async function draw(shot, a, b) {
  const { chromium } = createRequire(import.meta.url)('playwright'), S = SHOTS[shot], [w, h] = S.size, site = await serve(), run = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await run.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 })).newPage(); p.setDefaultTimeout(240000); p.on('pageerror', e => console.error(e.message));
  await p.route(/src\/(shaders|curtain|ground|coast\.glsl)\.js/, async r => { const x = await r.fetch(); await r.fulfill({ response: x, body: patch(r.request().url(), await x.text()) }); });
  await p.goto(`http://127.0.0.1:${site.address().port}/index.html?break=nazare&size=1.4&quality=medium&cam=shore&paused=1&hold=1&t=${FROM}`); await p.waitForFunction(() => window.wave?.frames >= 2 && wave.crowd);
  await p.evaluate(async ([light, t0, long]) => {
    const e = wave.engine, W = innerWidth * devicePixelRatio, H = innerHeight * devicePixelRatio, [{ loadFloor }, { loadCoast }] = await Promise.all([import('/src/floor.js'), import('/src/coast.js')]), [f, c] = await Promise.all([loadFloor(), loadCoast('nazare')]);
    wave.hold = true; e.setFloor(f); e.addCoast(c); if (!e.land) e.makeLand(); e.makeCoast(); // the page would wait for a steady run of frames before it does this
    wave.crowd.fly = t => { const a = 2 * Math.PI * t / long; return { p: [420 + 22 * Math.sin(a), 74 + 5 * Math.sin(a + 1), 120 + 30 * Math.sin(a + 2)], yaw: 2 + 0.3 * Math.sin(a), pitch: -0.06 + 0.03 * Math.sin(a + 1.5), roll: 0.1 * Math.sin(a + 0.5) }; }; // another helicopter, out by the wave; back where it was after one round
    e.canvas.width = e.canvas.height = 96; for (let i = 0; i < 4000; i++) { await new Promise(requestAnimationFrame); if (i % 4) e.stats = { ...e.stats }; else e.render(t0 + i / 600, e.cam); if (i > 40 && !e.due.length && (!e.turns || e.turns.done >= e.turns.all)) break; } // all that is made ready bit by bit, in a small picture
    e.canvas.width = W; e.canvas.height = H; e.setSky(light);
  }, [LIGHT, FROM, LONG]);
  for (let i = a, first = true; i !== b; i += b > a ? 1 : -1) { if (fs.existsSync(file(shot, i))) continue; const u = await p.evaluate(([t, c, twice]) => { const e = wave.engine, q = { ...e.cam, ...c }; e.render(t, q); if (twice) e.render(t, q); return e.canvas.toDataURL('image/png'); }, [FROM + i / FPS, camera(S, i / FPS - BLEND), first]); first = false; fs.writeFileSync(file(shot, i) + '.part', Buffer.from(u.slice(22), 'base64')); fs.renameSync(file(shot, i) + '.part', file(shot, i)); if (i % 30 === 0) console.log(shot, i, 'of', N); }
  await run.close(); site.close();
}
function join(shot) {
  const n = Math.round(BLEND * FPS), all = LONG * FPS, src = path.join(OUT, shot + '-%03d.png'), mp4 = path.join(DEST, `opening-${shot}.mp4`), still = path.join(DEST, `opening-${shot}.webp`), run = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: ['ignore', 'inherit', 'inherit'] });
  // From frame n on, 8 s; over its last n frames the frames 0 to n-1 come in, and the next one would be frame n again.
  const mix = path.join(OUT, shot + '-mix'); fs.mkdirSync(mix, { recursive: true });
  run('-framerate', String(FPS), '-start_number', String(n), '-i', src, '-frames:v', String(all - n), '-start_number', '0', path.join(mix, '%03d.png'));
  run('-framerate', String(FPS), '-start_number', String(all), '-i', src, '-framerate', String(FPS), '-start_number', '0', '-i', src, '-filter_complex', `[0:v]format=gbrp[a];[1:v]format=gbrp[b];[a][b]blend=all_expr='A+(B-A)*(3-2*(N+1)/${n + 1})*pow((N+1)/${n + 1},2)'`, '-frames:v', String(n), '-start_number', String(all - n), path.join(mix, '%03d.png'));
  const film = ['-framerate', String(FPS), '-i', path.join(mix, '%03d.png'), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryslow', '-profile:v', 'high', '-level', '3.1', '-b:v', process.env.FILM_RATE || '550k', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-passlogfile', path.join(OUT, shot)];
  run(...film, '-pass', '1', '-an', '-f', 'null', '-'); run(...film, '-pass', '2', '-an', '-movflags', '+faststart', mp4);
  run('-i', path.join(mix, '000.png'), '-c:v', 'libwebp', '-quality', '62', '-compression_level', '6', still); console.log(shot, fs.statSync(mp4).size, fs.statSync(still).size);
}
fs.mkdirSync(OUT, { recursive: true }); const [what, a, b] = process.argv.slice(2);
if (what !== 'join') for (const s of what ? [what] : Object.keys(SHOTS)) await draw(s, +(a ?? 0), +(b ?? N)); if (!what || what === 'join') for (const s of a ? [a] : Object.keys(SHOTS)) join(s);
