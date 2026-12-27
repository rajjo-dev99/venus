/* Venus engine, part 2: exact algebra. Uses Algebrite for polynomial and symbolic
   work; tidying, solving, integration rules, limits and evaluation live here. */
(function (K) {
'use strict';
const { CalcError, err, I, S, Bn, Neg, C, L, M, R, T, Q, G, PI, INF, UNDEF, F, isInt, eqAst, kids, mapKids, mapDeep, some, CONSTS, has, syms, isConst, hasFloat, isScalar, subst, pwAst, FN, parse, toFrac, lin, showName, cadd, csub, cmul, cdiv, cabs, cpow, CF, CMP, bisect, quad, nderiv, oddRoot, cnum, truth, closure } = K;

/* ---------- bridge to Algebrite ---------- */
const TOALG = { asin: 'arcsin', acos: 'arccos', atan: 'arctan', asinh: 'arcsinh', acosh: 'arccosh', atanh: 'arctanh', ln: 'log', sin: 'sin', cos: 'cos', tan: 'tan', sinh: 'sinh', cosh: 'cosh', tanh: 'tanh', abs: 'abs', sign: 'sgn', erf: 'erf', erfc: 'erfc' };
const FROMALG = Object.fromEntries(Object.entries(TOALG).map(([a, b]) => [b, a]));
const enc = n => 'v_' + [...n].map(ch => /[a-z0-9]/i.test(ch) ? ch : 'zq' + ch.charCodeAt(0).toString(16) + 'q').join('');
const dec = n => n.replace(/^v_/, '').replace(/zq([0-9a-f]+)q/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
function ratStr(v) { // decimal text -> exact fraction text
  let [m, e] = String(v).split(/e/i); e = Number(e || 0); let d = 0;
  if (m.includes('.')) { d = m.length - m.indexOf('.') - 1; m = m.replace('.', ''); }
  m = m.replace(/^0+(?=\d)/, ''); e -= d; return e >= 0 ? m + '0'.repeat(e) : `(${m}/1${'0'.repeat(-e)})`;
}
class Opaque extends Error {} // contains something Algebrite has no notion of
class AlgStop extends Error {} // Algebrite gave up
function toAlg(n) {
  switch (n.t) {
    case 'n': return ratStr(n.v);
    case 's': if (n.n === 'π') return 'pi'; if (n.n === 'e') return 'exp(1)'; if (n.n === 'i') return 'i'; if (n.n === '∞' || n.n === 'undef') throw new Opaque(); return enc(n.n);
    case 'u': return `(-1*(${toAlg(n.a)}))`;
    case 'b':
      if (n.o === '&') throw new Opaque();
      if (n.o === '^') return n.a.t === 's' && n.a.n === 'e' ? `exp(${toAlg(n.b)})` : `((${toAlg(n.a)})^(${toAlg(n.b)}))`;
      return `((${toAlg(n.a)})${n.o}(${toAlg(n.b)}))`;
    case 'c': {
      const a = () => toAlg(n.a[0]);
      switch (n.n) {
        case 'sqrt': return `((${a()})^(1/2))`; case 'exp': return `exp(${a()})`; case 'root': return `((${a()})^(1/(${toAlg(n.a[1] || I(2))})))`;
        case 'log': return `(log(${a()})/log(${n.a[1] ? toAlg(n.a[1]) : 10}))`;
        case 'sec': return `(1/cos(${a()}))`; case 'csc': return `(1/sin(${a()}))`; case 'cot': return `(cos(${a()})/sin(${a()}))`; case '!': return `((${a()})!)`;
      }
      if (TOALG[n.n] && n.a.length === 1) return `${TOALG[n.n]}(${a()})`;
    }
  }
  throw new Opaque();
}
let ALG = null; const cache = new Map();
const setAlgebra = a => { ALG = a; };
function run(s) {
  if (cache.has(s)) return cache.get(s);
  if (!ALG) err('The algebra engine is still loading');
  let r; try { r = String(ALG.run(s)); } catch (e) { r = 'Stop: ' + e.message; }
  if (cache.size > 3000) cache.clear(); cache.set(s, r); return r;
}
function alg(s) {
  const r = run(s);
  if (/divide by zero/i.test(r)) err('Division by zero');
  if (/^\s*$|Stop|Unsupported|syntax error|\?|nil/.test(r)) throw new AlgStop(r);
  return fromAlg(r);
}
function fromAlg(r) {
  const tk = r.match(/\d+(\.\d+)?|[A-Za-z_][A-Za-z0-9_]*|[-+*/^()[\],!=]/g) || []; let p = 0;
  const sum = () => { let a = prod(); while (tk[p] === '+' || tk[p] === '-') { const o = tk[p++]; a = Bn(o, a, prod()); } return a; };
  const prod = () => { let a = un(); while (tk[p] === '*' || tk[p] === '/') { const o = tk[p++]; a = Bn(o, a, un()); } return a; };
  const un = () => { if (tk[p] === '-') { p++; return Neg(un()); } let b = at(); while (tk[p] === '!') { p++; b = C('!', b); } if (tk[p] === '^') { p++; return Bn('^', b, un()); } return b; };
  const at = () => { const t = tk[p++]; if (t === '(') { const e = sum(); p++; return e; } if (/^\d/.test(t)) return { t: 'n', v: t }; if (tk[p] === '(') { p++; const a = []; while (tk[p] !== ')' && p < tk.length) { a.push(sum()); if (tk[p] === ',') p++; } p++; return C(t, ...a); } return S(t); };
  const conv = n => {
    if (n.t === 's') return n.n === 'pi' ? PI : /^v_/.test(n.n) ? S(dec(n.n)) : n;
    n = mapKids(n, conv);
    if (n.t === 'c') { if (n.n === 'exp') return Bn('^', S('e'), n.a[0]); if (n.n === 'factorial') return C('!', n.a[0]); if (FROMALG[n.n]) return { ...n, n: FROMALG[n.n] }; }
    return n;
  };
  return pretty(conv(sum()));
}
/* X('factor(%,%)', tree, 'x') runs an Algebrite command on trees and variable names */
const X = (tpl, ...as) => { let i = 0; return alg(tpl.replace(/%/g, () => { const a = as[i++]; return typeof a === 'string' ? enc(a) : '(' + toAlg(a) + ')'; })); };

/* ---------- tidy exact results ---------- */
const bg = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
function flatSum(n, s, out) { if (n.t === 'b' && (n.o === '+' || n.o === '-')) { flatSum(n.a, s, out); flatSum(n.b, n.o === '-' ? -s : s, out); } else if (n.t === 'u') flatSum(n.a, -s, out); else out.push([s, n]); return out; }
function numRat(n) { // exact rational tree -> [p, q]
  if (isInt(n)) return [BigInt(n.v), 1n]; if (n.t === 'u') { const r = numRat(n.a); return r && [-r[0], r[1]]; }
  if (n.t === 'b' && n.o === '/') { const a = numRat(n.a), b = numRat(n.b); if (a && b && b[0]) { let p = a[0] * b[1], q = a[1] * b[0]; if (q < 0n) { p = -p; q = -q; } const g = bg(p, q) || 1n; return [p / g, q / g]; } }
  return null;
}
const ratAst = (p, q) => { const neg = p < 0n; if (neg) p = -p; const r = q === 1n ? I(p) : Bn('/', I(p), I(q)); return neg ? Neg(r) : r; };
const mulAll = a => a.length ? a.reduce((x, y) => Bn('*', x, y)) : null;
const newProd = () => ({ p: 1n, q: 1n, num: [], den: [] });
function flatProd(n, inv, o) {
  if (n.t === 'u') { o.p = -o.p; return flatProd(n.a, inv, o); }
  if (n.t === 'b' && n.o === '*') { flatProd(n.a, inv, o); return flatProd(n.b, inv, o); }
  if (n.t === 'b' && n.o === '/') { flatProd(n.a, inv, o); return flatProd(n.b, !inv, o); }
  if (isInt(n)) { if (inv) o.q *= BigInt(n.v); else o.p *= BigInt(n.v); return o; }
  const e = n.t === 'b' && n.o === '^' && numRat(n.b);
  if (e && isInt(n.a)) { // powers of whole numbers
    if (n.a.v === '1') return o; let [p, q] = e; if (p < 0n) { p = -p; inv = !inv; } const b = BigInt(n.a.v);
    if (q === 1n && p < 200n) { if (inv) o.q *= b ** p; else o.p *= b ** p; return o; }
    const w = p / q; if (w > 0n && w < 50n) { if (inv) o.q *= b ** w; else o.p *= b ** w; p -= w * q; }
    (inv ? o.den : o.num).push(q === 2n ? C('sqrt', n.a) : Bn('^', n.a, ratAst(p, q))); return o;
  }
  if (e && e[0] < 0n) { const [p, q] = e; return flatProd(p === -1n && q === 1n ? n.a : p === -1n && q === 2n ? C('sqrt', n.a) : Bn('^', n.a, ratAst(-p, q)), !inv, o); }
  (inv ? o.den : o.num).push(n); return o;
}
function sqfree(n) { let s = 1n; for (let k = 2n; k * k <= n && k < 2000n; k++) while (n % (k * k) === 0n) { n /= k * k; s *= k; } return [s, n]; }
const isLn = n => n.t === 'c' && n.n === 'ln';
function buildProd(o) {
  let { p, q, num, den } = o; if (q < 0n) { p = -p; q = -q; } if (q === 0n) err('Division by zero'); if (p === 0n) return I(0);
  let ns = 1n, ds = 1n; const isS = n => n.t === 'c' && n.n === 'sqrt' && isInt(n.a[0]); // merge √a·√b, rationalise 1/√a
  num = num.filter(n => isS(n) ? (ns *= BigInt(n.a[0].v), false) : true); den = den.filter(n => isS(n) ? (ds *= BigInt(n.a[0].v), false) : true);
  if (ds !== 1n) { ns *= ds; q *= ds; } const [so, si] = sqfree(ns); p *= so;
  const g = bg(p, q) || 1n; p /= g; q /= g; if (si !== 1n) num.unshift(C('sqrt', I(si)));
  const li = den.findIndex(n => isLn(n) && isInt(n.a[0])), ni = li < 0 ? -1 : num.findIndex(isLn); // ln a / ln b -> log_b a
  if (ni >= 0) { const b = den[li].a[0]; num[ni] = b.v === '10' ? C('log', num[ni].a[0]) : C('log', num[ni].a[0], b); den.splice(li, 1); }
  const rank = n => n.t === 's' ? (n.n === 'i' ? 2.5 : CONSTS.has(n.n) ? 1 : 2) : n.t === 'c' && n.n === 'sqrt' && isConst(n) ? 0 : n.t === 'b' && n.o === '^' ? (n.a.t === 's' && !CONSTS.has(n.a.n) ? 2 : 3) : n.t === 'b' ? 5 : 4;
  const ord = a => a.map((n, i) => [n, i, rank(n)]).sort((x, y) => x[2] - y[2] || (x[2] === 2 ? lin(x[0]).localeCompare(lin(y[0])) : 0) || x[1] - y[1]).map(x => x[0]);
  num = ord(num); den = ord(den); const neg = p < 0n; if (neg) p = -p;
  const N = mulAll(p !== 1n || !num.length ? [I(p), ...num] : num), dl = q !== 1n ? [I(q), ...den] : den, r = dl.length ? Bn('/', N, mulAll(dl)) : N;
  return neg ? Neg(r) : r;
}
function polyDeg(n) { // rough total degree, only for ordering terms
  if (n.t === 's') return CONSTS.has(n.n) ? 0 : 1; if (n.t === 'u') return polyDeg(n.a);
  if (n.t === 'b') { if (n.o === '*') return polyDeg(n.a) + polyDeg(n.b); if (n.o === '/') return polyDeg(n.a) - polyDeg(n.b); if (n.o === '^') { const r = numRat(n.b); return r ? polyDeg(n.a) * Number(r[0]) / Number(r[1]) : 0; } return Math.max(polyDeg(n.a), polyDeg(n.b)); }
  return n.t === 'c' && n.n === 'sqrt' ? polyDeg(n.a[0]) / 2 : 0;
}
const isMono = n => isConst(n) || n.t === 's' || n.t === 'b' && (n.o === '*' ? isMono(n.a) && isMono(n.b) : n.o === '/' ? isMono(n.a) && isConst(n.b) : n.o === '^' && n.a.t === 's' && isInt(n.b));
const mono = n => { const m = {}, w = n => { if (n.t === 's' && !CONSTS.has(n.n)) m[n.n] = (m[n.n] || 0) + 1; else if (n.t === 'b' && n.o === '^' && n.a.t === 's' && isInt(n.b)) m[n.a.n] = (m[n.a.n] || 0) + +n.b.v; else if (n.t === 'b' && n.o === '*') { w(n.a); w(n.b); } else if (n.t === 'b' && n.o === '/') w(n.a); }; w(n); return m; };
function cmpMono(a, b) { const x = mono(a), y = mono(b); for (const v of [...new Set([...Object.keys(x), ...Object.keys(y)])].sort()) { const d = (y[v] || 0) - (x[v] || 0); if (d) return d; } return 0; }
function pretty(n) {
  if (['n', 's', 'q', 't'].includes(n.t)) return n;
  n = mapKids(n, pretty);
  if (n.t === 'u' || n.t === 'b' && (n.o === '*' || n.o === '/')) return buildProd(flatProd(n, false, newProd()));
  if (n.t === 'b' && n.o === '^') {
    const r = numRat(n.b); if (!r) return n;
    if (r[0] === 0n) return I(1); if (r[0] === 1n && r[1] === 1n) return n.a; if (r[0] === 1n && r[1] === 2n && !isInt(n.a)) return C('sqrt', n.a);
    return buildProd(flatProd(n, false, newProd()));
  }
  if (n.t === 'b' && (n.o === '+' || n.o === '-')) {
    let P = 0n, D = 1n;
    let ts = flatSum(n, 1, []).filter(([s, t]) => { const r = numRat(t); if (!r) return true; P = P * r[1] + BigInt(s) * r[0] * D; D *= r[1]; const g = bg(P, D) || 1n; P /= g; D /= g; return false; });
    ts = ts.map(([s, t], i) => [s, t, isConst(t) ? -1e6 : polyDeg(t), i, isMono(t)]).sort((a, b) => b[2] - a[2] || (a[2] > -1e6 && a[4] && b[4] ? cmpMono(a[1], b[1]) : 0) || a[3] - b[3]);
    if (P !== 0n || !ts.length) ts[ts.length && ts.every(t => has(t[1], 'i')) ? 'unshift' : 'push']([P < 0n ? -1 : 1, ratAst(P < 0n ? -P : P, D)]);
    if (ts.length === 2 && ts[0][0] < 0 && ts[1][0] > 0 && !has(ts[1][1], 'i')) ts.reverse();
    return joinSum(ts);
  }
  return n;
}
const joinSum = ts => { let r = ts[0][0] < 0 ? Neg(ts[0][1]) : ts[0][1]; for (let i = 1; i < ts.length; i++) r = Bn(ts[i][0] < 0 ? '-' : '+', r, ts[i][1]); return r; };
const size = n => 1 + kids(n).reduce((s, k) => s + size(k), 0) + (n.t === 'n' ? n.v.length / 4 : 0);

/* ---------- evaluation context ---------- */
const newCtx = o => Object.assign({ vars: {}, angle: 'rad', mode: 'auto', complex: 'real', digits: 6, depth: 0, warn: [], out: {} }, o);
const CX = { ...newCtx({}), cx: 1, complex: 'rect' }; // internal work: exact, complex allowed, radians
const NONREAL = 'Non-real result. Turn on complex numbers in Settings';
const halfTurn = ctx => ctx.angle === 'deg' ? 180 : ctx.angle === 'grad' ? 200 : 0;
const toRad = (a, ctx) => { const d = halfTurn(ctx); return d ? Bn('/', Bn('*', a, PI), I(d)) : a; };
const fromRad = (a, ctx) => { const d = halfTurn(ctx); return d ? Bn('/', Bn('*', a, I(d)), PI) : a; };
const elt = (f, ...as) => { // apply a scalar function across lists and matrices
  const ls = as.filter(a => a.t === 'l'), ms = as.filter(a => a.t === 'm');
  if (ls.length) { const n = ls[0].a.length; if (ls.some(l => l.a.length !== n)) err('Lists must be the same length'); return L(Array.from({ length: n }, (_, k) => elt(f, ...as.map(a => a.t === 'l' ? a.a[k] : a)))); }
  if (ms.length) { const [r, c] = [ms[0].r.length, ms[0].r[0].length]; if (ms.some(m => m.r.length !== r || m.r[0].length !== c)) err('Matrices must be the same size'); return M(ms[0].r.map((row, y) => row.map((_, x) => elt(f, ...as.map(a => a.t === 'm' ? a.r[y][x] : a))))); }
  return f(...as);
};
const flip = { '<': '>', '>': '<', '≤': '≥', '≥': '≤', '=': '=', '≠': '≠' };
const identity = n => M(Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => I(+(x === y)))));
function matmul(a, b, ctx) { if (a.r[0].length !== b.r.length) err('Matrix sizes don’t match for multiplication'); return M(a.r.map(r => b.r[0].map((_, x) => norm(r.map((v, k) => Bn('*', v, b.r[k][x])).reduce((p, q) => Bn('+', p, q)), ctx)))); }
function binop(o, a, b, ctx) {
  if (o === '&') { const s = v => v.t === 'q' ? v.v : lin(norm(v, ctx), ctx.digits); return Q(s(a) + s(b)); }
  if (a.t === 'q' || b.t === 'q') err('Text can’t be used in arithmetic');
  if (a.t === 't' || b.t === 't' || a.t === 'g' || b.t === 'g') err('True/false can’t be used in arithmetic');
  if (a.t === 'r' && b.t === 'r') { if (a.o !== '=' || b.o !== '=') err('Only equations can be combined'); return R('=', binop(o, a.a, b.a, ctx), binop(o, a.b, b.b, ctx)); }
  if (a.t === 'r' || b.t === 'r') { // do the same to both sides
    const e = a.t === 'r' ? a : b, k = a.t === 'r' ? b : a; let op = e.o; if (op !== '=' && (o === '*' || o === '/') && num(k) < 0) op = flip[op];
    return a.t === 'r' ? R(op, binop(o, a.a, b, ctx), binop(o, a.b, b, ctx)) : R(op, binop(o, a, b.a, ctx), binop(o, a, b.b, ctx));
  }
  if (a.t === 'm' || b.t === 'm') {
    if (a.t === 'l' || b.t === 'l') err('A list and a matrix can’t be combined');
    if (o === '*' && a.t === 'm' && b.t === 'm') return matmul(a, b, ctx);
    if (o === '/' && b.t === 'm') return binop('*', a, FN.inv.f([b], ctx), ctx);
    if (o === '^') {
      const k = b.t === 'm' ? NaN : num(norm(b, ctx)); if (!Number.isInteger(k) || Math.abs(k) > 200) err('Matrix powers must be whole numbers'); if (a.r.length !== a.r[0].length) err('The matrix must be square');
      let r = identity(a.r.length), m = k < 0 ? FN.inv.f([a], ctx) : a; for (let e = Math.abs(k); e; e >>= 1) { if (e & 1) r = matmul(r, m, ctx); if (e > 1) m = matmul(m, m, ctx); } return r;
    }
    if ((o === '+' || o === '-') && !(a.t === 'm' && b.t === 'm')) { // number ± matrix acts on the diagonal
      const m = a.t === 'm' ? a : b, s = a.t === 'm' ? b : a; if (m.r.length !== m.r[0].length) err('Matrices must be the same size'); const d = M(m.r.map((r, y) => r.map((_, x) => x === y ? s : I(0)))); return binop(o, a.t === 'm' ? a : d, b.t === 'm' ? b : d, ctx);
    }
  }
  return elt((x, y) => x.t === 'r' || y.t === 'r' ? binop(o, x, y, ctx) : o === '^' && isInt(x) && x.v === '0' && isInt(y) && y.v === '0' ? UNDEF : Bn(o, x, y), a, b);
}

/* ---------- decimals ---------- */
function cAst(z, ctx, src) {
  let [a, b] = z; if (isNaN(a) || isNaN(b)) return UNDEF;
  if (b !== 0 && Math.abs(b) < 1e-13 * Math.max(1, Math.abs(a))) b = 0; if (b !== 0 && Math.abs(a) < 1e-14 * Math.abs(b)) a = 0;
  if (b === 0) return F(a);
  if (ctx.complex === 'real' && !ctx.cx && !(src && has(src, 'i'))) err(NONREAL);
  if (ctx.complex === 'polar') return Bn('*', F(Math.hypot(a, b)), Bn('^', S('e'), Bn('*', S('i'), F(Math.atan2(b, a)))));
  const im = Math.abs(b) === 1 ? S('i') : Bn('*', F(Math.abs(b)), S('i')); return a === 0 ? (b < 0 ? Neg(im) : im) : Bn(b < 0 ? '-' : '+', F(a), im);
}
function approx(n, ctx) { // replace exact constants by decimals, keep symbols
  if (['q', 't', 'tbl'].includes(n.t)) return n;
  if (['l', 'm', 'r', 'g'].includes(n.t)) return mapKids(n, k => approx(k, ctx));
  if (n.t === 's' && (n.n === '∞' || n.n === 'undef') || n.t === 'u' && n.a.t === 's' && n.a.n === '∞') return n;
  if (isConst(n)) return cAst(cnum(n, ctx.complex !== 'real' ? { $cx: 1 } : null), ctx, n);
  if (n.t === 's') return n;
  if (n.t === 'b' && n.o === '^') return Bn('^', n.a.t === 's' && n.a.n === 'e' ? n.a : approx(n.a, ctx), isInt(n.b) ? n.b : approx(n.b, ctx));
  if (n.t === 'u' || n.t === 'b' && (n.o === '*' || n.o === '/')) {
    let k = [1, 0]; const nu = [], de = [];
    const w = (m, inv) => { if (isConst(m)) { const z = cnum(m); k = inv ? cdiv(k, z) : cmul(k, z); } else if (m.t === 'u') { k = [-k[0], -k[1]]; w(m.a, inv); } else if (m.t === 'b' && m.o === '*') { w(m.a, inv); w(m.b, inv); } else if (m.t === 'b' && m.o === '/') { w(m.a, inv); w(m.b, !inv); } else (inv ? de : nu).push(approx(m, ctx)); }; w(n, false);
    const real = k[1] === 0, neg = real && k[0] < 0, one = real && Math.abs(Math.abs(k[0]) - 1) < 1e-14; let r = mulAll(one && nu.length ? nu : [real ? F(Math.abs(k[0])) : cAst(k, ctx, S('i')), ...nu]); if (de.length) r = Bn('/', r, mulAll(de)); return neg ? Neg(r) : r;
  }
  if (n.t === 'b') {
    let k = [0, 0]; const out = []; for (const [s, t] of flatSum(n, 1, [])) { if (isConst(t)) { const z = cnum(t); k = cadd(k, [s * z[0], s * z[1]]); } else { let a = approx(t, ctx), g = s; if (a.t === 'u') { a = a.a; g = -g; } out.push([g, a]); } }
    if (k[1]) out.push([1, cAst(k, ctx, S('i'))]); else if (k[0]) out.push([Math.sign(k[0]), F(Math.abs(k[0]))]); return out.length ? joinSum(out) : F(0);
  }
  return mapKids(n, k => approx(k, ctx));
}
const ratify = n => mapDeep(n, k => k.t === 'n' && (k.f || /[.e]/.test(k.v)) ? (m => m ? Bn('/', I(m[1]), I(m[2])) : I(ratStr(k.v)))(/^\((\d+)\/(\d+)\)$/.exec(ratStr(k.v))) : k);

/* ---------- normalising a value ---------- */
const zeroDiv = n => some(n, k => k.t === 'b' && k.o === '/' && isConst(k.b) && (() => { try { return cabs(cnum(k.b)) === 0; } catch (e) { return false; } })());
/* plain numbers need no algebra: whole numbers and fractions -> [top, bottom], anything with a decimal result -> 1, everything else -> 0 */
function plain(n) {
  if (n.t === 'n') return n.f ? 1 : /^\d+$/.test(n.v) ? [BigInt(n.v), 1n] : 0; if (n.t === 'u') { const a = plain(n.a); return a === 1 || !a ? a : [-a[0], a[1]]; } if (n.t !== 'b' || n.o === '&') return 0;
  const a = plain(n.a); if (!a) return 0; const b = plain(n.b); if (!b) return 0; if (n.o === '^') { if (a === 1 || b === 1 || b[1] !== 1n || b[0] < 0n || b[0] > 64n || (!a[0] && !b[0])) return 0; return [a[0] ** b[0], a[1] ** b[0]]; } if (a === 1 || b === 1) return n.o === '/' && (b === 1 ? !cnum(n.b)[0] : !b[0]) ? 0 : 1;
  let t, d; if (n.o === '+') { t = a[0] * b[1] + b[0] * a[1]; d = a[1] * b[1]; } else if (n.o === '-') { t = a[0] * b[1] - b[0] * a[1]; d = a[1] * b[1]; } else if (n.o === '*') { t = a[0] * b[0]; d = a[1] * b[1]; } else { if (!b[0]) return 0; t = a[0] * b[1]; d = a[1] * b[0]; if (d < 0n) { t = -t; d = -d; } }
  if (d !== 1n) { let x = t < 0n ? -t : t, y = d; while (y) [x, y] = [y, x % y]; if (x > 1n) { t /= x; d /= x; } } return [t, d];
}
function norm(n, ctx) {
  if (n.t === 'q' || n.t === 't' || n.t === 'tbl' || n.$n) return n;
  if (n.t === 'l' || n.t === 'm') return mapKids(n, k => norm(k, ctx));
  if (n.t === 'r') return relop(n.o, norm(n.a, ctx), norm(n.b, ctx), ctx);
  if (n.t === 'g') {
    const a = norm(n.a, ctx), b = n.b && norm(n.b, ctx);
    if (n.o === 'not') return a.t === 't' ? T(!a.v) : { ...n, a };
    if (a.t === 't' && b.t === 't') return T(n.o === 'and' ? a.v && b.v : n.o === 'or' ? a.v || b.v : a.v !== b.v);
    if (a.t === 't' || b.t === 't') { const k = a.t === 't' ? a : b, o = a.t === 't' ? b : a; if (n.o === 'and') return k.v ? o : k; if (n.o === 'or') return k.v ? k : o; }
    return { ...n, a, b };
  }
  if (n.t === 'n') return n; if (n.t === 's') return ctx.mode === 'approx' && isConst(n) ? approx(n, ctx) : n;
  if (n.t === 'b' || n.t === 'u') { const q = plain(n); if (q === 1) { const v = cnum(n); if (!v[1] && isFinite(v[0])) return F(+v[0].toPrecision(15)); } else if (q && q[1]) return ctx.mode === 'approx' && q[1] !== 1n ? F(Number(q[0]) / Number(q[1])) : ratAst(q[0], q[1]); }
  if (has(n, 'undef')) return UNDEF; if (has(n, '∞')) return infArith(n);
  if (ctx.mode === 'approx' || ctx.mode === 'auto' && hasFloat(n)) {
    if (isConst(n)) { const v = approx(n, ctx); if (zeroDiv(n) && (v.t === 's' || v.t === 'u' && v.a.t === 's')) err('Division by zero'); return v; }
    let e = n; try { e = alg(toAlg(n)); } catch (x) { if (!(x instanceof Opaque || x instanceof AlgStop)) throw x; } return approx(e, ctx);
  }
  return exact(n, ctx);
}
function infArith(n) { try { const z = cnum(n); if (isNaN(z[0])) return UNDEF; if (!isFinite(z[0])) return z[0] > 0 ? INF : Neg(INF); return z[0] === 0 ? I(0) : F(z[0]); } catch (e) { return n; } }
function exact(n, ctx) {
  let s, r; try { s = toAlg(n); } catch (e) { if (!(e instanceof Opaque)) throw e; return mapKids(n, k => isScalar(k) ? exact(k, ctx) : norm(k, ctx)); }
  try { r = alg(s); } catch (e) { if (e instanceof AlgStop) return pretty(n); throw e; }
  if (!ctx.cx && some(n, k => k.t === 'b' && (k.o === '^' && isInt(k.b) && isSum(k.a) || k.o === '*' && (isSum(k.a) || isSum(k.b))))) { // keep (x+1)^2 when that is the shorter form
    try { run('autoexpand=0'); cache.clear(); const q = alg(s); if (size(q) < size(r)) r = q; } catch (e) { /* expanded form */ } finally { ALG.run('autoexpand=1'); cache.clear(); }
  }
  if (some(r, k => k.t === 'c' && k.n === 'abs' && isConst(k) && !has(k, 'i'))) { const q = mapDeep(r, k => k.t === 'c' && k.n === 'abs' && isConst(k) ? (cnum(k.a[0])[0] < 0 ? Neg(k.a[0]) : k.a[0]) : k); try { r = alg(toAlg(q)); } catch (e) { r = pretty(q); } }
  if (isConst(r) && r.t !== 'n') r = surds(r);
  if (!isConst(r) && some(r, k => k.t === 'b' && k.o === '/' && !isConst(k.b))) r = cancel(r);
  if (some(r, k => k.t === 'c' && (k.n === 'sin' || k.n === 'cos') && !isConst(k))) { try { const q = alg(`simplify(${toAlg(r)})`); if (size(q) < size(r)) r = q; } catch (e) { /* keep */ } }
  if (some(r, k => k.t === 'b' && k.o === '^' && k.a.t === 'u' && oddRoot(k.b))) r = pretty(mapDeep(r, k => k.t === 'b' && k.o === '^' && k.a.t === 'u' && oddRoot(k.b) ? (oddRoot(k.b) % 2 ? Neg(Bn('^', k.a.a, k.b)) : Bn('^', k.a.a, k.b)) : k));
  if (ctx.complex === 'real' && !ctx.cx && has(r, 'i') && !has(n, 'i')) err(NONREAL);
  return r;
}
const isSum = n => n.t === 'b' && (n.o === '+' || n.o === '-') && !isConst(n);
function surds(n) { // a/(b±√c): multiply by the conjugate
  return pretty(mapDeep(n, k => {
    if (!(k.t === 'b' && k.o === '/' && some(k.b, x => x.t === 'c' && x.n === 'sqrt'))) return k;
    const d = flatProd(k.b, false, newProd()).num.find(x => x.t === 'b' && (x.o === '+' || x.o === '-')); if (!d) return k;
    try { const cj = Bn(d.o === '+' ? '-' : '+', d.a, d.b), D = X('expand(%*%)', k.b, cj); return some(D, x => x.t === 'c') ? k : X('expand(%*%/%)', k.a, cj, D); } catch (e) { return k; }
  }));
}
function cancel(r) { // cancel common factors of a rational expression
  let best = r;
  try {
    const x = syms(r)[0], s = toAlg(r), q = alg(`simplify(${s})`); if (size(q) <= size(best)) best = q;
    if (some(best, k => k.t === 'b' && k.o === '/' && !isConst(k.b)) && !some(r, k => k.t === 'c')) { const a = toAlg(alg(`rationalize(${s})`)), v = enc(x), f = alg(`factor(numerator(${a}),${v})/factor(denominator(${a}),${v})`); if (size(f) < size(best)) best = f; }
  } catch (e) { /* keep what we have */ }
  return best;
}
function relop(o, a, b, ctx) {
  if (a.t === 'l' || b.t === 'l') return elt((x, y) => relop(o, x, y, ctx), a, b);
  if (a.t === 'q' && b.t === 'q') return T(o === '=' ? a.v === b.v : o === '≠' ? a.v !== b.v : CMP[o](a.v, b.v));
  if (a.t === 'm' && b.t === 'm') { const same = a.r.length === b.r.length && a.r[0].length === b.r[0].length && a.r.every((r, y) => r.every((v, x) => relop('=', v, b.r[y][x], ctx).v === true)); return T(o === '=' ? same : !same); }
  if (isScalar(a) && isScalar(b)) {
    if (isConst(a) && isConst(b)) return T(truth(R(o, a, b)));
    if (o === '=' && !hasFloat(a) && !hasFloat(b)) { try { if (zero(X('simplify(%-%)', a, b))) return T(true); } catch (e) { /* undecided */ } }
  }
  return R(o, a, b);
}
function num(n) { // a plain JS number, or an error
  if (n.t === 'n') return Number(n.v); if (!isScalar(n)) err('Expected a number'); if (!isConst(n)) err(`“${syms(n)[0]}” has no value`);
  const z = cnum(n); if (Math.abs(z[1]) > 1e-10) err('Expected a real number'); return z[0];
}
const nums = n => { if (n.t === 'm') return n.r.flat().map(num); if (n.t !== 'l') err('Expected a list, like {1,2,3}'); return n.a.map(num); };
const nameOf = n => n && n.t === 's' && !CONSTS.has(n.n) ? n.n : err('Expected a variable name');

/* ---------- evaluating a tree ---------- */
const knownIn = vars => (n, varsOnly) => { const v = vars[n]; if (varsOnly) return !!v && !v.params; if (v) return !!v.params; return !!FN[n] || n === 'e'; };
const varVal = (v, ctx) => v.ast || (v.ast = parse(v.src, knownIn(ctx.vars)));
function ev(n, ctx) { if (++ctx.depth > 300) err('That definition refers to itself'); try { return ev1(n, ctx); } finally { ctx.depth--; } }
function ev1(n, ctx) {
  switch (n.t) {
    case 'n': case 'q': case 't': case 'tbl': return n;
    case 's': {
      if (CONSTS.has(n.n) || ctx.free && ctx.free.has(n.n)) return n;
      const v = ctx.vars[n.n]; if (!v) { if (FN[n.n] && n.n.length > 1) err(`${showName(n.n)} needs brackets, like ${FN[n.n].sig}`); return n; }
      if (v.params) err(`${n.n} is a function. Write ${n.n}(${v.params.join(',')})`);
      const a = varVal(v, ctx); return syms(a).some(s => s !== n.n && ctx.vars[s]) ? ev(a, ctx) : a;
    }
    case 'u': { const a = ev(n.a, ctx); return a.t === 'r' ? binop('*', a, Neg(I(1)), ctx) : elt(x => x.t === 't' || x.t === 'q' ? err('Expected a number') : Neg(x), a); }
    case 'b': return binop(n.o, ev(n.a, ctx), ev(n.b, ctx), ctx);
    case 'r': return norm(R(n.o, ev(n.a, ctx), ev(n.b, ctx)), ctx);
    case 'g': { const a = ev(n.a, ctx), b = n.b && ev(n.b, ctx), p = numRat(a), q = b && numRat(b); if (p && p[1] === 1n && (!b || q && q[1] === 1n)) return ratAst(n.o === 'and' ? p[0] & q[0] : n.o === 'or' ? p[0] | q[0] : n.o === 'xor' ? p[0] ^ q[0] : ~p[0], 1n); return norm(b ? G(n.o, a, b) : G(n.o, a), ctx); }
    case 'l': return L(n.a.map(a => ev(a, ctx)));
    case 'm': return M(n.r.map(r => r.map(a => ev(a, ctx))));
    case 'ix': {
      const e = ev(n.e, ctx), ix = n.a.map(a => num(norm(ev(a, ctx), ctx))), g = (a, i) => a[i - 1] || err('That position is outside the list or matrix');
      if (e.t === 'l') return g(e.a, ix[0]); if (e.t === 'm') return ix.length > 1 ? g(g(e.r, ix[0]), ix[1]) : M([g(e.r, ix[0])]); err('Only lists and matrices have positions');
    }
    // falls through
    case 'w': return evWith(n, ctx);
    case 'c': {
      const u = ctx.vars[n.n]; if (u && u.params) return callUser(n, u, ctx);
      const f = FN[n.n]; if (!f) err(`Unknown function “${n.n}”`);
      if (f.min !== undefined && n.a.length < f.min) err(`${showName(n.n)} needs more inputs: ${f.sig}`);
      return f.raw ? f.f(n.a, ctx) : f.f(n.a.map(a => ev(a, ctx)), ctx);
    }
  }
  err(n.t === 'st' || n.t === 'del' ? 'Store can only be used on its own line' : 'Can’t evaluate that');
}
function callUser(n, u, ctx) {
  if (u.params.length !== n.a.length) err(`${n.n} takes ${u.params.length} input${u.params.length > 1 ? 's' : ''}`);
  const as = n.a.map(a => ev(a, ctx)), k = as.findIndex(a => a.t === 'l');
  if (K.isProgram(u.src)) { if (as.every(a => a.t === 'l' || a.t === 'm' || isConst(a))) return K.runFunc(n.n, u, as, ctx); try { return K.runFunc(n.n, u, as, ctx); } catch (e) { if (!(e instanceof CalcError)) throw e; return { ...C(n.n, ...as), run: (...v) => { try { const r = norm(K.runFunc(n.n, u, v.map(F), { ...ctx, mode: 'approx', free: undefined }), ctx); return isConst(r) ? num(r) : NaN; } catch (z) { return NaN; } } }; } }
  if (k >= 0) return L(as[k].a.map((_, i) => ev(C(n.n, ...as.map(a => a.t === 'l' ? a.a[i] || err('Lists must be the same length') : a)), ctx)));
  let b = varVal(u, ctx); u.params.forEach((p, i) => { b = subst(b, p, S('$' + i)); }); u.params.forEach((p, i) => { b = subst(b, '$' + i, as[i]); });
  return ev(b, ctx);
}
function conds(c, out) { if (c.t === 'g' && c.o === 'and') { conds(c.a, out); conds(c.b, out); } else out.push(c); return out; }
function evWith(n, ctx) { // expression | conditions
  const eq = [], ot = [];
  for (const q of conds(n.c, [])) { if (q.t !== 'r') err('Conditions look like x=2 or x>0'); if (q.o === '=' && q.a.t === 's') eq.push([q.a.n, norm(ev(q.b, ctx), ctx)]); else ot.push(R(q.o, norm(ev(q.a, ctx), ctx), norm(ev(q.b, ctx), ctx))); }
  const vars = Object.create(ctx.vars); eq.forEach(([x]) => { vars[x] = undefined; });
  const c2 = { ...ctx, vars, cons: [...(ctx.cons || []), ...ot] }; let r;
  try { r = norm(ev(n.e, c2), c2); } catch (e) { if (!eq.length) throw e; let b = n.e; eq.forEach(([x, v]) => { b = subst(b, x, v); }); return norm(ev(b, c2), c2); }
  eq.forEach(([x, v]) => { r = subst(r, x, v); }); if (eq.length) r = norm(ev(r, { ...c2, angle: 'rad' }), ctx);
  if (ot.length) r = mapDeep(r, k => { // |x| with a known sign
    const s = k.t === 'c' && k.n === 'abs' && ot.find(o => o.a.t === 's' && eqAst(o.a, k.a[0]) && isConst(o.b)); if (!s) return k; const v = num(s.b);
    return (s.o === '>' || s.o === '≥') && v >= 0 ? k.a[0] : (s.o === '<' || s.o === '≤') && v <= 0 ? Neg(k.a[0]) : k;
  });
  return r;
}
/* replace user variables and functions, ready for fast numeric work */
function inline(n, ctx, bound) {
  let d = 0; const BIND = ['d', 'integral', 'nint', 'nderiv', 'sumseq', 'prodseq'], turn = halfTurn(ctx);
  const go = (n, bd) => {
    if (++d > 20000) err('That definition refers to itself');
    if (n.t === 's') { const v = ctx.vars[n.n]; if (!v || bd.includes(n.n)) return n; if (v.params) err(`${n.n} is a function. Write ${n.n}(${v.params.join(',')})`); return go(varVal(v, ctx), [...bd, n.n]); }
    if (n.t !== 'c') return mapKids(n, k => go(k, bd));
    const u = ctx.vars[n.n];
    if (u && u.params) { if (u.params.length !== n.a.length) err(`${n.n} takes ${u.params.length} input${u.params.length > 1 ? 's' : ''}`); if (K.isProgram(u.src)) { const as = n.a.map(a => go(a, bd)); return { ...C('$call', ...as), run: (...v) => { try { const r = norm(K.runFunc(n.n, u, v.map(F), { ...ctx, mode: 'approx' }), ctx); return isConst(r) ? num(r) : NaN; } catch (e) { return NaN; } } }; } let b = varVal(u, ctx); const as = n.a.map(a => go(a, bd)); u.params.forEach((p, i) => { b = subst(b, p, S('$' + i)); }); b = go(b, bd); as.forEach((a, i) => { b = subst(b, '$' + i, a); }); return b; }
    if (BIND.includes(n.n) && n.a[1] && n.a[1].t === 's') return { ...n, a: n.a.map((a, i) => i === 0 ? go(a, [...bd, n.a[1].n]) : i === 1 ? a : go(a, bd)) };
    const a = n.a.map(x => go(x, bd));
    if (turn && /^(sin|cos|tan|sec|csc|cot)$/.test(n.n)) return C(n.n, Bn('*', a[0], F(Math.PI / turn))); if (turn && /^a(sin|cos|tan)$/.test(n.n)) return Bn('*', C(n.n, ...a), F(turn / Math.PI));
    if (n.n === '°') return Bn('*', a[0], F((turn ? turn : Math.PI) / 180));
    return { ...n, a };
  };
  return go(n, bound || []);
}
function compile(src, vars, ctx) { const n = typeof src === 'string' ? parse(src, knownIn(ctx.vars)) : src, f = closure(inline(n, ctx, vars), vars); return (...a) => f(a); }

/* ---------- polynomials ---------- */
const safeExact = n => { try { return exact(n, CX); } catch (e) { if (e instanceof CalcError && /zero/.test(e.message)) throw e; return pretty(n); } };
const zero = n => { if (isInt(n)) return n.v === '0'; if (!isConst(n) || !isScalar(n)) return false; try { return cabs(cnum(n)) < 1e-12; } catch (e) { return false; } };
const isOne = n => isInt(n) && n.v === '1';
function polyOf(n, x) { // coefficients [c0, c1, …] of a polynomial in x, or null
  if (!has(n, x)) return [n]; let e; try { e = X('expand(%)', n); } catch (q) { return null; }
  const out = [];
  for (const [s, t] of flatSum(e, 1, [])) {
    const o = flatProd(t, false, { ...newProd(), p: BigInt(s) }); if (o.den.some(d => has(d, x))) return null; let k = 0; const rest = [];
    for (const f of o.num) { if (!has(f, x)) rest.push(f); else if (f.t === 's') k++; else if (f.t === 'b' && f.o === '^' && f.a.t === 's' && isInt(f.b)) k += +f.b.v; else return null; }
    if (k > 60) return null; (out[k] = out[k] || []).push(buildProd({ ...o, num: rest }));
  }
  for (let i = 0; i < out.length; i++) out[i] = out[i] ? safeExact(out[i].reduce((a, b) => Bn('+', a, b))) : I(0);
  while (out.length > 1 && zero(out[out.length - 1])) out.pop(); return out;
}
function polyRoots(c) { // Durand–Kerner, coefficients low to high
  const d = c.length - 1, a = c.map(v => cdiv(v, c[d])), r = 0.6 * (1 + Math.max(...a.slice(0, d).map(cabs))); let z = Array.from({ length: d }, (_, k) => [r * Math.cos(2 * Math.PI * k / d + 0.4), r * Math.sin(2 * Math.PI * k / d + 0.4)]);
  const P = x => { let y = a[d]; for (let i = d - 1; i >= 0; i--) y = cadd(cmul(y, x), a[i]); return y; };
  for (let it = 0; it < 1000; it++) { let mv = 0; z = z.map((v, k) => { let q = [1, 0]; z.forEach((w, j) => { if (j !== k) q = cmul(q, csub(v, w)); }); const dl = cdiv(P(v), q); if (!isFinite(dl[0])) return [v[0] + 1e-6, v[1] + 1e-6]; mv = Math.max(mv, cabs(dl)); return csub(v, dl); }); if (mv < 1e-15 * r) break; }
  return z.map(v => Math.abs(v[1]) < 1e-7 * Math.max(1, Math.abs(v[0])) ? [v[0], 0] : v);
}
const nroot = (v, n) => { const q = numRat(v); if (q && q[0] > 0n) { const rt = b => { const r = BigInt(Math.round(Math.pow(Number(b), 1 / n))); return r ** BigInt(n) === b ? r : null; }, a = rt(q[0]), b = rt(q[1]); if (a && b) return ratAst(a, b); } return n === 2 ? C('sqrt', v) : Bn('^', v, Bn('/', I(1), I(n))); };

/* ---------- solving one equation f = 0 ----------
   returns {all:true} or [{v: tree, ap: found numerically}] */
const facs = n => flatProd(n, false, newProd()).num.map(g => g.t === 'b' && g.o === '^' && isConst(g.b) ? g.a : g);
function solve1(f, x, ctx) {
  if (!has(f, x)) return zero(f) || (() => { try { return zero(X('simplify(%)', f)); } catch (e) { return false; } })() ? { all: true } : [];
  let nm = f, dn = I(1);
  if (some(f, k => k.t === 'b' && k.o === '/' && has(k.b, x))) { try { const r = toAlg(X('rationalize(%)', f)); nm = alg(`numerator(${r})`); dn = alg(`denominator(${r})`); } catch (e) { /* use as is */ } }
  let fs; const p0 = polyOf(nm, x); if (p0 && p0.length > 2) { try { fs = facs(X('factor(%,%)', nm, x)); } catch (e) { fs = [nm]; } } else fs = p0 ? [nm] : facs(nm);
  let out = []; for (const g of fs) if (has(g, x)) { const r = solveFactor(g, x, ctx, 0); if (r.all) return r; out.push(...r); }
  const seen = new Set(); out = out.filter(r => { const k = lin(r.v); if (seen.has(k)) return false; seen.add(k); return true; });
  const poly = !!polyOf(f, x);
  return out.filter(r => { // drop poles and roots that fail in the original
    if (!isConst(r.v)) return true;
    try { const z = cnum(r.v); if (isNaN(z[0])) return false; if (has(dn, x) && cabs(cnum(dn, { [x]: z })) < 1e-9) return false; if (poly) return true; const y = cnum(f, { [x]: z, $cx: ctx.cx }); return isFinite(y[0]) && cabs(y) < 1e-5 * (1 + cabs(z) ** 2); } catch (e) { return true; }
  });
}
const findNode = (n, p) => p(n) ? n : kids(n).reduce((r, k) => r || findNode(k, p), null);
const replaceNode = (n, a, b) => eqAst(n, a) ? b : mapKids(n, k => replaceNode(k, a, b));
const count = (n, x) => n.t === 's' ? +(n.n === x) : kids(n).reduce((s, k) => s + count(k, x), 0);
function solveFactor(g, x, ctx, d) {
  const p = polyOf(g, x);
  if (p) {
    const n = p.length - 1; if (n === 0) return zero(p[0]) ? { all: true } : [];
    if (n === 1) return [{ v: safeExact(Bn('/', Neg(p[0]), p[1])) }];
    if (n === 2) {
      const [c, b, a] = p, D = safeExact(Bn('-', Bn('^', b, I(2)), Bn('*', I(4), Bn('*', a, c))));
      if (isConst(D)) { const z = cnum(D); if (z[0] < 0 && !z[1] && !ctx.cx) return []; if (cabs(z) < 1e-13) return [{ v: safeExact(Bn('/', Neg(b), Bn('*', I(2), a))) }]; }
      return [-1, 1].map(s => ({ v: quadRoot(b, D, a, s) }));
    }
    const nz = p.map((k, i) => zero(k) ? 0 : i).filter(Boolean), gg = nz.reduce((a, b) => { while (b) [a, b] = [b, a % b]; return a; });
    if (nz.length === 1) return rootN(safeExact(Bn('/', Neg(p[0]), p[n])), n, ctx);
    if (gg > 1) { let q = I(0); p.forEach((k, i) => { if (i % gg === 0) q = Bn('+', q, Bn('*', k, Bn('^', S('$u'), I(i / gg)))); }); const us = solveFactor(q, '$u', ctx, d + 1); if (!us.all && us.every(r => !r.ap)) return us.flatMap(r => rootN(r.v, gg, ctx)); }
    if (p.every(isConst)) return polyRoots(p.map(k => cnum(k))).filter(z => ctx.cx || z[1] === 0).map(z => ({ v: cAst(z, CX), ap: 1 }));
    err('No exact method found for that equation');
  }
  if (d > 4) return numericRoots(g, x, ctx);
  const ab = !ctx.cx && findNode(g, k => k.t === 'c' && k.n === 'abs' && has(k.a[0], x)); // |u|: one case per sign
  if (ab) { const res = []; for (const s of [1, -1]) { const r = solve1(safeExact(replaceNode(g, ab, s > 0 ? ab.a[0] : Neg(ab.a[0]))), x, ctx); if (!r.all) res.push(...r.filter(q => { try { return s * cnum(ab.a[0], { [x]: cnum(q.v) })[0] >= -1e-10; } catch (e) { return true; } })); } return res; }
  if (count(g, x) === 1) { const r = isolate(g, I(0), x, ctx); if (r) return r; }
  for (const [u, h] of repeated(g, x)) { // the same sub-expression repeated: solve for it first
    if (has(h, x) || !polyOf(h, '$u')) continue;
    try { const us = solve1(safeExact(h), '$u', ctx); if (us.all) return us; const res = []; for (const r of us) { const w = solveFactor(pretty(Bn('-', u, r.v)), x, ctx, d + 1); if (w.all) return w; res.push(...w.map(q => ({ v: q.v, ap: q.ap || r.ap }))); } return res; } catch (e) { /* try the next one */ }
  }
  const rt = findNode(g, k => k.t === 'c' && k.n === 'sqrt' && has(k, x)); // isolate a root and square both sides
  if (rt) { const q = polyOf(replaceNode(g, rt, S('$u')), '$u'); if (q && q.length === 2) { try { const r = solve1(safeExact(Bn('-', Bn('*', Bn('^', q[1], I(2)), rt.a[0]), Bn('^', q[0], I(2)))), x, ctx); if (!r.all) return r.filter(z => { try { return cabs(cnum(g, { [x]: cnum(z.v) })) < 1e-7; } catch (e) { return true; } }); } catch (e) { /* numeric */ } } }
  return numericRoots(g, x, ctx);
}
function quadRoot(b, D, a, s) {
  if (!isConst(D)) { try { const o = flatProd(X('factor(%,%)', D, syms(D)[0]), false, newProd()); if (o.den.length === 0 && o.num.length && o.num.every(k => k.t === 'b' && k.o === '^' && isInt(k.b) && +k.b.v % 2 === 0) && o.p > 0n) { const half = mulAll(o.num.map(k => Bn('^', k.a, I(+k.b.v / 2)))); return safeExact(Bn('/', Bn(s < 0 ? '-' : '+', Neg(b), Bn('*', C('sqrt', ratAst(o.p, o.q)), half)), Bn('*', I(2), a))); } } catch (e) { /* general form */ } }
  const e = Bn('/', Bn(s < 0 ? '-' : '+', Neg(b), C('sqrt', D)), Bn('*', I(2), a)); if (isConst(e)) return safeExact(e);
  const nb = pretty(Neg(b)), r = pretty(C('sqrt', D)); return Bn('/', zero(nb) ? (s < 0 ? Neg(r) : r) : Bn(s < 0 ? '-' : '+', nb, r), pretty(Bn('*', I(2), a)));
}
function rootN(v, n, ctx) { // every solution of t^n = v
  if (isConst(v)) {
    const z = cnum(v); if (cabs(z) < 1e-14) return [{ v: I(0) }];
    if (ctx.cx) { if (n === 2) return [Neg(C('sqrt', v)), C('sqrt', v)].map(r => ({ v: safeExact(r) })); const r = Math.pow(cabs(z), 1 / n), t = Math.atan2(z[1], z[0]); return Array.from({ length: n }, (_, k) => ({ v: cAst([r * Math.cos((t + 2 * Math.PI * k) / n), r * Math.sin((t + 2 * Math.PI * k) / n)], CX), ap: 1 })); }
    if (z[1]) return []; if (z[0] < 0) return n % 2 ? [{ v: safeExact(Neg(nroot(safeExact(Neg(v)), n))) }] : [];
  }
  const r = nroot(v, n); return n % 2 ? [{ v: safeExact(r) }] : [{ v: safeExact(Neg(r)) }, { v: safeExact(r) }];
}
function repeated(g, x) {
  const out = [], seen = new Set(), add = (u, h) => { const k = lin(u); if (!seen.has(k + lin(h))) { seen.add(k + lin(h)); out.push([u, h]); } };
  const ex = []; some(g, k => { if (k.t === 'b' && k.o === '^' && !has(k.a, x) && has(k.b, x)) ex.push(k); return false; });
  if (ex.length) { // write every exponential as a power of the simplest one
    const cs = ex.map(k => { const p = polyOf(k.b, x); return p && p.length === 2 && isConst(p[1]) && isConst(k.a) ? { k, r: cnum(p[1])[0] * Math.log(cnum(k.a)[0]), p } : null; });
    if (cs.every(Boolean)) {
      const m = cs.reduce((a, b) => Math.abs(b.r) < Math.abs(a.r) ? b : a);
      if (cs.every(q => Math.abs(q.r / m.r - Math.round(q.r / m.r)) < 1e-9)) { let h = g; for (const q of cs) h = replaceNode(h, q.k, Bn('*', Bn('^', q.k.a, q.p[0]), Bn('^', S('$u'), pwAst(Math.round(q.r / m.r))))); try { h = X('numerator(rationalize(%))', h); } catch (e) { /* as is */ } add(Bn('^', m.k.a, safeExact(Bn('*', m.p[1], S(x)))), h); }
    }
  }
  const fn = []; some(g, k => { if (k.t === 'c' && has(k, x)) fn.push(k); return false; }); for (const u of fn) add(u, replaceNode(g, u, S('$u')));
  const s = fn.find(k => k.n === 'sin'), co = fn.find(k => k.n === 'cos');
  if (s && co && eqAst(s.a, co.a)) { // sin² + cos² = 1, or divide through by cos
    const sq = (h, a, b) => mapDeep(h, k => k.t === 'b' && k.o === '^' && eqAst(k.a, a) && k.b.v === '2' ? Bn('-', I(1), Bn('^', b, I(2))) : k);
    add(s, replaceNode(sq(g, co, s), s, S('$u'))); add(co, replaceNode(sq(g, s, co), co, S('$u')));
    try { const h = X('simplify(%/%)', replaceNode(replaceNode(g, s, Bn('*', S('$u'), S('$c'))), co, S('$c')), '$c'); if (!has(h, '$c')) add(C('tan', s.a[0]), h); } catch (e) { /* no */ }
  }
  return out;
}
const lnAst = v => { const q = numRat(v); if (!q || q[0] <= 0n) return C('ln', v); if (q[0] === q[1]) return I(0); const pw = b => { for (let k = 40; k > 1; k--) { const r = BigInt(Math.round(Math.pow(Number(b), 1 / k))); if (r > 1n && r ** BigInt(k) === b) return Bn('*', I(k), C('ln', I(r))); } return C('ln', I(b)); }; return q[1] === 1n ? pw(q[0]) : q[0] === 1n ? Neg(pw(q[1])) : C('ln', v); };
const TRIGX = [[0, 1], [1, 6], [1, 4], [1, 3], [1, 2], [2, 3], [3, 4], [5, 6], [1, 1], [1, 12], [5, 12], [1, 5], [2, 5]];
function trigInv(f, v) { if (isConst(v)) { const z = cnum(C(f, v)); if (!z[1]) for (const [p, q] of TRIGX) for (const s of [1, -1]) if (Math.abs(z[0] - s * Math.PI * p / q) < 1e-12) return pretty(Bn('/', Bn('*', pwAst(s * p), PI), I(q))); } return C(f, v); }
function isolate(l, r, x, ctx) { // x appears once: undo operations from the outside in
  const work = [[l, r, 0]], out = []; let guard = 0;
  while (work.length) {
    if (++guard > 200) return null; let [n, v, ap] = work.pop(); v = safeExact(v);
    const go = (a, b, p) => work.push([a, b, p || ap]), cv = isConst(v) ? cnum(v) : null, real = !ctx.cx;
    if (n.t === 's') { out.push({ v, ap }); continue; } if (n.t === 'u') { go(n.a, Neg(v)); continue; }
    if (n.t === 'b') {
      const A = has(n.a, x);
      if (n.o === '+') go(A ? n.a : n.b, Bn('-', v, A ? n.b : n.a)); else if (n.o === '-') A ? go(n.a, Bn('+', v, n.b)) : go(n.b, Bn('-', n.a, v));
      else if (n.o === '*') go(A ? n.a : n.b, Bn('/', v, A ? n.b : n.a));
      else if (n.o === '/') { if (A) go(n.a, Bn('*', v, n.b)); else if (!(cv && cabs(cv) === 0)) go(n.b, Bn('/', n.a, v)); }
      else if (n.o === '^') {
        if (!A) { if (cv && real && cv[0] <= 0) continue; go(n.b, n.a.t === 's' && n.a.n === 'e' ? lnAst(v) : Bn('/', lnAst(v), lnAst(n.a))); continue; }
        const q = numRat(n.b); if (!q) { go(n.a, Bn('^', v, Bn('/', I(1), n.b))); continue; }
        let [p, d] = q, w = v; if (p < 0n) { if (cv && cabs(cv) === 0) continue; w = Bn('/', I(1), v); p = -p; } if (d % 2n === 0n && cv && real && cv[0] < 0) continue;
        w = safeExact(d === 1n ? w : Bn('^', w, I(d))); if (p === 1n) go(n.a, w); else rootN(w, Number(p), ctx).forEach(k => go(n.a, k.v, k.ap));
      } else return null;
      continue;
    }
    if (n.t !== 'c') return null;
    const a = n.a[0], N = S('n1'), per = (b, k) => Bn('+', b, Bn('*', Bn('*', I(k), PI), N)), z0 = cv && Math.abs(cv[0]) < 1e-14, z1 = cv && Math.abs(Math.abs(cv[0]) - 1) < 1e-14;
    switch (n.n) {
      case 'sqrt': if (!(cv && real && cv[0] < 0)) go(a, Bn('^', v, I(2))); break;
      case 'ln': go(a, Bn('^', S('e'), v)); break; case 'log': go(a, Bn('^', n.a[1] || I(10), v)); break;
      case 'abs': if (cv && cv[0] < 0) break; go(a, v); if (!z0) go(a, Neg(v)); break;
      case 'sin': case 'cos': {
        if (cv && real && Math.abs(cv[0]) > 1 + 1e-14) break; const s = trigInv('a' + n.n, v);
        if (z0) go(a, per(s, 1)); else { go(a, per(s, 2)); if (!z1) go(a, per(n.n === 'sin' ? Bn('-', PI, s) : Neg(s), 2)); } break;
      }
      case 'tan': go(a, per(trigInv('atan', v), 1)); break;
      case 'asin': case 'acos': case 'atan': case 'asinh': case 'acosh': case 'atanh': go(a, C(n.n.slice(1), v)); break;
      case 'sinh': case 'tanh': go(a, C('a' + n.n, v)); break; case 'cosh': go(a, C('acosh', v)); go(a, Neg(C('acosh', v))); break;
      default: return null;
    }
  }
  return out;
}
/* ---------- numeric search and constraints ---------- */
function bounds(x, ctx) { let lo = -Infinity, hi = Infinity; for (let { o, a, b } of ctx.cons || []) { if (b.t === 's' && b.n === x) { [a, b] = [b, a]; o = flip[o]; } if (a.t !== 's' || a.n !== x || !isConst(b)) continue; const v = num(b); if (o === '>' || o === '≥') lo = Math.max(lo, v); if (o === '<' || o === '≤') hi = Math.min(hi, v); } return [lo, hi]; }
const consOK = (v, x, ctx) => (ctx.cons || []).every(q => { try { return truth(q, { [x]: v }); } catch (e) { return true; } });
function numericRoots(g, x, ctx, lo, hi) {
  if (syms(g).length > 1) err('No exact method found. Give the other variables values first');
  let f; try { f = closure(g, [x]); } catch (e) { err('No exact method found for that equation'); }
  if (lo === undefined) { [lo, hi] = bounds(x, ctx); if (!isFinite(lo)) lo = isFinite(hi) ? hi - 200 : -100; if (!isFinite(hi)) hi = lo + 200; }
  const y = t => f([t]), N = 20000, h = (hi - lo) / N, res = []; let pa = lo, py = y(pa), qy = NaN;
  for (let i = 1; i <= N && res.length < 200; i++) {
    const t = i === N ? hi : lo + (i + 0.137) * h, v = y(t);
    if (py === 0) res.push(pa);
    else if (isFinite(py) && isFinite(v) && v !== 0) {
      if (py < 0 !== v < 0) { const r = bisect(y, pa, t); if (Math.abs(y(r)) <= Math.min(Math.abs(py), Math.abs(v))) res.push(r); }
      else if (Math.abs(py) < Math.abs(qy) && Math.abs(py) <= Math.abs(v)) { let a = pa - h, b = t; for (let k = 0; k < 100; k++) { const p = a + (b - a) / 3, q = b - (b - a) / 3; if (Math.abs(y(p)) < Math.abs(y(q))) b = q; else a = p; } const m = (a + b) / 2; if (Math.abs(y(m)) < 1e-10) res.push(m); }
    }
    qy = py; pa = t; py = v;
  }
  if (py === 0) res.push(pa);
  ctx.warn.push('Found by searching, so there may be more solutions.');
  const u = []; res.forEach(r => { r = Math.abs(r) < 1e-12 ? 0 : r; if (!u.some(q => Math.abs(q - r) < 1e-7 * Math.max(1, Math.abs(r)))) u.push(r); }); return u.map(r => ({ v: F(r), ap: 1 }));
}
function applyCons(rs, x, ctx) { // list periodic answers inside the bounds, drop the rest
  const [lo, hi] = bounds(x, ctx), out = [];
  for (const r of rs) {
    if (has(r.v, 'n1') && isFinite(lo) && isFinite(hi)) for (let k = -400; k <= 400; k++) { const v0 = cnum(r.v, { n1: k })[0], t = 1e-11; if (v0 < lo - t || v0 > hi + t) continue; const z = Math.abs(v0 - lo) < t ? lo : Math.abs(v0 - hi) < t ? hi : v0; if (consOK(z, x, ctx)) out.push({ v: safeExact(subst(r.v, 'n1', pwAst(k))), ap: r.ap }); }
    else if (!isConst(r.v) || consOK(cnum(r.v)[0], x, ctx)) out.push(r);
  }
  return out;
}
const sortRoots = rs => rs.every(r => isConst(r.v)) ? rs.map(r => [r, cnum(r.v)]).sort((a, b) => a[1][0] - b[1][0] || a[1][1] - b[1][1]).map(a => a[0]) : rs;
const orAll = a => a.length ? a.reduce((x, y) => G('or', x, y)) : T(false);
const fin = (v, ctx) => ctx.mode === 'approx' || hasFloat(v) ? approx(v, { ...ctx, cx: 1 }) : v;
function rootsOf(l, r, x, ctx) {
  const fl = ctx.mode === 'auto' && (hasFloat(l) || hasFloat(r)); let f = ratify(Bn('-', l, r)); try { f = exact(f, CX); } catch (e) { /* as is */ }
  let rs = solve1(f, x, ctx); if (rs.all) return rs; if (!ctx.cx) rs = rs.filter(q => !isConst(q.v) || Math.abs(cnum(q.v)[1]) < 1e-10);
  const seen = []; rs = sortRoots(applyCons(rs, x, ctx)).filter(q => { if (!isConst(q.v)) return true; const z = cnum(q.v); if (seen.some(s => cabs(csub(s, z)) < 1e-9 * (1 + cabs(z)))) return false; seen.push(z); return true; });
  return rs.map(q => ({ ...q, v: fl ? approx(q.v, { ...ctx, cx: 1 }) : fin(q.v, ctx) }));
}
function solveIneq(o, l, r, x, ctx) { // test one point in every interval between critical values
  const D = safeExact(ratify(Bn('-', l, r))), c2 = { ...ctx, warn: [] };
  if (syms(D).some(s => s !== x)) { const p = polyOf(D, x); if (p && p.length === 2 && isConst(p[1])) return R(cnum(p[1])[0] < 0 ? flip[o] : o, S(x), safeExact(Bn('/', Neg(p[0]), p[1]))); err('Inequalities need number coefficients'); }
  let pts = []; const add = e => { try { const s = solve1(e, x, c2); if (!s.all) pts.push(...applyCons(s, x, c2).filter(q => isConst(q.v))); } catch (q) { if (!(q instanceof CalcError)) throw q; } };
  add(D); some(ratify(Bn('-', l, r)), k => { if (k.t === 'b' && k.o === '/' && has(k.b, x)) add(k.b); if (k.t === 'c' && ['ln', 'log', 'sqrt'].includes(k.n) && has(k.a[0], x)) add(k.a[0]); return false; });
  const [lo, hi] = bounds(x, ctx); (ctx.cons || []).forEach(q => [q.a, q.b].forEach(e => { if (isConst(e) && [lo, hi].includes(num(e))) pts.push({ v: e }); }));
  const u = []; sortRoots(pts).forEach(p => { const z = cnum(p.v)[0]; if (!u.length || Math.abs(u[u.length - 1].z - z) > 1e-9) u.push({ v: p.v, z }); });
  const f = closure(D, [x]), raw = closure(ratify(Bn('-', l, r)), [x]), ok = t => { const y = f([t]); return isFinite(y) && isFinite(raw([t])) && CMP[o](y, 0) && consOK(t, x, ctx); };
  const okp = q => { let y; try { y = cnum(ratify(Bn('-', l, r)), { [x]: cnum(q.v) }); } catch (e) { return false; } if (!isFinite(y[0]) || Math.abs(y[1]) > 1e-9) return false; return CMP[o](Math.abs(y[0]) < 1e-9 ? 0 : y[0], 0) && consOK(q.z, x, ctx); };
  const out = []; let cur = null;
  for (let i = 0; i <= u.length; i++) {
    const a = u[i - 1], b = u[i], m = a && b ? (a.z + b.z) / 2 : a ? a.z + 1 + Math.abs(a.z) * 0.1 : b ? b.z - 1 - Math.abs(b.z) * 0.1 : 0.12345;
    if (ok(m)) { if (cur) { cur.pt = false; cur.b = b; cur.bc = false; } else cur = { a, ac: false, b, bc: false }; } else if (cur) { out.push(cur); cur = null; }
    if (b) { if (okp(b)) { if (cur) cur.bc = true; else cur = { a: b, ac: true, b, bc: true, pt: true }; } else if (cur) { out.push(cur); cur = null; } }
  }
  if (cur) out.push(cur);
  const v = p => fin(p.v, ctx), xs = S(x);
  return orAll(out.map(k => k.pt ? R('=', xs, v(k.a)) : !k.a && !k.b ? T(true) : !k.a ? R(k.bc ? '≤' : '<', xs, v(k.b)) : !k.b ? R(k.ac ? '≥' : '>', xs, v(k.a)) : { ...G('and', R(k.ac ? '≥' : '>', xs, v(k.a)), R(k.bc ? '≤' : '<', xs, v(k.b))), chain: 1 }));
}
function solveSystem(eqs, xs, ctx) { // substitution; returns one {name: value} per solution
  if (!eqs.length) return [{}]; let best = null;
  eqs.forEach((e, i) => xs.forEach(x => { if (!has(e, x)) return; const p = polyOf(e, x), sc = p ? (p.length === 2 ? (isConst(p[1]) ? 0 : 3) : 10 * p.length) + size(e) / 100 : 1000; if (!best || sc < best.sc) best = { sc, e, i, x }; }));
  if (!best) return eqs.every(e => zero(safeExact(e))) ? [{}] : [];
  const rs = solve1(safeExact(best.e), best.x, { ...ctx, cons: [] }), rest = eqs.filter((_, i) => i !== best.i), out = []; if (rs.all) return solveSystem(rest, xs, ctx);
  for (const r of rs) {
    let sub; try { sub = rest.map(e => { let q = safeExact(subst(e, best.x, r.v)); if (some(q, k => k.t === 'b' && k.o === '/' && syms(k.b).length)) q = X('numerator(rationalize(%))', q); return q; }); } catch (e) { continue; }
    for (const m of solveSystem(sub, xs.filter(x => x !== best.x), ctx)) { let v = r.v; for (const k in m) v = subst(v, k, m[k]); try { v = safeExact(v); if (isConst(v) && !ctx.cx && Math.abs(cnum(v)[1]) > 1e-9) continue; if (hasFloat(v) && isConst(v)) v = cAst(cnum(v), CX); } catch (e) { continue; } out.push({ ...m, [best.x]: v }); }
  }
  return out;
}

/* ---------- calculus ---------- */
function diffN(f, x, k) { let r = f; for (let i = 0; i < k; i++) r = X('d(%,%)', r, x); return r; }
const noInt = r => some(r, k => k.t === 'c' && k.n === 'integral');
function antider(f, x) { // exact antiderivative, or null
  f = pretty(f); if (!has(f, x)) return Bn('*', f, S(x));
  const ts = flatSum(f, 1, []); if (ts.length > 1) { const rs = ts.map(([s, t]) => { const a = antider(t, x); return a && (s < 0 ? Neg(a) : a); }); return rs.every(Boolean) ? rs.reduce((a, b) => Bn('+', a, b)) : tryInt(f, x); }
  const o = flatProd(f, false, newProd()), on = q => has(q, x), nu = o.num.filter(on), de = o.den.filter(on), k = buildProd({ ...o, num: o.num.filter(q => !on(q)), den: o.den.filter(q => !on(q)) });
  if (!isOne(k)) { const a = antider(Bn('/', mulAll(nu) || I(1), mulAll(de) || I(1)), x); return a && Bn('*', k, a); }
  if (nu.length + de.length === 1) { // (ax+b)^p and 1/(ax²+bx+c)
    const sg = nu.length ? 1 : -1, g = nu[0] || de[0]; let b = g, p = pwAst(sg);
    if (g.t === 'b' && g.o === '^' && !on(g.b)) { b = g.a; p = sg < 0 ? Neg(g.b) : g.b; } if (g.t === 'c' && g.n === 'sqrt') { b = g.a[0]; p = ratAst(BigInt(sg), 2n); }
    const c = polyOf(b, x); p = safeExact(p); const inv = p.t === 'u' && isOne(p.a);
    if (c && c.length === 2) { if (inv) return Bn('/', C('ln', C('abs', b)), c[1]); const q = safeExact(Bn('+', p, I(1))); return Bn('/', Bn('^', b, q), Bn('*', c[1], q)); }
    if (c && c.length === 3 && inv) { const D = safeExact(Bn('-', Bn('*', I(4), Bn('*', c[2], c[0])), Bn('^', c[1], I(2)))); if (isConst(D) && cnum(D)[0] > 0) { const s = C('sqrt', D); return Bn('*', Bn('/', I(2), s), C('atan', Bn('/', X('d(%,%)', b, x), s))); } }
  }
  const e = nu.find(n => n.t === 'b' && n.o === '^' && n.a.t === 's' && n.a.n === 'e'), tr = nu.find(n => n.t === 'c' && (n.n === 'sin' || n.n === 'cos')); // e^(ax)·sin(bx)
  if (e && tr && nu.length === 2 && !de.length) { const a = polyOf(e.b, x), b = polyOf(tr.a[0], x); if (a && b && a.length === 2 && b.length === 2) { const A = a[1], B = b[1], s = C('sin', tr.a[0]), c = C('cos', tr.a[0]); return Bn('/', Bn('*', e, tr.n === 'sin' ? Bn('-', Bn('*', A, s), Bn('*', B, c)) : Bn('+', Bn('*', A, c), Bn('*', B, s))), Bn('+', Bn('^', A, I(2)), Bn('^', B, I(2)))); } }
  if (de.length && !some(f, q => q.t === 'c' || q.t === 'b' && q.o === '^' && !isInt(q.b))) { // rational function
    const pf = partfrac(f, x); if (pf && flatSum(pf, 1, []).length > 1) { const a = antider(pf, x); if (a) return a; }
    const D = mulAll(de), dp = polyOf(D, x), np = polyOf(mulAll(nu) || I(1), x);
    if (dp && np && dp.length === 3 && np.length === 2) { const h = safeExact(Bn('/', np[1], Bn('*', I(2), dp[2]))), rest = safeExact(Bn('-', np[0], Bn('*', h, dp[1]))), l = Bn('*', h, C('ln', C('abs', D))); if (zero(rest)) return l; const a = antider(Bn('/', rest, D), x); if (a) return Bn('+', l, a); }
  }
  return tryInt(f, x);
}
function tryInt(f, x) {
  try {
    const r = X('integral(%,%)', f, x); if (noInt(r) || has(r, 'i')) return usub(f, x);
    const own = []; some(f, k => { if (isLn(k)) own.push(lin(k)); return false; }); return mapDeep(r, k => isLn(k) && has(k, x) && !own.includes(lin(k)) ? C('ln', C('abs', k.a[0])) : k);
  } catch (e) { if (e instanceof AlgStop || e instanceof Opaque || e instanceof CalcError) return usub(f, x); throw e; }
}
function usub(f, x) { // f = h(g(x))·g′(x)
  if (x === '$w') return null; const cs = [], seen = new Set();
  some(f, k => { if (has(k, x)) { if (k.t === 'c') cs.push(k.a[0], k); if (k.t === 'b' && k.o === '^') cs.push(k.b, k.a); if (k.t === 'b' && (k.o === '+' || k.o === '-')) cs.push(k); } return false; });
  for (const g of cs) { if (!has(g, x) || g.t === 's' || seen.has(lin(g))) continue; seen.add(lin(g)); try { const h = replaceNode(safeExact(X('simplify(%/%)', f, diffN(g, x, 1))), safeExact(g), S('$w')); if (has(h, x)) continue; const a = antider(h, '$w'); if (a) return subst(a, '$w', g); } catch (e) { /* next */ } }
  return null;
}
function partfrac(f, x) {
  try {
    const r = toAlg(X('rationalize(%)', f)), Np = alg(`numerator(${r})`), D = alg(`denominator(${r})`), N = polyOf(Np, x), dp = polyOf(D, x); if (!N || !dp || dp.length < 2) return null;
    let q = I(0), rem = Np; if (N.length >= dp.length) { q = X('quotient(%,%,%)', Np, D, x); rem = X('expand(%-%*%)', Np, q, D); if (zero(rem)) return q; }
    const o = flatProd(X('factor(%,%)', D, x), false, newProd()), k0 = buildProd({ ...o, num: o.num.filter(n => !has(n, x)) }), fs = o.num.filter(n => has(n, x)).map(n => n.t === 'b' && n.o === '^' ? [n.a, +n.b.v] : [n, 1]);
    const Dn = fs.map(([b, k]) => Bn('^', b, I(k))).reduce((a, b) => Bn('*', a, b)), deg = polyOf(Dn, x).length - 1, terms = []; let un = 0;
    for (const [b, k] of fs) { const d = polyOf(b, x).length - 1; for (let j = 1; j <= k; j++) terms.push({ b, j, vs: Array.from({ length: d }, () => un++) }); }
    const rows = Array.from({ length: deg }, () => Array.from({ length: un + 1 }, () => I(0))); // match coefficients
    for (const t of terms) t.vs.forEach((v, e) => polyOf(fs.reduce((q, [b, k]) => Bn('*', q, Bn('^', b, I(b === t.b ? k - t.j : k))), Bn('^', S(x), I(e))), x).forEach((c, i) => { rows[i][v] = c; }));
    polyOf(Bn('/', rem, k0), x).forEach((c, i) => { rows[i][un] = c; }); const sol = rref(M(rows), CX).r.map(r => r[un]), parts = zero(q) ? [] : [q];
    for (const t of terms) { const nm = safeExact(t.vs.map((v, e) => Bn('*', sol[v], Bn('^', S(x), I(e)))).reduce((a, b) => Bn('+', a, b))); if (!zero(nm)) parts.push(pretty(Bn('/', nm, Bn('^', t.b, I(t.j))))); }
    return parts.reduce((a, b) => b.t === 'u' ? Bn('-', a, b.a) : Bn('+', a, b));
  } catch (e) { return null; }
}
const attempt0 = g => { try { return g(); } catch (e) { return null; } };
function limit(f, x, a, dir, ctx, depth) {
  depth = depth || 0; f = safeExact(f); const inf = has(a, '∞'), sgn = a.t === 'u' ? -1 : 1; if (!has(f, x)) return f;
  if (!inf && !some(f, k => k.t === 'c' && ['floor', 'ceiling', 'sign', 'abs', 'when', 'piecewise'].includes(k.n))) { try { const v = exact(subst(f, x, a), CX); if (!isConst(v) || isFinite(cnum(v)[0])) return v; } catch (e) { /* 0/0 and friends */ } }
  let fn = null; try { fn = closure(f, [x]); } catch (e) { /* symbolic */ }
  const near = s => Array.from({ length: 6 }, (_, k) => fn([inf ? sgn * Math.pow(10, k + 2) : cnum(a)[0] + s * Math.pow(10, -k - 2)]));
  const read = ys => { const g = ys.filter(y => !isNaN(y)); if (g.length < 3) return NaN; const l = g.slice(-3), grow = s => s * l[0] > 1 && l[1] / l[0] > 1.5 && l[2] / l[1] > 1.5; if (l.every(y => y === Infinity) || grow(1)) return Infinity; if (l.every(y => y === -Infinity) || grow(-1)) return -Infinity; const i = Math.min(3, g.length - 1); return Math.abs(g[i] - g[i - 1]) < 1e-2 * Math.max(1, Math.abs(g[i])) ? g[i] : NaN; };
  let est = null; if (fn) { if (inf) est = read(near(1)); else { const p = read(near(1)), m = read(near(-1)); est = dir > 0 ? p : dir < 0 ? m : p === m || Math.abs(p - m) < 0.02 * Math.max(1, Math.abs(p)) ? p : NaN; if (!dir && isNaN(est)) return UNDEF; } if (est === Infinity) return INF; if (est === -Infinity) return Neg(INF); }
  const good = v => v && v !== UNDEF && (est === null || isNaN(est) || isConst(v) && !has(v, '∞') && Math.abs(cnum(v)[0] - est) < 0.02 * Math.max(1, Math.abs(est)));
  const attempt = g => { try { const v = g(); return good(v) ? v : null; } catch (e) { return null; } }; let v = null;
  if (inf) { // tan⁻¹, erf and tanh settle to a constant
    const k = findNode(f, q => q.t === 'c' && ['atan', 'erf', 'tanh'].includes(q.n) && has(q, x)), l = k && attempt0(() => limit(k.a[0], x, a, dir, ctx, depth + 1));
    if (l && has(l, '∞')) { const c = k.n === 'atan' ? Bn('/', PI, I(2)) : I(1); return limit(replaceNode(f, k, l.t === 'u' ? Neg(c) : c), x, a, dir, ctx, depth); }
  }
  if (depth < 6) {
    if (inf) v = attempt(() => { const g = safeExact(subst(f, x, Bn('/', I(1), S('$t')))); return some(g, k => k.t === 'c' && k.n !== 'sqrt' || k.t === 'b' && k.o === '^' && !isInt(k.b)) ? null : exact(subst(g, '$t', I(0)), CX); });
    if (!v && f.t === 'b' && f.o === '^' && has(f.b, x)) v = attempt(() => { const l = limit(Bn('*', f.b, C('ln', f.a)), x, a, dir, ctx, depth + 1); return l && (has(l, '∞') ? (l.t === 'u' ? I(0) : null) : safeExact(Bn('^', S('e'), l))); });
    if (!v) v = attempt(() => { const r = toAlg(X('rationalize(%)', f)), N = alg(`numerator(${r})`), D = alg(`denominator(${r})`); if (!has(D, x)) return null; const p = polyOf(N, x), q = polyOf(D, x); if (inf && p && q) return p.length < q.length ? I(0) : p.length === q.length ? safeExact(Bn('/', p[p.length - 1], q[q.length - 1])) : null; return limit(Bn('/', diffN(N, x, 1), diffN(D, x, 1)), x, a, dir, ctx, depth + 1); });
    if (!v && f.t === 'b' && f.o === '*') for (const [p, q] of polyOf(f.a, x) ? [[f.b, f.a], [f.a, f.b]] : [[f.a, f.b], [f.b, f.a]]) v = v || attempt(() => limit(Bn('/', diffN(p, x, 1), diffN(Bn('/', I(1), q), x, 1)), x, a, dir, ctx, depth + 3));
    if (!v && f.t === 'b' && (f.o === '+' || f.o === '-')) v = attempt(() => { const p = limit(f.a, x, a, dir, ctx, depth + 1), q = limit(f.b, x, a, dir, ctx, depth + 1); return p && q && !has(p, '∞') && !has(q, '∞') ? safeExact(Bn(f.o, p, q)) : null; });
    if (!v && inf && est !== null && Math.abs(est) < 1e-5) v = I(0);
  }
  if (v || depth) return v; if (est === null || isNaN(est)) return UNDEF;
  const best = near(dir < 0 ? -1 : 1)[3], fr = toFrac(best, 1e-7); ctx.warn.push('Estimated numerically.'); return fr && fr[1] < 1000 ? F(fr[0] / fr[1]) : F(best);
}
function powerSum(j, n) { // Σ i^j for i = 1..n, by interpolation
  const pts = [[0n, 0n]]; let acc = 0n, s = I(0); for (let i = 1n; i <= BigInt(j + 1); i++) { acc += i ** BigInt(j); pts.push([i, acc]); }
  for (const [xi, yi] of pts) { if (!yi) continue; let t = I(yi), d = 1n; for (const [xk] of pts) if (xk !== xi) { t = Bn('*', t, Bn('-', n, I(xk))); d *= xi - xk; } s = Bn('+', s, Bn('*', t, ratAst(d < 0n ? -1n : 1n, d < 0n ? -d : d))); } return s;
}
function sumClosed(f, k, a, b) { // closed form for polynomial and geometric terms
  const p = polyOf(f, k);
  if (p) { let s = I(0); p.forEach((c, j) => { if (!zero(c)) s = Bn('+', s, Bn('*', c, Bn('-', powerSum(j, b), powerSum(j, Bn('-', a, I(1)))))); }); const x = syms(b)[0] || syms(a)[0]; const e = X('expand(%)', s); return x ? X('factor(%,%)', e, x) : safeExact(e); }
  const r = ratio(f, k); return r && safeExact(Bn('/', Bn('*', subst(f, k, a), Bn('-', I(1), Bn('^', r, Bn('+', Bn('-', b, a), I(1))))), Bn('-', I(1), r)));
}
const ratio = (f, k) => { try { const r = X('simplify(%/%)', subst(f, k, Bn('+', S(k), I(1))), f); return has(r, k) ? null : r; } catch (e) { return null; } };
const sizeMin = (...a) => a.filter(Boolean).reduce((x, y) => size(y) < size(x) ? y : x);
function tidy(n) { // the shortest of several equivalent forms
  const c = [n], x = syms(n)[0]; for (const op of ['simplify(%)', 'expand(%)', ...(x ? ['factor(%,%)'] : [])]) { try { const r = X(op, n, x); if (!some(r, k => k.t === 'c' && /simplify|factor|expand/.test(k.n))) c.push(r); } catch (e) { /* skip */ } } return sizeMin(...c);
}

/* ---------- linear algebra ---------- */
function rref(m, ctx, refOnly) {
  const fl = ctx.mode === 'approx' || hasFloat(m), a = m.r.map(r => r.map(v => fl ? num(v) : safeExact(v))), R0 = a.length, W = a[0].length; let r = 0;
  const Z = v => fl ? Math.abs(v) < 1e-11 : zero(v), mu = (x, y) => fl ? x * y : Bn('*', x, y), sb = (x, y) => fl ? x - y : safeExact(Bn('-', x, y)), dv = (x, y) => fl ? x / y : safeExact(Bn('/', x, y));
  for (let k = 0; k < W && r < R0; k++) {
    let p = -1; if (fl) { let mx = 1e-11; for (let i = r; i < R0; i++) if (Math.abs(a[i][k]) > mx) { mx = Math.abs(a[i][k]); p = i; } } else p = a.findIndex((q, i) => i >= r && !Z(q[k])); if (p < 0) continue;
    [a[p], a[r]] = [a[r], a[p]]; const pv = a[r][k]; a[r] = a[r].map(v => dv(v, pv)); for (let i = refOnly ? r + 1 : 0; i < R0; i++) if (i !== r && !Z(a[i][k])) { const f = a[i][k]; a[i] = a[i].map((v, j) => sb(v, mu(f, a[r][j]))); } r++;
  }
  const o = M(a.map(q => q.map(v => fl ? F(Math.abs(v) < 1e-13 ? 0 : v) : v))); o.rank = r; return o;
}
const square = m => { if (m.r.length !== m.r[0].length) err('The matrix must be square'); return m.r.length; };
function det(m, ctx) {
  const n = square(m); if (!hasFloat(m) && ctx.mode !== 'approx') return n === 1 ? m.r[0][0] : alg(`det([${m.r.map(r => '[' + r.map(toAlg).join(',') + ']').join(',')}])`);
  const a = m.r.map(r => r.map(num)); let d = 1; for (let k = 0; k < n; k++) { let p = k; for (let i = k; i < n; i++) if (Math.abs(a[i][k]) > Math.abs(a[p][k])) p = i; if (a[p][k] === 0) return F(0); if (p !== k) { [a[p], a[k]] = [a[k], a[p]]; d = -d; } d *= a[k][k]; for (let i = k + 1; i < n; i++) { const f = a[i][k] / a[k][k]; for (let j = k; j < n; j++) a[i][j] -= f * a[k][j]; } } return F(d);
}
function inv(m, ctx) { const n = square(m); const d = det(m, ctx); if (zero(d)) err('Singular matrix: it has no inverse'); if (n === 2) { const [[a, b], [c, e]] = m.r; return M([[Bn('/', e, d), Bn('/', Neg(b), d)], [Bn('/', Neg(c), d), Bn('/', a, d)]].map(r => r.map(v => norm(v, ctx)))); } return M(rref(M(m.r.map((q, y) => [...q, ...identity(n).r[y]])), ctx).r.map(q => q.slice(n))); }
function eigvals(m, ctx) { square(m); const cp = det(M(m.r.map((r, y) => r.map((v, x) => x === y ? Bn('-', ratify(v), S('$l')) : ratify(v)))), { ...ctx, mode: 'exact' }); return sortRoots(solve1(safeExact(cp), '$l', { ...CX, warn: [] })).map(r => r.v); }

Object.assign(K, { Opaque, AlgStop, setAlgebra, alg, toAlg, X, bg, flatSum, flatProd, newProd, buildProd, numRat, ratAst, mulAll, pretty, size, newCtx, CX, NONREAL, halfTurn, toRad, fromRad, elt, flip, identity, matmul, binop, cAst, approx, ratify, norm, infArith, exact, surds, relop, num, nums, nameOf, knownIn, varVal, ev, conds, inline, compile, safeExact, zero, isOne, polyOf, nroot, solve1, solveFactor, lnAst, trigInv, numericRoots, bounds, sortRoots, orAll, fin, rootsOf, solveIneq, solveSystem, diffN, antider, partfrac, limit, sumClosed, ratio, sizeMin, tidy, rref, det, inv, eigvals });
})(typeof self !== 'undefined' ? self.VenusK : globalThis.VenusK);
