// The rack of surfboards in "Surfer & spot", one picture for each surfer: src/play/pics/rack-<rider>.webp. Drawn by boards.js itself, from above, so that a board there has the colours it has in the water.
//   node tools/serve.mjs 8931 &   node tools/board-pictures.mjs [http://127.0.0.1:8931]
// Afterwards it writes the mark of the paint into src/play/pics/rack.json; tests/rack.test.mjs fails when the paint was changed and the pictures were not made anew.
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
import { RACK, CELL, RACKED } from '../src/play/rack.js';
const root = new URL('../', import.meta.url), PAINT = ['boards', 'liveries', 'motifs', 'shapes', 'prints'], mark = () => { const h = createHash('sha256'); for (const f of PAINT) h.update(readFileSync(new URL(`src/play/${f}.js`, root), 'utf8').split('\n').filter(l => { const k = l.match(/^\s*(\w+): \{ length:/)?.[1]; return !k || RACK.includes(k); }).join('\n')); /* the shape of a board that is not in the rack does not count */ h.update(readFileSync(new URL('src/play/wing.js', root), 'utf8').match(/COLOURS = \{.*\};/)[0]); return h.digest('hex').slice(0, 16); };
export { mark };
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const { chromium } = createRequire('/')('playwright'), base = process.argv[2] || 'http://127.0.0.1:8931', b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.error(e.message)); await p.goto(base + '/src/play/rack.js');
  for (const art of RACKED) {
    const url = await p.evaluate(async ({ art, RACK, CELL }) => {
      const { createBoard, SPEC } = await import('/src/play/boards.js'), [w, h, tall] = CELL, K = 4, c = document.createElement('canvas'); c.width = w * K; c.height = h * K; const gl = c.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: true, premultipliedAlpha: true }), out = document.createElement('canvas'); out.width = w * RACK.length; out.height = h; const o = out.getContext('2d'); o.imageSmoothingQuality = 'high';
      const X = 2 / tall, Z = 2 / (tall * w / h), vp = new Float32Array([0, X, 0, 0, 0, 0, -0.5, 0, Z, 0, 0, 0, 0, 0, 0, 1]); // seen from straight above, the nose up
      const view = { vp, eye: [0.6, 14, 0.4], sun: [0.35, 0.9, 0.25], sunCol: [1.75, 1.68, 1.56], sky: [0.46, 0.49, 0.54], ground: [0.3, 0.3, 0.3], exposure: 0.92 };
      for (const [i, k] of RACK.entries()) { const d = createBoard(gl, { kind: k, art }); gl.viewport(0, 0, c.width, c.height); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); d.draw(view, { p: [0, 0, 0], q: [0, 0, 0, 1] }); const half = document.createElement('canvas'); half.width = w * 2; half.height = h * 2; const m = half.getContext('2d'); m.imageSmoothingQuality = 'high'; m.drawImage(c, 0, 0, w * 2, h * 2); o.drawImage(half, i * w, 0, w, h); d.dispose(); }
      return out.toDataURL('image/webp', 0.86);
    }, { art, RACK, CELL });
    const data = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(new URL(`src/play/pics/rack-${art}.webp`, root), data); console.log(art, data.length);
  }
  writeFileSync(new URL('src/play/pics/rack.json', root), JSON.stringify({ paint: mark(), riders: RACKED }) + '\n'); await b.close();
}
