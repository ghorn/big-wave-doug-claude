// Static server, loopback only. node tools/serve.mjs [port]
import { createServer } from 'http'; import { readFile } from 'fs/promises'; import { gzipSync } from 'zlib';
import { fileURLToPath } from 'url'; import { join, normalize, extname, sep } from 'path';
const root = fileURLToPath(new URL('..', import.meta.url)), port = +(process.argv[2] || process.env.PORT || 8931);
const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.bin': 'application/octet-stream', '.png': 'image/png', '.webp': 'image/webp', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
createServer(async (q, r) => {
  try {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = normalize(join(root, p)); if (!f.startsWith(root.endsWith(sep) ? root : root + sep) || p.split('/').some(s => s.startsWith('.'))) { r.writeHead(403).end(); return; }
    let b = await readFile(f); const h = { 'content-type': type[extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' };
    if (/gzip/.test(q.headers['accept-encoding'] || '') && !/png|jpg|webp|mp4/.test(f)) { b = gzipSync(b); h['content-encoding'] = 'gzip'; }
    r.writeHead(200, h).end(b);
  } catch { r.writeHead(404).end('not found'); }
}).on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is in use. Try: node tools/serve.mjs ${port + 1}` : e.message); process.exit(1); })
  .listen(port, '127.0.0.1', () => console.log(`Wave Engine: http://127.0.0.1:${port}/`));
