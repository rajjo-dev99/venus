/* Two-dimensional maths: rendering of results, and an editor with real templates. */
(function (root) {
'use strict';
const E = root.VenusEngine;
const el = (tag, cls, ...kids) => { const n = document.createElement(tag); if (cls) n.className = cls; for (const k of kids) if (k !== null && k !== undefined) n.append(k); return n; };
const NS = 'http://www.w3.org/2000/svg';
const radical = () => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 10 20'); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('class', 'm-rad'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(NS, 'path'); p.setAttribute('d', 'M0 12.5 L2.4 11.2 L5.4 19.2 L10 .5'); s.append(p); return s; };

/* ---------- static rendering of a syntax tree ---------- */
const FNAME = { asin: ['sin', '−1'], acos: ['cos', '−1'], atan: ['tan', '−1'], asinh: ['sinh', '−1'], acosh: ['cosh', '−1'], atanh: ['tanh', '−1'] };
const tall = n => n.t === 'b' && (n.o === '/' || (n.o === '*' || n.o === '+' || n.o === '-') && (tall(n.a) || tall(n.b))) || n.t === 'u' && tall(n.a) || n.t === 'm' || n.t === 'c' && ['integral', 'sumseq', 'prodseq', 'when', 'piecewise', 'sqrt'].includes(n.n) && (n.n !== 'sqrt' || tall(n.a[0]));
const brackets = (inner, l, r, big) => el('span', 'm-row', el('span', 'm-br' + (big ? ' big' : ''), l), inner, el('span', 'm-br' + (big ? ' big' : ''), r));
const sup = x => el('sup', 'm-sup', x);
const symbol = s => { const m = /^([A-Za-zα-ωΑ-Ω]+)(\d+)$/.exec(s); if (s === 'undef') return el('span', 'm-t', 'undefined'); if (s === '∞') return el('span', 'm-n', '∞'); if (m && m[1].length === 1) return el('span', 'm-row', el('i', 'm-v', m[1]), el('sub', 'm-sub', m[2])); return el('i', s.length > 1 || s === 'π' ? 'm-v up' : 'm-v', s); };
function render(n, digits) {
  const P = E.PREC;
  const go = (n, ctx) => {
    let r, pr = 9;
    const op = s => el('span', 'm-o', s);
    switch (n.t) {
      case 'n': {
        const s = E.numText(n, digits), m = /^(.*)ᴇ(.*)$/.exec(s); if (m) { pr = 6; r = el('span', 'm-row', el('span', 'm-n', m[1]), op('×'), el('span', 'm-row', el('span', 'm-n', '10'), sup(m[2].replace('-', '−')))); } else r = el('span', 'm-n', s); break;
      }
      case 's': r = symbol(n.n); break;
      case 'q': return el('span', 'm-t', n.done ? n.v : `“${n.v}”`);
      case 't': return el('span', 'm-t', n.v ? 'true' : 'false');
      case 'u': pr = P.u; r = el('span', 'm-row', el('span', 'm-neg', '−'), go(n.a, 6)); break;
      case 'b':
        pr = P[n.o];
        if (n.o === '/') { pr = 7; r = el('span', 'm-frac', el('span', 'm-num', go(n.a, 0)), el('span', 'm-den', go(n.b, 0))); }
        else if (n.o === '^') {
          if (n.a.t === 'c' && /^(sin|cos|tan|sinh|cosh|tanh)$/.test(n.a.n) && n.b.t === 'n') { r = el('span', 'm-row', el('span', 'm-f', n.a.n), sup(go(n.b, 0)), brackets(go(n.a.a[0], 0), '(', ')', tall(n.a.a[0]))); break; }
          r = el('span', 'm-row', go(n.a, 8.5), sup(go(n.b, 0)));
        } else {
          let o = n.o === '-' ? '−' : n.o; const b = go(n.b, n.o === '+' ? 5.1 : n.o === '*' ? 6.1 : 5.6);
          if (n.o === '*') { const last = x => x.t === 'b' && x.o === '*' ? last(x.b) : x, first = x => x.t === 'b' && (x.o === '*' || x.o === '^') ? first(x.a) : x, f = first(n.b), l = last(n.a); o = f.t === 'n' || f.t === 'c' && f.n !== 'sqrt' && l.t === 's' && l.n.length > 1 || l.t === 's' && (l.n.length > 1 || f.t === 's' && f.n.length > 1) || l.t === 'n' && f.t === 's' && f.n.length > 1 || l.t === 's' && l.n !== 'π' && f.t === 'b' ? '·' : ''; }
          r = el('span', 'm-row', go(n.a, pr), o ? op(o) : el('span', 'm-thin'), b);
        }
        break;
      case 'c': {
        const a = n.a;
        if (n.n === 'sqrt' || n.n === 'root') { r = el('span', 'm-row m-sqrt', n.n === 'root' && a[1] ? el('span', 'm-idx', go(a[1], 0)) : null, radical(), el('span', 'm-radicand', go(a[0], 0))); break; }
        if (n.n === 'abs' && a.length === 1) { r = el('span', 'm-abs', go(a[0], 0)); break; }
        if (n.n === '!' || n.n === '°') { r = el('span', 'm-row', go(a[0], 9), el('span', 'm-n', n.n)); break; }
        if (n.n === 'integral') { pr = 6; r = el('span', 'm-row', el('span', 'm-int', el('span', 'm-ints', '∫'), a.length > 3 ? el('span', 'm-lims', el('span', '', go(a[3], 0)), el('span', '', go(a[2], 0))) : null), go(a[0], 5.5), el('span', 'm-thin'), el('span', 'm-row', el('i', 'm-v', 'd'), a[1] ? go(a[1], 0) : null)); break; }
        if (n.n === 'd' && a.length > 1) { const k = a[2] ? go(a[2], 0) : null; pr = 6; r = el('span', 'm-row', el('span', 'm-frac', el('span', 'm-num', el('i', 'm-v', 'd'), k && sup(k)), el('span', 'm-den', el('i', 'm-v', 'd'), go(a[1], 0), k && sup(k.cloneNode(true)))), brackets(go(a[0], 0), '(', ')', tall(a[0]))); break; }
        if ((n.n === 'sumseq' || n.n === 'prodseq') && a.length > 3) { pr = 6; r = el('span', 'm-row', el('span', 'm-big', el('span', 'm-over', go(a[3], 0)), el('span', 'm-sig', n.n === 'sumseq' ? '∑' : '∏'), el('span', 'm-under', go(a[1], 0), '=', go(a[2], 0))), go(a[0], 5.5)); break; }
        if (n.n === 'limit' && a.length > 2) { pr = 6; r = el('span', 'm-row', el('span', 'm-big', el('span', 'm-f', 'lim'), el('span', 'm-under', go(a[1], 0), '→', go(a[2], 0), a[3] ? sup(a[3].t === 'u' ? '−' : '+') : null)), brackets(go(a[0], 0), '(', ')', tall(a[0]))); break; }
        if (n.n === 'when' || n.n === 'piecewise') { const rows = []; if (n.n === 'when') { rows.push([a[1], a[0]]); if (a[2]) rows.push([a[2], null]); } else for (let i = 0; i < a.length; i += 2) rows.push([a[i], a[i + 1]]); const t = el('span', 'm-cases'); rows.forEach(([v, c]) => t.append(el('span', '', go(v, 0)), el('span', 'm-t', ''), el('span', '', c ? go(c, 0) : el('span', 'm-t', 'otherwise')))); r = el('span', 'm-row', el('span', 'm-brace'), t); break; }
        if (n.n === 'log' && a[1]) { r = el('span', 'm-row', el('span', 'm-f', 'log'), el('sub', 'm-sub', go(a[1], 0)), brackets(go(a[0], 0), '(', ')', tall(a[0]))); break; }
        const f = FNAME[n.n], inner = el('span', 'm-row'); a.forEach((x, i) => { if (i) inner.append(el('span', 'm-c', ',')); inner.append(go(x, 0)); });
        r = el('span', 'm-row', el('span', n.n.length === 1 ? 'm-v' : 'm-f', f ? f[0] : E.showName(n.n)), f ? sup(f[1]) : null, brackets(inner, '(', ')', a.some(tall))); break;
      }
      case 'l': { const s = el('span', 'm-row'), cut = n.a.length > 60; n.a.slice(0, cut ? 50 : 60).forEach((x, i) => { if (i) s.append(el('span', 'm-c', ',')); s.append(go(x, 0)); }); if (cut) s.append(el('span', 'm-c', ','), el('span', 'm-t', `… ${n.a.length} items`)); return el('span', 'm-row m-list', el('span', 'm-br', '{'), s, el('span', 'm-br', '}')); }
      case 'm': { const g = el('span', 'm-mat'); g.style.gridTemplateColumns = `repeat(${n.r[0].length},auto)`; n.r.forEach(q => q.forEach(x => g.append(el('span', '', go(x, 0))))); return g; }
      case 'r': pr = 4; r = el('span', 'm-row', go(n.a, 4.5), op(n.o), go(n.b, 4.5)); break;
      case 'g':
        pr = P[n.o]; if (n.o === 'not') r = el('span', 'm-row', el('span', 'm-w', 'not'), go(n.a, 3));
        else if (n.o === 'and' && n.chain) { const lo = n.a; r = el('span', 'm-row', go(lo.b, 4.5), op(lo.o === '>' ? '<' : '≤'), go(lo.a, 4.5), op(n.b.o), go(n.b.b, 4.5)); }
        else r = el('span', 'm-row m-wrap', go(n.a, pr), el('span', 'm-w', n.o), go(n.b, pr + 0.1)); break;
      case 'w': pr = 0.5; r = el('span', 'm-row', go(n.e, 0.5), el('span', 'm-bar'), go(n.c, 0.6)); break;
      case 'ix': r = el('span', 'm-row', go(n.e, 9), el('span', 'm-br', '['), ...n.a.flatMap((x, i) => i ? [el('span', 'm-c', ','), go(x, 0)] : [go(x, 0)]), el('span', 'm-br', ']')); break;
      case 'st': r = el('span', 'm-row', n.params ? go({ t: 'c', n: n.name, a: n.params.map(p => ({ t: 's', n: p })) }, 0) : n.ix ? go({ t: 'ix', e: { t: 's', n: n.name }, a: n.ix }, 0) : symbol(n.name), op(':='), go(n.e, 0)); break;
      case 'del': return el('span', 'm-t', 'DelVar ' + n.a.join(', '));
      case 'tbl': { const t = el('span', 'm-tbl'); t.append(el('b', '', n.title), el('span')); n.rows.forEach(([k, v]) => t.append(el('span', 'm-t', k), el('span', '', v.t === 'q' ? render(safeParse(v.v)) : go(v, 0)))); return t; }
      default: return el('span', 'm-t', '?');
    }
    return pr < ctx ? brackets(r, '(', ')', tall(n)) : r;
  };
  return el('span', 'math', go(n, 0));
}
const safeParse = s => { try { return E.parse(s, n => ['ln', 'sin'].includes(n)); } catch (e) { return { t: 'q', v: s, done: 1 }; } };

/* ---------- editor ----------
   A row is an array of items: a character string, or {t, s:[row,…]} for a template. */
const TPL = {
  frac: { n: 2, first: 0, out: s => `((${s[0]})/(${s[1]}))` }, sup: { n: 1, out: s => `^(${s[0]})` }, sqrt: { n: 1, out: s => `√(${s[0]})` }, root: { n: 2, out: s => `root(${s[1]},${s[0]})` },
  abs: { n: 1, out: s => `abs(${s[0]})` }, int: { n: 2, out: s => `∫(${s[0]},${s[1]})` }, dint: { n: 4, out: s => `∫(${s[2]},${s[3]},${s[0]},${s[1]})` },
  diff: { n: 2, out: s => `d(${s[1]},${s[0]})` }, diff2: { n: 2, out: s => `d(${s[1]},${s[0]},2)` }, sum: { n: 4, out: s => `Σ(${s[3]},${s[0]},${s[1]},${s[2]})` }, prod: { n: 4, out: s => `Π(${s[3]},${s[0]},${s[1]},${s[2]})` },
  lim: { n: 3, out: s => `limit(${s[2]},${s[0]},${s[1]})` }, log: { n: 2, out: s => `log(${s[1]},${s[0]})` }, mat: { out: (s, it) => '[' + Array.from({ length: it.r }, (_, y) => '[' + s.slice(y * it.c, (y + 1) * it.c).join(',') + ']').join('') + ']' }, cases: { n: 4, out: s => `piecewise(${s.join(',')})` }, sys: { out: s => `{${s.join(',')}}` }
};
const serial = row => row.map(i => typeof i === 'string' ? i : TPL[i.t].out(i.s.map(serial), i)).join('');
const blank = row => !row.length;
const clone = r => JSON.parse(JSON.stringify(r));
class MathEditor {
  constructor(o) {
    this.o = o || {}; this.root = []; this.row = this.root; this.i = 0; this.sel = null; this.undoStack = [];
    const n = this.node = el('div', 'math medit'); n.tabIndex = 0; n.setAttribute('role', 'textbox'); n.setAttribute('aria-label', this.o.label || 'Maths entry'); n.setAttribute('inputmode', 'none'); n.setAttribute('autocapitalize', 'off');
    n.addEventListener('keydown', e => this.key(e)); n.addEventListener('pointerdown', e => this.point(e));
    n.addEventListener('focus', () => { root.Venus.setTarget(this); this.draw(); if (this.o.onfocus) this.o.onfocus(); }); n.addEventListener('blur', () => { n.classList.remove('on'); if (this.o.onblur) this.o.onblur(); });
    n.addEventListener('paste', e => { e.preventDefault(); this.insert(((e.clipboardData || {}).getData ? e.clipboardData.getData('text/plain') : '').replace(/[\r\n]+/g, ' ')); });
    n.addEventListener('copy', e => { e.preventDefault(); e.clipboardData.setData('text/plain', this.selText() || this.text()); }); n.addEventListener('cut', e => { e.preventDefault(); e.clipboardData.setData('text/plain', this.selText() || this.text()); if (this.sel) this.del(); else this.clear(); });
    this.draw();
  }
  text() { return serial(this.root); }
  selText() { return this.sel ? serial(this.row.slice(...this.range())) : ''; }
  range() { return [Math.min(this.sel.i, this.i), Math.max(this.sel.i, this.i)]; }
  model() { return clone(this.root); }
  set(v) { this.snap(); this.root = typeof v === 'string' ? [...v] : clone(v || []); this.row = this.root; this.i = this.root.length; this.sel = null; this.changed(); }
  clear() { this.set([]); }
  snap() { this.undoStack.push(clone(this.root)); if (this.undoStack.length > 60) this.undoStack.shift(); }
  undo() { if (!this.undoStack.length) return false; this.root = this.undoStack.pop(); this.row = this.root; this.i = this.root.length; this.sel = null; this.changed(true); return true; }
  changed(quiet) { this.draw(); if (this.o.onchange && !quiet) this.o.onchange(this.text()); else if (this.o.onchange) this.o.onchange(this.text()); }
  focus() { this.node.focus({ preventScroll: true }); }
  dropSel() { if (this.sel) { const [a, b] = this.range(); this.row.splice(a, b - a); this.i = a; this.sel = null; } }
  insert(s) { if (!s) return; this.snap(); this.dropSel(); const a = [...s]; this.row.splice(this.i, 0, ...a); this.i += a.length; this.changed(); }
  fn(name) { this.snap(); const w = this.sel ? this.row.slice(...this.range()) : []; this.dropSel(); this.row.splice(this.i, 0, ...name, '(', ...w, ')'); this.i += [...name].length + 1 + w.length; this.changed(); } // name( | )
  template(t, a, b) {
    this.snap(); const n = t === 'mat' ? a * b : t === 'sys' ? a : TPL[t].n, it = { t, s: Array.from({ length: n }, () => []) }; if (t === 'mat') { it.r = a; it.c = b; } let grab = [];
    if (this.sel) { const [x, y] = this.range(); grab = this.row.slice(x, y); this.dropSel(); }
    else if (t === 'frac') { let k = this.i; while (k > 0) { const p = this.row[k - 1]; if (typeof p !== 'string' || /[\w.πθ!%°α-ωΑ-Ωᴇ]/.test(p)) k--; else if (p === ')') { let d = 0, j = k; do { j--; if (this.row[j] === ')') d++; if (this.row[j] === '(') d--; } while (d && j > 0); if (d) break; k = j; while (k > 0 && typeof this.row[k - 1] === 'string' && /[a-z√⁻¹]/i.test(this.row[k - 1])) k--; } else break; } grab = this.row.splice(k, this.i - k); this.i = k; }
    const v = { int: { 1: ['x'] }, dint: { 3: ['x'] }, diff: { 0: ['x'] }, diff2: { 0: ['x'] }, sum: { 0: ['k'], 1: ['1'] }, prod: { 0: ['k'], 1: ['1'] }, lim: { 0: ['x'] } }[t] || {}; for (const k in v) it.s[k] = v[k];
    const main = { diff: 1, diff2: 1, sum: 3, prod: 3, lim: 2, log: 1, dint: 2, root: 1 }[t] || 0; if (grab.length) it.s[main] = grab;
    this.row.splice(this.i, 0, it); const e = it.s.findIndex(blank); this.row = it.s[e < 0 ? it.s.length - 1 : e]; this.i = this.row.length; this.changed();
  }
  find(row, node, up) { for (let k = 0; k < node.length; k++) { const it = node[k]; if (typeof it !== 'string') for (let j = 0; j < it.s.length; j++) { if (it.s[j] === row) return { row: node, i: k, slot: j, it }; const r = this.find(row, it.s[j]); if (r) return r; } } return null; }
  parent() { return this.row === this.root ? null : this.find(this.row, this.root); }
  move(d, ext) {
    if (ext) { if (!this.sel) this.sel = { i: this.i }; this.i = Math.max(0, Math.min(this.row.length, this.i + d)); if (this.sel.i === this.i) this.sel = null; return this.draw(); }
    if (this.sel) { const [a, b] = this.range(); this.i = d < 0 ? a : b; this.sel = null; return this.draw(); }
    const it = this.row[d < 0 ? this.i - 1 : this.i];
    if (it && typeof it !== 'string') { this.row = it.s[d < 0 ? it.s.length - 1 : 0]; this.i = d < 0 ? this.row.length : 0; }
    else if (it) this.i += d;
    else { const p = this.parent(); if (!p) return false; const s = p.it.s[p.slot + d]; if (s) { this.row = s; this.i = d < 0 ? s.length : 0; } else { this.row = p.row; this.i = p.i + (d > 0 ? 1 : 0); } }
    this.draw(); return true;
  }
  vert(d) { // up or down inside a template; false when there is nowhere to go
    let r = this.row; for (;;) { const p = r === this.root ? null : this.find(r, this.root); if (!p) return false; const t = p.it.t, k = t === 'mat' ? d * p.it.c : t === 'cases' ? d * 2 : t === 'frac' || t === 'sys' ? d : t === 'dint' ? (p.slot < 2 ? -d : 0) : t === 'sum' || t === 'prod' ? (d < 0 && p.slot < 2 ? 2 - p.slot : d > 0 && p.slot === 2 ? -1 : 0) : 0; if (t === 'sup' && d > 0) { this.row = p.row; this.i = p.i + 1; this.draw(); return true; } const s = k && p.it.s[p.slot + k]; if (s && !(t === 'dint' && p.slot + k > 1)) { this.row = s; this.i = Math.min(this.i, s.length); this.draw(); return true; } r = p.row; }
  }
  del() { // backspace
    this.snap(); if (this.sel) { this.dropSel(); return this.changed(); } const it = this.row[this.i - 1];
    if (it === undefined) { const p = this.parent(); if (!p) return; const keep = p.it.s.flat(); if (p.it.s.every(blank) || ['frac', 'sup', 'sqrt', 'abs', 'root'].includes(p.it.t)) { p.row.splice(p.i, 1, ...(['frac', 'sup', 'sqrt', 'abs', 'root'].includes(p.it.t) ? keep : [])); this.row = p.row; this.i = p.i; } else { this.row = p.row; this.i = p.i + 1; this.sel = { i: p.i }; return this.draw(); } return this.changed(); }
    if (typeof it !== 'string' && !it.s.every(blank)) { if (['sup', 'frac', 'sqrt', 'abs'].includes(it.t)) { this.row = it.s[it.s.length - 1]; this.i = this.row.length; return this.draw(); } this.sel = { i: this.i - 1 }; return this.draw(); }
    this.row.splice(--this.i, 1); this.changed();
  }
  type(c) {
    if (/^[-+*=<>,)|]$/.test(c) && !this.sel) for (let p = this.parent(); p && p.it.lin && this.i === this.row.length && this.row.length && p.slot === p.it.s.length - 1; p = this.parent()) { this.row = p.row; this.i = p.i + 1; } // typed x^2+1 means (x^2)+1
    if (c === '/' && !this.sel) for (let p = this.parent(); p && p.it.lin && p.it.t === 'sup' && this.i === this.row.length && this.row.length; p = this.parent()) { this.row = p.row; this.i = p.i + 1; }
    if (c === '/' || c === '^') { this.template(c === '/' ? 'frac' : 'sup'); const p = this.parent(); if (p) p.it.lin = 1; return; } if (c === '*') return this.insert('·'); if (c === '-') return this.insert('−');
    const prev = this.row[this.i - 1], two = { '<=': '≤', '>=': '≥', '/=': '≠', '−>': '→' }[(prev || '') + c]; if (two && !this.sel) { this.snap(); this.row[this.i - 1] = two; return this.changed(); }
    if (c === ')' && this.row[this.i] === ')') return this.move(1); this.insert(c); if (c === '(') { this.row.splice(this.i, 0, ')'); this.changed(); }
    if (!/[a-z]/i.test(c)) { // “pi” becomes π once the word is finished, so “piecewise” is left alone
      const at = this.i - 1, w = this.row.slice(Math.max(0, at - 6), at).map(q => typeof q === 'string' ? q : ' ').join(''); for (const [n, r] of [['theta', 'θ'], ['pi', 'π']]) if (w.endsWith(n) && !/[a-z]/i.test(w[w.length - n.length - 1] || '')) { this.row.splice(at - n.length, n.length, r); this.i -= n.length - 1; this.changed(); break; }
    }
    const tail = this.row.slice(Math.max(0, this.i - 6), this.i).map(q => typeof q === 'string' ? q : ' ').join('');
    if (tail.endsWith('sqrt(') && !/[a-z]/i.test(tail[tail.length - 6] || '')) { this.row.splice(this.i - 5, 6); this.i -= 5; return this.template('sqrt'); }
  }
  key(e) {
    const k = e.key, cmd = e.ctrlKey || e.metaKey; if (e.isComposing || e.altKey && !e.ctrlKey && /^(Digit[1-7]|KeyM|Page(Up|Down))$/.test(e.code)) return;
    const done = () => { e.preventDefault(); e.stopPropagation(); };
    if (k === 'Enter') { done(); if (this.o.onenter) this.o.onenter(cmd ? 'approx' : e.shiftKey ? 'shift' : ''); return; }
    if (cmd && !e.altKey) { const c = k.toLowerCase(); if (c === 'a') { done(); this.row = this.root; this.i = this.root.length; this.sel = this.i ? { i: 0 } : null; this.draw(); } else if (c === 'z' && !e.shiftKey && this.undoStack.length && this.o.ownUndo !== false) { done(); this.undo(); } return; }
    if (k === 'ArrowLeft' || k === 'ArrowRight') { if (this.move(k === 'ArrowLeft' ? -1 : 1, e.shiftKey) !== false) done(); return; }
    if (k === 'ArrowUp' || k === 'ArrowDown') { const d = k === 'ArrowUp' ? -1 : 1; if (this.vert(d) || this.o.onvert && this.o.onvert(d)) done(); return; }
    if (k === 'Home') { done(); this.row = this.root; this.i = 0; this.sel = null; return this.draw(); } if (k === 'End') { done(); this.row = this.root; this.i = this.root.length; this.sel = null; return this.draw(); }
    if (k === 'Backspace') { done(); return this.del(); } if (k === 'Delete') { done(); if (this.sel) return this.del(); if (this.i < this.row.length) { this.i++; this.del(); } return; }
    if (k === 'Tab' && this.row !== this.root && !e.shiftKey) { done(); const p = this.parent(); if (p.it.s[p.slot + 1]) { this.row = p.it.s[p.slot + 1]; this.i = this.row.length; } else { this.row = p.row; this.i = p.i + 1; } return this.draw(); }
    if (k === 'Escape') { if (this.o.onescape) { done(); this.o.onescape(); } return; }
    if ([...k].length === 1) { done(); this.type(k); }
  }
  point(e) { // put the caret where the pointer is
    e.preventDefault(); this.focus(); let best = null; const x = e.clientX, y = e.clientY;
    for (const r of this.spots) { const b = r.n.getBoundingClientRect(), dy = y < b.top ? b.top - y : y > b.bottom ? y - b.bottom : 0, a = r.n.dataset.e ? b.left + b.width / 2 : b.left, c = r.n.dataset.e ? a : b.right; for (const [px, i] of [[a, r.i], [c, r.i + (r.n.dataset.e ? 0 : 1)]]) { const s = dy * 4 + Math.abs(x - px) - r.d * 0.01; if (!best || s < best.s) best = { s, row: r.row, i }; } }
    if (best) { this.row = best.row; this.i = best.i; this.sel = null; } this.draw();
  }
  draw() {
    const on = document.activeElement === this.node; this.spots = []; const caret = () => el('span', 'caret');
    const cls = c => /[0-9.]/.test(c) ? 'm-n' : /[A-Za-zα-ωΑ-Ω_]/.test(c) ? 'm-v' : /[+−·=<>≤≥≠→×÷:▶|]/.test(c) ? 'm-o' : c === ',' ? 'm-c' : 'm-n';
    const drawRow = (row, d) => {
      const s = el('span', 'm-row'), rg = this.sel && row === this.row ? this.range() : null;
      if (!row.length && (d > 0 || !on)) { if (d > 0) { const b = el('span', 'm-slot'); b.dataset.e = 1; if (on && row === this.row) { b.classList.add('here'); b.append(caret()); } s.append(b); this.spots.push({ n: b, row, i: 0, d }); } else if (this.o.placeholder) s.append(el('span', 'm-ph', this.o.placeholder)); return s; }
      const words = row.map(c => typeof c === 'string' && /[A-Za-z]/.test(c)); let k = 0; const word = new Array(row.length).fill(false);
      while (k < row.length) { if (words[k]) { let j = k; while (words[j] || j > k && typeof row[j] === 'string' && /\d/.test(row[j])) j++; if (j - k > 1) for (let q = k; q < j; q++) word[q] = true; k = j; } else k++; }
      let base = null; row.forEach((it, i) => {
        if (on && row === this.row && i === this.i) s.append(caret()); let n;
        if (typeof it === 'string') { n = el('span', word[i] ? 'm-f1' : cls(it), it === ' ' ? '\u00a0' : it); }
        else { const c = it.s.map(r => drawRow(r, d + 1)), g = (c1, ...a) => el('span', c1, ...a); switch (it.t) {
          case 'frac': n = g('m-frac', g('m-num', c[0]), g('m-den', c[1])); break; case 'sup': n = el('sup', 'm-sup', c[0]); break;
          case 'sqrt': n = g('m-row m-sqrt', radical(), g('m-radicand', c[0])); break; case 'root': n = g('m-row m-sqrt', g('m-idx', c[0]), radical(), g('m-radicand', c[1])); break; case 'abs': n = g('m-abs', c[0]); break;
          case 'int': n = g('m-row', g('m-int', g('m-ints', '∫')), c[0], g('m-thin'), el('i', 'm-v', 'd'), c[1]); break; case 'dint': n = g('m-row', g('m-int', g('m-ints', '∫'), g('m-lims', c[1], c[0])), c[2], g('m-thin'), el('i', 'm-v', 'd'), c[3]); break;
          case 'diff': case 'diff2': n = g('m-row', g('m-frac', g('m-num', el('i', 'm-v', 'd'), it.t === 'diff2' ? sup('2') : null), g('m-den', el('i', 'm-v', 'd'), c[0], it.t === 'diff2' ? sup('2') : null)), g('m-br big', '('), c[1], g('m-br big', ')')); break;
          case 'sum': case 'prod': n = g('m-row', g('m-big', g('m-over', c[2]), g('m-sig', it.t === 'sum' ? '∑' : '∏'), g('m-under', c[0], '=', c[1])), g('m-br', '('), c[3], g('m-br', ')')); break;
          case 'lim': n = g('m-row', g('m-big', g('m-f', 'lim'), g('m-under', c[0], '→', c[1])), g('m-br', '('), c[2], g('m-br', ')')); break; case 'log': n = g('m-row', g('m-f', 'log'), el('sub', 'm-sub', c[0]), g('m-br', '('), c[1], g('m-br', ')')); break;
          case 'mat': n = g('m-mat', ...c); n.style.gridTemplateColumns = `repeat(${it.c},auto)`; break; case 'sys': n = g('m-row', g('m-brace'), g('m-sys', ...c)); break;
          case 'cases': n = g('m-row', g('m-brace'), g('m-cases', c[0], el('span', 'm-c', ','), c[1], c[2], el('span', 'm-c', ','), c[3])); break; } }
        if (rg && i >= rg[0] && i < rg[1]) n.classList.add('sel'); if (it.t === 'sup' && base && base.parentNode === s) { const w = el('span', 'm-row'); base.before(w); while (w.nextSibling) w.append(w.nextSibling); w.append(n); s.append(w); base = w; } else { s.append(n); base = n; } // a power sits on its own base, however tall the line is
        this.spots.push({ n, row, i, d });
      });
      if (on && row === this.row && this.i === row.length) s.append(caret()); return s;
    };
    this.node.classList.toggle('on', on); this.node.replaceChildren(drawRow(this.root, 0));
    const c = this.node.querySelector('.caret'); if (c) { const b = c.getBoundingClientRect(), p = this.node.getBoundingClientRect(); if (b.right > p.right - 6) this.node.scrollLeft += b.right - p.right + 24; else if (b.left < p.left + 6) this.node.scrollLeft -= p.left - b.left + 24; }
  }
}
const still = model => { const e = Object.create(MathEditor.prototype); e.o = {}; e.root = e.row = model; e.i = 0; e.sel = null; e.node = el('span', 'math'); e.draw(); return e.node; }; // a saved entry, not editable
root.VenusMath = { render, still, MathEditor, el, serial };
})(self);
