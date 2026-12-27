/* Venus engine, part 5: functions and programs (Func … EndFunc and Prgm … EndPrgm).
   A program runs as a generator. It yields a request whenever it needs the screen or the keyboard, and gets the reply back.
   A function can't use the screen, so it is run to the end in one go. */
(function (K, root) {
'use strict';
const { CalcError, err, I, S, C, L, Q, T, F, FN, NAMES, parse, lin, some, subst, mapKids, isConst, knownIn, ev, norm, num, nums, truth, ALIAS2, UNALIAS, keep, clean, DONE, N } = K;
UNALIAS.forEach(n => delete ALIAS2[n]);
const vi = s => s === 'i' ? 'і' : s, letterI = t => t.split(/("[^"]*")/).map((s, k) => k % 2 ? s : s.replace(/(^|[^\wα-ω.])i(?![\wα-ω.])/gi, '$1і').replace(/(^|[^\wα-ω.])i(?![\wα-ω.])/gi, '$1і').replace(/𝑖/g, 'i')).join('');
K.isProgram = src => /^\s*(Func|Prgm)\b/i.test(src || '');
/* "Define name(a,b)=Func … EndFunc", over several lines or with colons */
K.programText = src => {
  const m = /^\s*(?:Define\s+)?(?:(LibPub|LibPriv)\s+)?([A-Za-zα-ωΑ-Ω_][\w.α-ωΑ-Ω]*)\s*\(([^()]*)\)\s*:?=\s*((?:Func|Prgm)\b[\s\S]*)$/i.exec(src || ''); if (!m) return null; let b = m[4].trim(); const kind = /^Func/i.test(b) ? 'Func' : 'Prgm', end = new RegExp('End' + kind + '\\s*$', 'i'); if (!end.test(b)) err(`Missing End${kind}`);
  const params = m[3].split(',').map(s => vi(s.trim().toLowerCase())).filter(Boolean); params.forEach(p => { if (!/^[a-zіα-ω_][\wα-ω]*$/i.test(p)) err(`“${p}” can’t be an input name`); }); if (!/\n/.test(b)) b = split(b.replace(/^(Func|Prgm)\s*:?/i, '$1\n').replace(end, '\nEnd' + kind)).join('\n'); compileBody(b); return { name: m[2].toLowerCase(), params, src: b, lib: m[1] || '' };
};
/* lines, and statements separated by colons outside quotes and brackets */
function split(t) { const o = []; for (const l of t.split(/\r?\n/)) { let s = '', q = false, c = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (ch === '"') q = !q; if (!q && ch === '©') c = true; if (ch === ':' && !q && !c && l[i + 1] !== '=') { o.push(s); s = ''; } else s += ch; } o.push(s); } return o; }
const commas = s => { const o = []; let d = 0, q = false, c = ''; for (const ch of s) { if (ch === '"') q = !q; if (!q) { if ('([{'.includes(ch)) d++; if (')]}'.includes(ch)) d--; if (ch === ',' && !d) { o.push(c); c = ''; continue; } } c += ch; } if (c.trim() || o.length) o.push(c); return o.map(v => v.trim()); };
const OPEN = { if: 'EndIf', for: 'EndFor', while: 'EndWhile', loop: 'EndLoop', try: 'EndTry', func: 'EndFunc', prgm: 'EndPrgm' }, cache = new Map();
/* text -> a flat list of instructions with jump targets, which is what makes Lbl and Goto simple */
function compileBody(src) {
  if (cache.has(src)) return cache.get(src); const lines = split(src), code = [], stack = [], labels = {}, bad = (m, i) => { const e = new CalcError(`${m} (line ${i + 1})`); e.line = i; throw e; }; const kind = /^\s*Func/i.test(src) ? 'Func' : 'Prgm'; let body = lines.map((t, i) => [letterI(t.replace(/©.*$/, '')).trim(), i]); body[0][0] = body[0][0].replace(/^(Func|Prgm)\b\s*/i, ''); let e = body.length - 1; while (e >= 0 && !body[e][0]) e--; if (e < 0 || !new RegExp(`End${kind}\\s*$`, 'i').test(body[e][0])) bad(`Missing End${kind}`, Math.max(0, e)); body[e][0] = body[e][0].replace(new RegExp(`End${kind}\\s*$`, 'i'), '').trim(); body = body.slice(0, e + 1).filter(q => q[0]);
  const emit = (op, i, o) => { code.push({ op, line: i, ...(o || {}) }); return code.length - 1; }, top = () => stack.at(-1), need = (t, i, w) => { const s = top(); if (!s || s.t !== t) bad(`${w} has no matching ${t[0].toUpperCase() + t.slice(1)}`, i); return s; };
  for (let n = 0; n < body.length; n++) {
    const [t, i] = body[n]; let m;
    if ((m = /^If\b(.*?)\bThen$/i.exec(t))) { stack.push({ t: 'if', i, j: emit('jf', i, { x: m[1].trim() }), ends: [] }); continue; }
    if ((m = /^If\b(.*)$/i.exec(t))) { const j = emit('jf', i, { x: m[1].trim() }); const nx = body[n + 1]; if (!nx) bad('If needs a statement after it', i); if (/^(If|For|While|Loop|Try|End|Else|Lbl)/i.test(nx[0])) bad('Use If … Then … EndIf around that', i); n++; one(nx[0], nx[1]); code[j].to = code.length; continue; }
    if ((m = /^ElseIf\b(.*?)\bThen$/i.exec(t))) { const s = need('if', i, 'ElseIf'); s.ends.push(emit('jmp', i)); code[s.j].to = code.length; s.j = emit('jf', i, { x: m[1].trim() }); continue; }
    if (/^Else$/i.test(t)) { const s = top(); if (s && s.t === 'try' && !s.els) { s.end = emit('tryend', i); code[s.j].to = code.length; s.els = 1; emit('catch', i); continue; } need('if', i, 'Else'); s.ends.push(emit('jmp', i)); code[s.j].to = code.length; s.j = -1; continue; }
    if (/^EndIf$/i.test(t)) { const s = need('if', i, 'EndIf'); if (s.j >= 0) code[s.j].to = code.length; s.ends.forEach(j => { code[j].to = code.length; }); stack.pop(); continue; }
    if ((m = /^For\b(.*)$/i.exec(t))) { const a = commas(m[1]); if (a.length < 3 || a.length > 4 || !/^[a-zіα-ω_][\wα-ω]*$/i.test(a[0])) bad('For looks like For i,1,10', i); emit('for0', i, { v: a[0].toLowerCase(), a: a[1], b: a[2], s: a[3] }); stack.push({ t: 'for', i, at: emit('for1', i, { v: a[0].toLowerCase() }), ex: [], cy: [] }); continue; }
    if (/^EndFor$/i.test(t)) { const s = need('for', i, 'EndFor'); s.cy.forEach(j => { code[j].to = code.length; }); emit('for2', i, { v: code[s.at].v, to: s.at }); code[s.at].to = code.length; s.ex.forEach(j => { code[j].to = code.length; }); stack.pop(); continue; }
    if ((m = /^While\b(.*)$/i.exec(t))) { stack.push({ t: 'while', i, at: emit('jf', i, { x: m[1].trim() }), ex: [], cy: [] }); continue; }
    if (/^Loop$/i.test(t)) { stack.push({ t: 'loop', i, at: code.length, ex: [], cy: [] }); continue; }
    if ((m = /^End(While|Loop)$/i.exec(t))) { const k = m[1].toLowerCase(), s = need(k, i, 'End' + m[1]); s.cy.forEach(j => { code[j].to = s.at; }); emit('jmp', i, { to: s.at, back: 1 }); if (k === 'while') code[s.at].to = code.length; s.ex.forEach(j => { code[j].to = code.length; }); stack.pop(); continue; }
    if (/^Try$/i.test(t)) { stack.push({ t: 'try', i, j: emit('try', i) }); continue; }
    if (/^EndTry$/i.test(t)) { const s = need('try', i, 'EndTry'); if (!s.els) { emit('tryend', i); code[s.j].to = code.length; } else code[s.end].to = code.length; stack.pop(); continue; }
    if ((m = /^Define\s+([\w.α-ωΑ-Ω]+)\s*\(([^()]*)\)\s*=\s*(Func|Prgm)$/i.exec(t))) { if (/Prgm/i.test(m[3]) && kind === 'Func') bad('A function can’t define a program', i); const o = [m[3]]; let d = 1; while (++n < body.length) { const q = body[n][0]; o.push(q); if (/^Define\b.*=\s*(Func|Prgm)$/i.test(q)) d++; if (/^End(Func|Prgm)$/i.test(q) && !--d) break; } if (d) bad('Missing End' + m[3], i); emit('def', i, { name: m[1].toLowerCase(), params: m[2].split(',').map(s => s.trim().toLowerCase()).filter(Boolean), src: o.join('\n') }); continue; }
    one(t, i);
  }
  function one(t, i) {
    let m; if (/^(Exit|Cycle)$/i.test(t)) { const s = [...stack].reverse().find(q => q.ex); if (!s) bad(`${t} works only inside a loop`, i); s[/^Exit$/i.test(t) ? 'ex' : 'cy'].push(emit('jmp', i)); return; }
    if ((m = /^Lbl\s+(\w+)$/i.exec(t))) { labels[m[1].toLowerCase()] = code.length; return; } if ((m = /^Goto\s+(\w+)$/i.exec(t))) return emit('goto', i, { l: m[1].toLowerCase(), back: 1 });
    if ((m = /^Return\b(.*)$/i.exec(t))) return emit('ret', i, { x: m[1].trim() }); if (/^Stop$/i.test(t)) return emit('stop', i); if ((m = /^Local\b(.*)$/i.exec(t))) return emit('local', i, { v: commas(m[1]).map(s => s.toLowerCase()) }); if (/^ClrErr$/i.test(t)) return emit('clrerr', i); if (/^PassErr$/i.test(t)) return emit('passerr', i);
    if ((m = /^(DispAt|Disp|Text|RequestStr|Request|Wait|Clear|ClearRect|DrawArc|DrawCircle|DrawLine|DrawPoly|DrawRect|DrawText|FillArc|FillCircle|FillPoly|FillRect|PaintBuffer|PlotXY|SetColor|SetPen|SetWindow|UseBuffer)\b(.*)$/i.exec(t)) && !/^\s*(:=|→|\()/.test(m[2].replace(/^\s*\(/, m[1].match(/^(Disp|Text|Wait)$/i) ? '' : '('))) { if (kind === 'Func') bad(`${m[1]} works in programs, not in functions`, i); return emit('io', i, { n: m[1].toLowerCase(), a: commas(m[2]) }); }
    if (/^(Send|Get|GetStr|RefreshProbeVars)\b/i.test(t)) return emit('hub', i, { n: t.split(/\s/)[0] }); if (/^(End\w+|Then)$/i.test(t)) bad(`${t} doesn’t match anything`, i); emit('do', i, { x: t });
  }
  if (stack.length) bad(`Missing ${OPEN[top().t]}`, top().i); for (const c of code) if (c.op === 'goto') { if (labels[c.l] === undefined) bad(`There is no Lbl ${c.l}`, c.line); c.op = 'jmp'; c.to = labels[c.l]; }
  const r = { code, kind }; if (cache.size > 200) cache.clear(); cache.set(src, r); return r;
}
/* syntax check for the editor: -> null, or { message, line } */
K.checkProgram = (src, known) => { try { const c = compileBody(src); for (const q of c.code) for (const x of [q.x, q.op === 'for0' && q.a, q.op === 'for0' && q.b, ...(q.op === 'io' ? q.a : [])]) if (x && !(q.op === 'io' && /^request/.test(q.n))) try { parse(x, (n, v) => v ? false : !!FN[n] || n === 'e' || !!(known && known[n]) || n.length > 1 && new RegExp('(^|[^\\w])' + n + '\\s*\\(', 'i').test(x)); } catch (e) { return { message: e.message, line: q.line }; } return null; } catch (e) { return { message: e.message.replace(/ \(line \d+\)$/, ''), line: e.line || 0 }; } };

const STOP = { stop: 1 }, BUDGET = 5e6;
function* run(src, name, params, args, ctx, depth) {
  if (depth > 200) err('Too many calls inside calls'); const { code, kind } = compileBody(src), G0 = ctx.globals || (ctx.globals = ctx.vars), vars = Object.create(G0), c = { ...ctx, vars, out: {}, free: undefined, cons: [], depth: 0, isPrgm: kind === 'Prgm' }, tries = [], loops = {}; let pc = 0, last = null, steps = 0, fail = null; const set = (n, v) => { const o = { ast: v, get src() { return this._s || (this._s = lin(v)); }, set src(s) { this._s = s; } }; if (Object.hasOwn(vars, n) || kind === 'Func') { if (kind === 'Func' && !Object.hasOwn(vars, n)) err(`A function can store only to local variables. Add Local ${n}.`); vars[n] = o; } else { if (G0[n] && G0[n].lock) err(`“${n}” is locked`); G0[n] = o; (ctx.changed || (ctx.changed = new Set())).add(n); } };
  params.forEach((p, i) => { vars[p] = { ast: args[i], get src() { return lin(args[i]); } }; });
  const ast = (q, k, t) => q['$' + k] || (q['$' + k] = parse(t, knownIn(vars)));
  function* value(n, keepRel) { // getKey and program-only calls are asked for before the expression is worked out
    if (some(n, q => q.t === 'c' && q.n === 'getkey')) { if (kind === 'Func') err('getKey( ) works in programs, not in functions'); const go = function* (q) { if (q.t === 'c' && q.n === 'getkey') { const w = q.a[0] ? num(norm(ev(q.a[0], c), c)) : 0; return Q(yield { io: 'getkey', wait: w }); } const ks = K.kids(q), r = []; for (const z of ks) r.push(yield* go(z)); let i = 0; return mapKids(q, () => r[i++]); }; n = yield* go(n); }
    return norm(K.hasUnits(n, c) ? K.unitValue(n, c) : ev(n, c), c); void keepRel;
  }
  function* test(q, k, t) { const v = yield* value(ast(q, k, t)); if (v.t === 't') return v.v; if (v.t === 'r' || v.t === 'g') { try { return truth(v); } catch (e) { err('That condition is neither true nor false. Does every variable have a value?'); } } err('Expected a condition'); }
  const show = v => v.t === 'q' ? v.v : null;
  function* step(q) {
    switch (q.op) {
      case 'jmp': pc = q.to; if (q.back) return true; return; case 'jf': if (!(yield* test(q, 'x', q.x))) pc = q.to; return;
      case 'for0': { const a = yield* value(ast(q, 'a', q.a)), b = yield* value(ast(q, 'b', q.b)), s = q.s ? yield* value(ast(q, 's', q.s)) : I(1); if (!num(s)) err('The step can’t be 0'); set(q.v, a); loops[pc] = [b, s, 1]; return; }
      case 'for1': { const l = loops[pc - 2], v = num(c.vars[q.v].ast || norm(ev(S(q.v), c), c)), b = num(l[0]), s = num(l[1]); if (s > 0 ? v > b + 1e-12 * Math.abs(b) : v < b - 1e-12 * Math.abs(b)) pc = q.to; return; }
      case 'for2': { const l = loops[q.to - 1]; set(q.v, norm({ t: 'b', o: '+', a: ev(S(q.v), c), b: l[1] }, c)); pc = q.to; return true; }
      case 'try': tries.push({ to: q.to }); return; case 'tryend': tries.pop(); if (q.to !== undefined) pc = q.to; return; case 'catch': return; case 'clrerr': fail = null; set('errcode', I(0)); return; case 'passerr': if (fail) throw fail; return;
      case 'local': q.v.forEach(n => { vars[n] = undefined; Object.defineProperty(vars, n, { value: undefined, writable: true, configurable: true, enumerable: true }); }); return;
      case 'def': set0(q.name, { params: q.params, src: q.src }); return; case 'stop': throw STOP; case 'ret': last = q.x ? yield* value(ast(q, 'x', q.x)) : kind === 'Prgm' ? DONE : last; if (q.x && kind === 'Prgm') err('A program can’t return a value'); pc = Infinity; return;
      case 'hub': err(`${q.n} needs a TI-Innovator Hub, which Venus can’t reach`); break;
      case 'io': return yield* io(q);
      case 'do': return yield* stmt(q);
    }
  }
  const set0 = (n, v) => { K.checkName(n); if (Object.hasOwn(vars, n) || kind === 'Func') vars[n] = v; else { G0[n] = v; (ctx.changed || (ctx.changed = new Set())).add(n); } };
  function* stmt(q) {
    const a = ast(q, 'x', q.x); if (a.t === 'del') { a.a.forEach(n => { if (Object.hasOwn(vars, n)) vars[n] = undefined; else { delete G0[n]; (ctx.removed || (ctx.removed = new Set())).add(n); } }); return; }
    if (a.t === 'st') { if (a.params) { set0(a.name, { params: a.params, src: lin(a.e) }); last = DONE; return; } if (!Object.hasOwn(vars, a.name)) K.checkName(a.name); const v = yield* value(a.e); if (a.ix) { const n = JSON.parse(JSON.stringify(norm(ev(S(a.name), c), c))), ix = a.ix.map(z => num(norm(ev(z, c), c))); if (n.t === 'l' && ix[0] >= 1 && ix[0] <= n.a.length + 1) n.a[ix[0] - 1] = v; else if (n.t === 'm' && n.r[ix[0] - 1] && ix.length > 1 && n.r[ix[0] - 1][ix[1] - 1]) n.r[ix[0] - 1][ix[1] - 1] = v; else err('That position is outside the list or matrix'); set(a.name, n); } else { if (v.t === 'tbl') err('That result can’t be stored'); set(a.name, v); } last = v; return; }
    if (a.t === 'c') { const u = c.vars[a.n]; if (u && u.params && /^\s*Prgm/i.test(u.src)) { if (kind === 'Func') err('A function can’t run a program'); if (u.params.length !== a.a.length) err(`${a.n} takes ${u.params.length} input${u.params.length === 1 ? '' : 's'}`); const as = []; for (const z of a.a) as.push(yield* value(z)); const cc = { ...ctx, angle: c.angle, mode: c.mode, complex: c.complex, digits: c.digits }; cc.changed = ctx.changed || (ctx.changed = new Set()); yield* run(u.src, a.n, u.params, as, cc, depth + 1); last = DONE; return; } }
    last = yield* value(a); for (const k in c.out) { const o = c.out[k]; if (Object.hasOwn(vars, k)) vars[k] = o; else { G0[k] = o; (ctx.changed || (ctx.changed = new Set())).add(k); } } if (c.del) { c.del.forEach(n => { delete G0[n]; (ctx.removed || (ctx.removed = new Set())).add(n); }); c.del = null; } c.out = {};
  }
  function* io(q) {
    const val = function* (i) { return yield* value(ast(q, 'a' + i, q.a[i])); }, text = v => { const s = show(v); if (s !== null) return { t: s }; if (!c.fmt) return { v: clean(v), t: lin(v, c.digits) }; const was = { ...K.STYLE }; Object.assign(K.STYLE, { fix: c.fix === undefined ? -1 : c.fix, exp: c.exp || 'norm', base: c.base || 'dec' }); const t = lin(v, c.digits); Object.assign(K.STYLE, was); return { t }; };
    if (q.n === 'disp') { const o = []; for (let i = 0; i < q.a.length; i++) o.push(text(yield* val(i))); yield { io: 'disp', parts: o }; return true; } if (q.n === 'dispat') { const l = num(yield* val(0)), o = []; if (!(l >= 1 && l <= 8)) err('DispAt uses lines 1 to 8'); for (let i = 1; i < q.a.length; i++) o.push(text(yield* val(i))); yield { io: 'dispat', line: l, parts: o }; return true; }
    if (q.n === 'text') { const v = yield* val(0); if ((yield { io: 'text', text: text(v).t }) === null) throw STOP; return; } if (q.n === 'wait') { const s = num(yield* val(0)); if (!(s >= 0 && s <= 100)) err('Wait takes 0 to 100 seconds'); yield { io: 'wait', s }; return; }
    if (q.n === 'request' || q.n === 'requeststr') { const v = yield* val(0), t = q.a[1]; if (!t) err('Request looks like Request "Your number",n'); const fm = /^([\wіα-ωΑ-Ω]+)\s*\(([^()]*)\)$/.exec(t), fl = q.a[2] ? num(yield* val(2)) : 1, r = yield { io: 'request', text: text(v).t, str: q.n === 'requeststr', echo: fl !== 0 }; if (r === null) { if (q.a[3]) { set(q.a[3].toLowerCase(), I(0)); return; } throw STOP; } if (q.a[3]) set(q.a[3].toLowerCase(), I(1)); if (q.n === 'requeststr') set(t.toLowerCase(), Q(r)); else if (fm) set0(fm[1].toLowerCase(), { params: fm[2].split(',').map(s => s.trim().toLowerCase()), src: lin(parse(r, knownIn(vars))) }); else { K.checkName(t.toLowerCase()); set(t.toLowerCase(), yield* value(parse(r, knownIn(vars)))); } return; }
    const a = []; for (let i = 0; i < q.a.length; i++) { const v = yield* val(i); a.push(v.t === 'l' ? nums(v) : v.t === 'q' ? v.v : q.n === 'drawtext' && i > 1 ? lin(v, c.digits) : num(v)); } yield { io: 'draw', n: q.n, a }; return true;
  }
  while (pc < code.length) {
    const q = code[pc]; const at = pc; pc++; if (q.op === 'for0') loops[at] = null; try { const p = pc; if (q.op === 'for0') { pc = at; yield* step(q); pc = p; } else if (yield* step(q)) { if (kind === 'Prgm' && ++steps % 200 === 0) yield { io: 'breathe' }; } if (kind === 'Func' && ++steps > BUDGET) err('That function never finishes'); }
    catch (e) { if (e === STOP) { if (depth === 0) return DONE; throw e; } if (!tries.length || !(e instanceof CalcError)) { if (e instanceof CalcError && !e.at) { e.at = 1; e.message += ` (${name}, line ${q.line + 1})`; e.line = q.line; } throw e; } fail = e; const t = tries.pop(); pc = t.to; set0s('errcode', I(errCode(e.message))); }
  }
  function set0s(n, v) { if (kind === 'Func') vars[n] = { ast: v, src: lin(v) }; else set(n, v); }
  return kind === 'Func' ? last || err(`${name} finished without a value`) : DONE;
}
const errCode = m => /divide|undef/i.test(m) ? 200 : /domain/i.test(m) ? 210 : /length|dimension|size/i.test(m) ? 230 : /no value|undefined/i.test(m) ? 960 : /number|type|text|list/i.test(m) ? 210 : 1000;
K.runFunc = (name, u, args, ctx) => { if (/^\s*Prgm/i.test(u.src)) err(`${name} is a program. Run it on its own line, not inside an expression.`); const lv = (ctx.level || 0) + 1; if (lv > 150) err('Too many calls inside calls'); const g = run(u.src, name, u.params, args.map(a => norm(a, ctx)), { ...ctx, globals: ctx.globals || ctx.vars, level: lv, warn: ctx.warn }, 0); for (;;) { const r = g.next(); if (r.done) return r.value; err('Functions can’t use the screen'); } };
FN.getkey = { f: () => err('getKey( ) works only in a program'), cat: 'Programs', sig: 'getKey(0|1)', desc: 'Last key pressed. 1 waits for one' }; NAMES.getkey = 'getKey'; FN.eval = { f: a => a[0], cat: 'Programs', sig: 'eval(expr)', desc: 'Value inside a text command', min: 1 };

/* does this text run a program?  -> { name, args } or null */
K.programCall = (src, vars) => { try { const a = parse(src, knownIn(vars)); return a.t === 'c' && vars[a.n] && vars[a.n].params && /^\s*Prgm/i.test(vars[a.n].src) ? a : null; } catch (e) { return null; } };
/* run it. ask(request) -> promise of a reply; tell(request) needs no reply */
K.runProgram = async (src, opts, ask, tell) => {
  const vars = {}; for (const k in opts.vars || {}) vars[k] = { ...opts.vars[k] }; const ctx = K.newCtx({ ...opts, vars, warn: [], out: {} }); ctx.globals = vars; const diff = () => { const set = {}, del = []; for (const n of ctx.changed || []) if (vars[n]) set[n] = { src: vars[n].src, ...(vars[n].params ? { params: vars[n].params } : {}) }; for (const n of ctx.removed || []) if (!vars[n]) del.push(n); return { set, del }; };
  try {
    const a = K.programCall(src, vars), u = vars[a.n]; if (u.params.length !== a.a.length) err(`${a.n} takes ${u.params.length} input${u.params.length === 1 ? '' : 's'}: ${a.n}(${u.params.join(',')})`); const g = run(u.src, a.n, u.params, a.a.map(z => norm(ev(z, ctx), ctx)), ctx, 0); let r = g.next(), t = Date.now(), out = 0;
    for (;;) { if (r.done) break; const q = r.value; let v; if (q.io === 'breathe') { if (Date.now() - t > 40) { await ask({ io: 'breathe' }); t = Date.now(); } } else if (q.io === 'disp' || q.io === 'dispat' || q.io === 'draw') { tell(q); if (++out % 50 === 0 || Date.now() - t > 40) { await ask({ io: 'breathe' }); t = Date.now(); } } else { v = await ask({ ...q, now: diff() }); t = Date.now(); } r = g.next(v); }
    return { ok: true, input: a, value: DONE, text: 'Done', full: 'Done', ...diff(), warn: [] };
  } catch (e) { const d = diff(); if (e === STOP) return { ok: true, value: DONE, text: 'Done', full: 'Done', ...d, warn: [] }; return { ok: false, error: e instanceof CalcError ? e.message : e instanceof RangeError ? 'That is too large to work out' : 'The program stopped because of a fault: ' + (e && e.message), line: e && e.line, ...d }; }
};
Object.assign(root.VenusEngine, { STYLE: K.STYLE, programText: K.programText, checkProgram: K.checkProgram, programCall: K.programCall, runProgram: K.runProgram, isProgram: K.isProgram, UNITS: K.UNITS });
void C; void L; void T; void F; void isConst; void subst; void keep; void N;
})(typeof self !== 'undefined' ? self.VenusK : globalThis.VenusK, typeof self !== 'undefined' ? self : globalThis);
