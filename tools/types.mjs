// The types. x.ts is written by hand, x.js beside it is the same file with the types deleted and nothing else, byte for byte. The site and the tests use only x.js, and patches may go on being made against x.js.
//   node tools/types.mjs start src/x.js ...   makes x.ts out of x.js: from now on it can be given types
//   node tools/types.mjs back [src/x.js ...]  after x.js was changed by hand or by a patch: carries the change into x.ts. x.js is only read. Types that no longer have a place are named.
//   node tools/types.mjs make [src/x.ts ...]  after the code in x.ts was changed: writes x.js. It refuses if x.js holds a change that x.ts does not know of.
//   node tools/types.mjs                      says which pairs do not agree (tools/check.mjs does too)
// tools/types.json holds the sum of every x.js as it was when the two last agreed. From it one knows which of the two was changed.
// In x.ts only what can be deleted: types, interfaces, "as", "satisfies", "!", overloads, "declare", private, readonly and the like. No enum, namespace, parameter property or <T>x.
import { readFileSync, writeFileSync, existsSync, readdirSync, realpathSync, mkdtempSync, rmSync } from 'fs'; import { createHash } from 'crypto'; import { createRequire, stripTypeScriptTypes } from 'module'; import { spawnSync } from 'child_process'; import { tmpdir } from 'os'; import { dirname, join, posix, delimiter } from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
// The compiler is not part of the project (it has no packages): the one beside tsc on this machine.
export function compiler() { const at = [process.env.TYPESCRIPT, ...(process.env.PATH || '').split(delimiter).map(d => join(d, 'tsc')), join(dirname(process.execPath), 'tsc')].filter(f => f && existsSync(f)); for (const f of at) try { return createRequire(realpathSync(f))('typescript'); } catch { /* the next one */ } throw new Error('no TypeScript on this machine: put tsc in the PATH, or its path in TYPESCRIPT'); }
let ts, K; const load = () => { ts ||= compiler(); K = ts.SyntaxKind; }, parse = (text, name = 'x.ts') => ts.createSourceFile(name, text, ts.ScriptTarget.ES2022, true, /\.js$/.test(name) ? ts.ScriptKind.JS : ts.ScriptKind.TS);
const place = (text, i) => { const l = text.slice(0, i).split('\n'); return `${l.length}:${l.at(-1).length + 1}`; };

