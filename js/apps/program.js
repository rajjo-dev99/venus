/* Programs: the TI-Basic Program Editor, the Python editor and shell, the 318 × 212 drawing area, and what a running
   program can ask of the screen and keys. */
(function (G) {
'use strict';
const { el } = G, E = self.VenusEngine, { render } = self.VenusMath;

/* ---------- drawing area: 318 × 212 points, origin at the top left ---------- */
const BW = 318, BH = 212;
class Board {
  constructor() { const n = this.node = el('div', 'board'), c = this.cv = el('canvas'); c.width = BW * 3; c.height = BH * 3; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Drawing area of the program'); n.append(c); this.off = document.createElement('canvas'); this.off.width = c.width; this.off.height = c.height; this.mouse = [-1, -1]; c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); this.mouse = [Math.round((e.clientX - r.left) / r.width * BW), Math.round((e.clientY - r.top) / r.height * BH)]; }); c.addEventListener('pointerleave', () => { this.mouse = [-1, -1]; }); this.reset(); }
  reset() { this.col = '#000'; this.pen = [1, 1]; this.win = null; this.buf = false; const g = this.g = this.off.getContext('2d'); g.setTransform(3, 0, 0, 3, 0, 0); g.fillStyle = '#fff'; g.fillRect(0, 0, BW, BH); this.blit(); }
  blit() { if (this.raf) return; this.raf = requestAnimationFrame(() => { this.raf = 0; this.cv.getContext('2d').drawImage(this.off, 0, 0); }); }
  x(v) { return this.win ? (v - this.win[0]) / (this.win[1] - this.win[0]) * (BW - 1) : v; } y(v) { return this.win ? (this.win[3] - v) / (this.win[3] - this.win[2]) * (BH - 1) : v; } dx(v) { return this.win ? v / (this.win[1] - this.win[0]) * (BW - 1) : v; } dy(v) { return this.win ? v / (this.win[3] - this.win[2]) * (BH - 1) : v; }
  path(f, fill) { const g = this.g; g.beginPath(); f(g); if (fill) { g.fillStyle = this.col; g.fill(); return; } const w = [0, 1, 2, 3.5][this.pen[0]] || 1; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.setLineDash(this.pen[1] === 2 ? [.1, w * 2.5] : this.pen[1] === 3 ? [w * 4, w * 3] : []); g.strokeStyle = this.col; g.stroke(); g.setLineDash([]); }
  do(n, a) {
    const g = this.g, num = (k, m) => { if (a.length < k) throw new Error(`${m} needs ${k} numbers`); }, H = .5; switch (n) {
      case 'clear': case 'clearrect': g.fillStyle = '#fff'; if (a.length >= 4) g.fillRect(this.x(a[0]), this.y(a[1]), this.dx(a[2]), this.dy(a[3])); else g.fillRect(0, 0, BW, BH); break;
      case 'drawline': num(4, 'DrawLine'); this.path(g => { g.moveTo(this.x(a[0]) + H, this.y(a[1]) + H); g.lineTo(this.x(a[2]) + H, this.y(a[3]) + H); }); break; case 'drawrect': case 'fillrect': num(4, 'DrawRect'); this.path(g => g.rect(this.x(a[0]) + (n[0] === 'd' ? H : 0), this.y(a[1]) + (n[0] === 'd' ? H : 0), this.dx(a[2]), this.dy(a[3])), n[0] === 'f'); break;
      case 'drawcircle': case 'fillcircle': num(3, 'DrawCircle'); this.path(g => g.ellipse(this.x(a[0]) + H, this.y(a[1]) + H, Math.abs(this.dx(a[2])), Math.abs(this.dy(a[2])), 0, 0, 2 * Math.PI), n[0] === 'f'); break;
      case 'drawarc': case 'fillarc': { num(6, 'DrawArc'); const w = this.dx(a[2]) / 2, h = this.dy(a[3]) / 2, cx = this.x(a[0]) + w, cy = this.y(a[1]) + h, s = -a[4] * Math.PI / 180, t = -(a[4] + a[5]) * Math.PI / 180, f = n[0] === 'f'; this.path(g => { if (f) g.moveTo(cx, cy); g.ellipse(cx, cy, Math.abs(w), Math.abs(h), 0, s, t, a[5] > 0); }, f); break; }
      case 'drawpoly': case 'fillpoly': { const p = Array.isArray(a[0]) ? a[0].map((v, i) => [v, a[1][i]]) : a.reduce((o, v, i) => (i % 2 ? o.at(-1).push(v) : o.push([v]), o), []); this.path(g => p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](this.x(x) + H, this.y(y) + H)), n[0] === 'f'); break; }
      case 'drawtext': { g.fillStyle = this.col; g.font = '12px "Instrument Sans", system-ui, sans-serif'; g.textBaseline = 'alphabetic'; g.fillText(a.slice(2).map(v => typeof v === 'number' ? E.fmt(v, 6) : v).join(''), this.x(a[0]), this.y(a[1])); break; }
      case 'plotxy': { const x = this.x(a[0]), y = this.y(a[1]), s = a[2] || 1, r = s < 3 ? 2.5 : s < 7 ? 2.5 : s === 7 ? .7 : s < 10 ? 1.7 : s < 12 ? 3 : 4.5, solid = s === 1 || s === 3 || s === 7 || s === 8 || s === 10 || s === 12, p = this.pen; this.pen = [1, 1]; if (s === 5 || s === 6) this.path(g => { const d = s === 5 ? [[-r, -r, r, r], [-r, r, r, -r]] : [[-r, 0, r, 0], [0, -r, 0, r]]; d.forEach(q => { g.moveTo(x + q[0], y + q[1]); g.lineTo(x + q[2], y + q[3]); }); }); else if (s === 3 || s === 4) this.path(g => g.rect(x - r, y - r, 2 * r, 2 * r), solid); else this.path(g => g.arc(x, y, r, 0, 2 * Math.PI), solid); this.pen = p; break; }
      case 'setcolor': this.col = `rgb(${a.slice(0, 3).map(v => Math.max(0, Math.min(255, Math.round(v)))).join(',')})`; return; case 'setpen': this.pen = [Math.max(1, Math.min(3, a[0] || 1)), Math.max(1, Math.min(3, a[1] || 1))]; return;
      case 'setwindow': if (!a.length) this.win = null; else { num(4, 'SetWindow'); if (a[0] >= a[1] || a[2] >= a[3]) throw new Error('SetWindow needs each minimum below its maximum'); this.win = a.slice(0, 4); } return; case 'usebuffer': this.buf = true; return; case 'paintbuffer': this.blit(); return;
    } if (!this.buf) this.blit();
  }
}
G.Board = Board;

/* ---------- keys and dialogs for a running program ---------- */
const TIKEY = { click: 'center', space: ' ', scratch: 'scratchpad', 'ᴇ': 'E', 'π': 'pi', '·': '*', '−': '-' };
/* over: element to cover while drawing; o: { disp(parts), dispat(line, parts), echo(text), stop() } */
G.console = (over, o) => {
  let last = '', wait = null, board = null, asked = false, done = false; const box = el('div', 'progbox'); const stopB = G.btn({ text: 'Stop', title: 'Stop the program (on, or F12)', cls: 'sm progstop', keep: 1, act: () => o.stop() });
  const sink = (k, e) => { if (G.os.open()) return false; if (k === 'home' || e && (e.key === 'F12' || e.key === 'Pause')) { o.stop(); return true; } if (k === 'esc' && !asked && !board) { o.stop(); return true; } if (!k) return false; const v = TIKEY[k] || k; if (wait) { const w = wait; wait = null; w(v); } else last = v; return true; };
  const area = () => { if (!board) { board = new Board(); box.append(board.node); if (!box.isConnected) over.append(box); } return board; };
  const io = {
    board: area, get drew() { return !!board; }, key: w => { asked = true; if (last || !w) { const v = last; last = ''; return Promise.resolve(v); } return new Promise(ok => { wait = ok; }); }, sleep: s => new Promise(ok => setTimeout(ok, s * 1000)),
    async ask(q) {
      if (q.io === 'breathe') return true; if (q.io === 'wait') return io.sleep(q.s); if (q.io === 'getkey') return io.key(q.wait);
      if (q.io === 'text') { const v = await G.dialog({ title: 'Text', text: q.text, ok: 'OK' }); G.os.sink(sink); return v; }
      if (q.io === 'request') { const v = await G.dialog({ title: 'Request', fields: [{ id: 'v', label: q.text, value: '' }], ok: 'OK', onok: q.str ? undefined : v => { if (!v.v.trim()) return 'Type an answer'; try { E.parse(v.v, E.knownIn(G.prob.vars)); } catch (e) { return e.message; } } }); if (v && q.echo) o.echo(`${q.text} ${v.v}`); return v ? v.v : null; } return null;
    },
    tell(q) { if (done) return; if (q.io === 'disp') o.disp(q.parts); else if (q.io === 'dispat') o.dispat(q.line, q.parts); else if (q.io === 'draw') { try { area().do(q.n, q.a); } catch (e) { G.toast(e.message); } } },
    start() { G.os.sink(sink); over.append(stopB); }, /* the drawing stays until the next key */
    end() { done = true; if (wait) wait(''); stopB.remove(); G.os.sink(null); if (!board) return box.remove(); board.blit(); const close = () => { G.os.sink(null); box.remove(); if (o.closed) o.closed(); }; box.append(el('div', 'osay', 'Finished. Press any key.')); box.addEventListener('click', close); G.os.sink(() => { close(); return true; }); }, drop() { done = true; G.os.sink(null); stopB.remove(); box.remove(); }
  }; return io;
};
document.addEventListener('keydown', e => { if (e.key === 'F12' && (G.running() || G.py && G.py.busy)) { e.preventDefault(); G.running() ? G.cancel() : G.py.stop(); } }, true);

/* ---------- a plain text editor with colouring and line numbers ---------- */
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const PY = /(#.*)|("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|[fFrRbB]?"(?:\\.|[^"\\\n])*"?|[fFrRbB]?'(?:\\.|[^'\\\n])*'?)|\b(False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)\b|\b(\d[\w.]*)\b/g, TB = /(©.*)|("[^"\n]*"?)|\b(Define|LibPub|LibPriv|Func|EndFunc|Prgm|EndPrgm|Local|If|Then|ElseIf|Else|EndIf|For|EndFor|While|EndWhile|Loop|EndLoop|Try|EndTry|ClrErr|PassErr|Return|Cycle|Exit|Lbl|Goto|Stop|DispAt|Disp|Text|RequestStr|Request|Wait|getKey|Clear|DrawArc|DrawCircle|DrawLine|DrawPoly|DrawRect|DrawText|FillArc|FillCircle|FillPoly|FillRect|PaintBuffer|PlotXY|SetColor|SetPen|SetWindow|UseBuffer|setMode|DelVar|and|or|not|xor)\b|\b(\d[\d.]*)\b/gi;
const LU = /(--\[\[[\s\S]*?(?:\]\]|$)|--.*)|("(?:\\[\s\S]|[^"\\\n])*"?|'(?:\\[\s\S]|[^'\\\n])*'?|\[\[[\s\S]*?(?:\]\]|$))|\b(and|break|do|else|elseif|end|false|for|function|if|in|local|nil|not|or|repeat|return|then|true|until|while)\b|\b(0[xX][\da-fA-F]+|\d[\d.]*(?:[eE][+-]?\d+)?)\b/g;
const paintText = (s, re) => { let o = '', i = 0; for (const m of s.matchAll(re)) { o += esc(s.slice(i, m.index)) + `<span class="${m[1] ? 'h-c' : m[2] ? 'h-s' : m[3] ? 'h-k' : 'h-n'}">${esc(m[0])}</span>`; i = m.index + m[0].length; } return o + esc(s.slice(i)) + '\n'; };
function editor(text, o) {
  const box = el('div', 'ced'), gut = el('div', 'cgut'), wrap = el('div', 'cwrap'), pre = el('pre', 'cpre'), t = el('textarea', 'ctext'); t.value = text; t.spellcheck = false; t.autocapitalize = 'off'; t.wrap = 'off'; t.setAttribute('autocorrect', 'off'); t.setAttribute('aria-label', o.label); t.readOnly = !!o.fixed; if (o.py) t.dataset.py = 1; pre.setAttribute('aria-hidden', 'true'); gut.setAttribute('aria-hidden', 'true'); wrap.append(pre, t); box.append(gut, wrap); const re = o.py ? PY : o.lua ? LU : TB, step = 2;
  const sync = () => { pre.style.transform = `translate(${-t.scrollLeft}px,${-t.scrollTop}px)`; gut.firstChild && (gut.firstChild.style.transform = `translateY(${-t.scrollTop}px)`); }; let bad = -1; const paint = () => { pre.innerHTML = paintText(t.value, re); const n = t.value.split('\n').length; gut.replaceChildren(el('div', '', ...Array.from({ length: n }, (_, i) => el('span', i === bad ? 'bad' : '', String(i + 1))))); sync(); }, line = () => t.value.slice(0, t.selectionStart).split('\n').length - 1;
  const changed = () => { bad = -1; paint(); o.change(t.value); if (o.move) o.move(line()); }; t.addEventListener('input', changed); t.addEventListener('scroll', sync); for (const e of ['keyup', 'click', 'focus']) t.addEventListener(e, () => o.move && o.move(line()));
  const put = (s, a, b, m) => { t.setRangeText(s, a, b, m || 'end'); changed(); }, go = i => { const l = t.value.split('\n'); i = Math.max(0, Math.min(l.length - 1, i)); const p = l.slice(0, i).reduce((n, s) => n + s.length + 1, 0); t.focus(); t.setSelectionRange(p, p); const h = parseFloat(getComputedStyle(t).lineHeight); if (i * h < t.scrollTop || (i + 2) * h > t.scrollTop + t.clientHeight) t.scrollTop = Math.max(0, i * h - t.clientHeight / 2); sync(); if (o.move) o.move(i); };
  const lines = f => { const v = t.value, a = v.lastIndexOf('\n', t.selectionStart - 1) + 1; let b = v.indexOf('\n', Math.max(t.selectionStart, t.selectionEnd - 1)); if (b < 0) b = v.length; const q = v.slice(a, b).split('\n').map(f).join('\n'); t.setSelectionRange(a, b); put(q, a, b, 'select'); if (!q.includes('\n')) t.setSelectionRange(a + q.length, a + q.length); }, mk = o.py ? '#' : o.lua ? '--' : '©';
  t.addEventListener('keydown', e => {
    const k = e.key; if (e.ctrlKey || e.metaKey || t.readOnly) return; if (k === 'Tab') { e.preventDefault(); if (e.shiftKey) lines(s => s.replace(/^ {1,2}/, '')); else if (t.selectionStart !== t.selectionEnd) lines(s => ' '.repeat(step) + s); else put(' '.repeat(step), t.selectionStart, t.selectionEnd); }
    else if (k === 'Enter') { e.preventDefault(); const v = t.value, a = v.lastIndexOf('\n', t.selectionStart - 1) + 1, cur = v.slice(a, t.selectionStart), ind = /^ */.exec(cur)[0] + (o.py && /:\s*(#.*)?$/.test(cur) || o.lua && /\b(then|do|else|repeat|function\b.*\))\s*(--.*)?$/.test(cur) ? ' '.repeat(step) : ''); put('\n' + ind, t.selectionStart, t.selectionEnd); }
    else if (!e.isTrusted && /^Arrow(Up|Down)$/.test(k)) { e.preventDefault(); const v = t.value, p = t.selectionStart, a = v.lastIndexOf('\n', p - 1) + 1, c = p - a, l = v.split('\n'), i = line() + (k === 'ArrowUp' ? -1 : 1); if (l[i] !== undefined) { const s = l.slice(0, i).reduce((n, q) => n + q.length + 1, 0) + Math.min(c, l[i].length); t.setSelectionRange(s, s); go2(i); } }
    else if (!e.isTrusted && (k === 'Home' || k === 'End' || k === 'PageUp' || k === 'PageDown' || k === 'Delete')) { e.preventDefault(); const v = t.value, p = t.selectionStart; if (k === 'Delete') return put('', p, Math.max(p + 1, t.selectionEnd)); if (/^Page/.test(k)) return go(line() + (k === 'PageUp' ? -10 : 10)); const a = v.lastIndexOf('\n', p - 1) + 1; let b = v.indexOf('\n', p); if (b < 0) b = v.length; const q = k === 'Home' ? a : b; t.setSelectionRange(q, q); }
  }); const go2 = i => { const h = parseFloat(getComputedStyle(t).lineHeight); if (i * h < t.scrollTop) t.scrollTop = i * h; if ((i + 1) * h > t.scrollTop + t.clientHeight - 8) t.scrollTop = (i + 1) * h - t.clientHeight + 8; if (o.move) o.move(i); };
  const find = async rep => { const sel = t.value.slice(t.selectionStart, t.selectionEnd), v = await G.dialog({ title: rep ? 'Find and Replace' : 'Find', fields: [{ id: 'f', label: 'Find', value: sel.includes('\n') ? '' : sel || find.last || '' }, ...(rep ? [{ id: 'r', label: 'Replace with', value: '' }, { id: 'a', label: 'Replace every one', type: 'checkbox', value: true }] : [])], ok: rep ? 'Replace' : 'Find', onok: v => v.f ? undefined : 'Type what to find' }); if (!v) return; find.last = v.f; const s = t.value, at = s.toLowerCase().indexOf(v.f.toLowerCase(), t.selectionEnd), p = at >= 0 ? at : s.toLowerCase().indexOf(v.f.toLowerCase()); if (p < 0) return G.toast(`“${v.f}” isn’t in this program`); if (rep && v.a) { const n = s.split(v.f).length - 1; t.value = s.split(v.f).join(v.r); changed(); return G.toast(`Replaced ${n}`); } go(s.slice(0, p).split('\n').length - 1); t.setSelectionRange(p, p + v.f.length); if (rep) put(v.r, p, p + v.f.length, 'select'); };
  const api = { node: box, t, paint, go, line, find, indent: () => lines(s => '  ' + s), dedent: () => lines(s => s.replace(/^ {1,2}/, '')), comment: () => lines(s => s.trimStart().startsWith(mk) ? s.replace(new RegExp(`^(\\s*)${mk} ?`), '$1') : s.replace(/^(\s*)/, `$1${mk}`)), error: i => { bad = i; paint(); go(i); }, ins: (s, back) => { t.focus(); const v = t.value, a = v.lastIndexOf('\n', t.selectionStart - 1) + 1, ind = /^ */.exec(v.slice(a, t.selectionStart))[0]; s = s.replace(/\n/g, '\n' + ind); const p = t.selectionStart; put(s, p, t.selectionEnd); const z = back === undefined ? s.indexOf('▯') : -1; if (z >= 0) { put('', p + z, p + z + 1); t.setSelectionRange(p + z, p + z); } },
    goto: async () => { const v = await G.dialog({ title: 'Go to Line', fields: [{ id: 'n', label: 'Line', type: 'number', value: line() + 1 }], ok: 'Go' }); if (v) go(+v.n - 1); }, cmd: n => ({ find: () => find(), replace: () => find(true), goto: () => api.goto(), table: () => api.comment(), top: () => go(0), end: () => go(1e6), pgup: () => go(line() - 10), pgdn: () => go(line() + 10), all: () => { t.focus(); t.select(); } })[n] }; paint(); return api;
}

/* ---------- TI-Basic ---------- */
const NAME = /^[a-zα-ωіA-ZΑ-Ω][\w.α-ωΑ-Ω]*$/, LIB = { '': 'None', LibPriv: 'LibPriv', LibPub: 'LibPub (show in catalogue)' }, header = (n, p, lib) => `Define ${lib ? lib + ' ' : ''}${n}(${p})=`;
const newBasic = async (then, base) => { const v = await G.dialog({ title: base ? 'Create Copy' : 'New', fields: [{ id: 'n', label: 'Name', value: base ? base.name + '2' : '' }, ...(base ? [] : [{ id: 't', label: 'Type', type: 'select', value: 'Prgm', options: [['Prgm', 'Program'], ['Func', 'Function']] }, { id: 'l', label: 'Library access', type: 'select', value: '', options: Object.entries(LIB) }])], ok: 'OK', onok: v => { const n = v.n.trim(); if (!NAME.test(n)) return 'Type a name that starts with a letter'; try { E.checkName(n.toLowerCase()); } catch (e) { return e.message; } if (G.prob.vars[n.toLowerCase()]) return `“${n}” is already used in this problem`; } }); if (!v) return; const n = v.n.trim(); then({ name: n, text: base ? base.text.replace(/^(\s*Define\s+(?:LibP\w+\s+)?)[^\s(]+/i, (_, a) => a + n) : `${header(n, '', v.l)}\n${v.t}\n\nEnd${v.t}` }); };
const textOf = (n, v) => `${header(n, v.params.join(',').replace(/і/g, 'i'), v.lib === 'pub' ? 'LibPub' : v.lib === 'priv' ? 'LibPriv' : '')}\n${v.src.replace(/і/g, 'i')}`, stored = () => Object.entries(G.prob.vars).filter(([, v]) => v.params && E.isProgram(v.src)).sort((a, b) => a[0] < b[0] ? -1 : 1);
const page = (st, focusLine) => { G.ui.addPage('code', { ...G.apps.code.init(), ...st }); const a = G.ui.active(); if (a.api && a.api.go && focusLine !== undefined) a.api.go(focusLine); };
const pyName = n => (n.trim().replace(/\.py$/i, '') + '.py'), pyFiles = () => { const o = []; G.doc.problems.forEach((p, i) => p.pages.forEach((q, j) => q.panes.forEach(a => { if (a.app === 'code' && a.state.lang === 'Python') o.push({ i, j, st: a.state }); }))); return o; }; G.pyFiles = pyFiles;
const BALL = `# Bouncing ball. Press esc to stop.
from ti_draw import *
from ti_system import *

height = 180     # starting height
bounce = 0.85    # speed kept at each bounce
g = 400          # gravity, pixels per second squared

w, h = get_screen_dim()
x, y, vx, vy = 20, height, 60, 0
dt = 0.03
use_buffer()
while get_key() != "esc":
  vy = vy - g * dt
  x = x + vx * dt
  y = y + vy * dt
  if y < 10 and vy < 0:
    y = 10
    vy = -vy * bounce
  if x < 10 or x > w - 10:
    vx = -vx
  clear()
  set_color(120, 120, 120)
  draw_line(0, h - 1, w, h - 1)
  set_color(214, 69, 65)
  fill_circle(int(x), int(h - y), 10)
  set_color(0, 0, 0)
  draw_text(6, 16, "height " + str(int(y - 10)))
  paint_buffer()
  sleep(dt)
`, TWO = `# Two waves add together. Press esc to stop.
from math import *
from ti_draw import *
from ti_system import *

a1, l1, f1 = 20, 80, 0.5     # height, wavelength, frequency
a2, l2, f2 = 20, 60, -0.5    # a negative frequency moves the other way

w, h = get_screen_dim()
t = 0

def wave(a, l, f, x):
  return a * sin(2 * pi * (x / l - f * t))

def trace(f, y, r, g, b):
  set_color(r, g, b)
  for x in range(0, w, 4):
    draw_line(x, int(y - f(x)), x + 4, int(y - f(x + 4)))

use_buffer()
while get_key() != "esc":
  clear()
  trace(lambda x: wave(a1, l1, f1, x), 35, 0, 121, 193)
  trace(lambda x: wave(a2, l2, f2, x), 85, 40, 150, 80)
  trace(lambda x: wave(a1, l1, f1, x) + wave(a2, l2, f2, x), 155, 214, 69, 65)
  paint_buffer()
  t = t + 0.05
  sleep(0.02)
`;
const PYT = { blank: ['Blank Program', ''], math: ['Math Calculations', 'from math import *\n\n'], random: ['Random Simulations', 'from random import *\n\n'], draw: ['Geometry Graphics', 'from ti_draw import *\n\n'], plot: ['Plotting (x,y) & Text', 'import ti_plotlib as plt\n\n'], sys: ['Data Sharing', 'from ti_system import *\n\n'], ball: ['Simulation: Bouncing Ball', BALL], waves: ['Simulation: Two Waves Meeting', TWO] };
G.code = {
  basicItems: () => [{ label: 'New…', act: () => newBasic(q => page({ lang: 'TI-Basic', ...q }, 2)) }, { label: 'Open…', disabled: !stored().length && 'No programs or functions in this problem yet', items: () => stored().map(([n, v]) => ({ label: n, hint: /^\s*Prgm/i.test(v.src) ? 'program' : 'function', act: () => page({ lang: 'TI-Basic', name: n, text: textOf(n, v) }, 2) })) }, { label: 'Import…', items: () => { const l = G.library().filter(q => q.id !== G.doc.id).flatMap(q => { const d = (G.docs.find(s => s.doc.id === q.id) || { doc: G.loadStored(q.id) }).doc; return d ? d.problems.flatMap(p => Object.entries(p.vars || {}).filter(([, v]) => v.params && E.isProgram(v.src)).map(([n, v]) => ({ label: n, hint: d.name, act: () => page({ lang: 'TI-Basic', name: n, text: textOf(n, v) }, 2) }))) : []; }); return l.length ? l : [{ label: 'No programs in your other documents', disabled: true }]; } }],
  newLua: async () => { const v = await G.dialog({ title: 'New Script', fields: [{ id: 'n', label: 'Name', value: '' }], ok: 'OK', onok: v => v.n.trim() ? undefined : 'Type a name' }); if (v) { page({ lang: 'Lua', name: v.n.trim(), text: G.lua.SAMPLE, api: '2.0', of: 'TI.ScriptApp' }); G.ui.active().api.go(0); } },
  luaItems: () => [{ label: 'New Script…', act: () => G.code.newLua() }, { label: 'Simulation…', act: () => G.sims.pick() }, { label: 'Edit This Page’s Script', disabled: !(G.ui.active() && G.ui.active().p.app === 'code' && G.ui.active().p.state.lang === 'Lua') && 'This page isn’t a script', act: () => G.ui.active().api.go(0) }],
  pyItems: () => [{ label: 'New…', act: async () => { const v = await G.dialog({ title: 'New', fields: [{ id: 'n', label: 'Name', value: '' }, { id: 't', label: 'Type', type: 'select', value: 'blank', options: Object.entries(PYT).map(([k, q]) => [k, q[0]]) }], ok: 'OK', onok: v => { const n = v.n.trim().replace(/\.py$/i, ''); if (!/^[A-Za-z_]\w*$/.test(n)) return 'Use letters, digits and _, starting with a letter'; if (pyFiles().some(f => f.st.name === pyName(n))) return 'This document already has ' + pyName(n); } }); if (v) page({ lang: 'Python', name: pyName(v.n), text: PYT[v.t][1] }, 99); } }, { label: 'Open…', disabled: !pyFiles().length && 'No Python programs in this document yet', items: () => pyFiles().map(f => ({ label: f.st.name, hint: `${f.i + 1}.${f.j + 1}`, act: () => G.ui.goto(f.i, f.j) })) }, { label: 'Shell', act: () => page({ lang: 'Shell', name: 'Python Shell' }) }]
};
const T = (label, s, hint) => ({ label, s, hint }), MODE = [['Display Digits', 1, [['Float', 1], ...Array.from({ length: 12 }, (_, i) => ['Float ' + (i + 1), i + 2]), ...Array.from({ length: 13 }, (_, i) => ['Fix ' + i, i + 14])]], ['Angle', 2, [['Radian', 1], ['Degree', 2], ['Gradian', 3]]], ['Exponential Format', 3, [['Normal', 1], ['Scientific', 2], ['Engineering', 3]]], ['Real or Complex', 4, [['Real', 1], ['Rectangular', 2], ['Polar', 3]]], ['Auto or Approx', 5, [['Auto', 1], ['Approximate', 2], ['Exact', 3]]], ['Base', 7, [['Decimal', 1], ['Hex', 2], ['Binary', 3]]]];
const BASIC = () => [
  { label: 'Define Variables', items: [T('Local', 'Local ▯'), T('Define', 'Define ▯='), T('Func…EndFunc', 'Func\n▯\nEndFunc'), T('Prgm…EndPrgm', 'Prgm\n▯\nEndPrgm'), T('DelVar', 'DelVar ▯')] },
  { label: 'Control', items: [T('If', 'If ▯'), T('If…Then…EndIf', 'If ▯ Then\n\nEndIf'), T('If…Then…Else…EndIf', 'If ▯ Then\n\nElse\n\nEndIf'), T('ElseIf…Then', 'ElseIf ▯ Then'), T('For…EndFor', 'For ▯,,\n\nEndFor'), T('While…EndWhile', 'While ▯\n\nEndWhile'), T('Loop…EndLoop', 'Loop\n▯\nEndLoop'), T('Try…Else…EndTry', 'Try\n▯\nElse\n\nEndTry'), T('ClrErr', 'ClrErr'), T('PassErr', 'PassErr')] },
  { label: 'Transfer', items: [T('Return', 'Return ▯'), T('Cycle', 'Cycle'), T('Exit', 'Exit'), T('Lbl', 'Lbl ▯'), T('Goto', 'Goto ▯'), T('Stop', 'Stop')] }, { label: 'I/O', items: [T('Disp', 'Disp ▯'), T('DispAt', 'DispAt ▯,'), T('Text', 'Text ▯'), T('Request', 'Request "▯",'), T('RequestStr', 'RequestStr "▯",'), T('getKey', 'getKey(▯)'), T('Wait', 'Wait ▯')] },
  { label: 'Mode', items: MODE.map(([n, k, l]) => ({ label: n, items: l.map(([t, v]) => T(t, `setMode(${k},${v})`)) })) }, { label: 'Draw', items: [{ label: 'Shape', items: ['DrawLine', 'DrawRect', 'FillRect', 'DrawCircle', 'FillCircle', 'DrawText', 'DrawArc', 'FillArc', 'DrawPoly', 'FillPoly', 'PlotXY'].map(n => T(n, n + ' ▯')) }, { label: 'Control', items: [T('Clear', 'Clear'), T('SetColor', 'SetColor ▯'), T('SetPen', 'SetPen ▯'), T('SetWindow', 'SetWindow ▯'), T('UseBuffer', 'UseBuffer'), T('PaintBuffer', 'PaintBuffer')] }] }];
const live = (l, ed) => l.map(i => i.items ? { ...i, items: live(i.items, ed) } : i.s !== undefined ? { label: i.label, hint: i.hint, act: () => ed.ins(i.s) } : i);
function basic(host, st, fixed) {
  let timer = 0; const bar = el('div', 'cbarp'), nm = el('b'), pos = el('span', 'cpos'), msg = el('span', 'cmsg'); bar.append(nm, msg, pos); const name = () => (/^\s*Define\s+(?:LibP\w+\s+)?([^\s(]+)/i.exec(ed.t.value) || [0, st.name])[1], isStored = () => { const v = G.prob.vars[name().toLowerCase()]; try { const q = E.programText(ed.t.value); return !!(v && q && v.src === q.src && String(v.params) === String(q.params)); } catch (e) { return false; } };
  const ed = editor(st.text, { label: 'Program', fixed, move: i => { pos.textContent = `${i + 1}/${ed.t.value.split('\n').length}`; }, change: v => { st.text = v; st.name = name(); head(); msg.textContent = ''; msg.className = 'cmsg'; clearTimeout(timer); timer = setTimeout(G.commit, 500); } }), head = () => { nm.textContent = (isStored() ? '' : '* ') + name(); }, say = (t, bad) => { msg.textContent = t; msg.className = 'cmsg ' + (bad ? 'bad' : 'good'); };
  function check(store) { // -> true when the program is sound
    const v = ed.t.value; let q; try { q = E.programText(v); if (!q) throw new Error('The first line must look like Define name(x)='); } catch (e) { const l = e.line === undefined ? 0 : e.line + 1; ed.error(l); say(e.message.replace(/ \(line \d+\)$/, ''), 1); return false; }
    const er = E.checkProgram(q.src, G.prob.vars); if (er) { const l = v.split('\n').findIndex(s => /^\s*(Func|Prgm)\b/i.test(s.replace(/^.*\)\s*:?=/, ''))); ed.error(Math.max(0, l) + er.line); say(er.message, 1); return false; } if (!store) { say('No syntax errors'); return true; }
    const old = G.prob.vars[q.name]; if (old && old.lock) { say(`“${q.name}” is locked`, 1); return false; } if (old) G.setVars(null, [q.name], api); G.setVars({ [q.name]: { params: q.params, src: q.src, ...(q.lib ? { lib: /pub/i.test(q.lib) ? 'pub' : 'priv' } : {}) } }, null, api); G.commit(); head(); say(`“${q.name}” stored successfully`); return q;
  }
  function run() { const q = check(true); if (!q) return true; const pg = G.prob.pages, j = pg.findIndex((p, k) => k > G.doc.at[1] && p.layout === 'one' && p.panes[0].app === 'calc'), at = [...G.doc.at]; if (j >= 0) G.ui.goto(at[0], j); else G.ui.addPage('calc'); const a = G.ui.active().api; a.paste(`${q.name}()`, 1); return true; }
  const lib = async () => { const v = await G.dialog({ title: 'Library Access', fields: [{ id: 'l', label: 'Library access', type: 'select', value: (/^\s*Define\s+(LibP\w+)/i.exec(ed.t.value) || ['', ''])[1], options: Object.entries(LIB) }], ok: 'OK' }); if (!v) return; const i = ed.t.value.indexOf('\n'); ed.t.setRangeText(ed.t.value.slice(0, i).replace(/^(\s*Define\s+)(?:LibP\w+\s+)?/i, (_, a) => a + (v.l ? v.l + ' ' : '')), 0, i); ed.t.dispatchEvent(new Event('input')); };
  const rename = async () => { const v = await G.dialog({ title: 'Rename', fields: [{ id: 'n', label: 'Name', value: name() }], ok: 'Rename', onok: v => NAME.test(v.n.trim()) ? undefined : 'Type a name that starts with a letter' }); if (!v) return; const i = ed.t.value.indexOf('\n'); ed.t.setRangeText(ed.t.value.slice(0, i).replace(/^(\s*Define\s+(?:LibP\w+\s+)?)[^\s(]+/i, (_, a) => a + v.n.trim()), 0, i); ed.t.dispatchEvent(new Event('input')); };
  host.append(bar, ed.node); const api = { go: ed.go, focus: () => ed.t.focus(), target: ed.t, flush: () => { clearTimeout(timer); G.commit(); }, destroy: () => clearTimeout(timer), vars: () => head(), cmd: n => { if (n === 'check') return check(true), true; if (n === 'run') return run(); const f = ed.cmd(n); if (f) f(); return !!f; },
    menu: () => [{ label: 'Actions', items: [{ label: 'Create New…', act: () => newBasic(q => page({ lang: 'TI-Basic', ...q }, 2)) }, G.code.basicItems()[1], G.code.basicItems()[2], { label: 'View', items: () => stored().map(([n, v]) => ({ label: n, act: () => G.dialog({ title: n, cls: 'wide', body: el('pre', 'cview2', textOf(n, v)), ok: 'Close', cancel: false }) })) }, { label: 'Create Copy…', act: () => newBasic(q => page({ lang: 'TI-Basic', ...q }, 2), { name: name(), text: ed.t.value }) }, { label: 'Rename…', act: rename }, { label: 'Change Library Access…', act: lib }, { label: 'Insert Comment', hint: 'ctrl T', act: ed.comment }, { label: 'Find…', hint: 'ctrl F', act: () => ed.find() }, { label: 'Find and Replace…', hint: 'ctrl H', act: () => ed.find(true) }, { label: 'Go to Line…', hint: 'ctrl G', act: ed.goto }] }, { label: 'Check Syntax & Store', items: [{ label: 'Check Syntax & Store', hint: 'ctrl B', act: () => check(true) }, { label: 'Check Syntax', act: () => check(false) }, { label: 'Run', hint: 'ctrl R', act: run }] }, ...live(BASIC(), ed)] };
  head(); pos.textContent = `1/${st.text.split('\n').length}`; return api;
}
G.basicMenu = ins => { const w = l => l.map(i => i.items ? { ...i, items: w(i.items) } : i.s !== undefined ? { label: i.label, act: () => ins(i.s) } : i); return w(BASIC()); };

/* ---------- the page itself ---------- */
G.apps.code = { name: 'Program', icon: 'code', hint: 'TI-Basic and Python', hidden: true, init: () => ({ lang: '', name: '', text: '', of: '', hist: [] }), mount(host, st) {
  host.classList.add('codep'); const p = G.active && G.active(), fixed = p && p.fixed; if (st.lang === 'TI-Basic') return basic(host, st, fixed); if (st.lang === 'Python') return G.pyEditor(host, st, fixed, editor, live); if (st.lang === 'Shell') return G.pyShell(host, st, live); if (st.lang === 'Lua') return G.luaPage(host, st, fixed, editor, live);
  if (!st.lang) { host.append(el('div', 'dbar', el('b', '', st.name || 'Program'), el('span', 'quiet', 'Venus can’t show this kind of page. It stays in the file unchanged.'))); return { focus() {}, menu: () => [{ label: 'Nothing to do here', disabled: true }] }; }
  let k = 0; const ed = editor(st.text, { label: st.lang + ' program', fixed, change: v => { st.text = v; clearTimeout(k); k = setTimeout(G.commit, 500); } }); host.append(el('div', 'cbarp', el('b', '', st.name), el('span', 'cmsg', `${st.lang}. ${fixed ? 'Shown only.' : 'You can edit it.'} It runs on the calculator, not in Venus.`)), ed.node); return { focus: () => ed.t.focus(), target: ed.t, destroy: () => clearTimeout(k), flush: () => G.commit(), cmd: n => { const f = ed.cmd(n); if (f) f(); return !!f; }, menu: () => [{ label: 'Copy the program', disabled: !st.text && 'Nothing to copy', act: () => G.copyText(st.text) }, { label: 'Find…', act: () => ed.find() }, { label: 'Go to Line…', act: ed.goto }] };
} };
void render;
})(self.Venus);
