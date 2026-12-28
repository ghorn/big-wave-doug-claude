// node tools/bundle.mjs -> dist/wave-engine.html : the whole demo in one file, opens from disk with no server.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'fs'; 
const r = f => readFileSync(new URL('../' + f, import.meta.url)), mods = readdirSync(new URL('../src', import.meta.url)).filter(f => f.endsWith('.js')), map = {};
for (const m of mods) map['wave/' + m] = 'data:text/javascript;base64,' + Buffer.from(r('src/' + m).toString().replace(/(from\s*|import\s*\(\s*)(['"])\.\/([\w.-]+\.js)\2/g, '$1$2wave/$3$2')).toString('base64');
const info = JSON.stringify(JSON.parse(r('data/sections.json'))), bin = r('data/sections.bin.gz').toString('base64'), flow = r('data/flow.bin.gz').toString('base64'), floorInfo = JSON.stringify(JSON.parse(r('data/floor.json'))), floorBin = r('data/floor.bin.gz').toString('base64'), coastInfo = JSON.parse(r('data/coast.json')), coasts = Object.keys(coastInfo.breaks);
const boot = `<script type="importmap">${JSON.stringify({ imports: map })}</script>
<script type="text/plain" id="atlas">${bin}</script>
<script type="text/plain" id="flow">${flow}</script>
<script type="text/plain" id="floor">${floorBin}</script>
${coasts.map(k => `<script type="text/plain" id="coast-${k}">${r(`data/coast-${k}.bin.gz`).toString('base64')}</script>`).join('\n')}
<script type="module">
import { decodeAtlas } from 'wave/atlas.js'; import { decodeFloor } from 'wave/floor.js'; import { decodeCoast } from 'wave/coast.js';
const unpack = async id => new Response(new Blob([Uint8Array.from(atob(document.getElementById(id).textContent), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
window.WAVE_ATLAS = async () => decodeAtlas(${info}, await unpack('atlas'), await unpack('flow'));
window.WAVE_FLOOR = async () => decodeFloor(${floorInfo}, await unpack('floor'));
window.WAVE_COAST = async k => decodeCoast(${JSON.stringify(coastInfo)}, k, await unpack('coast-' + k));
import('wave/app.js');
</script>`;
const html = r('index.html').toString().replace(/<link rel="(?:preload|modulepreload)"[^>]*>\n?/g, '').replace(/<link rel="manifest"[^\n]*\n/, () => `<link rel="icon" href="data:image/png;base64,${r('icons/icon-192.png').toString('base64')}">\n`).replace('<link rel="stylesheet" href="src/app.css">', () => `<style>${r('src/app.css')}</style>`).replace('<link rel="stylesheet" href="src/loading.css">', () => `<style>${r('src/loading.css')}</style>`).replace('<script type="module" src="src/loading.js"></script>\n', '').replace('<script type="module" src="src/app.js"></script>', () => boot);
if (html.includes('src/app')) throw new Error('unbundled reference left'); mkdirSync(new URL('../dist', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist/wave-engine.html', import.meta.url), html); console.log(`dist/wave-engine.html ${(html.length / 1e6).toFixed(2)} MB`);