// What is type and nothing else in a text: [{ cuts: [[from, to], ...], whole }]. The cuts of one entry only make sense together. whole: lines of their own, whose place does not matter.
export function pieces(text) {
  load(); const s = parse(text), out = [], cut = (...cuts) => out.push({ cuts }), no = (n, what) => { throw new Error(`${place(text, n.getStart(s))}: ${what} cannot be made by deleting types`); }; if (s.parseDiagnostics.length) { const d = s.parseDiagnostics[0]; throw new Error(`${place(text, d.start)}: ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`); }
  const after = (n, c) => { let i = n.end; while (text[i] !== c) i = skip(i); return i; }, skip = i => { if (text.startsWith('//', i)) { const e = text.indexOf('\n', i); return e < 0 ? text.length : e; } if (text.startsWith('/*', i)) return text.indexOf('*/', i) + 2; if (i >= text.length) throw new Error('not closed'); return i + 1; };
  const spaced = i => { while (text[i] === ' ') i++; return i; }, before = i => { while (/[ \t]/.test(text[i - 1])) i--; return i; };
  // A declaration of types with the comment right above it. With a line of its own it goes with the line.
  const gone = n => { let a = n.getStart(s), b = n.end; const own = before(a) === 0 || text[before(a) - 1] === '\n', rest = /^[ \t]*(\/\/[^\n]*)?(\n|$)/.exec(text.slice(b)); if (!own || !rest) return cut([a, own ? spaced(b) : b]); a = before(a); b += rest[0].length;
    const above = (ts.getLeadingCommentRanges(text, n.getFullStart()) || []).reverse(); for (const c of above) { const start = before(c.pos); if (!(start === 0 || text[start - 1] === '\n') || text.slice(c.end, a).replace(/[ \t]/g, '') !== '\n') break; a = start; } out.push({ cuts: [[a, b]], whole: n.parent === s }); };
  const angle = n => { const l = n.typeParameters || n.typeArguments; if (l) cut([text.lastIndexOf('<', l.pos), after({ end: l.end }, '>') + 1]); };
  const DROP = new Set([K.PublicKeyword, K.PrivateKeyword, K.ProtectedKeyword, K.ReadonlyKeyword, K.AbstractKeyword, K.OverrideKeyword, K.DeclareKeyword]);
  const visit = n => {
    if (ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n) || ts.isImportDeclaration(n) && n.importClause?.isTypeOnly || ts.isExportDeclaration(n) && n.isTypeOnly || ts.isIndexSignatureDeclaration(n) || n.modifiers?.some(m => m.kind === K.DeclareKeyword) || ts.isFunctionLike(n) && !n.body && (ts.isFunctionDeclaration(n) || ts.isClassElement(n)) ) return gone(n);
    if (ts.isEnumDeclaration(n)) no(n, 'an enum'); if (ts.isModuleDeclaration(n)) no(n, 'a namespace'); if (ts.isTypeAssertionExpression(n)) no(n, '<T>x'); if (ts.isImportEqualsDeclaration(n) || ts.isExportAssignment(n) && n.isExportEquals) no(n, 'import = and export ='); if (n.kind === K.Decorator) no(n, 'a decorator');
    if (ts.isParameter(n) && n.modifiers?.length) no(n, 'a parameter that is also a property'); if (ts.isClassLike(n)) for (const h of n.heritageClauses || []) if (h.token === K.ImplementsKeyword) cut([before(h.getStart(s)), h.end]);
    for (const m of n.modifiers || []) if (DROP.has(m.kind)) cut([m.getStart(s), spaced(m.end)]);
    if ((ts.isImportSpecifier(n) || ts.isExportSpecifier(n)) && n.isTypeOnly) { const l = n.parent.elements, i = l.indexOf(n); return cut(i ? [l[i - 1].end, n.end] : [n.getStart(s), l[1] ? l[1].getStart(s) : n.end]); }
    if (ts.isAsExpression(n) || ts.isSatisfiesExpression(n) || ts.isNonNullExpression(n)) cut([n.expression.end, n.end]);
    if (ts.isFunctionLike(n) || ts.isClassLike(n) || ts.isCallExpression(n) || ts.isNewExpression(n) || ts.isTaggedTemplateExpression(n) || n.kind === K.ExpressionWithTypeArguments) angle(n);
    if (ts.isFunctionLike(n)) { const p = n.parameters, one = p[0], self = one?.name.getText(s) === 'this'; if (self) cut([one.getStart(s), p[1] ? p[1].getStart(s) : one.end]);
      if (ts.isArrowFunction(n) && p.length === 1 && !self && ts.isIdentifier(one.name) && !one.initializer && !one.dotDotDotToken && (one.type || one.questionToken || n.type)) { const o = text.lastIndexOf('(', one.getStart(s)); cut([o, o + 1], [one.name.end, n.type ? n.type.end : after(one, ')') + 1]); } // the code writes x => , not (x) =>
      else if (n.type) cut([after({ end: p.end }, ')') + 1, n.type.end]); }
    const single = ts.isParameter(n) && ts.isArrowFunction(n.parent) && n.parent.parameters.length === 1 && ts.isIdentifier(n.name) && !n.initializer && !n.dotDotDotToken;
    if (ts.isParameter(n) ? !single && n.name.getText(s) !== 'this' : ts.isVariableDeclaration(n) || ts.isPropertyDeclaration(n)) if (n.type || n.questionToken || n.exclamationToken) cut([n.name.end, n.type ? n.type.end : (n.questionToken || n.exclamationToken).end]);
    ts.forEachChild(n, c => { if (!ts.isTypeNode(c) || c.kind === K.ExpressionWithTypeArguments) if (!(ts.isHeritageClause(c) && c.token === K.ImplementsKeyword)) visit(c); });
  }; visit(s); return out;
}
// The text without its types.
export function erase(text) { const cuts = pieces(text).flatMap(p => p.cuts).sort((a, b) => a[0] - b[0] || a[1] - b[1]); let js = '', at = 0; for (const [a, b] of cuts) { if (a > at) js += text.slice(at, a); at = Math.max(at, b); } return js + text.slice(at); }
// Node's own way of taking types out, which leaves gaps, must give the same program: a second opinion on every file that make writes.
export function same(text, js) { load(); const leaves = t => { const s = parse(t, 'x.js'), l = [], go = n => { if (ts.isEmptyStatement(n)) return; let any = false; ts.forEachChild(n, c => { any = true; go(c); }); l.push(any ? n.kind : n.kind + n.getText(s)); }; go(s); if (s.parseDiagnostics.length) l.push('fault'); return l.join('\n'); }, warn = process.emitWarning; process.emitWarning = () => {}; try { return leaves(js) === leaves(stripTypeScriptTypes(text)) && !leaves(js).endsWith('fault'); } finally { process.emitWarning = warn; } }

