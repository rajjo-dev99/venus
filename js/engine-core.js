/* Venus engine, part 1: syntax tree, parser, printer, numeric evaluation.
   No DOM access. Runs in the page, in the worker and in Node. */
(function (K) {
'use strict';
class CalcError extends Error {}
const err = m => { throw new CalcError(m); };

/* ---------- syntax tree ---------- */
const I = n => ({ t: 'n', v: String(n) });
const S = n => ({ t: 's', n });
const Bn = (o, a, b) => ({ t: 'b', o, a, b });
const Neg = a => ({ t: 'u', a });
const C = (n, ...a) => ({ t: 'c', n, a });
const L = a => ({ t: 'l', a });
const M = r => ({ t: 'm', r });
const R = (o, a, b) => ({ t: 'r', o, a, b });
const T = v => ({ t: 't', v: !!v });
const Q = v => ({ t: 'q', v: String(v) });
const G = (o, a, b) => ({ t: 'g', o, a, b });
const PI = S('π'), INF = S('∞'), UNDEF = S('undef');
const F = x => { // decimal number node
  if (typeof x !== 'number' || isNaN(x)) return UNDEF;
  if (!isFinite(x)) return x > 0 ? INF : Neg(INF);
  return x < 0 ? Neg({ t: 'n', v: String(-x), f: 1 }) : { t: 'n', v: String(x), f: 1 };
};
const isInt = a => a.t === 'n' && !a.f && /^\d+$/.test(a.v);
const eqAst = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const kids = n => {
  switch (n.t) {
    case 'b': case 'r': return [n.a, n.b];
    case 'g': return n.b ? [n.a, n.b] : [n.a];
    case 'u': return [n.a];
    case 'c': case 'l': return n.a;
    case 'm': return n.r.flat();
    case 'w': return [n.e, n.c];
    case 'st': return [n.e];
    case 'ix': return [n.e, ...n.a];
    default: return [];
  }
};
const mapKids = (n, f) => {
  switch (n.t) {
    case 'b': case 'r': return { ...n, a: f(n.a), b: f(n.b) };
    case 'g': return n.b ? { ...n, a: f(n.a), b: f(n.b) } : { ...n, a: f(n.a) };
    case 'u': return { ...n, a: f(n.a) };
    case 'c': case 'l': return { ...n, a: n.a.map(k => f(k)) };
    case 'm': return { ...n, r: n.r.map(r => r.map(k => f(k))) };
    case 'w': return { ...n, e: f(n.e), c: f(n.c) };
    case 'ix': return { ...n, e: f(n.e), a: n.a.map(k => f(k)) };
    default: return n;
  }
};
const mapDeep = (n, f) => f(mapKids(n, k => mapDeep(k, f)));
const some = (n, p) => p(n) || kids(n).some(k => some(k, p));
const CONSTS = new Set(['π', 'e', 'i', '∞', 'undef']);
const has = (n, x) => some(n, k => k.t === 's' && k.n === x);
const syms = n => { const s = new Set(); some(n, k => { if (k.t === 's' && !CONSTS.has(k.n)) s.add(k.n); return false; }); return [...s]; };
const isConst = n => !some(n, k => k.t === 's' && !CONSTS.has(k.n) || k.t === 'q');
const hasFloat = n => some(n, k => k.t === 'n' && (k.f || /[.eE]/.test(k.v)));
const isScalar = n => !['l', 'm', 't', 'q', 'r', 'g', 'tbl'].includes(n.t);
const subst = (n, x, v) => n.t === 's' && n.n === x ? v : mapKids(n, k => subst(k, x, v));
const pwAst = k => k < 0 ? Neg(I(-k)) : I(k);

/* ---------- tokens ---------- */
const SUP = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9, '⁻': '-' };
const ALIAS = { arcsin: 'asin', arccos: 'acos', arctan: 'atan', 'sin⁻¹': 'asin', 'cos⁻¹': 'acos', 'tan⁻¹': 'atan', 'sinh⁻¹': 'asinh', 'cosh⁻¹': 'acosh', 'tanh⁻¹': 'atanh', '√': 'sqrt', '∫': 'integral', 'Σ': 'sumseq', 'Π': 'prodseq', 'Δlist': 'deltalist', cosec: 'csc', average: 'mean', infinity: '∞', inf: '∞', pi: 'π', theta: 'θ', integrate: 'integral', diff: 'd', derivative: 'd', stdev: 'stdevsamp', stddev: 'stdevsamp', variance: 'varsamp', ceil: 'ceiling', int: 'floor', determinant: 'det', inverse: 'inv', dotproduct: 'dotp', count: 'dim', length: 'dim', transpose: 'trans', lim: 'limit', simp: 'simplify' };
/* names that hold signs a normal name can't */
const SPECIAL = [['ΣInt', 'sigmaint'], ['ΣPrn', 'sigmaprn'], ['ΔList', 'deltalist'], ['ΔtmpCnv', 'deltatmpcnv'], ['P▶Rx', 'ptorx'], ['P▶Ry', 'ptory'], ['R▶Pr', 'rtopr'], ['R▶Pθ', 'rtoptheta'], ['exp▶list', 'exptolist'], ['list▶mat', 'listtomat'], ['mat▶list', 'mattolist'], ['freqTable▶list', 'freqtabletolist'], ['invχ²', 'invchi2'], ['χ²GOF', 'chi2gof'], ['χ²2way', 'chi22way'], ['χ²Cdf', 'chi2cdf'], ['χ²Pdf', 'chi2pdf']].map(([a, b]) => [a.toLowerCase(), b, a.length]);
const FN = {}; // name -> {f, sig, desc, cat, cmd, raw, min}; filled by part 3

function lex(src) {
  const out = []; let i = 0; src = String(src).replace(/©[^\n]*/g, '').replace(/(\d+(?:\.\d+)?)°(\d+(?:\.\d+)?)['′](?:(\d+(?:\.\d+)?)(?:"|″|''))?/g, (m, d, a, s) => `((${d}+${a}/60${s ? `+${s}/3600` : ''})°)`);
  src = String(src).replace(/[−–]/g, '-').replace(/[·×⋅∙]/g, '*').replace(/÷/g, '/').replace(/\u00a0/g, ' ').replace(/[“”]/g, '"')
    .replace(/𝑒/g, 'e').replace(/𝑖/g, 'i').replace(/𝑑/g, 'd').replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/(\/=|!=(?!=)|<>)/g, '≠').replace(/->/g, '→').replace(/@>/g, '▶').replace(/\*\*/g, '^');
  const idStart = /[A-Za-zіα-ωΑ-Ωθ∞√∫_ΣΠΔµ]/, id = /[A-Za-z0-9_α-ωΑ-Ω]/;
  while (i < src.length) {
    const c = src[i], sp = i > 0 && /\s/.test(src[i - 1]);
    if (/\s/.test(c)) { i++; continue; }
    if (c === '0' && /[bh]/i.test(src[i + 1] || '')) { const q = /^0(b[01]+|h[0-9a-f]+)/i.exec(src.slice(i)); if (q) { out.push({ k: 'num', v: String(BigInt('0' + q[1].toLowerCase().replace('h', 'x'))), p: i, sp }); i += q[0].length; continue; } }
    const spc = /[ΣΔPRelmfiχ]/i.test(c) && SPECIAL.find(q => src.slice(i, i + q[2]).toLowerCase() === q[0]); if (spc) { out.push({ k: 'id', v: spc[1], raw: src.slice(i, i + spc[2]), p: i, sp }); i += spc[2]; continue; }
    if (c === '.' && /[-+*/^]/.test(src[i + 1] || '')) { out.push({ k: 'op', v: '.' + src[i + 1], p: i }); i += 2; continue; }
    const un = /^_°[CFKR]\b/.exec(src.slice(i)); if (un) { out.push({ k: 'id', v: un[0], raw: un[0], p: i, sp }); i += un[0].length; continue; }
    const m = /^(\d+\.?\d*|\.\d+)([ᴇE][+-]?\d+)?/.exec(src.slice(i));
    if (m) { out.push({ k: 'num', v: m[0].replace(/[ᴇE]/, 'e').replace(/\.(?=e|$)/, ''), p: i, sp }); i += m[0].length; continue; }
    if (c === '"') { const j = src.indexOf('"', i + 1); if (j < 0) err('Text is missing its closing quote'); out.push({ k: 'str', v: src.slice(i + 1, j), p: i }); i = j + 1; continue; }
    if (idStart.test(c)) {
      let j = i + 1;
      if (c === 'Δ' || !/[πθ∞√∫ΣΠ]/.test(c)) while (j < src.length && (id.test(src[j]) && src[j] !== 'π' || src[j] === '.' && /^stat$/i.test(src.slice(i, j)))) j++;
      let v = src.slice(i, j);
      if (/^(sin|cos|tan|sec|csc|cot)h?$/i.test(v) && /^(⁻¹|\^-1(?=\())/.test(src.slice(j))) { j += src[j] === '⁻' ? 2 : 3; v += '⁻¹'; }
      let low = /^[A-Za-z]/.test(v) ? v.toLowerCase() : c === 'Δ' ? 'Δ' + v.slice(1).toLowerCase() : v;
      low = Object.prototype.hasOwnProperty.call(ALIAS, low) ? ALIAS[low] : low;
      out.push({ k: 'id', v: low, raw: v, p: i, sp }); i = j; continue;
    }
    if (SUP[c] !== undefined) { let s = ''; while (SUP[src[i]] !== undefined) s += SUP[src[i++]]; out.push({ k: 'op', v: 'sup', n: s, p: i }); continue; }
    if (src.slice(i, i + 2) === ':=') { out.push({ k: 'op', v: ':=', p: i }); i += 2; continue; }
    if ('+-*/^()[]{},;=<>≤≥≠!%|→°▶&#∠⇒⇔\'′@'.includes(c)) { out.push({ k: 'op', v: c, p: i, sp }); i++; continue; }
    err('Unexpected character “' + c + '”');
  }
  out.push({ k: 'end', v: '', p: src.length });
  return out;
}

const BINDERS = new Set('seq sumseq prodseq integral d nderiv nint limit solve csolve zeros nsolve taylor constructmat seqgen fmin fmax nderivative arclen'.split(' '));
/* ---------- parser ----------
   known(name) -> is name( ) a call?   known(name, true) -> is it a stored variable? */
function parse(src, known) {
  const tk = lex(src); let p = 0;
  const pk = () => tk[p], is = v => tk[p].k === 'op' && tk[p].v === v, isId = v => tk[p].k === 'id' && tk[p].v === v;
  const eat = v => { if (is(v)) { p++; return true; } return false; };
  const show = t => t.raw || (t.v === 'sup' ? 'power' : t.v);
  const need = v => { if (!eat(v)) err(tk[p].k === 'end' ? `Missing “${v}”` : `Expected “${v}” before “${show(tk[p])}”`); }; let fnMode = 0;
  if (tk.length === 1) err('Nothing to evaluate');
  const callable = n => known ? known(n) : !!FN[n] || n === 'e';
  const defining = () => is(':=') || is('=') && tk[0].v === 'define';

  function statement() {
    if (isId('define') && tk[p + 1].k === 'id') { p++; if (/^libp(ub|riv)$/.test(tk[p].v)) p++; const lhs = postfix(); need('='); return store(lhs, expr()); }
    if (isId('delvar') && tk[p + 1].k === 'id') { p++; const a = []; do a.push(tk[p++].v); while (eat(',')); return { t: 'del', a }; }
    if (pk().k === 'id' && FN[pk().v] && FN[pk().v].cmd && !(tk[p + 1].k === 'op' && tk[p + 1].v === '(')) { // LinRegMx xs,ys
      const n = tk[p++].v, a = []; if (pk().k !== 'end') do a.push(expr()); while (eat(',')); return C(n, ...a);
    }
    let r = expr();
    if (eat(':=')) return store(r, expr());
    while (is('→') || is('▶')) {
      if (eat('→')) r = store(postfix(), r);
      else { p++; if (pk().k === 'id' && pk().v[0] === '_') { r = C('convert', r, mul()); continue; } const n = tk[p++]; r = C('to' + String(n.v).toLowerCase(), r, ...(eat('(') ? args(')') : [])); }
    }
    return r;
  }
  function store(to, e) {
    if (to.t === 's') return { t: 'st', name: to.n, e };
    if (to.t === 'c' && to.a.length && to.a.every(x => x.t === 's')) return { t: 'st', name: to.n, params: to.a.map(x => x.n), e };
    if (to.t === 'ix' && to.e.t === 's') return { t: 'st', name: to.e.n, ix: to.a, e };
    err('That name can’t be stored to');
  }
  function expr() { let e = or(); while (eat('|')) e = { t: 'w', e, c: or() }; return e; }
  function or() { let a = or1(); for (;;) { if (eat('⇒')) a = G('or', G('not', a), or1()); else if (eat('⇔')) a = G('not', G('xor', a, or1())); else return a; } }
  function or1() { let a = and(); while (isId('or') || isId('xor') || isId('nor')) { const o = tk[p++].v; a = o === 'nor' ? G('not', G('or', a, and())) : G(o, a, and()); } return a; }
  function and() { let a = not(); while (isId('and') || isId('nand')) { const o = tk[p++].v; a = o === 'nand' ? G('not', G('and', a, not())) : G('and', a, not()); } return a; }
  function not() { if (isId('not')) { p++; return G('not', not()); } return rel(); }
  function rel() {
    const parts = [add()], ops = [];
    while (pk().k === 'op' && '=<>≤≥≠'.includes(pk().v)) {
      if (is('=') && tk[0].v === 'define' && !ops.length && p < 8 && parts[0].t === 'c') break;
      ops.push(tk[p++].v); parts.push(add());
    }
    if (!ops.length) return parts[0];
    let r = R(ops[0], parts[0], parts[1]);
    for (let i = 1; i < ops.length; i++) r = G('and', r, R(ops[i], parts[i], parts[i + 1]));
    return r;
  }
  function add() { let a = mul(); while (is('+') || is('-') || is('&') || is('.+') || is('.-')) { const o = tk[p++].v; a = o[0] === '.' ? C('dot' + o[1], a, mul()) : Bn(o, a, mul()); } return a; }
  const startsFactor = () => { const t = pk(); return t.k === 'num' || t.k === 'str' || t.k === 'op' && '({['.includes(t.v) || t.k === 'id' && !['and', 'or', 'xor', 'not', 'nand', 'nor', 'then'].includes(t.v) || t.k === 'op' && t.v === '#'; };
  function mul() {
    let a = unary();
    for (;;) {
      if (eat('*')) a = Bn('*', a, unary());
      else if (eat('/')) a = Bn('/', a, unary());
      else if (eat('.*')) a = C('dot*', a, unary()); else if (eat('./')) a = C('dot/', a, unary()); else if (eat('∠')) a = C('polar', a, unary());
      else if (startsFactor()) a = Bn('*', a, power());
      else return a;
    }
  }
  function unary() { if (eat('-')) return Neg(unary()); if (eat('+')) return unary(); return power(); }
  function power() { const b = postfix(); if (eat('^')) { if (isId('t') && b.t === 'm') { p++; return C('trans', b); } return Bn('^', b, unary()); } if (eat('.^')) return C('dot^', b, unary()); return b; }
  function postfix() {
    let a = atom();
    for (;;) {
      if (eat('!')) a = C('!', a); else if (eat('ᵀ')) a = C('trans', a);
      else if (eat('%')) a = Bn('/', a, I(100));
      else if (eat('°')) a = C('°', a); else if (is("'") || is('′')) { p++; a = C("'", a); if (fnMode && is('(')) { p++; a = C('@at', a, ...args(')')); } }
      else if (is('sup')) { const s = tk[p++].n; a = Bn('^', a, s[0] === '-' ? Neg(I(s.slice(1))) : I(s)); }
      else if (is('[') && !pk().sp && ['s', 'ix', 'l', 'm', 'c'].includes(a.t)) { p++; const x = [expr()]; while (eat(',')) x.push(expr()); need(']'); a = { t: 'ix', e: a, a: x }; }
      else return a;
    }
  }
  function args(close) { const a = []; if (eat(close)) return a; do a.push(expr()); while (eat(',')); need(close); return a; }
  function atom() {
    const at = p, t = tk[p++];
    if (t.k === 'num') return { t: 'n', v: t.v };
    if (t.k === 'str') return Q(t.v);
    if (t.k === 'id') {
      if (t.v === 'sqrt' && !is('(')) return C('sqrt', power());
      if (t.v === 'true' || t.v === 'false') return T(t.v === 'true');
      if (is('(')) {
        const isVar = known && known(t.v, true), afterStore = at > 0 && tk[at - 1].v === '→', save = p;
        if (fnMode && !callable(t.v) && !CONSTS.has(t.v) && !isVar) { p++; return C(t.v, ...args(')')); }
        if (callable(t.v) && !afterStore) {
          const fm = /^(seqgen|seqn|desolve)$/.test(t.v); if (fm) fnMode++; p++; const a = args(')'); if (fm) fnMode--;
          if (t.v === 'd' && a.length < 2 && !defining()) { p = save; return S('d'); }
          return t.v === 'e' && !defining() ? Bn('^', S('e'), a[0] || err('Missing power of e')) : C(t.v, ...a);
        }
        // a call to an unknown name is only valid as a definition; one letter means multiply
        let a = null; try { p++; a = args(')'); } catch (e) { a = null; }
        if (a && (afterStore || defining()) && a.length && a.every(x => x.t === 's')) return C(t.v, ...a);
        if (t.v.length > 1 && !CONSTS.has(t.v) && !isVar) err('Unknown function “' + t.raw + '”');
        p = save;
      }
      return S(t.v);
    }
    if (t.k === 'op') {
      if (t.v === '#') return C('#', postfix());
      if (t.v === '(') { const e = expr(); need(')'); return e; }
      if (t.v === '{') return L(args('}'));
      if (t.v === '[') {
        const rows = [];
        if (is('[')) { while (eat('[')) { rows.push(args(']')); eat(',') || eat(';'); } need(']'); }
        else { let r = [expr()]; for (;;) { if (eat(',')) r.push(expr()); else if (eat(';')) { rows.push(r); r = [expr()]; } else break; } rows.push(r); need(']'); }
        if (rows.some(r => r.length !== rows[0].length)) err('Matrix rows must be the same length');
        return M(rows);
      }
    }
    err(t.k === 'end' ? 'The expression is incomplete' : `Unexpected “${show(t)}”`);
  }
  let s = statement();
  if (pk().k !== 'end') err(`Unexpected “${show(pk())}”`);
  if (some(s, k => k.t === 's' && k.n === 'i') || s.t === 'st' && s.name === 'i') { const vi = 'і', all = n => { const r = mapKids(n, all); return r.t === 's' && r.n === 'i' ? S(vi) : r; }; if (s.t === 'st') { if (s.name === 'i') s = { ...s, name: vi, e: all(s.e) }; else if (s.params && s.params.includes('i')) s = { ...s, params: s.params.map(q => q === 'i' ? vi : q), e: all(s.e) }; } if (known && known(vi, true)) s = s.t === 'st' ? { ...s, e: all(s.e) } : all(s); const go = n => { n = mapKids(n, go); return n.t === 'c' && BINDERS.has(n.n) && n.a.slice(1).some(k => k.t === 's' && k.n === 'i') ? all(n) : n; }; s = s.t === 'st' ? { ...s, e: go(s.e) } : go(s); }
  return s;
}

/* ---------- number formatting ---------- */
/* how results are shown; set from the document's settings, never used for stored values (those are written without digits) */
const STYLE = { fix: -1, exp: 'norm', base: 'dec' };
function fmt(x, digits) {
  x = Number(x);
  if (isNaN(x)) return 'undef';
  if (!isFinite(x)) return x > 0 ? '∞' : '-∞';
  if (x === 0) return '0';
  digits = digits || 6; const a = Math.abs(x);
  if (STYLE.exp !== 'norm') { const f = STYLE.fix; let [m, e] = x.toExponential(f >= 0 ? f : digits - 1).split('e'); e = +e; if (STYLE.exp === 'eng') { const k = ((e % 3) + 3) % 3; m = String(+(+m * 10 ** k).toPrecision(f >= 0 ? f + 1 + k : digits)); e -= k; if (f >= 0) m = (+m).toFixed(Math.max(0, f)); } if (f < 0 && m.includes('.')) m = m.replace(/\.?0+$/, ''); return m + 'ᴇ' + e; }
  if (STYLE.fix >= 0 && a < 1e14) return x.toFixed(STYLE.fix);
  if (Number.isInteger(x) && a < Math.pow(10, Math.max(digits, 12))) return String(x);
  if (a >= Math.pow(10, Math.max(digits, 6)) || a < 1e-4) {
    let [m, e] = x.toExponential(digits - 1).split('e'); if (m.includes('.')) m = m.replace(/\.?0+$/, ''); return m + 'ᴇ' + Number(e);
  }
  let s = x.toPrecision(digits); if (/e/.test(s)) s = String(Number(s)); if (s.includes('.')) s = s.replace(/\.?0+$/, '');
  return s === '-0' ? '0' : s;
}
function toFrac(x, tol) { // nearest simple fraction, by continued fractions
  tol = tol || 1e-12; if (!isFinite(x)) return null;
  const s = x < 0 ? -1 : 1; x = Math.abs(x); let h0 = 0, h1 = 1, k0 = 1, k1 = 0, y = x;
  for (let i = 0; i < 40; i++) {
    const a = Math.floor(y); [h0, h1] = [h1, a * h1 + h0]; [k0, k1] = [k1, a * k1 + k0];
    if (k1 > 1e9) return null; if (Math.abs(h1 / k1 - x) <= tol * Math.max(1, x)) return [s * h1, k1];
    y = 1 / (y - a); if (!isFinite(y)) return [s * h1, k1];
  }
  return null;
}

/* ---------- printing as typeable text ---------- */
const PREC = { or: 1, xor: 1, and: 2, not: 3, r: 4, '+': 5, '-': 5, '&': 5, '*': 6, '/': 6, u: 5.5, '^': 8 };
const SHOW = { asin: 'sin⁻¹', acos: 'cos⁻¹', atan: 'tan⁻¹', asinh: 'sinh⁻¹', acosh: 'cosh⁻¹', atanh: 'tanh⁻¹', sqrt: '√', integral: '∫', sumseq: 'Σ', prodseq: 'Π' };
const NAMES = {}; // lower-case key -> display name, filled by the catalogue
const showName = n => SHOW[n] || NAMES[n] || n;
const numText = (n, digits) => digits && STYLE.base !== 'dec' && !n.f && /^\d+$/.test(n.v) ? (STYLE.base === 'hex' ? '0h' + BigInt(n.v).toString(16).toUpperCase() : '0b' + BigInt(n.v).toString(2)) : digits && (n.f || /[.e]/.test(n.v)) ? fmt(+n.v, digits) : String(n.v).replace(/^0x/, '0h').replace('e+', 'e').replace('e', 'ᴇ');
function lin(n, digits) {
  const go = (n, ctx) => {
    let s, pr = 9;
    switch (n.t) {
      case 'n': s = numText(n, digits); break;
      case 's': s = n.n; break;
      case 'q': return `"${n.v}"`;
      case 't': return n.v ? 'true' : 'false';
      case 'u': pr = PREC.u; s = '-' + go(n.a, 6); break;
      case 'b':
        pr = PREC[n.o];
        if (n.o === '^') { const e = go(n.b, 0); s = go(n.a, 8.5) + '^' + (n.b.t === 'n' || n.b.t === 's' ? e : `(${e})`); }
        else s = go(n.a, pr) + (n.o === '*' ? '·' : n.o) + go(n.b, n.o === '+' ? 5.1 : n.o === '*' ? 6.1 : n.o === '/' ? 6.5 : 5.6);
        break;
      case 'c':
        if (n.n === "'") s = go(n.a[0], 9) + "'"; else if (/^dot.$/.test(n.n)) { pr = PREC[n.n[3]]; s = go(n.a[0], pr) + '.' + n.n[3] + go(n.a[1], pr + 0.1); } else if (n.n === '!') s = go(n.a[0], 9) + '!'; else if (n.n === '°') s = go(n.a[0], 9) + '°';
        else s = showName(n.n) + '(' + n.a.map(a => go(a, 0)).join(',') + ')';
        break;
      case 'l': return '{' + n.a.map(a => go(a, 0)).join(',') + '}';
      case 'm': return '[' + n.r.map(r => '[' + r.map(a => go(a, 0)).join(',') + ']').join('') + ']';
      case 'r': pr = 4; s = go(n.a, 4.5) + n.o + go(n.b, 4.5); break;
      case 'g': pr = PREC[n.o]; s = n.o === 'not' ? 'not ' + go(n.a, 3) : go(n.a, pr) + ' ' + n.o + ' ' + go(n.b, pr + 0.1); break;
      case 'w': pr = 0.5; s = go(n.e, 0.5) + '|' + go(n.c, 0.6); break;
      case 'ix': s = go(n.e, 9) + '[' + n.a.map(a => go(a, 0)).join(',') + ']'; break;
      case 'st': s = n.name + (n.params ? '(' + n.params.join(',') + ')' : n.ix ? '[' + n.ix.map(a => go(a, 0)).join(',') + ']' : '') + ':=' + go(n.e, 0); break;
      case 'del': s = 'DelVar ' + n.a.join(','); break;
      case 'tbl': return n.rows.map(r => r[0] + ' = ' + go(r[1], 0)).join('; ');
      default: s = '?';
    }
    return pr < ctx ? '(' + s + ')' : s;
  };
  return go(n, 0);
}

/* ---------- complex arithmetic on [re, im] ---------- */
const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]], csub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const cmul = (a, b) => a[1] === 0 && b[1] === 0 ? [a[0] * b[0], 0] : [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cdiv = (a, b) => { if (b[1] === 0) return [a[0] / b[0], a[1] === 0 ? 0 : a[1] / b[0]]; const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
const cabs = a => Math.hypot(a[0], a[1]);
const cexp = a => { const m = Math.exp(a[0]); return a[1] === 0 ? [m, 0] : [m * Math.cos(a[1]), m * Math.sin(a[1])]; };
const cln = a => [Math.log(cabs(a)), a[1] === 0 && a[0] >= 0 ? 0 : Math.atan2(a[1], a[0])];
const csqrt = a => { if (a[1] === 0) return a[0] >= 0 ? [Math.sqrt(a[0]), 0] : [0, Math.sqrt(-a[0])]; const m = cabs(a); return [Math.sqrt((m + a[0]) / 2), Math.sign(a[1]) * Math.sqrt((m - a[0]) / 2)]; };
const cpow = (a, b) => {
  if (a[1] === 0 && b[1] === 0) { if (a[0] >= 0 || Number.isInteger(b[0])) return [Math.pow(a[0], b[0]), 0]; if (b[0] === 0.5) return csqrt(a); }
  if (a[0] === 0 && a[1] === 0) return [0, 0];
  if (b[1] === 0 && Number.isInteger(b[0]) && Math.abs(b[0]) <= 64) { let r = [1, 0]; for (let k = 0; k < Math.abs(b[0]); k++) r = cmul(r, a); return b[0] < 0 ? cdiv([1, 0], r) : r; }
  return cexp(cmul(b, cln(a)));
};
const csin = a => [Math.sin(a[0]) * Math.cosh(a[1]), a[1] ? Math.cos(a[0]) * Math.sinh(a[1]) : 0];
const ccos = a => [Math.cos(a[0]) * Math.cosh(a[1]), a[1] ? -Math.sin(a[0]) * Math.sinh(a[1]) : 0];
const casin = a => { if (a[1] === 0 && Math.abs(a[0]) <= 1) return [Math.asin(a[0]), 0]; const z = cln(cadd([-a[1], a[0]], csqrt(csub([1, 0], cmul(a, a))))); return [z[1], -z[0]]; };
const catan = a => { if (a[1] === 0) return [Math.atan(a[0]), 0]; const iz = [-a[1], a[0]], z = csub(cln(csub([1, 0], iz)), cln(cadd([1, 0], iz))); return [-z[1] / 2, z[0] / 2]; };

/* ---------- special functions ---------- */
const LG = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
function lgamma(x) { if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x); x -= 1; let a = 0.99999999999980993; const t = x + 7.5; for (let i = 0; i < 8; i++) a += LG[i] / (x + i + 1); return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a); }
function gamma(x) { if (Number.isInteger(x)) { if (x <= 0) return NaN; if (x < 172) { let r = 1; for (let i = 2; i < x; i++) r *= i; return r; } return Infinity; } return x < 0.5 ? Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x)) : Math.exp(lgamma(x)); }
function gammp(a, x) { // regularised lower incomplete gamma
  if (x <= 0) return 0; if (x === Infinity) return 1;
  if (x < a + 1) { let s = 1 / a, d = s; for (let n = 1; n < 1000; n++) { d *= x / (a + n); s += d; if (Math.abs(d) < Math.abs(s) * 1e-16) break; } return s * Math.exp(-x + a * Math.log(x) - lgamma(a)); }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
  for (let i = 1; i < 1000; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const q = d * c; h *= q; if (Math.abs(q - 1) < 1e-16) break; }
  return 1 - Math.exp(-x + a * Math.log(x) - lgamma(a)) * h;
}
function betacf(a, b, x) {
  let c = 1, d = 1 - (a + b) * x / (a + 1); if (Math.abs(d) < 1e-300) d = 1e-300; d = 1 / d; let h = d;
  for (let m = 1; m < 1000; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((a + m2 - 1) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-300) d = 1e-300; c = 1 + aa / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; h *= d * c;
    aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1)); d = 1 + aa * d; if (Math.abs(d) < 1e-300) d = 1e-300; c = 1 + aa / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const q = d * c; h *= q; if (Math.abs(q - 1) < 1e-16) break;
  }
  return h;
}
function betai(a, b, x) { // regularised incomplete beta
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
}
function bisect(f, a, b, n) { let fa = f(a); const fb = f(b); if (fa === 0) return a; if (fb === 0) return b; for (let i = 0; i < (n || 200); i++) { const m = (a + b) / 2, fm = f(m); if (fm === 0 || m === a || m === b) return m; if (fa < 0 === fm < 0) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }
const ncdf = z => z === Infinity ? 1 : z === -Infinity ? 0 : z < 0 ? 0.5 * (1 - gammp(0.5, z * z / 2)) : 0.5 * (1 + gammp(0.5, z * z / 2));
const ntail = (a, b) => a > 0 ? ncdf(-a) - ncdf(-b) : ncdf(b) - ncdf(a);
const npdf = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
const invN = p => p <= 0 ? -Infinity : p >= 1 ? Infinity : bisect(z => ncdf(z) - p, -40, 40);
const tcdf = (t, v) => { if (t === Infinity) return 1; if (t === -Infinity) return 0; const x = 0.5 * betai(v / 2, 0.5, v / (v + t * t)); return t > 0 ? 1 - x : x; };
const tpdf = (t, v) => Math.exp(lgamma((v + 1) / 2) - lgamma(v / 2)) / Math.sqrt(v * Math.PI) * Math.pow(1 + t * t / v, -(v + 1) / 2);
const chicdf = (x, k) => gammp(k / 2, x / 2);
const chipdf = (x, k) => x < 0 ? 0 : Math.exp((k / 2 - 1) * Math.log(x) - x / 2 - k / 2 * Math.LN2 - lgamma(k / 2));
const fcdf = (x, a, b) => x <= 0 ? 0 : x === Infinity ? 1 : betai(a / 2, b / 2, a * x / (a * x + b));
const lchoose = (n, k) => lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1);
const bpdf = (n, p, k) => k < 0 || k > n ? 0 : p === 0 ? +(k === 0) : p === 1 ? +(k === n) : Math.exp(lchoose(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
const ppdf = (m, k) => k < 0 ? 0 : Math.exp(-m + k * Math.log(m) - lgamma(k + 1));

/* adaptive Gauss–Kronrod integration */
const XK = [0.9914553711208126, 0.9491079123427585, 0.8648644233597691, 0.7415311855993945, 0.5860872354676911, 0.4058451513773972, 0.20778495500789848, 0];
const WK = [0.022935322010529224, 0.06309209262997856, 0.10479001032225019, 0.14065325971552592, 0.1690047266392679, 0.19035057806478542, 0.20443294007529889, 0.20948214108472782];
const WG = [0.1294849661688697, 0.27970539148927664, 0.3818300505051189, 0.4179591836734694];
function quad(f, a, b) {
  if (a === b) return 0; if (a > b) return -quad(f, b, a);
  if (a === -Infinity && b === Infinity) return quad(f, a, 0) + quad(f, 0, b);
  if (b === Infinity) return quad(t => { const u = 1 - t; return f(a + t / u) / (u * u); }, 0, 1);
  if (a === -Infinity) return quad(x => f(-x), -b, Infinity);
  const gk = (a, b) => {
    const m = (a + b) / 2, h = (b - a) / 2; let k = 0, g = 0;
    for (let i = 0; i < 8; i++) { const d = h * XK[i]; let s = i === 7 ? f(m) : f(m - d) + f(m + d); if (!isFinite(s)) s = i === 7 ? f(m + h * 1e-10) : f(m - d * 0.9999999) + f(m + d * 0.9999999); k += WK[i] * s; if (i % 2) g += WG[(i - 1) / 2] * s; }
    return [k * h, Math.abs(k - g) * h];
  };
  const segs = [[a, b, ...gk(a, b)]]; let tot = 0, e = 0;
  for (let n = 0; n < 400; n++) {
    let w = 0; tot = 0; e = 0; segs.forEach((s, i) => { tot += s[2]; e += s[3]; if (s[3] > segs[w][3]) w = i; });
    if (isNaN(tot)) return NaN; if (e <= 1e-12 * Math.max(1e-3, Math.abs(tot))) return tot;
    const [p, q] = segs[w], m = (p + q) / 2; if (m === p || m === q) break; segs.splice(w, 1, [p, m, ...gk(p, m)], [m, q, ...gk(m, q)]);
  }
  return e > 1e-4 * Math.max(1, Math.abs(tot)) ? NaN : tot;
}
function nderiv(f, x, h) { h = h || Math.max(1e-3, Math.abs(x) * 1e-3); const D = h => (f(x + h) - f(x - h)) / (2 * h); const a = D(h), b = D(h / 2), c = D(h / 4), r1 = (4 * b - a) / 3, r2 = (4 * c - b) / 3; return (16 * r2 - r1) / 15; }

/* ---------- numeric value of a constant tree ---------- */
const rnd = x => { const r = Math.round(x); return Math.abs(x - r) < 1e-12 * Math.max(1, Math.abs(x)) ? r : x; };
const CF = {
  sin: csin, cos: ccos, tan: a => cdiv(csin(a), ccos(a)), sec: a => cdiv([1, 0], ccos(a)), csc: a => cdiv([1, 0], csin(a)), cot: a => cdiv(ccos(a), csin(a)),
  asin: casin, acos: a => a[1] === 0 && Math.abs(a[0]) <= 1 ? [Math.acos(a[0]), 0] : csub([Math.PI / 2, 0], casin(a)), atan: catan,
  sinh: a => { const p = cexp(a), q = cexp([-a[0], -a[1]]); return [(p[0] - q[0]) / 2, (p[1] - q[1]) / 2]; },
  cosh: a => { const p = cexp(a), q = cexp([-a[0], -a[1]]); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; },
  tanh: a => a[1] === 0 ? [Math.tanh(a[0]), 0] : cdiv(CF.sinh(a), CF.cosh(a)),
  asinh: a => a[1] === 0 ? [Math.asinh(a[0]), 0] : cln(cadd(a, csqrt(cadd(cmul(a, a), [1, 0])))),
  acosh: a => cln(cadd(a, cmul(csqrt(cadd(a, [1, 0])), csqrt(csub(a, [1, 0]))))),
  atanh: a => { const z = cln(cdiv(cadd([1, 0], a), csub([1, 0], a))); return [z[0] / 2, z[1] / 2]; },
  ln: cln, exp: cexp, sqrt: csqrt, abs: a => [cabs(a), 0], sign: a => [Math.sign(a[0]), 0], real: a => [a[0], 0], imag: a => [a[1], 0], conj: a => [a[0], -a[1]], angle: a => [Math.atan2(a[1], a[0]), 0],
  '!': a => [gamma(a[0] + 1), 0], floor: a => [Math.floor(rnd(a[0])), 0], ceiling: a => [Math.ceil(rnd(a[0])), 0], ipart: a => [Math.trunc(rnd(a[0])), 0], fpart: a => [a[0] - Math.trunc(rnd(a[0])), 0],
  erf: a => [a[0] < 0 ? -gammp(0.5, a[0] * a[0]) : gammp(0.5, a[0] * a[0]), 0], erfc: a => [1 - CF.erf(a)[0], 0]
};
const near = (a, b) => Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(a), Math.abs(b));
const CMP = { '=': near, '≠': (a, b) => !near(a, b), '<': (a, b) => a < b, '>': (a, b) => a > b, '≤': (a, b) => a <= b, '≥': (a, b) => a >= b };
function oddRoot(n) { // for an exponent p/q with odd q > 1 returns p, otherwise 0
  if (n.t === 'u') return oddRoot(n.a);
  return n.t === 'b' && n.o === '/' && isInt(n.a) && isInt(n.b) && +n.b.v % 2 && +n.b.v > 1 ? +n.a.v : 0;
}
const branches = n => { // [[condition|null, value], …]
  const o = [];
  if (n.n === 'when') o.push([n.a[0], n.a[1]], [null, n.a[2] || UNDEF]);
  else { for (let i = 0; i + 1 < n.a.length; i += 2) o.push([n.a[i + 1], n.a[i]]); if (n.a.length % 2) o.push([null, n.a[n.a.length - 1]]); }
  return o;
};
function cnum(n, env) {
  switch (n.t) {
    case 'n': return [Number(n.v), 0];
    case 's': {
      if (env && env[n.n] !== undefined) return typeof env[n.n] === 'number' ? [env[n.n], 0] : env[n.n];
      const v = { 'π': [Math.PI, 0], e: [Math.E, 0], i: [0, 1], '∞': [Infinity, 0], undef: [NaN, 0] }[n.n]; return v || err(`“${n.n}” has no value`);
    }
    case 'u': { const a = cnum(n.a, env); return [-a[0], a[1] ? -a[1] : 0]; }
    case 'b': {
      const a = cnum(n.a, env), b = cnum(n.b, env);
      switch (n.o) {
        case '+': return cadd(a, b); case '-': return csub(a, b); case '*': return cmul(a, b); case '/': return cdiv(a, b);
        case '^': { const f = oddRoot(n.b); return f && a[1] === 0 && a[0] < 0 && !(env && env.$cx) ? [Math.pow(-a[0], b[0]) * (f % 2 ? -1 : 1), 0] : cpow(a, b); }
      }
      break;
    }
    case 'c': {
      if (n.n === 'when' || n.n === 'piecewise') { for (const [q, v] of branches(n)) if (q === null || truth(q, env)) return cnum(v, env); return [NaN, 0]; }
      if (n.n === 'integral' && n.a.length > 3) { const x = n.a[1].n; return [quad(t => cnum(n.a[0], { ...env, [x]: t })[0], cnum(n.a[2], env)[0], cnum(n.a[3], env)[0]), 0]; }
      const a = n.a.map(k => cnum(k, env)), x = a[0][0], y = a[1] && a[1][0];
      switch (n.n) {
        case 'log': return cdiv(cln(a[0]), a[1] ? cln(a[1]) : [Math.LN10, 0]);
        case 'mod': return [y === 0 ? x : x - y * Math.floor(rnd(x / y)), 0];
        case 'min': return [Math.min(...a.map(v => v[0])), 0]; case 'max': return [Math.max(...a.map(v => v[0])), 0];
        case 'round': { const p = Math.pow(10, y || 0); return [Math.sign(x) * Math.round(Math.abs(x) * p + 1e-9) / p, 0]; }
      }
      if (CF[n.n]) return CF[n.n](a[0]);
      if (FN[n.n] && FN[n.n].num) return [FN[n.n].num(...a.map(v => v[0])), 0];
      err(`Can’t get a number from ${showName(n.n)}( )`);
    }
  }
  err('Expected a number');
}
function truth(n, env) {
  if (n.t === 't') return n.v;
  if (n.t === 'g') return n.o === 'and' ? truth(n.a, env) && truth(n.b, env) : n.o === 'or' ? truth(n.a, env) || truth(n.b, env) : n.o === 'xor' ? truth(n.a, env) !== truth(n.b, env) : !truth(n.a, env);
  if (n.t === 'r') { const a = cnum(n.a, env), b = cnum(n.b, env); return n.o === '=' || n.o === '≠' ? (near(a[0], b[0]) && near(a[1], b[1])) === (n.o === '=') : CMP[n.o](a[0], b[0]); }
  err('Expected a condition');
}

/* ---------- fast real-valued functions, used for graphs ---------- */
const RF = { sin: Math.sin, cos: Math.cos, tan: Math.tan, sec: x => 1 / Math.cos(x), csc: x => 1 / Math.sin(x), cot: x => 1 / Math.tan(x), asin: Math.asin, acos: Math.acos, atan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, asinh: Math.asinh, acosh: Math.acosh, atanh: Math.atanh, ln: Math.log, exp: Math.exp, sqrt: Math.sqrt, abs: Math.abs, sign: Math.sign, floor: Math.floor, ceiling: Math.ceil, ipart: Math.trunc, fpart: x => x - Math.trunc(x), '!': x => gamma(x + 1), erf: x => CF.erf([x, 0])[0] };
function closure(n, vars) { // -> E => number, where E lists the values of vars in order
  switch (n.t) {
    case 'n': { const v = Number(n.v); return () => v; }
    case 's': { const i = vars.indexOf(n.n); if (i >= 0) return E => E[i]; const v = { 'π': Math.PI, e: Math.E, '∞': Infinity, undef: NaN }[n.n]; if (v === undefined) err(`“${n.n}” has no value`); return () => v; }
    case 'u': { const a = closure(n.a, vars); return E => -a(E); }
    case 'b': {
      const a = closure(n.a, vars), b = closure(n.b, vars);
      if (n.o === '+') return E => a(E) + b(E); if (n.o === '-') return E => a(E) - b(E); if (n.o === '*') return E => a(E) * b(E); if (n.o === '/') return E => a(E) / b(E);
      const f = oddRoot(n.b); if (f) return E => { const x = a(E), y = b(E); return x < 0 ? Math.pow(-x, y) * (f % 2 ? -1 : 1) : Math.pow(x, y); };
      if (isInt(n.b) && n.b.v === '2') return E => { const x = a(E); return x * x; };
      return E => Math.pow(a(E), b(E));
    }
    case 'c': {
      if (n.n === 'when' || n.n === 'piecewise') { const bs = branches(n).map(([q, v]) => [q && cond(q, vars), closure(v, vars)]); return E => { for (const [q, v] of bs) if (!q || q(E)) return v(E); return NaN; }; }
      if (['nderiv', 'd', 'integral', 'nint', 'sumseq'].includes(n.n)) {
        const x = n.a[1] && n.a[1].t === 's' ? n.a[1].n : 'x', k = vars.length, f = closure(subst(n.a[0], x, S('$' + x)), [...vars, '$' + x]), at = (E, t) => { const e = E.slice(0, k); e[k] = t; return f(e); };
        if (n.n === 'nderiv' || n.n === 'd') { const p = closure(n.n === 'nderiv' && n.a[2] ? n.a[2] : S(x), vars), o = n.n === 'd' && n.a[2] ? +n.a[2].v : 1; if (o === 2) return E => { const h = 1e-3 * Math.max(1, Math.abs(p(E))), t = p(E); return (at(E, t + h) - 2 * at(E, t) + at(E, t - h)) / (h * h); }; return E => nderiv(t => at(E, t), p(E)); }
        if (n.a.length < 4) err('Give limits, like ∫(f,x,0,2)');
        const lo = closure(n.a[2], vars), hi = closure(n.a[3], vars);
        if (n.n === 'sumseq') return E => { let s = 0; const l = lo(E), h = Math.min(hi(E), l + 1e4); for (let i = l; i <= h; i++) s += at(E, i); return s; };
        return E => quad(t => at(E, t), lo(E), hi(E));
      }
      const a = n.a.map(k => closure(k, vars)); if (n.run) return E => n.run(...a.map(f => f(E)));
      if (RF[n.n] && a.length === 1) { const f = RF[n.n], g = a[0]; return E => f(g(E)); }
      if (n.n === 'log') return a[1] ? E => Math.log(a[0](E)) / Math.log(a[1](E)) : E => Math.log10(a[0](E));
      if (n.n === 'root') return a[1] ? E => { const x = a[0](E), r = a[1](E); return x < 0 && r % 2 ? -Math.pow(-x, 1 / r) : Math.pow(x, 1 / r); } : E => Math.sqrt(a[0](E));
      if (n.n === 'min') return E => Math.min(...a.map(f => f(E))); if (n.n === 'max') return E => Math.max(...a.map(f => f(E)));
      if (!CF[n.n] && !['mod', 'round'].includes(n.n) && !(FN[n.n] && FN[n.n].num)) err(`${showName(n.n)}( ) can’t be graphed`);
      return E => { try { const v = cnum({ t: 'c', n: n.n, a: a.map(f => ({ t: 'n', v: f(E) })) }); return v[1] ? NaN : v[0]; } catch (e) { return NaN; } };
    }
    case 'w': { const a = closure(n.e, vars), b = cond(n.c, vars); return E => b(E) ? a(E) : NaN; }
    case 't': case 'g': case 'r': { const f = cond(n, vars); return E => f(E) ? 1 : 0; }
  }
  err('That can’t be graphed');
}
function cond(n, vars) {
  if (n.t === 't') return () => n.v;
  if (n.t === 'g') { const a = cond(n.a, vars), b = n.b && cond(n.b, vars); return n.o === 'and' ? E => a(E) && b(E) : n.o === 'or' ? E => a(E) || b(E) : n.o === 'xor' ? E => a(E) !== b(E) : E => !a(E); }
  if (n.t === 'r') { const a = closure(n.a, vars), b = closure(n.b, vars), f = CMP[n.o]; return E => f(a(E), b(E)); }
  err('Expected a condition');
}

Object.assign(K, { STYLE, ALIAS2: ALIAS, UNALIAS: [], CalcError, err, I, S, Bn, Neg, C, L, M, R, T, Q, G, PI, INF, UNDEF, F, isInt, eqAst, kids, mapKids, mapDeep, some, CONSTS, has, syms, isConst, hasFloat, isScalar, subst, pwAst, FN, parse, fmt, toFrac, PREC, NAMES, showName, numText, lin, cadd, csub, cmul, cdiv, cabs, cexp, cln, csqrt, cpow, CF, CMP, rnd, lgamma, gamma, gammp, betai, bisect, ncdf, ntail, npdf, invN, tcdf, tpdf, chicdf, chipdf, fcdf, lchoose, bpdf, ppdf, quad, nderiv, oddRoot, branches, cnum, truth, closure, cond });
})(typeof self !== 'undefined' ? (self.VenusK = self.VenusK || {}) : (globalThis.VenusK = globalThis.VenusK || {}));
