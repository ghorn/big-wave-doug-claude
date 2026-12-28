// node tools/audit.mjs [--all] [--root page.html] : what the site hands out, and whether anything in it should not be public. Run after tools/pages.mjs and before every push. Ends with 1 if anything is wrong.
// Plain: every file the service worker serves (sw.js). --all: every file in the repository as well, since a static host may serve docs and tests too. --root: a further page that people open by its address.
import { readFileSync, readdirSync } from 'fs'; import { gunzipSync } from 'zlib'; import { createHash } from 'crypto'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const MOST = 3e6, TEXT = /\.(html|js|mjs|css|json|webmanifest|svg|md|txt|py|toml|rs|sh|lock)$|^\.\w+$/;
export const RULES = [
  ['e-mail address', /[\w.+-]+@(?!np\.)[a-z\d-]+(?:\.[a-z\d-]+)*\.[a-z]{2,}\b/gi], ['private path', /(?:^|[^\w.])\/(?:home|root|tmp|Users|private|mnt)\/[\w.-]+|[A-Z]:\\+Users\\+\w+|file:\/\/\/\w+|\bscratchpad\b/g],
  ['session or trigger id', /\b(?:session|cse|trig|env|ccpool|toolu|msg|wf)_[A-Za-z\d-]{10,}|claude\.ai\/\S+/g], ['id', /(?<!doi\.org\/10\.\d+\/)\b[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}\b/gi],
  ['key or token', /\bsk-[\w-]{16,}|\bgh[pousr]_\w{20,}|\bgithub_pat_\w{20,}|\b(?:AKIA|ASIA)[A-Z\d]{16}\b|\bAIza[\w-]{30,}|\bxox[abprs]-[\w-]{10,}|\b(?:hf|npm)_[A-Za-z\d]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY|\beyJ[\w-]{10,}\.eyJ[\w-]{10,}|\bBearer [\w.~+/-]{16,}|(?:api[_-]?key|secret|passw(?:or)?d|access[_-]?token)["']?\s*[:=]\s*["'][^"'\s]{8,}["']/gi],
  ['name of an AI model', /(?<!big-wave-doug-)\b(?:claude|anthropic|openai|chatgpt|gpt-?\d\w*|gemini|copilot|codex|llama|mistral|deepseek|grok|sonnet|opus|haiku)\b/gi],
];
const MEDIA = [[/^\xff\xd8\xff/, 'JPEG'], [/^GIF8/, 'GIF'], [/^RIFF....(WEBP|AVI )/s, 'WebP or AVI'], [/^....ftyp/s, 'MP4, MOV, HEIC or AVIF'], [/^\x1a\x45\xdf\xa3/, 'WebM or MKV'], [/^\x89PNG/, 'PNG']];
// Everything wrong with one file. Compressed files are opened; of a picture's insides only the parts that may carry words are looked at.
export function check(name, bytes) {
  const out = []; if (bytes.length > MOST) out.push(`over ${MOST / 1e6} MB: ${(bytes.length / 1e6).toFixed(2)}`); if (/\.(jpe?g|gif|webp|avif|heic|mp4|m4v|mov|webm|mkv|avi)$/i.test(name)) out.push('photo or video by its name');
  const zip = bytes[0] === 0x1f && bytes[1] === 0x8b, body = zip ? gunzipSync(bytes) : bytes, head = body.subarray(0, 16).toString('latin1'), kind = MEDIA.find(([r]) => r.test(head))?.[1]; if (kind && !(kind === 'PNG' && /^icons\/[\w-]+\.png$/.test(name))) out.push(`holds a picture or video (${kind})`);
  if (zip && bytes[3] & 24) out.push('the gzip header carries a file name or comment'); if (kind === 'PNG') for (let i = 8; i < body.length; i += 12 + body.readUInt32BE(i)) { const c = body.toString('latin1', i + 4, i + 8); if (/^(tEXt|zTXt|iTXt|eXIf|tIME)$/.test(c)) out.push('picture carries notes: ' + c); }
  const words = body.toString(TEXT.test(name) ? 'utf8' : 'latin1'); if (/data:(image|video)\/(?!svg)[\w+.-]+;base64,[\w+/]{20}/.test(words)) out.push('picture or video inside the text');
  for (const [what, rule] of RULES) { if (!TEXT.test(name) && /AI model|address/.test(what)) continue; for (const m of words.matchAll(rule)) out.push(`${what}: line ${words.slice(0, m.index).split('\n').length}: ${m[0].trim().slice(0, 60)}`); } // in numbers, short words turn up by chance
  return out;
}
// Files that can be reached from the pages by the names written in them. coast-${key}.bin.gz stands for every such file.
export function reached(files, read, roots) {
  const seen = new Set(roots), todo = [...roots]; while (todo.length) { const f = todo.pop(); if (!TEXT.test(f) || f === 'sw.js') continue; for (const [m] of read(f).toString().matchAll(/(?:[\w-]|\$\{[^}]*\}|\.(?=[\w$]))+\.(?:js|json|gz|png|css|webmanifest|html|svg)\b/g)) { const r = new RegExp('(^|/)' + m.split(/\$\{[^}]*\}/).map(s => s.replace(/[.\-]/g, '\\$&')).join('[\\w-]+') + '$'); for (const g of files) if (!seen.has(g) && r.test(g)) { seen.add(g); todo.push(g); } } } return seen;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, root)), args = process.argv.slice(2), served = JSON.parse(/FILES = (\[[^\]]*\])/.exec(read('sw.js').toString())[1]).filter(f => f !== './'); let bad = 0; const fail = (f, m) => { bad++; console.log(`FAIL  ${f}: ${m}`); };
  const list = [...new Set([...served, 'sw.js'])], total = list.reduce((n, f) => { let b; try { b = read(f); } catch { fail(f, 'the service worker lists it, but it is not there'); return n; } console.log(String(b.length).padStart(9), f); for (const m of check(f, b)) fail(f, m); return n + b.length; }, 0); console.log(`${list.length} files, ${(total / 1e6).toFixed(2)} MB`);
  const known = reached(served, read, ['index.html', ...args.flatMap((a, i) => a === '--root' ? [args[i + 1]] : [])]); for (const f of served) if (!known.has(f)) fail(f, 'nothing refers to it'); for (const f of ['src', 'data'].flatMap(d => readdirSync(new URL(d, root), { recursive: true }).filter(f => /\.\w+$/.test(f)).map(f => `${d}/${f}`))) if (!served.includes(f)) fail(f, 'not in the service worker: run tools/pages.mjs');
  const h = createHash('sha256'); try { for (const f of served) h.update(f).update(read(f)); if (!read('sw.js').includes(`wave-lab-${h.digest('hex').slice(0, 12)}`)) fail('sw.js', 'made from other files than these, so no phone would take the update: run tools/pages.mjs'); } catch { /* a missing file is reported above */ }
  if (args.includes('--all')) { const rest = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: fileURLToPath(root) }).toString().split('\n').filter(f => f && !list.includes(f) && f !== 'tools/audit.mjs'); console.log(`and ${rest.length} more in the repository`); for (const f of rest) for (const m of check(f, read(f))) fail(f, m); }
  console.log(bad ? `${bad} problem${bad > 1 ? 's' : ''}` : 'nothing wrong found'); process.exit(bad ? 1 : 0);
}