// ---- a change in x.js carried into x.ts ----
const words = t => t.match(/[\w$]+|\n|[^\S\n]+|[^\w\s$]/g) || [], ends = T => { const o = []; let n = 0; for (const t of T) o.push(n += t.length); return o; };
// For every word of a the word of b it has become, or -1.
function follow(A, B) { const dir = mkdtempSync(join(tmpdir(), 'types-')), to = new Int32Array(A.length).fill(-1), put = (n, T) => { const f = join(dir, n); writeFileSync(f, T.map(t => JSON.stringify(t) + '\n').join('')); return f; }; let d; try { d = spawnSync('git', ['diff', '--no-index', '--no-ext-diff', '--no-color', '-U0', '--minimal', put('a', A), put('b', B)], { encoding: 'utf8', maxBuffer: 1e9 }); } finally { rmSync(dir, { recursive: true, force: true }); } if (d.error || d.status > 1) throw d.error || new Error(d.stderr);
  let i = 0, j = 0; const equal = n => { while (i < n) to[i++] = j++; }; for (const m of d.stdout.matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)) { const an = +(m[2] ?? 1), bn = +(m[4] ?? 1); equal(+m[1] - (an ? 1 : 0)); if (an === bn) for (let k = 0; k < an; k++) if (/^[\w$]/.test(A[i + k]) && /^[\w$]/.test(B[j + k]) || A[i + k] === B[j + k]) to[i + k] = j + k; i += an; j += bn; } equal(A.length); return to; } // as many words as before: a name that was changed keeps its type
