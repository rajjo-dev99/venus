/* Venus engine, part 3: the function catalogue, statistics, and the public evaluate(). */
(function (K, root) {
'use strict';
const { CalcError, err, I, S, Bn, Neg, C, L, M, R, T, Q, G, PI, INF, UNDEF, F, isInt, mapKids, mapDeep, some, CONSTS, has, syms, isConst, hasFloat, subst, pwAst, FN, parse, fmt, toFrac, NAMES, showName, lin, cabs, CF, bisect, ncdf, ntail, npdf, invN, tcdf, tpdf, chicdf, chipdf, fcdf, bpdf, ppdf, quad, nderiv, cnum, closure, Opaque, AlgStop, alg, toAlg, X, bg, flatSum, flatProd, newProd, buildProd, numRat, ratAst, mulAll, pretty, size, newCtx, CX, NONREAL, halfTurn, toRad, fromRad, elt, identity, binop, cAst, approx, ratify, norm, infArith, exact, surds, num, nums, nameOf, knownIn, varVal, ev, conds, safeExact, zero, isOne, polyOf, nroot, solve1, solveFactor, lnAst, trigInv, numericRoots, bounds, orAll, fin, rootsOf, solveIneq, solveSystem, diffN, antider, partfrac, limit, sumClosed, ratio, sizeMin, tidy, rref, det, inv, eigvals } = K;

const keep = n => ({ ...n, $n: 1 }); // already in final form
const raw = { raw: 1 }; // receives unevaluated inputs
const def = (name, cat, sig, desc, f, o) => { const k = name.toLowerCase(); FN[k] = { f, cat, sig, desc, ...(o || {}) }; if (!NAMES[k]) NAMES[k] = name; };
const each = (name, cat, sig, desc, f, min) => def(name, cat, sig, desc, (a, ctx) => elt((...v) => f(...v, ctx), ...a), { min: min || 1 });
const nfun = (name, cat, sig, desc, f, min) => def(name, cat, sig, desc, (a, ctx) => elt((...v) => F(f(...v.map(x => num(norm(x, ctx))))), ...a), { min: min || 1, num: f });
const N = (a, ctx) => num(norm(ev(a, ctx), ctx));
const exactCtx = ctx => ({ ...ctx, mode: 'exact' });
const deepMap = (a, f) => a.t === 'l' || a.t === 'm' ? mapKids(a, k => deepMap(k, f)) : f(a);

/* ---------- number ---------- */
def('approx', 'Number', 'approx(expr)', 'Decimal value', (a, ctx) => approx(norm(ev(a[0], exactCtx(ctx)), exactCtx(ctx)), ctx), { raw: 1, min: 1 });
const fracOf = v => { const r = numRat(v); if (r && r[1] < 1000000n) return ratAst(...r); const z = cnum(v), f = !z[1] && toFrac(z[0], 1e-11); return f ? ratAst(BigInt(f[0]), BigInt(f[1])) : exact(v, CX); };
const toExact = a => keep(deepMap(a, n => { const v = ratify(n); return isConst(v) && hasFloat(n) ? fracOf(v) : exact(v, CX); }));
each('exact', 'Number', 'exact(expr)', 'Exact fraction or symbolic value', (x) => toExact(x));
def('todecimal', 'Number', 'value▶Decimal', 'Show as a decimal', (a, ctx) => FN.approx.f(a, ctx), raw);
for (const k of ['tofrac', 'toexact']) def(k, 'Number', 'value▶Frac', 'Show as a fraction', ([a]) => toExact(a), k === 'toexact' ? { hidden: 1 } : {});
each('torad', 'Number', 'value▶Rad', 'Degrees to radians', x => Bn('/', Bn('*', x, PI), I(180))); each('todd', 'Number', 'value▶DD', 'Radians to degrees', x => Bn('/', Bn('*', x, I(180)), PI));
const reim = (v) => { const p = [[], []]; try { for (const [s, t] of flatSum(X('expand(%)', v), 1, [])) { const o = flatProd(t, false, newProd()), k = o.num.filter(q => q.t === 's' && q.n === 'i').length; if (some(t, q => q.t === 'b' && q.o === '^' && has(q, 'i')) || some(t, q => q.t === 'c' && has(q, 'i')) || o.den.some(q => has(q, 'i'))) throw 0; const w = buildProd({ ...o, num: o.num.filter(q => !(q.t === 's' && q.n === 'i')) }); p[k % 2].push(s < 0 ? Neg(w) : w); } return p.map(a => a.length ? safeExact(a.reduce((x, y) => Bn('+', x, y))) : I(0)); } catch (e) { const z = cnum(v); return [F(z[0]), F(z[1])]; } };
const cxn = (x, ctx) => norm(x, { ...ctx, cx: 1 });
each('abs', 'Number', 'abs(x)', 'Absolute value', (x, ctx) => { if (!has(x, 'i')) return C('abs', x); const [a, b] = reim(cxn(x, ctx)); return C('sqrt', norm(Bn('+', Bn('^', a, I(2)), Bn('^', b, I(2))), ctx)); });
each('sqrt', 'Number', '√(x)', 'Square root', x => C('sqrt', x));
def('root', 'Number', 'root(x,n)', 'nth root', ([x, n], ctx) => elt((x, n) => { const k = norm(n, ctx), q = isInt(k) && numRat(norm(x, ctx)); if (q && q[0] < 0n && +k.v % 2) return Neg(nroot(ratAst(-q[0], q[1]), +k.v)); if (q && q[0] > 0n) return nroot(ratAst(...q), +k.v); return Bn('^', x, Bn('/', I(1), n)); }, x, n || I(2)), { min: 1 });
const intFold = (a, ctx, f) => ratAst((a.length === 1 && a[0].t === 'l' ? a[0].a : a).map(x => { const r = numRat(norm(x, ctx)); if (!r || r[1] !== 1n) err('Use whole numbers'); return r[0]; }).reduce(f), 1n);
def('gcd', 'Number', 'gcd(a,b)', 'Highest common factor', (a, ctx) => intFold(a, ctx, bg), { min: 1 }); def('lcm', 'Number', 'lcm(a,b)', 'Lowest common multiple', (a, ctx) => intFold(a, ctx, (x, y) => x && y ? (x * y < 0n ? -x * y : x * y) / bg(x, y) : 0n), { min: 1 });
each('mod', 'Number', 'mod(a,b)', 'Remainder', (x, y, ctx) => { const p = numRat(norm(x, ctx)), q = numRat(norm(y, ctx)); if (!p || !q) return C('mod', x, y); if (!q[0]) return x; const n = p[0] * q[1], d = q[0] * p[1], g = q[1] * p[1]; let r = n % d; if (r && r < 0n !== d < 0n) r += d; const z = bg(r, g) || 1n; return ratAst(r / z, g / z); }, 2);
const floorQ = (p, q) => p >= 0n ? p / q : -((-p + q - 1n) / q);
for (const [n, d, f] of [['floor', 'Round down', floorQ], ['ceiling', 'Round up', (p, q) => -floorQ(-p, q)], ['iPart', 'Whole-number part', (p, q) => p / q]]) each(n, 'Number', n + '(x)', d, (x, ctx) => { const v = norm(x, ctx); if (!isConst(v)) return C(n.toLowerCase(), v); const r = numRat(ratify(v)); if (r) return ratAst(f(...r), 1n); return pwAst(CF[n.toLowerCase()](cnum(v))[0]); });
each('fPart', 'Number', 'fPart(x)', 'Fraction part', (x, ctx) => { const v = norm(x, ctx); return isConst(v) ? Bn('-', v, pwAst(CF.ipart(cnum(v))[0])) : C('fpart', v); });
def('round', 'Number', 'round(x,places)', 'Round to decimal places', ([a, d], ctx) => elt(x => F(cnum(C('round', norm(x, ctx), d ? norm(d, ctx) : I(0)))[0]), a), { min: 1 });
each('sign', 'Number', 'sign(x)', '−1, 0 or 1', (x, ctx) => { const v = norm(x, ctx); return isConst(v) ? pwAst(Math.sign(num(v))) : C('sign', v); });
each('isPrime', 'Number', 'isPrime(n)', 'Is it prime?', (x, ctx) => { const n = num(norm(x, ctx)); if (!Number.isInteger(n) || n < 2) return T(false); for (let k = 2; k * k <= n; k++) if (n % k === 0) return T(false); return T(true); });
each('comDenom', 'Number', 'comDenom(expr)', 'Single fraction over a common denominator', (x, ctx) => keep(X('rationalize(%)', norm(x, exactCtx(ctx)))));
each('getNum', 'Number', 'getNum(expr)', 'Numerator', (x, ctx) => alg(`numerator(${toAlg(X('rationalize(%)', norm(x, ctx)))})`)); each('getDenom', 'Number', 'getDenom(expr)', 'Denominator', (x, ctx) => alg(`denominator(${toAlg(X('rationalize(%)', norm(x, ctx)))})`));
each('exp', 'Number', 'exp(x)', 'e to the power x', x => Bn('^', S('e'), x));
each('ln', 'Number', 'ln(x)', 'Natural logarithm', (x, ctx) => { const v = norm(x, ctx); if (!isConst(v)) return C('ln', v); const z = cnum(v); if (cabs(z) === 0) return Neg(INF); if (z[0] < 0 && !z[1]) { if (ctx.complex === 'real') err(NONREAL); return Bn('+', C('ln', Neg(v)), Bn('*', S('i'), PI)); } return lnAst(v); });
def('log', 'Number', 'log(x,base)', 'Logarithm, base 10 if none is given', ([a, b], ctx) => elt((x, b) => {
  const v = norm(x, ctx), w = norm(b, ctx); if (!isConst(v) || !isConst(w)) return C('log', v, w); const p = cnum(v)[0], q = cnum(w)[0]; if (p === 0) return Neg(INF); if (p < 0 && ctx.complex === 'real') err(NONREAL);
  const f = !hasFloat(v) && !hasFloat(w) && toFrac(Math.log(p) / Math.log(q), 1e-13); return f && f[1] < 50 && Math.abs(Math.pow(q, f[0] / f[1]) - p) < 1e-10 * p ? ratAst(BigInt(f[0]), BigInt(f[1])) : C('log', v, w);
}, a, b || I(10)), { min: 1 });

/* ---------- trigonometry ---------- */
const exactTan = v => { if (hasFloat(v)) return null; const q = toFrac(cnum(v)[0] / Math.PI, 1e-13); if (!q || ![1, 2, 3, 4, 6].includes(q[1])) return null; const t = Math.tan(q[0] / q[1] * Math.PI); for (const [x, e] of [[0, I(0)], [1, I(1)], [Math.sqrt(3), C('sqrt', I(3))], [1 / Math.sqrt(3), Bn('/', C('sqrt', I(3)), I(3))]]) { if (Math.abs(t - x) < 1e-12) return e; if (Math.abs(t + x) < 1e-12) return Neg(e); } return null; };
for (const [n, d] of [['sin', 'Sine'], ['cos', 'Cosine'], ['tan', 'Tangent'], ['sec', 'Secant'], ['csc', 'Cosecant'], ['cot', 'Cotangent']]) each(n, 'Trigonometry', n + '(x)', d, (x, ctx) => {
  const v = toRad(x, ctx); if (isConst(v) && !has(v, 'i') && !has(v, '∞')) { const t = cnum(v)[0]; if ((n === 'tan' || n === 'sec') && Math.abs(Math.cos(t)) < 1e-14 || (n === 'csc' || n === 'cot') && Math.abs(Math.sin(t)) < 1e-14) return UNDEF; const e = n === 'tan' && exactTan(v); if (e) return e; }
  return C(n, v);
});
for (const [n, s, d] of [['asin', 'sin⁻¹(x)', 'Inverse sine'], ['acos', 'cos⁻¹(x)', 'Inverse cosine'], ['atan', 'tan⁻¹(x)', 'Inverse tangent']]) each(n, 'Trigonometry', s, d, (x, ctx) => { const v = norm(x, ctx); if (n !== 'atan' && isConst(v) && ctx.complex === 'real' && Math.abs(cnum(v)[0]) > 1 + 1e-15) err('Domain error: the input must be between −1 and 1'); return fromRad(hasFloat(v) ? C(n, v) : trigInv(n, v), ctx); });
for (const [n, s, d] of [['sinh', 'sinh(x)', 'Hyperbolic sine'], ['cosh', 'cosh(x)', 'Hyperbolic cosine'], ['tanh', 'tanh(x)', 'Hyperbolic tangent'], ['asinh', 'sinh⁻¹(x)', 'Inverse hyperbolic sine'], ['acosh', 'cosh⁻¹(x)', 'Inverse hyperbolic cosine'], ['atanh', 'tanh⁻¹(x)', 'Inverse hyperbolic tangent']]) each(n, 'Trigonometry', s, d, x => C(n, x));
each('°', 'Trigonometry', 'x°', 'Angle in degrees', (x, ctx) => { const h = halfTurn(ctx); return h === 180 ? x : Bn('/', Bn('*', x, h ? I(h) : PI), I(180)); });

/* ---------- complex ---------- */
each('real', 'Complex', 'real(z)', 'Real part', (x, ctx) => reim(cxn(x, ctx))[0]); each('imag', 'Complex', 'imag(z)', 'Imaginary part', (x, ctx) => reim(cxn(x, ctx))[1]);
each('conj', 'Complex', 'conj(z)', 'Conjugate', (x, ctx) => { const [a, b] = reim(cxn(x, ctx)); return Bn('-', a, Bn('*', b, S('i'))); });
each('angle', 'Complex', 'angle(z)', 'Argument of a complex number', (x, ctx) => { const v = cxn(x, ctx), z = cnum(v), t = Math.atan2(z[1], z[0]), f = !hasFloat(v) && toFrac(t / Math.PI, 1e-13); return fromRad(f && f[1] <= 12 ? Bn('*', ratAst(BigInt(f[0]), BigInt(f[1])), PI) : F(t), ctx); });
each('topolar', 'Complex', 'z▶Polar', 'Polar form', (x, ctx) => { const z = cnum(cxn(x, ctx)); return keep(Bn('*', F(cabs(z)), Bn('^', S('e'), Bn('*', S('i'), F(Math.atan2(z[1], z[0])))))); }); each('torect', 'Complex', 'z▶Rect', 'Rectangular form', x => x);

/* ---------- algebra ---------- */
const asEq = n => n.t === 'r' ? n : R('=', n, I(0));
const evEq = (n, xs, ctx) => { const c = { ...ctx, free: new Set([...(ctx.free || []), ...xs]), mode: 'exact' }, go = k => k.t === 'g' ? mapKids(k, go) : k.t === 'r' ? { ...k, a: ev(k.a, c), b: ev(k.b, c) } : k.t === 's' && ctx.vars[k.n] && !xs.includes(k.n) ? go(varVal(ctx.vars[k.n], ctx)) : ev(k, c); return go(n); };
const guessVar = (e, ctx) => { const s = syms(e).filter(v => !ctx.vars[v]); return s.length === 1 ? S(s[0]) : s.includes('x') ? S('x') : err('Say which variable to solve for, like solve(x^2=4,x)'); };
function solveFn(a, ctx, cx) {
  const c0 = { ...ctx, cx }, vl = a[1] || guessVar(a[0], ctx);
  if (vl.t === 'l') { // simultaneous equations
    const xs = vl.a.map(nameOf), src = a[0].t === 'l' ? a[0].a : conds(a[0], []); let es = src.map(e => asEq(evEq(e, xs, ctx))); const fl = es.some(hasFloat); es = es.map(e => safeExact(ratify(Bn('-', e.a, e.b))));
    const seen = new Set(), ms = solveSystem(es, xs, c0).filter(m => {
      const k = xs.map(x => m[x] ? lin(m[x]) : '').join('|'); if (seen.has(k)) return false; seen.add(k); const vs = xs.map(x => m[x]); if (vs.some(v => !v || !isConst(v))) return true;
      const env = Object.fromEntries(xs.map((x, i) => [x, cnum(vs[i])])), sc = 1 + Math.max(...vs.map(v => cabs(cnum(v)))) ** 2; return es.every(e => cabs(cnum(e, env)) < 1e-6 * sc);
    });
    ms.sort((p, q) => { for (const x of xs) if (p[x] && q[x] && isConst(p[x]) && isConst(q[x])) { const d = cnum(p[x])[0] - cnum(q[x])[0]; if (Math.abs(d) > 1e-12) return d; } return 0; }); return keep(orAll(ms.map(m => xs.filter(x => m[x]).map(x => R('=', S(x), fl ? approx(m[x], { ...ctx, cx: 1 }) : fin(m[x], ctx))).reduce((p, q) => G('and', p, q)))));
  }
  const x = nameOf(vl), e = evEq(a[0], [x], ctx); if (e.t === 'l') err('Put the variables in a list too, like {x,y}');
  if (e.t === 'g') { if (e.o === 'or') return keep(G('or', solveFn([e.a, vl], ctx, cx), solveFn([e.b, vl], ctx, cx))); const cs = conds(e, []), main = cs.find(q => q.o === '=') || cs[0]; return solveFn([main, vl], { ...ctx, cons: [...(ctx.cons || []), ...cs.filter(q => q !== main)] }, cx); }
  const q = asEq(e); if (q.o === '≠') err('Use =, <, >, ≤ or ≥'); if (q.o !== '=') return keep(solveIneq(q.o, q.a, q.b, x, ctx));
  const rs = rootsOf(q.a, q.b, x, c0); return rs.all ? T(true) : keep(orAll(rs.map(r => R('=', S(x), r.v))));
}
const zerosFn = cx => (a, ctx) => { const v = a[1] || guessVar(a[0], ctx), x = nameOf(v), r = rootsOf(evEq(a[0], [x], ctx), I(0), x, { ...ctx, cx }); if (r.all) err('It is zero everywhere'); return keep(L(r.map(q => q.v))); };
def('solve', 'Algebra', 'solve(equation,x)', 'Solve equations, inequalities and systems', (a, ctx) => solveFn(a, ctx, 0), { raw: 1, min: 1 });
def('cSolve', 'Algebra', 'cSolve(equation,x)', 'Solve, including complex answers', (a, ctx) => solveFn(a, ctx, 1), { raw: 1, min: 1 });
def('zeros', 'Algebra', 'zeros(expr,x)', 'List of x where the expression is 0', zerosFn(0), { raw: 1, min: 1 }); def('cZeros', 'Algebra', 'cZeros(expr,x)', 'Zeros, including complex ones', zerosFn(1), { raw: 1, min: 1 }); def('polyRoots', 'Algebra', 'polyRoots(poly,x)', 'Real roots of a polynomial', zerosFn(0), { raw: 1, min: 1 });
def('nSolve', 'Algebra', 'nSolve(equation,x,low,high)', 'One numeric solution', (a, ctx) => {
  const x = nameOf(a[1]), q = asEq(evEq(a[0], [x], ctx)), g = Bn('-', q.a, q.b), [cl, ch] = bounds(x, ctx), lo = a[2] ? N(a[2], ctx) : isFinite(cl) ? cl : isFinite(ch) ? ch - 200 : -100, hi = a[3] ? N(a[3], ctx) : isFinite(ch) ? ch : lo + 200;
  const r = numericRoots(g, x, { ...ctx, warn: [] }, lo, hi).map(p => num(p.v)).sort((p, s) => Math.abs(p) - Math.abs(s)); return r.length ? F(r[0]) : Q('No solution found');
}, { raw: 1, min: 2 });
def('linSolve', 'Algebra', 'linSolve({eq1,eq2},{x,y})', 'Solve linear equations', (a, ctx) => { if (a[1].t !== 'l') err('Put the variables in a list, like {x,y}'); const r = solveFn(a, ctx, 0); if (r.t === 't') return Q('No solution'); const m = {}; conds(r, []).forEach(q => { m[q.a.n] = q.b; }); return keep(L(a[1].a.map(x => m[x.n] || x))); }, { raw: 1, min: 2 });
const intFactor = n => { if (n < 4n) return I(n); const f = []; for (let p = 2n; p * p <= n && p < 3000000n; p += p === 2n ? 1n : 2n) { let k = 0; while (n % p === 0n) { n /= p; k++; } if (k) f.push(k > 1 ? Bn('^', I(p), I(k)) : I(p)); } if (n > 1n) f.push(I(n)); return mulAll(f); };
const parts = n => flatProd(n, false, newProd()).num;
function factorAll(e, x, surdRoots, ctx) {
  let r; const split = n => { let q = n; for (const s of [x, ...syms(n).filter(s => s !== x)]) { const o = parts(q); if (o.length > 1 || o[0] && o[0].t === 'b' && o[0].o === '^') break; if (has(q, s) && polyOf(q, s)) try { q = X('factor(%,%)', q, s); } catch (z) { /* next variable */ } } return q; };
  try { const t = toAlg(X('rationalize(%)', e)), D = alg(`denominator(${t})`); r = split(alg(`numerator(${t})`)); if (!isOne(D)) r = Bn('/', r, syms(D).length ? split(D) : D); r = pretty(r); } catch (z) { r = tidy(e); }
  if (surdRoots) { const o = flatProd(r, false, newProd()), f = k => { const p = has(k, x) && k.t === 'b' && k.o !== '^' && polyOf(k, x); if (!p || p.length !== 3 || !p.every(isConst)) return [k]; const rs = solveFactor(k, x, ctx, 0); return rs.length === 2 ? [...(isOne(p[2]) ? [] : [p[2]]), ...rs.map(q => pretty(Bn('-', S(x), q.v)))] : [k]; }; const num0 = o.num.flatMap(f); if (num0.length !== o.num.length) r = pretty(buildProd({ ...o, num: num0 })); }
  return r;
}
def('factor', 'Algebra', 'factor(expr,x)', 'Factorise a number or expression', ([a, v], ctx) => deepMap(a, n => {
  const e = norm(ratify(n), exactCtx(ctx)), q = numRat(e);
  if (q) { const m = intFactor(q[0] < 0n ? -q[0] : q[0]), d = q[1] === 1n ? m : Bn('/', m, intFactor(q[1])); return keep(q[0] < 0n ? Neg(d) : d); }
  const x = v ? nameOf(v) : syms(e)[0]; return x ? keep(factorAll(e, x, !!v, ctx)) : e;
}), { min: 1 });
def('expand', 'Algebra', 'expand(expr,x)', 'Multiply out, or split into partial fractions', ([a, v], ctx) => deepMap(a, n => { const e = norm(n, exactCtx(ctx)), x = v ? nameOf(v) : syms(e)[0]; if (x && some(e, k => k.t === 'b' && k.o === '/' && has(k.b, x))) { const p = partfrac(e, x); if (p) return keep(p); } try { return keep(X('expand(%)', e)); } catch (z) { return e; } }), { min: 1 });
each('tExpand', 'Algebra', 'tExpand(expr)', 'Expand sin and cos of sums and multiples', (a, ctx) => {
  const r = mapDeep(norm(a, exactCtx(ctx)), k => {
    if (k.t !== 'c' || !['sin', 'cos', 'tan'].includes(k.n)) return k; const add = ([s, c], [p, q]) => [Bn('+', Bn('*', s, q), Bn('*', c, p)), Bn('-', Bn('*', c, q), Bn('*', s, p))];
    const [s, c] = flatSum(k.a[0], 1, []).map(([sg, t]) => { const o = flatProd(t, false, newProd()), m = o.q === 1n && o.p > 1n && o.p < 12n && o.num.length ? Number(o.p) : 1, u = m > 1 ? buildProd({ ...o, p: 1n }) : t, b = [C('sin', u), C('cos', u)]; let r = b; for (let i = 1; i < m; i++) r = add(r, b); return [sg < 0 ? Neg(r[0]) : r[0], r[1]]; }).reduce(add); return k.n === 'sin' ? s : k.n === 'cos' ? c : Bn('/', s, c);
  }); return keep(X('expand(%)', r));
});
each('simplify', 'Algebra', 'simplify(expr)', 'Shortest equivalent form', (x, ctx) => keep(tidy(norm(x, ctx))));
def('completeSquare', 'Algebra', 'completeSquare(expr,x)', 'Write a quadratic as a(x+h)²+k', ([a, v], ctx) => {
  const x = v ? nameOf(v) : 'x', go = e => { const p = polyOf(norm(e, exactCtx(ctx)), x); if (!p || p.length !== 3) err('Needs a quadratic'); const h = safeExact(Bn('/', p[1], Bn('*', I(2), p[2]))), k = safeExact(Bn('-', p[0], Bn('*', p[2], Bn('^', h, I(2))))), sq = Bn('^', zero(h) ? S(x) : pretty(Bn('+', S(x), h)), I(2)), m = isOne(p[2]) ? sq : p[2].t === 'u' && isOne(p[2].a) ? Neg(sq) : Bn('*', p[2], sq); return zero(k) ? m : k.t === 'u' ? Bn('-', m, k.a) : Bn('+', m, k); }; return keep(a.t === 'r' ? R(a.o, go(a.a), a.b) : go(a));
}, { min: 1 });
const polyArg = (a, v, ctx) => polyOf(norm(a, exactCtx(ctx)), v ? nameOf(v) : syms(a)[0] || 'x') || err('Needs a polynomial');
def('polyCoeffs', 'Algebra', 'polyCoeffs(poly,x)', 'List of coefficients, highest power first', ([a, v], ctx) => L(polyArg(a, v, ctx).reverse()), { min: 1 }); def('polyDegree', 'Algebra', 'polyDegree(poly,x)', 'Highest power', ([a, v], ctx) => I(polyArg(a, v, ctx).length - 1), { min: 1 });
def('polyQuotient', 'Algebra', 'polyQuotient(p,q,x)', 'Quotient of polynomial division', ([a, b, v], ctx) => X('quotient(%,%,%)', norm(a, ctx), norm(b, ctx), v ? nameOf(v) : 'x'), { min: 2 });
def('polyRemainder', 'Algebra', 'polyRemainder(p,q,x)', 'Remainder of polynomial division', ([a, b, v], ctx) => { a = norm(a, ctx); b = norm(b, ctx); return X('expand(%-%*%)', a, X('quotient(%,%,%)', a, b, v ? nameOf(v) : 'x'), b); }, { min: 2 });
each('propFrac', 'Algebra', 'propFrac(value)', 'Mixed number, or polynomial plus proper fraction', (a, ctx) => {
  const v = norm(ratify(a), exactCtx(ctx)), q = numRat(v); if (q) { const w = q[0] / q[1], r = q[0] - w * q[1]; return !w || !r ? v : keep(r < 0n ? Bn('-', ratAst(w, 1n), ratAst(-r, q[1])) : Bn('+', ratAst(w, 1n), ratAst(r, q[1]))); }
  const t = toAlg(X('rationalize(%)', v)), n = alg(`numerator(${t})`), d = alg(`denominator(${t})`), k = X('quotient(%,%,%)', n, d, syms(v)[0]); return keep(pretty(Bn('+', k, Bn('/', X('expand(%-%*%)', n, k, d), d))));
});
const side = (pick, cut) => ([a, k]) => { const n = k ? num(k) : 1; return a.t === 'r' ? pick(a) : a.t === 'l' ? L(cut(a.a, n)) : a.t === 'q' ? Q(cut(a.v, n)) : err('Needs an equation or list'); };
def('left', 'Algebra', 'left(equation)', 'Left side, or first n items of a list', side(a => a.a, (v, n) => v.slice(0, n)), { min: 1 }); def('right', 'Algebra', 'right(equation)', 'Right side, or last n items of a list', side(a => a.b, (v, n) => v.slice(-n)), { min: 1 });

/* ---------- calculus ---------- */
const bodyOf = (a, x, ctx) => { const c = { ...ctx, free: new Set([...(ctx.free || []), x]), mode: 'exact' }; return norm(ev(a, c), c); };
const finish = (src, r, ctx) => ctx.mode === 'approx' || hasFloat(src) ? approx(r, ctx) : keep(r); // decimals in, decimals out
const pieces = n => n.t === 'c' && (n.n === 'when' || n.n === 'piecewise');
function deriv(f, x, k) {
  if (pieces(f)) return { ...f, a: f.a.map((z, i) => (f.n === 'when' ? i === 0 : i % 2) && !(i === f.a.length - 1 && f.n !== 'when' && f.a.length % 2) ? z : deriv(z, x, k)) };
  if (some(f, pieces)) err('Differentiate each branch on its own'); const r = diffN(f, x, k); if (size(r) < 9) return r; const q = tidy(r); return size(q) < size(r) * 0.8 ? q : r;
}
def('d', 'Calculus', 'd(expr,x,order)', 'Derivative', (a, ctx) => { const x = nameOf(a[1] || S('x')), k = a[2] ? N(a[2], ctx) : 1, f = bodyOf(a[0], x, ctx), one = f => finish(a[0], deriv(f, x, k), ctx); return f.t === 'r' ? mapKids(f, one) : deepMap(f, one); }, { raw: 1, min: 1 });
const holds = (G0, f, x) => { try { if (syms(f).some(s => s !== x)) return true; const g = closure(G0, [x]), h = closure(f, [x]); let n = 0, ok = 0; for (const t of [0.37, 1.21, 2.63, -0.71, -1.83, 0.11, 5.3]) { const y = h([t]), d = nderiv(q => g([q]), t, 1e-3); if (isFinite(y) && isFinite(d)) { n++; ok += Math.abs(y - d) < 1e-5 * (1 + Math.abs(y)); } } return !n || ok / n > 0.6; } catch (e) { return true; } }; // differentiate the answer back
def('integral', 'Calculus', '∫(expr,x,a,b)', 'Integral, definite if limits are given', (a, ctx) => {
  const x = nameOf(a[1] || S('x')), f = bodyOf(a[0], x, ctx); if (f.t === 'l') return L(f.a.map(g => FN.integral.f([g, ...a.slice(1)], ctx))); if (a.length === 3) err('Give both limits');
  let A = null; if (!some(f, q => pieces(q) || q.t === 'c' && ['floor', 'ceiling', 'mod', 'abs', 'sign'].includes(q.n))) { A = antider(f, x); if (A && !holds(A, f, x)) A = null; if (A) A = sizeMin(pretty(A), safeExact(A)); }
  if (a.length < 4) { if (!A) { ctx.warn.push('No antiderivative found.'); return keep(C('integral', f, S(x))); } let e = A; try { e = X('expand(%)', A); } catch (z) { /* keep */ } return finish(a[0], sizeMin(A, e), ctx); }
  const lo = norm(ev(a[2], exactCtx(ctx)), exactCtx(ctx)), hi = norm(ev(a[3], exactCtx(ctx)), exactCtx(ctx)), numeric = isConst(lo) && isConst(hi) && !syms(f).some(s => s !== x); let nv = null; if (numeric) { const h = closure(f, [x]); nv = quad(t => h([t]), cnum(lo)[0], cnum(hi)[0]); }
  if (A) { try {
    const at = v => has(v, '∞') ? limit(A, x, v, 0, CX) : exact(subst(A, x, v), CX), p = at(hi), q = at(lo);
    if (p && q && p !== UNDEF && q !== UNDEF) {
      if (has(p, '∞') || has(q, '∞')) { const w = infArith(Bn('-', p, q)); if ((nv === null || isNaN(nv) || Math.abs(nv) > 1e6) && has(w, '∞')) return w; }
      else { const v = surds(exact(Bn('-', p, q), CX)); if (!hasFloat(v) && (nv === null || Math.abs(cnum(v)[0] - nv) < 1e-6 * (1 + Math.abs(nv)))) return finish(L([a[0], lo, hi]), v, ctx); }
    }
  } catch (e) { /* use the numeric value */ } }
  if (nv === null) return keep(C('integral', f, S(x), lo, hi)); if (isNaN(nv)) return UNDEF; ctx.warn.push('Evaluated numerically.'); return F(nv);
}, { raw: 1, min: 1 });
def('limit', 'Calculus', 'limit(expr,x,point,side)', 'Limit; side is 1 for right, −1 for left', (a, ctx) => { const x = nameOf(a[1]), p = norm(ev(a[2], exactCtx(ctx)), exactCtx(ctx)); return finish(a[0], limit(bodyOf(a[0], x, ctx), x, p, a[3] ? N(a[3], ctx) : 0, ctx) || UNDEF, ctx); }, { raw: 1, min: 3 });
def('sumseq', 'Calculus', 'Σ(expr,k,low,high)', 'Sum of a sequence', (a, ctx) => {
  const k = nameOf(a[1]), lo = norm(ev(a[2], ctx), ctx), hi = norm(ev(a[3], ctx), ctx), f = bodyOf(a[0], k, ctx);
  if (has(hi, '∞') && isConst(lo)) {
    const r = ratio(f, k); if (r && isConst(r)) return Math.abs(cnum(r)[0]) < 1 ? norm(Bn('/', subst(f, k, lo), Bn('-', I(1), r)), ctx) : cnum(subst(f, k, lo))[0] > 0 && cnum(r)[0] > 0 ? INF : UNDEF;
    const g = closure(f, [k]), l = num(lo), ns = [2000, 4000, 8000, 16000, 32000]; let s = 0, i = 0; const s0 = ns.map(n => { for (; i < n; i++) s += g([l + i]); return s; }), t = s0.slice(), d1 = Math.abs(s0[4] - s0[3]), d0 = Math.abs(s0[3] - s0[2]);
    if (d1 > 1e-12 && d1 > 0.9 * d0) return s > 0 ? INF : Neg(INF); for (let j = 1; j < 5; j++) for (let q = 4; q >= j; q--) t[q] = (2 ** j * t[q] - t[q - 1]) / (2 ** j - 1); ctx.warn.push('Estimated numerically.'); return F(t[4]);
  }
  if (!isConst(lo) || !isConst(hi)) return keep(sumClosed(f, k, lo, hi) || C('sumseq', f, S(k), lo, hi));
  const l = num(lo), h = num(hi); if (h < l) return I(0); if (h - l > 1e6) err('Too many terms');
  if (h - l > 300 || ctx.mode === 'approx') { if (ctx.mode !== 'approx' && polyOf(f, k)) return sumClosed(f, k, lo, hi); const g = closure(f, [k]); let s = 0; for (let i = l; i <= h; i++) s += g([i]); return F(s); }
  let s = I(0); for (let i = l; i <= h; i++) { s = Bn('+', s, subst(f, k, pwAst(i))); if ((i - l) % 20 === 19) s = norm(s, ctx); } return norm(s, ctx);
}, { raw: 1, min: 4 });
def('prodseq', 'Calculus', 'Π(expr,k,low,high)', 'Product of a sequence', (a, ctx) => { const k = nameOf(a[1]), l = N(a[2], ctx), h = N(a[3], ctx), f = bodyOf(a[0], k, ctx); if (h - l > 3000) err('Too many terms'); let s = I(1); for (let i = l; i <= h; i++) { s = Bn('*', s, subst(f, k, pwAst(i))); if ((i - l) % 20 === 19) s = norm(s, ctx); } return norm(s, ctx); }, { raw: 1, min: 4 });
def('taylor', 'Calculus', 'taylor(expr,x,order,point)', 'Taylor polynomial', (a, ctx) => { const x = nameOf(a[1]), n = N(a[2], ctx), p = a[3] ? norm(ev(a[3], ctx), ctx) : I(0), dx = zero(p) ? S(x) : pretty(Bn('-', S(x), p)); if (n > 25) err('Use an order of 25 or less'); let g = bodyOf(a[0], x, ctx), r = I(0), fc = 1n; for (let i = 0; i <= n; i++) { if (i) { g = diffN(g, x, 1); fc *= BigInt(i); } const c = exact(subst(g, x, p), CX); if (!zero(c)) r = Bn('+', r, pretty(Bn('/', Bn('*', c, Bn('^', dx, I(i))), I(fc)))); } return keep(pretty(r)); }, { raw: 1, min: 3 });
const lineAt = normal => (a, ctx) => { const x = nameOf(a[1]), f = bodyOf(a[0], x, ctx), p = norm(ev(a[2], exactCtx(ctx)), exactCtx(ctx)), y = exact(subst(f, x, p), CX); let m = exact(subst(diffN(f, x, 1), x, p), CX); if (normal) { if (zero(m)) return R('=', S(x), p); m = Neg(Bn('/', I(1), m)); } return finish(L([a[0], a[2]]), safeExact(Bn('+', Bn('*', m, S(x)), Bn('-', y, Bn('*', m, p)))), ctx); };
def('tangentLine', 'Calculus', 'tangentLine(expr,x,point)', 'Tangent line at a point', lineAt(0), { raw: 1, min: 3 }); def('normalLine', 'Calculus', 'normalLine(expr,x,point)', 'Normal line at a point', lineAt(1), { raw: 1, min: 3 });
def('nDeriv', 'Calculus', 'nDeriv(expr,x,point)', 'Numeric derivative at a point', (a, ctx) => { const x = nameOf(a[1]), f = closure(bodyOf(a[0], x, ctx), [x]); return F(+nderiv(t => f([t]), N(a[2] || S(x), ctx)).toPrecision(10)); }, { raw: 1, min: 2 });
def('nInt', 'Calculus', 'nInt(expr,x,a,b)', 'Numeric integral', (a, ctx) => { const x = nameOf(a[1]), f = closure(bodyOf(a[0], x, ctx), [x]); return F(quad(t => f([t]), N(a[2], ctx), N(a[3], ctx))); }, { raw: 1, min: 4 });
const extreme = s => (a, ctx) => {
  const x = nameOf(a[1]), f = bodyOf(a[0], x, ctx), [cl, ch] = bounds(x, ctx), lo = a[2] ? N(a[2], ctx) : cl, hi = a[3] ? N(a[3], ctx) : ch, g = closure(f, [x]), at = v => s * g([v]); let c = [];
  try { const r = solve1(safeExact(diffN(f, x, 1)), x, { ...ctx, cons: [], warn: [] }); if (!r.all) c = r.filter(q => isConst(q.v)).map(q => q.v); } catch (e) { /* ends only */ }
  for (const v of [lo, hi]) if (isFinite(v)) { const q = toFrac(v, 1e-13); c.push(q ? ratAst(BigInt(q[0]), BigInt(q[1])) : F(v)); }
  const z = c.map(v => [v, cnum(v)[0]]).filter(q => q[1] >= lo - 1e-12 && q[1] <= hi + 1e-12 && isFinite(at(q[1]))), best = Math.min(Infinity, ...z.map(q => at(q[1]))), fl = isFinite(lo) ? Infinity : at(-1e8), fh = isFinite(hi) ? Infinity : at(1e8);
  if (Math.min(fl, fh) < best - 1e-9) return R('=', S(x), fl <= fh ? Neg(INF) : INF); return keep(orAll(z.filter(q => at(q[1]) < best + 1e-9 * (1 + Math.abs(best))).map(q => R('=', S(x), fin(q[0], ctx)))));
};
def('fMin', 'Calculus', 'fMin(expr,x,low,high)', 'Where the minimum is', extreme(1), { raw: 1, min: 2 }); def('fMax', 'Calculus', 'fMax(expr,x,low,high)', 'Where the maximum is', extreme(-1), { raw: 1, min: 2 });
def('arcLen', 'Calculus', 'arcLen(expr,x,a,b)', 'Length of a curve', (a, ctx) => { const x = nameOf(a[1]); return FN.integral.f([C('sqrt', Bn('+', I(1), Bn('^', diffN(bodyOf(a[0], x, ctx), x, 1), I(2)))), S(x), a[2], a[3]], { ...ctx, angle: 'rad' }); }, { raw: 1, min: 4 });
def('impDif', 'Calculus', 'impDif(equation,x,y)', 'dy/dx of an implicit equation', (a, ctx) => { const x = nameOf(a[1]), y = nameOf(a[2]), q = asEq(evEq(a[0], [x, y], ctx)), f = safeExact(Bn('-', q.a, q.b)); return keep(tidy(safeExact(Neg(Bn('/', diffN(f, x, 1), diffN(f, y, 1)))))); }, { raw: 1, min: 3 });

/* ---------- conditional functions ---------- */
def('when', 'Functions', 'when(condition,yes,no)', 'Value that depends on a condition', (a, ctx) => { const q = norm(ev(a[0], ctx), ctx); return q.t === 't' ? (q.v ? ev(a[1], ctx) : a[2] ? ev(a[2], ctx) : UNDEF) : C('when', q, ...a.slice(1).map(v => norm(ev(v, ctx), ctx))); }, { raw: 1, min: 2 });
def('piecewise', 'Functions', 'piecewise(value,condition,…)', 'Function defined in pieces', (a, ctx) => { const o = []; for (let i = 0; i < a.length; i += 2) { const q = i + 1 < a.length ? norm(ev(a[i + 1], ctx), ctx) : T(true); if (q.t === 't') { if (!q.v) continue; const v = ev(a[i], ctx); if (!o.length) return v; return C('piecewise', ...o, norm(v, ctx)); } o.push(norm(ev(a[i], ctx), ctx), q); } return o.length ? C('piecewise', ...o) : UNDEF; }, { raw: 1, min: 2 });
def('string', 'Functions', 'string(expr)', 'Turn into text', ([a], ctx) => Q(lin(norm(a, ctx), ctx.digits)), { min: 1 });

/* ---------- probability ---------- */
each('!', 'Probability', 'n!', 'Factorial', (x, ctx) => { const v = norm(x, ctx); if (isInt(v)) { if (+v.v > 2000) err('Too large'); let r = 1n; for (let i = 2n; i <= BigInt(v.v); i++) r *= i; return I(r); } return isConst(v) ? F(CF['!'](cnum(v))[0]) : C('!', v); });
const choose = order => (x, y, ctx) => { const n = numRat(norm(x, ctx)), k = numRat(norm(y, ctx)); if (!n || !k || n[1] !== 1n || k[1] !== 1n) err('Use whole numbers'); if (k[0] < 0n || k[0] > n[0]) return I(0); if (k[0] > 5000n) err('Too large'); let r = 1n; for (let i = 0n; i < k[0]; i++) { r *= n[0] - i; if (!order) r /= i + 1n; } return I(r); };
each('nCr', 'Probability', 'nCr(n,r)', 'Combinations', choose(false), 2); each('nPr', 'Probability', 'nPr(n,r)', 'Permutations', choose(true), 2);
let seed = (Date.now() ^ 0x5f3759df) >>> 0; const rand = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const many = (n, ctx, f) => { if (!n) return f(); const k = num(norm(n, ctx)); if (k > 10000) err('Ask for 10000 or fewer'); return L(Array.from({ length: k }, f)); }, V = (a, ctx) => num(norm(a, ctx));
def('rand', 'Probability', 'rand(count)', 'Random number from 0 to 1', ([n], ctx) => many(n, ctx, () => F(rand()))); def('randInt', 'Probability', 'randInt(low,high,count)', 'Random whole number', ([a, b, n], ctx) => { const l = V(a, ctx), h = V(b, ctx); return many(n, ctx, () => pwAst(l + Math.floor(rand() * (h - l + 1)))); }, { min: 2 });
def('randNorm', 'Probability', 'randNorm(mean,sd,count)', 'Random normal value', ([m, s, n], ctx) => { const a = V(m, ctx), b = V(s, ctx); return many(n, ctx, () => F(a + b * Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand()))); }, { min: 2 }); def('randBin', 'Probability', 'randBin(n,p,count)', 'Random binomial count', ([m, p, n], ctx) => { const a = V(m, ctx), b = V(p, ctx); return many(n, ctx, () => { let k = 0; for (let i = 0; i < a; i++) k += rand() < b; return I(k); }); }, { min: 2 });
def('randSamp', 'Probability', 'randSamp(list,count)', 'Random sample with replacement', ([l, n], ctx) => { if (l.t !== 'l' || !l.a.length) err('Needs a list'); return many(n, ctx, () => l.a[Math.floor(rand() * l.a.length)]); }, { min: 2 }); def('RandSeed', 'Probability', 'RandSeed(n)', 'Repeatable random numbers', ([n], ctx) => { seed = V(n, ctx) >>> 0; return { ...Q('Done'), done: 1 }; }, { min: 1, cmd: 1 });
const D = 'Distributions';
nfun('normPdf', D, 'normPdf(x,mean,sd)', 'Normal density', (x, m = 0, s = 1) => npdf((x - m) / s) / s); nfun('normCdf', D, 'normCdf(low,high,mean,sd)', 'Normal probability between two values', (a, b, m = 0, s = 1) => ntail((a - m) / s, (b - m) / s), 2); nfun('invNorm', D, 'invNorm(area,mean,sd)', 'Value with this area to its left', (p, m = 0, s = 1) => m + s * invN(p));
nfun('tPdf', D, 'tPdf(x,df)', 't density', tpdf, 2); nfun('tCdf', D, 'tCdf(low,high,df)', 't probability', (a, b, v) => tcdf(b, v) - tcdf(a, v), 3); nfun('invT', D, 'invT(area,df)', 't value with this area to its left', (p, v) => bisect(t => tcdf(t, v) - p, -1e4, 1e4), 2);
nfun('chi2Pdf', D, 'chi2Pdf(x,df)', 'χ² density', chipdf, 2); nfun('chi2Cdf', D, 'chi2Cdf(low,high,df)', 'χ² probability', (a, b, k) => chicdf(b, k) - chicdf(a, k), 3); nfun('invChi2', D, 'invChi2(area,df)', 'χ² value with this area to its left', (p, k) => bisect(t => chicdf(t, k) - p, 0, 1e4), 2); nfun('FCdf', D, 'FCdf(low,high,df1,df2)', 'F probability', (a, b, m, n) => fcdf(b, m, n) - fcdf(a, m, n), 4);
const total = (f, a, b) => { let s = 0; for (let k = Math.max(0, a); k <= b; k++) s += f(k); return s; };
nfun('binomPdf', D, 'binomPdf(n,p,k)', 'Probability of exactly k successes', bpdf, 3); nfun('binomCdf', D, 'binomCdf(n,p,low,high)', 'Probability of low to high successes', (n, p, a, b) => b === undefined ? total(k => bpdf(n, p, k), 0, a) : total(k => bpdf(n, p, k), a, Math.min(n, b)), 3); nfun('poissPdf', D, 'poissPdf(mean,k)', 'Poisson probability of exactly k', ppdf, 2); nfun('poissCdf', D, 'poissCdf(mean,low,high)', 'Poisson probability of low to high', (m, a, b) => b === undefined ? total(k => ppdf(m, k), 0, a) : total(k => ppdf(m, k), a, Math.min(b, 1e5)), 2);
nfun('geomPdf', D, 'geomPdf(p,k)', 'First success on trial k', (p, k) => k < 1 ? 0 : p * (1 - p) ** (k - 1), 2); nfun('geomCdf', D, 'geomCdf(p,low,high)', 'First success from trial low to high', (p, a, b) => { if (b === undefined) { b = a; a = 1; } return (1 - p) ** (Math.max(1, a) - 1) - (1 - p) ** b; }, 2);

/* ---------- lists and one-variable statistics ---------- */
const listOf = a => a.t === 'l' ? a.a : a.t === 'm' ? a.r.flat() : err('Needs a list, like {1,2,3}'), addAll = v => v.length ? v.reduce((x, y) => Bn('+', x, y)) : I(0);
const sum = a => a.reduce((x, y) => x + y, 0), mean = a => sum(a) / a.length, expandF = (x, f) => f ? x.flatMap((v, i) => Array(Math.max(0, Math.round(f[i] || 0))).fill(v)) : x;
const quart = s => { const n = s.length, med = a => a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2, h = Math.floor(n / 2); return n < 2 ? [s[0], s[0], s[0]] : [med(s.slice(0, h)), med(s), med(s.slice(n - h))]; };
function onevar(x) { const n = x.length; if (!n) err('The list has no numbers'); const m = mean(x), s = [...x].sort((a, b) => a - b), ss = sum(x.map(v => (v - m) ** 2)), [q1, med, q3] = quart(s); return { n, mean: m, sumx: sum(x), sumx2: sum(x.map(v => v * v)), sx: n > 1 ? Math.sqrt(ss / (n - 1)) : NaN, ox: Math.sqrt(ss / n), min: s[0], q1, med, q3, max: s[n - 1], ssx: ss }; }
def('seq', 'Lists', 'seq(expr,k,low,high,step)', 'List made from a rule', (a, ctx) => {
  const k = nameOf(a[1]), l = N(a[2], ctx), h = N(a[3], ctx), s = a[4] ? N(a[4], ctx) : 1, n = Math.floor((h - l) / s + 1e-9); if (!s || n > 10000) err('Too many items'); let f = null; if (n > 100) try { f = closure(bodyOf(a[0], k, ctx), [k]); } catch (e) { f = null; }
  return L(Array.from({ length: Math.max(0, n + 1) }, (_, i) => { const v = +(l + i * s).toPrecision(14); if (f) { const y = f([v]); return Number.isInteger(y) ? pwAst(y) : F(y); } const q = Number.isInteger(v) ? pwAst(v) : v < 0 ? Neg({ t: 'n', v: String(-v) }) : { t: 'n', v: String(v) }; return norm(ev(subst(a[0], k, q), ctx), ctx); }));
}, { raw: 1, min: 4 });
def('dim', 'Lists', 'dim(list)', 'Number of items, or matrix size', ([a]) => a.t === 'm' ? L([I(a.r.length), I(a.r[0].length)]) : I(a.t === 'q' ? a.v.length : listOf(a).length), { min: 1 });
const agg = (name, sig, desc, ex, nu, least) => def(name, 'Statistics', sig, desc, (a, ctx) => { let v = (a[0].t === 'l' || a[0].t === 'm' ? listOf(a[0]) : a).map(x => norm(x, ctx)); if (a[1] && a[1].t === 'l') v = expandF(v, nums(a[1])); if (v.length < (least || 1)) err(least ? 'Needs at least 2 values' : 'The list is empty'); return ctx.mode !== 'approx' && v.length <= 60 && !v.some(hasFloat) ? ex(v, ctx) : F(nu(v.map(num))); }, { min: 1 });
const variance = (v, k, ctx) => { const m = norm(Bn('/', addAll(v), I(v.length)), ctx); return norm(Bn('/', addAll(v.map(x => Bn('^', Bn('-', x, m), I(2)))), I(v.length - k)), ctx); }, sorted = v => v.map(x => [x, num(x)]).sort((a, b) => a[1] - b[1]).map(x => x[0]), mid = v => { const n = v.length; return n % 2 ? v[(n - 1) / 2] : Bn('/', Bn('+', v[n / 2 - 1], v[n / 2]), I(2)); };
agg('sum', 'sum(list)', 'Total', addAll, sum); agg('product', 'product(list)', 'Product', mulAll, v => v.reduce((x, y) => x * y, 1)); agg('mean', 'mean(list,freq)', 'Average', v => Bn('/', addAll(v), I(v.length)), mean); agg('median', 'median(list,freq)', 'Middle value', v => mid(sorted(v)), v => onevar(v).med);
agg('stDevSamp', 'stDevSamp(list,freq)', 'Sample standard deviation', (v, ctx) => C('sqrt', variance(v, 1, ctx)), v => onevar(v).sx, 2); agg('stDevPop', 'stDevPop(list,freq)', 'Population standard deviation', (v, ctx) => C('sqrt', variance(v, 0, ctx)), v => onevar(v).ox); agg('varSamp', 'varSamp(list,freq)', 'Sample variance', (v, ctx) => variance(v, 1, ctx), v => onevar(v).sx ** 2, 2); agg('varPop', 'varPop(list,freq)', 'Population variance', (v, ctx) => variance(v, 0, ctx), v => onevar(v).ox ** 2);
agg('Q1', 'Q1(list)', 'Lower quartile', v => v.length < 2 ? v[0] : mid(sorted(v).slice(0, Math.floor(v.length / 2))), v => onevar(v).q1); agg('Q3', 'Q3(list)', 'Upper quartile', v => v.length < 2 ? v[0] : mid(sorted(v).slice(-Math.floor(v.length / 2))), v => onevar(v).q3);
def('mode', 'Statistics', 'mode(list)', 'Most common value or values', ([a], ctx) => { const m = new Map(); listOf(a).map(x => norm(x, ctx)).forEach(x => { const k = lin(x); m.set(k, [x, (m.get(k) || [0, 0])[1] + 1]); }); const v = [...m.values()], mx = Math.max(...v.map(x => x[1])), r = v.filter(x => x[1] === mx).map(x => x[0]); return r.length === 1 ? r[0] : L(r); }, { min: 1 });
for (const [n, s] of [['min', 1], ['max', -1]]) def(n, 'Statistics', n + '(list)', s > 0 ? 'Smallest value' : 'Largest value', (a, ctx) => { const less = (x, y) => s * num(x) <= s * num(y) ? x : y; if (a.length > 1 && a.some(q => q.t === 'l')) return elt((x, y) => less(norm(x, ctx), norm(y, ctx)), a[0], a[1]); const v = (a.length > 1 ? a : listOf(a[0])).map(x => norm(x, ctx)); if (!v.length) err('The list is empty'); return v.every(isConst) ? v.reduce(less) : C(n, ...v); }, { min: 1 });
def('sort', 'Lists', 'sort(list)', 'Sort in rising order', ([a], ctx) => L(sorted(listOf(a).map(x => norm(x, ctx)))), { min: 1 }); def('sortD', 'Lists', 'sortD(list)', 'Sort in falling order', ([a], ctx) => L(sorted(listOf(a).map(x => norm(x, ctx))).reverse()), { min: 1 });
def('cumulativeSum', 'Lists', 'cumulativeSum(list)', 'Running totals', ([a], ctx) => { let s = I(0); return L(listOf(a).map(x => (s = norm(Bn('+', s, x), ctx)))); }, { min: 1 }); def('deltaList', 'Lists', 'deltaList(list)', 'Differences between neighbours', ([a]) => { const v = listOf(a); return L(v.slice(1).map((x, i) => Bn('-', x, v[i]))); }, { min: 1 });
def('augment', 'Lists', 'augment(a,b)', 'Join two lists or matrices', ([a, b]) => a.t === 'm' ? M(a.r.map((r, i) => [...r, ...(b.r && b.r[i] || err('Matrices need the same number of rows'))])) : L([...listOf(a), ...listOf(b)]), { min: 2 }); def('mid', 'Lists', 'mid(list,start,count)', 'Part of a list', ([a, s, n]) => { const i = num(s) - 1, e = n ? i + num(n) : undefined; return a.t === 'q' ? Q(a.v.slice(i, e)) : L(listOf(a).slice(i, e)); }, { min: 2 });
def('countIf', 'Lists', 'countIf(list,condition)', 'How many items match a condition on x', (a, ctx) => I(listOf(norm(ev(a[0], ctx), ctx)).filter(v => { const q = norm(ev(subst(a[1].t === 'r' || a[1].t === 'g' ? a[1] : R('=', S('x'), a[1]), 'x', v), ctx), ctx); return q.t === 't' && q.v; }).length), { raw: 1, min: 2 });

/* ---------- matrices ---------- */
const mat = (a, ctx) => norm(a.t === 'm' ? a : a.t === 'l' ? M([a.a]) : err('Needs a matrix, like [1,2;3,4]'), ctx), MX = (n, s, d, f, min) => def(n, 'Matrix', s, d, f, { min: min || 1 });
MX('det', 'det(matrix)', 'Determinant', ([a], ctx) => det(mat(a, ctx), ctx)); MX('inv', 'inv(matrix)', 'Inverse matrix', ([a], ctx) => a.t === 'm' ? inv(mat(a, ctx), ctx) : Bn('/', I(1), a)); MX('trans', 'trans(matrix)', 'Transpose', ([a], ctx) => { a = mat(a, ctx); return M(a.r[0].map((_, x) => a.r.map(r => r[x]))); });
MX('rref', 'rref(matrix)', 'Reduced row-echelon form', ([a], ctx) => rref(mat(a, ctx), ctx)); MX('ref', 'ref(matrix)', 'Row-echelon form', ([a], ctx) => rref(mat(a, ctx), ctx, true)); MX('rank', 'rank(matrix)', 'Rank', ([a], ctx) => I(rref(mat(a, ctx), ctx).rank)); MX('identity', 'identity(n)', 'Identity matrix', ([a], ctx) => identity(V(a, ctx))); MX('newMat', 'newMat(rows,cols)', 'Matrix of zeros', ([a, b]) => M(Array.from({ length: num(a) }, () => Array.from({ length: num(b) }, () => I(0)))), 2); MX('trace', 'trace(matrix)', 'Sum of the diagonal', ([a], ctx) => addAll(mat(a, ctx).r.map((r, i) => r[i])));
MX('eigVl', 'eigVl(matrix)', 'Eigenvalues', ([a], ctx) => keep(L(eigvals(mat(a, ctx), ctx).map(v => fin(v, ctx)))));
MX('eigVc', 'eigVc(matrix)', 'Eigenvectors, one per column', ([a], ctx) => { const m = mat(a, ctx), n = m.r.length, cols = []; for (const z of new Set(eigvals(m, ctx).map(v => +num(v).toPrecision(12)))) { const r = rref(M(m.r.map((q, y) => q.map((v, x) => F(num(v) - (x === y ? z : 0))))), { ...ctx, mode: 'approx' }).r.map(q => q.map(num)), pv = []; r.forEach(q => { const p = q.findIndex(v => Math.abs(v) > 1e-9); if (p >= 0) pv.push(p); }); for (let f = 0; f < n; f++) if (!pv.includes(f)) { const v = Array(n).fill(0); v[f] = 1; pv.forEach((p, i) => { v[p] = -r[i][f]; }); const h = Math.hypot(...v); cols.push(v.map(q => q / h)); } } return M(Array.from({ length: n }, (_, y) => cols.map(q => F(q[y])))); });
MX('dotP', 'dotP(a,b)', 'Dot product', ([a, b]) => { const x = listOf(a), y = listOf(b); if (x.length !== y.length) err('Vectors must be the same length'); return addAll(x.map((v, i) => Bn('*', v, y[i]))); }, 2); MX('crossP', 'crossP(a,b)', 'Cross product', ([a, b]) => { const u = listOf(a), v = listOf(b); if (u.length !== 3 || v.length !== 3) err('Needs vectors with 3 parts'); const r = [[1, 2], [2, 0], [0, 1]].map(([i, j]) => Bn('-', Bn('*', u[i], v[j]), Bn('*', u[j], v[i]))); return a.t === 'm' ? M([r]) : L(r); }, 2);
const len = (a, ctx) => norm(C('sqrt', norm(addAll(listOf(a).map(v => Bn('^', v, I(2)))), ctx)), ctx); MX('norm', 'norm(vector)', 'Length of a vector', ([a], ctx) => len(a, ctx)); MX('unitV', 'unitV(vector)', 'Unit vector', ([a], ctx) => { const n = len(a, ctx); return elt(v => Bn('/', v, n), a); });

/* ---------- finance: money you pay out is negative ---------- */
const fv = (n, i, pv, pm, py) => { const r = i / 100 / py; return r === 0 ? -(pv + pm * n) : -(pv * (1 + r) ** n + pm * ((1 + r) ** n - 1) / r); };
nfun('tvmFV', 'Finance', 'tvmFV(N,I%,PV,Pmt,perYear)', 'Future value', (n, i, pv, pm, py = 1) => fv(n, i, pv, pm, py), 4); nfun('tvmPV', 'Finance', 'tvmPV(N,I%,Pmt,FV,perYear)', 'Present value', (n, i, pm, f, py = 1) => { const r = i / 100 / py; return r === 0 ? -(f + pm * n) : -(f + pm * ((1 + r) ** n - 1) / r) / (1 + r) ** n; }, 4); nfun('tvmPmt', 'Finance', 'tvmPmt(N,I%,PV,FV,perYear)', 'Payment each period', (n, i, pv, f, py = 1) => { const r = i / 100 / py; return r === 0 ? -(pv + f) / n : -(f + pv * (1 + r) ** n) * r / ((1 + r) ** n - 1); }, 4);
nfun('tvmN', 'Finance', 'tvmN(I%,PV,Pmt,FV,perYear)', 'Number of periods', (i, pv, pm, f, py = 1) => { const r = i / 100 / py; return r === 0 ? -(pv + f) / pm : Math.log((pm - f * r) / (pm + pv * r)) / Math.log(1 + r); }, 4); nfun('tvmI', 'Finance', 'tvmI(N,PV,Pmt,FV,perYear)', 'Yearly interest rate, %', (n, pv, pm, f, py = 1) => { const g = i => fv(n, i, pv, pm, py) - f; let b = 1; while (g(1e-9) < 0 === g(b) < 0 && b < 1e5) b *= 2; return g(1e-9) < 0 === g(b) < 0 ? NaN : bisect(g, 1e-9, b); }, 4);
def('simpInt', 'Finance', 'simpInt(P,R,T)', 'Simple interest, P·R·T/100', ([p, r, t]) => Bn('/', Bn('*', Bn('*', p, r), t), I(100)), { min: 3 });

/* ---------- curve fitting ---------- */
function gauss(A) { const k = A.length; for (let i = 0; i < k; i++) { let p = i; for (let r = i; r < k; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; if (Math.abs(A[i][i]) < 1e-300) err('These points don’t determine a unique fit'); for (let r = 0; r < k; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let j = i; j <= k; j++) A[r][j] -= f * A[i][j]; } } return A.map((r, i) => r[k] / r[i]); }
const lsq = (Xm, y) => { const k = Xm[0].length; return gauss(Array.from({ length: k }, (_, i) => Array.from({ length: k + 1 }, (_, j) => sum(Xm.map((r, q) => r[i] * (j < k ? r[j] : y[q])))))); };
function lm(model, p, x, y) { // Levenberg–Marquardt
  const cost = p => { const f = model(p); return sum(x.map((v, i) => (f(v) - y[i]) ** 2)); }; let l = 1e-3, c = cost(p); const k = p.length;
  for (let it = 0; it < 200; it++) {
    const f = model(p), r = x.map((v, i) => y[i] - f(v)), J = x.map(() => []); p.forEach((v, j) => { const h = Math.max(1e-6, Math.abs(v) * 1e-6), q = p.slice(); q[j] += h; const g = model(q); x.forEach((t, i) => { J[i][j] = (g(t) - f(t)) / h; }); }); let better = false;
    for (let t = 0; t < 12 && !better; t++) { let d; try { d = gauss(p.map((_, i) => [...p.map((_, j) => sum(J.map(q => q[i] * q[j])) * (i === j ? 1 + l : 1) + (i === j ? 1e-14 : 0)), sum(J.map((q, n) => q[i] * r[n]))])); } catch (e) { return p; } const np = p.map((v, i) => v + d[i]), c1 = cost(np); if (c1 < c) { const tiny = c - c1 < 1e-15 * c; p = np; c = c1; l /= 5; if (tiny) return p; better = true; } else l *= 4; }
    if (!better) break;
  }
  return p;
}
const above = (v, m) => { if (v.some(q => q <= 0)) err(m); };
const polyFit = (n, eq, deg) => ({ n, eq, names: 'abcde'.slice(0, deg + 1).split(''), fit: (x, y) => lsq(x.map(v => Array.from({ length: deg + 1 }, (_, i) => v ** (deg - i))), y), f: p => x => p.reduce((s, c) => s * x + c, 0), ex: p => p.map((c, i) => deg - i > 1 ? `${c}*x^${deg - i}` : deg - i ? `${c}*x` : c).join('+') });
const REG = {
  linmx: { n: 'Linear (mx+b)', eq: 'm·x+b', names: ['m', 'b'], fit: (x, y) => lsq(x.map(v => [1, v]), y).reverse(), f: p => x => p[0] * x + p[1], ex: p => `${p[0]}*x+${p[1]}`, r: 1 },
  linbx: { n: 'Linear (a+bx)', eq: 'a+b·x', names: ['a', 'b'], fit: (x, y) => lsq(x.map(v => [1, v]), y), f: p => x => p[0] + p[1] * x, ex: p => `${p[0]}+${p[1]}*x`, r: 1 },
  quad: polyFit('Quadratic', 'a·x^2+b·x+c', 2), cubic: polyFit('Cubic', 'a·x^3+b·x^2+c·x+d', 3), quart: polyFit('Quartic', 'a·x^4+b·x^3+c·x^2+d·x+e', 4),
  pow: { n: 'Power', eq: 'a·x^b', names: ['a', 'b'], fit: (x, y) => { above([...x, ...y], 'Power fits need all values above zero'); const [a, b] = lsq(x.map(v => [1, Math.log(v)]), y.map(Math.log)); return [Math.exp(a), b]; }, f: p => x => p[0] * Math.pow(x, p[1]), ex: p => `${p[0]}*x^(${p[1]})`, r: 1, tx: Math.log, ty: Math.log },
  exp: { n: 'Exponential', eq: 'a·b^x', names: ['a', 'b'], fit: (x, y) => { above(y, 'Exponential fits need y values above zero'); return lsq(x.map(v => [1, v]), y.map(Math.log)).map(Math.exp); }, f: p => x => p[0] * Math.pow(p[1], x), ex: p => `${p[0]}*(${p[1]})^x`, r: 1, ty: Math.log },
  log: { n: 'Logarithmic', eq: 'a+b·ln(x)', names: ['a', 'b'], fit: (x, y) => { above(x, 'Logarithmic fits need x values above zero'); return lsq(x.map(v => [1, Math.log(v)]), y); }, f: p => x => p[0] + p[1] * Math.log(x), ex: p => `${p[0]}+${p[1]}*ln(x)`, r: 1, tx: Math.log },
  sin: { n: 'Sinusoidal', eq: 'a·sin(b·x+c)+d', names: ['a', 'b', 'c', 'd'], f: p => x => p[0] * Math.sin(p[1] * x + p[2]) + p[3], ex: p => `${p[0]}*sin(${p[1]}*x+${p[2]})+${p[3]}`, fit: (x, y) => { const span = Math.max(...x) - Math.min(...x) || 1; let best = null; for (let k = 1; k <= 80; k++) { const w = Math.PI * k / span / 2; if (w * span / x.length > Math.PI) break; try { const q = lsq(x.map(v => [Math.sin(w * v), Math.cos(w * v), 1]), y), e = sum(x.map((v, i) => (q[0] * Math.sin(w * v) + q[1] * Math.cos(w * v) + q[2] - y[i]) ** 2)); if (!best || e < best.e) best = { e, p: [Math.hypot(q[0], q[1]), w, Math.atan2(q[1], q[0]), q[2]] }; } catch (e) { /* next frequency */ } } if (!best) err('Not enough points for a sinusoidal fit'); return lm(REG.sin.f, best.p, x, y); } },
  logistic: { n: 'Logistic', eq: 'c/(1+a·e^(-b·x))', names: ['a', 'b', 'c'], f: p => x => p[2] / (1 + p[0] * Math.exp(-p[1] * x)), ex: p => `${p[2]}/(1+${p[0]}*e^(-(${p[1]})*x))`, fit: (x, y) => { above(y, 'Logistic fits need y values above zero'); const c = Math.max(...y) * 1.05, [a, b] = lsq(x.map(v => [1, v]), y.map(v => Math.log(c / v - 1))); return lm(REG.logistic.f, [Math.exp(a), -b, c], x, y); } }
};
function regress(kind, xs, ys) {
  const g = REG[kind] || err('Unknown fit'), pr = xs.map((v, i) => [v, ys[i]]).filter(q => isFinite(q[0]) && isFinite(q[1])), x = pr.map(q => q[0]), y = pr.map(q => q[1]); if (x.length < g.names.length) err(`${g.n} needs at least ${g.names.length} points`);
  const id = v => v, p = g.fit(x, y), f = g.f(p), my = mean(y); let r, r2;
  if (g.r) { const X1 = x.map(g.tx || id), Y1 = y.map(g.ty || id), a = mean(X1), b = mean(Y1); r = sum(X1.map((v, i) => (v - a) * (Y1[i] - b))) / Math.sqrt(sum(X1.map(v => (v - a) ** 2)) * sum(Y1.map(v => (v - b) ** 2))); r2 = r * r; } else r2 = 1 - sum(x.map((v, i) => (y[i] - f(v)) ** 2)) / sum(y.map(v => (v - my) ** 2));
  return { kind, name: g.n, eq: g.eq, names: g.names, p, r, r2, f, ex: g.ex(p).replace(/(\d)e([+-]?\d+)/g, (m, a, b) => a + 'E' + b.replace('+', '')).replace(/\+-/g, '-'), resid: x.map((v, i) => y[i] - f(v)) };
}
/* commands that also store stat.* variables; rows are [label, value, stat name] */
const statCmd = (name, sig, desc, f) => def(name, 'Statistics', sig, desc, (a, ctx) => { const rows = f(a.map(x => { const v = norm(x, ctx); return v.t === 'l' ? nums(v) : num(v); }), ctx); rows.forEach(r => { if (r[2]) ctx.out['stat.' + r[2]] = { src: lin(r[1]) }; }); return keep({ t: 'tbl', title: name, rows: rows.map(r => [r[0], r[1]]) }); }, { cmd: 1, min: 1 });
const pair = (x, y) => { if (!Array.isArray(x) || !Array.isArray(y) || x.length !== y.length) err('Give two lists of the same length'); }, lst = x => Array.isArray(x) ? x : err('Needs a list, like {1,2,3}');
statCmd('OneVar', 'OneVar(list,freq)', 'One-variable statistics', ([x, f]) => { const s = onevar(expandF(lst(x), f)); return [['x̄', F(s.mean), 'mean'], ['Σx', F(s.sumx), 'sumx'], ['Σx²', F(s.sumx2), 'sumx2'], ['sx', F(s.sx), 'sx'], ['σx', F(s.ox), 'sigmax'], ['n', I(s.n), 'n'], ['Min', F(s.min), 'minx'], ['Q₁', F(s.q1), 'q1x'], ['Median', F(s.med), 'medianx'], ['Q₃', F(s.q3), 'q3x'], ['Max', F(s.max), 'maxx'], ['SSx', F(s.ssx), 'ssx']]; });
statCmd('TwoVar', 'TwoVar(xlist,ylist)', 'Two-variable statistics', ([x, y]) => { pair(x, y); const a = onevar(x), b = onevar(y), xy = sum(x.map((v, i) => v * y[i])); return [['x̄', F(a.mean), 'meanx'], ['sx', F(a.sx), 'sx'], ['σx', F(a.ox), 'sigmax'], ['n', I(a.n), 'n'], ['ȳ', F(b.mean), 'meany'], ['sy', F(b.sx), 'sy'], ['σy', F(b.ox), 'sigmay'], ['Σxy', F(xy), 'sumxy'], ['r', F((xy / a.n - a.mean * b.mean) / (a.ox * b.ox)), 'r']]; });
const REGCMD = { linmx: 'LinRegMx', linbx: 'LinRegBx', quad: 'QuadReg', cubic: 'CubicReg', quart: 'QuartReg', pow: 'PowerReg', exp: 'ExpReg', log: 'LnReg', sin: 'SinReg', logistic: 'Logistic' };
for (const k in REGCMD) statCmd(REGCMD[k], REGCMD[k] + '(xlist,ylist)', REG[k].n + ' regression', ([x, y], ctx) => { pair(x, y); const r = regress(k, x, y); ctx.out['stat.regeqn'] = { params: ['x'], src: r.ex }; ctx.out['stat.resid'] = { src: lin(L(r.resid.map(F))) }; return [['RegEqn', Q(r.eq)], ...r.names.map((q, i) => [q, F(r.p[i]), q]), ['r²', F(r.r2), 'r2'], ...(r.r !== undefined ? [['r', F(r.r), 'r']] : [])]; });
def('corr', 'Statistics', 'corr(xlist,ylist)', 'Correlation coefficient r', ([a, b], ctx) => F(regress('linmx', nums(norm(a, ctx)), nums(norm(b, ctx))).r), { min: 2 });
const interval = (m, e) => [['Lower', F(m - e), 'clower'], ['Upper', F(m + e), 'cupper'], ['Margin', F(e), 'me']];
statCmd('zInterval', 'zInterval(σ,x̄,n,level)', 'Confidence interval for a mean, σ known', ([s, m, n, c = 0.95]) => interval(m, invN((1 + c) / 2) * s / Math.sqrt(n))); statCmd('tInterval', 'tInterval(list,level)', 'Confidence interval for a mean', ([x, c = 0.95]) => { const s = onevar(lst(x)); return [...interval(s.mean, bisect(q => tcdf(q, s.n - 1) - (1 + c) / 2, 0, 1e4) * s.sx / Math.sqrt(s.n)), ['df', I(s.n - 1), 'df']]; });
statCmd('tTest', 'tTest(μ0,list)', 'Two-sided t test for a mean', ([u, x]) => { const s = onevar(lst(x)), t = (s.mean - u) / (s.sx / Math.sqrt(s.n)); return [['t', F(t), 't'], ['p', F(2 * (1 - tcdf(Math.abs(t), s.n - 1))), 'pval'], ['df', I(s.n - 1), 'df'], ['x̄', F(s.mean), 'mean'], ['sx', F(s.sx), 'sx']]; }); statCmd('zTest', 'zTest(μ0,σ,x̄,n)', 'Two-sided z test for a mean', ([u, s, m, n]) => { const z = (m - u) / (s / Math.sqrt(n)); return [['z', F(z), 'z'], ['p', F(2 * ncdf(-Math.abs(z))), 'pval']]; });
statCmd('chi2GOF', 'chi2GOF(observed,expected)', 'χ² goodness-of-fit test', ([o, e]) => { pair(o, e); const c = sum(o.map((v, i) => (v - e[i]) ** 2 / e[i])); return [['χ²', F(c), 'chi2'], ['p', F(1 - chicdf(c, o.length - 1)), 'pval'], ['df', I(o.length - 1), 'df']]; });

/* ---------- top level ---------- */
const RESERVED = new Set(['π', 'e', 'i', '∞', 'and', 'or', 'not', 'xor', 'true', 'false', 'undef', 'define', 'delvar']);
function checkName(n) { if (RESERVED.has(n)) err(`“${n}” is reserved`); if (FN[n] && n !== 'd') err(`“${showName(n)}” is a built-in function`); if (!/^[A-Za-zіα-ωΑ-Ω_][\w.α-ωΑ-Ω]*$/.test(n)) err('Names start with a letter and use letters, digits or _'); }
const clean = n => { if (n.$n) { n = { ...n }; delete n.$n; } return n.t === 'tbl' ? n : mapKids(n, clean); };
const showDeg = (v, ctx) => { const h = halfTurn(ctx); return h ? mapDeep(v, n => { if (n.t !== 'c' || !['sin', 'cos', 'tan'].includes(n.n) || isConst(n)) return n; try { const a = X('simplify(%)', Bn('/', Bn('*', ratify(n.a[0]), I(h)), PI)); return C(n.n, hasFloat(n) ? approx(a, ctx) : a); } catch (e) { return n; } }) : v; };
const DONE = { ...Q('Done'), done: 1 };
/* evaluate(text, {vars, angle, mode, complex, digits})
   -> {ok, input, value, text, full, set, del, warn} or {ok:false, error} */
function evaluate(src, opts) {
  const vars = {}; for (const k in opts.vars || {}) vars[k] = { ...opts.vars[k] }; const ctx = newCtx({ ...opts, vars, warn: [], out: {} });
  try {
    const pd = K.programText(src); if (pd) { checkName(pd.name); return { ok: true, input: { ...Q('Define ' + pd.name + '(' + pd.params.join(',') + ')'), done: 1 }, value: DONE, text: 'Done', full: 'Done', set: { [pd.name]: { params: pd.params, src: pd.src, ...(pd.lib ? { lib: /pub/i.test(pd.lib) ? 'pub' : 'priv' } : {}) } }, del: null, warn: [] }; }
    ctx.globals = vars; const ast = parse(src, knownIn(vars)), set = {}; let value, del = null; const lock = n => { if (vars[n] && vars[n].lock) err(`“${n}” is locked. Use unLock ${n} first.`); }; if (ast.t === 'st') lock(ast.name); if (ast.t === 'del') ast.a.forEach(lock);
    if (ast.t === 'del') { value = DONE; del = ast.a; }
    else if (ast.t === 'st') {
      checkName(ast.name);
      if (ast.params) { ast.params.forEach(p => { if (RESERVED.has(p)) err(`“${p}” is reserved, so it can’t be an input name`); }); if (some(ast.e, k => k.t === 'c' && k.n === ast.name)) err('That definition refers to itself'); set[ast.name] = { params: ast.params, src: lin(ast.e) }; value = DONE; }
      else if (ast.ix) {
        const n = JSON.parse(JSON.stringify(norm(ev(S(ast.name), ctx), ctx))), ix = ast.ix.map(a => N(a, ctx)), v = norm(ev(ast.e, ctx), ctx);
        if (n.t === 'l' && ix[0] >= 1 && ix[0] <= n.a.length + 1) n.a[ix[0] - 1] = v; else if (n.t === 'm' && n.r[ix[0] - 1] && n.r[ix[0] - 1][ix[1] - 1]) n.r[ix[0] - 1][ix[1] - 1] = v; else err('That position is outside the list or matrix'); set[ast.name] = { src: lin(n) }; value = n;
      } else { if (has(ast.e, ast.name) && !vars[ast.name]) err('That definition refers to itself'); value = K.hasUnits(ast.e, ctx) ? K.unitValue(ast.e, ctx) : norm(ev(ast.e, ctx), ctx); if (value.t === 'tbl') err('Statistics results are stored as stat.… already'); set[ast.name] = { src: lin(value) }; }
    } else value = K.hasUnits(ast, ctx) ? K.unitValue(ast, ctx) : norm(ev(ast, ctx), ctx);
    Object.assign(set, ctx.out); value = showDeg(clean(value), ctx);
    return { ok: true, input: ast, value, text: value.done ? 'Done' : lin(value, opts.digits || 6), full: value.done ? 'Done' : lin(value), set, del: del || ctx.del || null, warn: [...new Set(ctx.warn)] };
  } catch (e) {
    if (e instanceof CalcError) return { ok: false, error: e.message }; if (e instanceof RangeError) return { ok: false, error: 'That is too large to work out' };
    if (e instanceof AlgStop || e instanceof Opaque) return { ok: false, error: 'No exact method found for that' }; return { ok: false, error: 'Can’t work that out', detail: String(e && e.stack) };
  }
}
const catalogue = () => Object.entries(FN).filter(([, v]) => !v.hidden).map(([k, v]) => ({ key: k, name: v.sig.split('(')[0], sig: v.sig, desc: v.desc, cat: v.cat })).sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));

/* part 4 and part 5 build on these */
Object.assign(K, { keep, def, each, nfun, N, V, exactCtx, deepMap, reim, solveFn, evEq, asEq, bodyOf, finish, listOf, addAll, sum, mean, expandF, onevar, quart, sorted, mat, MX, gauss, lsq, lm, REG, statCmd, pair, lst, interval, rand, many, checkName, clean, DONE, polyArg, RESERVED, total });
const E = { parse, lin, fmt, toFrac, evaluate, compile: K.compile, inline: K.inline, closure, cond: K.cond, syms, isConst, has, some, subst, cnum, catalogue, setAlgebra: K.setAlgebra, regress, REG, REGCMD, onevar, quad, nderiv, bisect, npdf, ncdf, invN, tcdf, tpdf, chipdf, knownIn, newCtx, num, showName, numText: K.numText, FN, PREC: K.PREC, CONSTS, CalcError, checkName, hasFloat, oddRoot: K.oddRoot };
K.E = E; K.evaluate = evaluate; root.VenusEngine = E; if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof self !== 'undefined' ? self.VenusK : globalThis.VenusK, typeof self !== 'undefined' ? self : globalThis);