// { text, lost }: js with all the types of old that still have a place. erase(text) is js, whatever happens: js is what is built on, and types are laid on it only as long as that holds.
export function carry(old, js) {
  if (erase(js) !== js) throw new Error('the .js holds types'); const all = pieces(old), before = erase(old); if (before === js) return { text: old, lost: [] };
  const flat = all.flatMap((p, k) => p.cuts.map(([a, b], n) => ({ k, n, a, b }))).sort((x, y) => x.a - y.a || x.b - y.b), A = words(before), B = words(js), endA = ends(A), endB = ends(B), to = follow(A, B); let gone = 0, i = 0, last = 0; const spots = all.map(() => []), told = [];
  for (const c of flat) { if (c.a < last) continue; const at = c.a - gone; gone += c.b - c.a; last = c.b; while (i < A.length && endA[i] <= at) i++; // at: where it stood in the old .js. It holds on to the word before it, an opening bracket and a word like private to the one after
    const right = /^(\(|\w[\w ]*)$/.test(old.slice(c.a, c.b)) , left = i - 1, w = right ? to[i] ?? -1 : left < 0 ? -2 : to[left], inside = i < A.length && endA[i] - A[i].length < at; let p = w === -2 ? 0 : w < 0 ? -1 : right ? endB[w] - B[w].length : endB[w]; if (inside) p = to[i] < 0 || A[i] !== B[to[i]] ? -1 : endB[to[i]] - (endA[i] - at); spots[c.k].push({ p, text: old.slice(c.a, c.b), n: flat.indexOf(c), at }); }
  const build = set => { const l = set.flatMap(k => spots[k]).sort((x, y) => x.p - y.p || x.n - y.n); let t = '', at = 0; for (const s of l) { t += js.slice(at, s.p) + s.text; at = s.p; } return t + js.slice(at); }, holds = set => { try { return erase(build(set)) === js; } catch { return false; } };
  const placed = [], lost = []; spots.forEach((l, k) => { if (l.length) (l.every(s => s.p >= 0) ? placed : lost).push(k); }); let kept = [];
  const lay = set => { if (!set.length) return; if (holds([...kept, ...set])) { kept = [...kept, ...set]; return; } if (set.length === 1) return void lost.push(set[0]); const m = set.length >> 1; lay(set.slice(0, m)); lay(set.slice(m)); }; lay(placed);
  let text = build(kept); for (const k of lost) { const [s] = spots[k]; if (all[k].whole) { const t = text + (text.endsWith('\n') ? '' : '\n') + s.text; try { if (erase(t) === js) { text = t; continue; } } catch { /* then it is lost */ } } told.push(`${place(before, s.at)} ${before.slice(Math.max(0, s.at - 24), s.at).split('\n').at(-1).trim()}${spots[k].map(x => x.text).join('…').replace(/\s+/g, ' ')}`); }
  if (erase(text) !== js) throw new Error('the types could not be laid on the new .js'); return { text, lost: told };
}

// ---- the pairs ----
const sum = b => createHash('sha256').update(b).digest('hex').slice(0, 16), LIST = 'tools/types.json';
export function pairs(root = new URL('../', import.meta.url)) { const dir = fileURLToPath(root), read = f => readFileSync(join(dir, f), 'utf8'), has = f => existsSync(join(dir, f)), sums = has(LIST) ? JSON.parse(read(LIST)) : {};
  return { read, has, sums, all: has('src') ? readdirSync(join(dir, 'src'), { recursive: true }).map(f => 'src/' + f.replaceAll('\\', '/')).filter(f => /\.ts$/.test(f) && !/\.d\.ts$/.test(f)).sort() : [], write: (f, t) => writeFileSync(join(dir, f), t), agree(f, js) { sums[f.replace(/ts$/, 'js')] = sum(js); writeFileSync(join(dir, LIST), JSON.stringify(Object.fromEntries(Object.entries(sums).filter(([k]) => has(k.replace(/js$/, 'ts'))).sort(([a], [b]) => a < b ? -1 : 1)), null, 1) + '\n'); } }; }
// How a pair stands: '' if it agrees. .js: whose change is it that the other does not have.
export function state(P, f) { const j = f.replace(/ts$/, 'js'); let made; try { made = erase(P.read(f)); } catch (e) { return { fault: `${f}:${e.message}` }; } if (!P.has(j)) return P.sums[j] ? { fault: `${j} is gone and ${f} is not: take ${f} away too, or bring ${j} back` } : { made, fault: `${j} is not there: run tools/types.mjs make`, js: false, ts: true }; const now = P.read(j), was = P.sums[j]; if (made === now) return { made, now, fault: '' };
  let i = 0; while (made[i] === now[i]) i++; const js = sum(now) !== was, t = sum(made) !== was, where = `they part at ${j}:${place(now, i)}`; return { made, now, js, ts: t, fault: js && t ? `${f} and ${j} do not agree and both were changed (${where}): see tools/types.mjs, the .js counts` : js ? `${j} was changed and ${f} was not (${where}): run node tools/types.mjs back` : `the code in ${f} was changed and ${j} was not (${where}): run node tools/types.mjs make` }; }
export const disagree = root => { const P = pairs(root); return P.all.map(f => state(P, f).fault).filter(Boolean); };

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), r = args.indexOf('--root'), root = r < 0 ? undefined : pathToFileURL(realpathSync(args.splice(r, 2)[1]) + '/'), wins = args.includes('--js'), [what, ...names] = args.filter(a => a !== '--js'), P = pairs(root), chosen = names.length ? names.map(f => posix.normalize(f).replace(/\.js$/, '.ts')) : P.all; let bad = 0; const fail = m => { bad++; console.log('FAIL  ' + m); };
  if (what && !['start', 'back', 'make'].includes(what) || what === 'start' && !names.length) { console.log('start src/x.js ..., back, make, or nothing: see the top of tools/types.mjs'); process.exit(2); }
  for (const f of chosen) try { const j = f.replace(/ts$/, 'js');
    if (what === 'start') { if (P.has(f)) fail(`${f} is there already`); else { const js = P.read(j); if (erase(js) !== js) fail(`${j}: something in it looks like a type`); else { P.write(f, js); P.agree(f, js); console.log(f); } } continue; }
    const s = state(P, f); if (!s.fault) { if (what && P.sums[j] !== sum(s.now)) P.agree(f, s.now); continue; }
    if (what === 'back' && s.js) { if (s.ts && !wins) { fail(`${s.fault}. back --js drops what was changed in the code of ${f} alone; nothing was written`); continue; } const { text, lost } = carry(P.read(f), s.now); P.write(f, text); P.agree(f, s.now); console.log(`${f}: carried over${lost.length ? `, ${lost.length} types have no place any more (line and column of the .js before):` : ', with every type'}`); for (const l of lost) console.log('      ' + l); }
    else if (what === 'make' && s.made !== undefined && !s.js) { const text = P.read(f); if (!same(text, s.made)) { fail(`${f}: Node takes the types out differently, so ${j} was not written`); continue; } P.write(j, s.made); P.agree(f, s.made); console.log(j + ' written'); }
    else fail(s.fault); } catch (e) { fail(`${f}: ${e.message}`); }
  console.log(bad ? `${bad} not in order` : `${P.all.length} files with types, all agree with their .js`); process.exit(bad ? 1 : 0);
}
