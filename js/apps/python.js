/* Python pages. The language itself is Skulpt (Python 3 written in JavaScript); the ti_ modules are written here, from
   the published lists of their functions. */
(function (G) {
'use strict';
const { el } = G, E = self.VenusEngine;
let ready = null, stopFlag = false, io = null, out = null, shellMods = {};
const load = () => ready || (ready = (async () => { for (const s of ['vendor/skulpt/skulpt.min.js', 'vendor/skulpt/skulpt-stdlib.js']) await new Promise((ok, no) => { const n = document.createElement('script'); n.src = s; n.onload = ok; n.onerror = () => no(new Error('Python couldn’t load')); document.head.append(n); }); install(); })().catch(e => { ready = null; throw e; }));

/* ---------- modules ---------- */
const PLOT = `from _ti import d
_c=[0,0,0]
xmin,xmax,ymin,ymax=-10,10,-6.67,6.67
m,b,a,r=0,0,0,0
def _w():
    d("plot_window",[xmin,xmax,ymin,ymax])
def cls(): d("plot_cls",[])
def window(x0,x1,y0,y1):
    global xmin,xmax,ymin,ymax
    if x0>=x1 or y0>=y1: raise ValueError("window needs xmin<xmax and ymin<ymax")
    xmin,xmax,ymin,ymax=x0,x1,y0,y1
    _w()
def auto_window(x,y):
    dx=(max(x)-min(x)) or 1
    dy=(max(y)-min(y)) or 1
    window(min(x)-dx*0.1,max(x)+dx*0.1,min(y)-dy*0.1,max(y)+dy*0.1)
def grid(xs,ys,style="dotted",c=(192,192,192)): d("plot_grid",[xs,ys,str(style),list(c)])
def axes(mode="on"): d("plot_axes",[mode])
def labels(x,y,rx=12,ry=2): d("plot_labels",[str(x),str(y),rx,ry])
def title(t): d("plot_title",[str(t)])
def show_plot(): d("show",[])
def use_buffer(): d("usebuffer",[])
def color(r,g=None,b=None):
    if g is None: r,g,b=r
    d("setcolor",[r,g,b])
def pen(size="thin",style="solid"): d("plot_pen",[str(size),str(style)])
def scatter(x,y,mark="o"):
    if len(x)!=len(y): raise ValueError("the lists have different lengths")
    d("plot_scatter",[list(x),list(y),mark])
def plot(x,y,mark="o"):
    if isinstance(x,(list,tuple)):
        if len(x)!=len(y): raise ValueError("the lists have different lengths")
        d("plot_plot",[list(x),list(y),mark])
    else: d("plot_scatter",[[x],[y],mark])
def line(x1,y1,x2,y2,mode="default"): d("plot_line",[x1,y1,x2,y2,str(mode)])
def lin_reg(x,y,disp="center",row=11):
    global m,b,a,r
    n=len(x)
    mx=sum(x)/n
    my=sum(y)/n
    sxx=sum([(v-mx)**2 for v in x])
    sxy=sum([(x[i]-mx)*(y[i]-my) for i in range(n)])
    syy=sum([(v-my)**2 for v in y])
    a=m=sxy/sxx
    b=my-m*mx
    r=sxy/(sxx*syy)**0.5 if syy else 0
    d("plot_line",[xmin,m*xmin+b,xmax,m*xmax+b,"default"])
    d("plot_text",[row,"y="+str(round(m,4))+"x"+("+" if b>=0 else "")+str(round(b,4)),disp])
def text_at(row,text,align="left"): d("plot_text",[row,str(text),align])
def pause(): d("show",[])
def tilocal(): pass
_w()
`, DRAW = `from _ti import d
def _p(x,y=None):
    return [list(x),list(y)] if y is not None else [[q[0] for q in x],[q[1] for q in x]]
def draw_line(x1,y1,x2,y2): d("drawline",[x1,y1,x2,y2])
def draw_rect(x,y,w,h): d("drawrect",[x,y,w,h])
def fill_rect(x,y,w,h): d("fillrect",[x,y,w,h])
def draw_circle(x,y,r): d("drawcircle",[x,y,r])
def fill_circle(x,y,r): d("fillcircle",[x,y,r])
def draw_text(x,y,s): d("drawtext",[x,y,str(s)])
def draw_arc(x,y,w,h,a,b): d("drawarc",[x,y,w,h,a,b])
def fill_arc(x,y,w,h,a,b): d("fillarc",[x,y,w,h,a,b])
def draw_poly(x,y=None): d("drawpoly",_p(x,y))
def fill_poly(x,y=None): d("fillpoly",_p(x,y))
def plot_xy(x,y,s=1): d("plotxy",[x,y,s])
def clear(*a): d("clear",list(a))
def clear_rect(x,y,w,h): d("clear",[x,y,w,h])
def set_color(r,g=None,b=None):
    if g is None: r,g,b=r
    d("setcolor",[r,g,b])
def set_pen(t="thin",s="solid"): d("plot_pen",[str(t),str(s)])
def set_window(a,b,c,e): d("setwindow",[a,b,c,e])
def get_screen_dim(): return (317,211)
def use_buffer(): d("usebuffer",[])
def paint_buffer(): d("paintbuffer",[])
`, SYS = `from _ti import d
def store_value(n,v): d("store",[n,float(v) if isinstance(v,float) else v])
def recall_value(n): return d("recall",[n])
def store_list(n,v): d("store",[n,list(v)])
def recall_list(n):
    v=d("recall",[n])
    if not isinstance(v,list): raise TypeError(n+" is not a list")
    return v
def eval_function(n,v): return d("evalf",[n,v])
def get_platform(): return "dt"
def get_key(w=0): return d("getkey",[w])
def wait_key(): return d("getkey",[1])
def get_mouse(): return tuple(d("mouse",[]))
def clear_history(): d("clearhist",[])
def get_time_ms(): return d("ms",[])
def disp_at(row,text,align="left"): print(text)
def disp_clr(*a): d("clearhist",[])
def disp_wait(): d("getkey",[1])
def disp_cursor(*a): pass
def wait(s): d("sleep",[s])
def escape(): return d("getkey",[0])=="esc"
def sleep(s): d("sleep",[s])
`, TIME = `from _ti import d
def sleep(s): d("sleep",[s])
def clock(): return d("ms",[])/1000
def time(): return d("now",[])
def ticks_cpu(): return int(d("ms",[])*1000)
def ticks_ms(): return int(d("ms",[]))
def ticks_diff(a,b): return a-b
def localtime(t=None): return tuple(d("local",[]))
`, CMATH = `import math
pi=math.pi
e=math.e
def phase(z):
    z=complex(z)
    return math.atan2(z.imag,z.real)
def polar(z): return (abs(z),phase(z))
def rect(r,p): return complex(r*math.cos(p),r*math.sin(p))
def exp(z):
    z=complex(z)
    return rect(math.exp(z.real),z.imag)
def log(z,base=None):
    w=complex(math.log(abs(z)),phase(z))
    return w if base is None else w/log(base)
def sqrt(z): return rect(abs(z)**0.5,phase(z)/2)
def cos(z): return (exp(1j*z)+exp(-1j*z))/2
def sin(z): return (exp(1j*z)-exp(-1j*z))/2j
def tan(z): return sin(z)/cos(z)
`, IMG = `from _ti import d
class image:
    def __init__(self,w,h,c=(255,255,255)):
        self.w,self.h=int(w),int(h)
        self._p=[tuple(c)]*(self.w*self.h)
    def get_pixel(self,x,y): return self._p[y*self.w+x]
    def set_pixel(self,x,y,c): self._p[y*self.w+x]=tuple(c)
    def show_image(self,x,y): d("image",[x,y,self.w,self.h,[list(c) for c in self._p]])
def new_image(w,h,c=(255,255,255)): return image(w,h,c)
def copy_image(o):
    n=image(o.w,o.h)
    n._p=list(o._p)
    return n
def load_image(n): raise OSError("Venus can't read pictures stored in the document. Make one with new_image(w,h,(r,g,b)).")
`, HUB = n => `raise ImportError("${n} controls equipment that plugs into a calculator. Venus can't reach it.")`;
const MODS = { ti_plotlib: PLOT, ti_draw: DRAW, ti_system: SYS, time: TIME, cmath: CMATH, ti_image: IMG, ti_hub: HUB('ti_hub'), ti_rover: HUB('ti_rover'), ti_matplotlib_pyplot: HUB('ti_matplotlib_pyplot'), microbit: HUB('microbit') };
function install() {
  const f = self.Sk.builtinFiles.files; for (const n in MODS) { delete f[`src/lib/${n}.js`]; f[`src/lib/${n}.py`] = MODS[n]; } f['src/lib/_ti.js'] = 'var $builtinmodule=function(n){var m={};m.d=new Sk.builtin.func(function(a,b){return Venus.py.call(Sk.ffi.remapToJs(a),Sk.ffi.remapToJs(b))});return m}';
}
const toPy = v => v === undefined || v === null ? self.Sk.builtin.none.none$ : typeof v === 'number' && !Number.isInteger(v) ? new self.Sk.builtin.float_(v) : self.Sk.ffi.remapToPy(v), fail = (m, t) => { throw new self.Sk.builtin[t || 'ValueError'](m); };
const MARK = { o: 1, '+': 6, x: 5, '.': 8 }, PENS = { thin: 1, medium: 2, thick: 3, 1: 1, 2: 2, 3: 3 }, STY = { solid: 1, dot: 2, dotted: 2, dash: 3, dashed: 3, 1: 1, 2: 2, 3: 3 };
const varVal = n => { const v = G.prob.vars[String(n).toLowerCase()]; if (!v || v.params) fail(`“${n}” has no value in this problem`, 'NameError'); const one = s => { const r = G.now(s); if (!r.ok) fail(r.error); const q = Number(r.full.replace('ᴇ', 'e')); return isFinite(q) ? q : /^"/.test(r.full) ? r.full.slice(1, -1) : fail(`“${n}” isn’t a number`, 'TypeError'); }; if (v.src[0] === '{') return E.parse(v.src).a.map(z => one(E.lin(z))); return one(v.src); };
let row = 0; const CALLS = {
  plot_window: a => { const B = io.board(); B.pw = a; B.win = a; }, plot_cls: () => { const B = io.board(), p = B.pw || [-10, 10, -6.67, 6.67]; B.reset(); B.win = B.pw = p; }, plot_pen: ([s, t]) => io.board().do('setpen', [PENS[s] || 1, STY[t] || 1]),
  plot_grid: ([xs, ys, st, c]) => { const B = io.board(), [x0, x1, y0, y1] = B.win, col = B.col, pen = B.pen; if (!(xs > 0 && ys > 0) || (x1 - x0) / xs > 400 || (y1 - y0) / ys > 400) fail('That grid spacing doesn’t suit the window'); B.col = `rgb(${c.join(',')})`; B.pen = [1, STY[st] || 1]; for (let i = Math.ceil(x0 / xs); i * xs <= x1; i++) B.do('drawline', [i * xs, y0, i * xs, y1]); for (let i = Math.ceil(y0 / ys); i * ys <= y1; i++) B.do('drawline', [x0, i * ys, x1, i * ys]); B.col = col; B.pen = pen; },
  plot_axes: ([m]) => { if (m === 'off') return; const B = io.board(), [x0, x1, y0, y1] = B.win, col = B.col, pen = B.pen; B.col = '#000'; B.pen = [1, 1]; if (m === 'window') { B.do('drawline', [x0, y0, x1, y0]); B.do('drawline', [x0, y0, x0, y1]); } else { if (y0 <= 0 && y1 >= 0) B.do('drawline', [x0, 0, x1, 0]); if (x0 <= 0 && x1 >= 0) B.do('drawline', [0, y0, 0, y1]); } if (m === 'on' || m === 'window') { const t = (s, x, y, al) => { B.g.textAlign = al; const w = B.win; B.win = null; B.do('drawtext', [x, y, s]); B.win = w; B.g.textAlign = 'left'; }; const n = v => E.fmt(v, 3), ax = m === 'window' ? 209 : Math.max(12, Math.min(208, B.y(0) + 12)), ay = m === 'window' ? 3 : Math.max(3, Math.min(290, B.x(0) + 3)); t(n(x0), 2, ax, 'left'); t(n(x1), 315, ax, 'right'); t(n(y1), ay, 11, 'left'); t(n(y0), ay, 209, 'left'); } B.col = col; B.pen = pen; },
  plot_text: ([r, t, al]) => { const B = io.board(), g = B.g, w = B.win; B.win = null; g.textAlign = al === 'right' ? 'right' : al === 'center' ? 'center' : 'left'; B.do('drawtext', [al === 'right' ? 314 : al === 'center' ? 159 : 3, Math.max(1, Math.min(13, r)) * 16 - 3, t]); g.textAlign = 'left'; B.win = w; }, plot_labels: ([x, y, rx, ry]) => { CALLS.plot_text([rx, x, 'right']); CALLS.plot_text([ry, y, 'left']); }, plot_title: ([t]) => CALLS.plot_text([1, t, 'center']),
  plot_scatter: ([x, y, m]) => { const B = io.board(), s = B.pen[0]; x.forEach((v, i) => B.do('plotxy', [v, y[i], m === '.' ? 8 : m === 'o' ? (s > 1 ? 10 : 1) : MARK[m] || 1])); }, plot_plot: ([x, y, m]) => { const B = io.board(); B.do('drawpoly', [x, y]); CALLS.plot_scatter([x, y, m]); }, plot_line: ([a, b, c, e, mode]) => { const B = io.board(); B.do('drawline', [a, b, c, e]); if (mode === 'arrow') { const X = B.x(c), Y = B.y(e), t = Math.atan2(Y - B.y(b), X - B.x(a)), w = B.win; B.win = null; B.do('fillpoly', [[X, X - 8 * Math.cos(t - .4), X - 8 * Math.cos(t + .4)], [Y, Y - 8 * Math.sin(t - .4), Y - 8 * Math.sin(t + .4)]]); B.win = w; } },
  show: () => { io.board().blit(); }, store: ([n, v]) => { n = String(n).toLowerCase(); try { E.checkName(n); } catch (e) { fail(e.message, 'NameError'); } const f = q => typeof q === 'string' ? `"${q}"` : typeof q === 'number' && isFinite(q) ? String(q).replace(/e\+?/, 'ᴇ') : fail('Only numbers, text and lists can be stored', 'TypeError'); const o = G.prob.vars[n]; if (o && o.lock) fail(`“${n}” is locked`); G.setVars({ [n]: { src: Array.isArray(v) ? `{${v.map(f).join(',')}}` : f(v) } }, null, null); }, recall: ([n]) => varVal(n), evalf: ([n, v]) => { const r = G.now(`${n}(${v})`); if (!r.ok) fail(r.error); const q = Number(r.full.replace('ᴇ', 'e')); return isFinite(q) ? q : fail(`${n}(${v}) isn’t a number`); },
  getkey: ([w]) => io.key(w).then(k => ({ 'square': 'x²' }[k] || k)), mouse: () => io.drew ? io.board().mouse : [-1, -1], clearhist: () => { if (out && out.clear) out.clear(); }, ms: () => performance.now(), now: () => Date.now() / 1000, local: () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds(), (d.getDay() + 6) % 7, Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(d.getFullYear(), 0, 0)) / 864e5)]; }, sleep: ([s]) => io.sleep(Math.max(0, Math.min(3600, s))),
  image: ([x, y, w, h, p]) => { const B = io.board(), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h); p.forEach((q, i) => { d.data.set([q[0], q[1], q[2], 255], i * 4); }); g.putImageData(d, 0, 0); B.g.imageSmoothingEnabled = false; B.g.drawImage(c, x, y); if (!B.buf) B.blit(); }
}; void row;
const py = G.py = {
  busy: false, call(n, a) { const f = CALLS[n]; let r; try { r = f ? f(a) : (io.board().do(n, a), null); } catch (e) { if (e instanceof self.Sk.builtin.BaseException) throw e; fail(e.message); } if (r && r.then) { return new self.Sk.misceval.promiseToSuspension(r.then(toPy)); } return toPy(r); }, stop() { stopFlag = true; if (py.kill) py.kill(); },
  /* run a whole program, or one shell line; o: {write(text), clear(), ask(prompt) -> text, over: element, closed} -> error text or '' */
  async run(src, o) {
    if (py.busy) return 'Another Python program is running. Stop it first.'; try { await load(); } catch (e) { return e.message; } const Sk = self.Sk; py.busy = true; stopFlag = false; out = o; io = G.console(o.over, { disp() {}, dispat() {}, echo() {}, stop: () => py.stop(), closed: o.closed }); io.start(); const files = Object.fromEntries(G.pyFiles().map(f => [f.st.name, f.st.text])); const killed = new Promise((_, no) => { py.kill = () => no(new Error('stop')); });
    Sk.configure({ output: s => o.write(s), read: f => { const n = f.replace(/^\.\//, ''); if (files[n] !== undefined && n !== o.file) return files[n]; if (Sk.builtinFiles.files[f] === undefined) throw new Error(`File not found: '${f}'`); return Sk.builtinFiles.files[f]; }, inputfunTakesPrompt: true, inputfun: p => o.ask(p), __future__: Sk.python3, killableWhile: true, killableFor: true, yieldLimit: 60, execLimit: Number.MAX_SAFE_INTEGER, retainglobals: true }); if (o.fresh) { Sk.globals = {}; Sk.sysmodules = new Sk.builtin.dict([]); }
    let er = ''; const go = () => Sk.misceval.asyncToPromise(() => Sk.importMainWithBody(o.file ? o.file.replace(/\.py$/, '') : '<stdin>', false, src, true), { '*': () => { if (stopFlag) throw new Error('stop'); } }); try { await Promise.race([go(), killed]); } catch (e) { er = stopFlag ? 'KeyboardInterrupt' : tidy(e, o); } killed.catch(() => {}); py.busy = false; py.kill = null; if (io.drew && !stopFlag) io.end(); else { io.drop(); if (o.closed) o.closed(); } return er;
  }, load
};
const tidy = (e, o) => { let s; try { s = e.toString(); } catch (x) { s = String(e); } if (/unsafe-eval|EvalError|Content Security/i.test(s)) return 'This view doesn’t allow Python to run. Open Venus from its own address instead.'; const l = e.traceback && e.traceback.length ? e.traceback[0] : null; s = s.replace(/ on line \d+$/, '').replace(/^ExternalError: /, ''); const n = l && l.lineno ? l.lineno - (o.shift || 0) : 0; py.line = n; return (o.file && n > 0 ? `Traceback (most recent call last):\n  File "${o.file}", line ${n}\n` : '') + s; };

/* ---------- menus ---------- */
const T = (label, s) => ({ label, s }), M = (n, l) => ({ label: n, items: l }), fns = (mod, l) => l.map(s => T(s.replace(/▯/g, ''), s.replace('▯', '▯')));
const PYM = () => [M('Functions', [T('def function():', 'def ▯():\n  '), T('return', 'return ▯')]), M('Control', [T('if..', 'if ▯:\n  '), T('if..else..', 'if ▯:\n  \nelse:\n  '), T('if..elif..else..', 'if ▯:\n  \nelif :\n  \nelse:\n  '), T('for i in range(size):', 'for i in range(▯):\n  '), T('for i in range(start,stop):', 'for i in range(▯,):\n  '), T('for i in range(start,stop,step):', 'for i in range(▯,,):\n  '), T('for i in list:', 'for i in ▯:\n  '), T('while..', 'while ▯:\n  '), T('elif..', 'elif ▯:\n  '), T('else..', 'else:\n  ▯')]), M('Ops', ['x=y', 'x==y', 'x!=y', 'x>y', 'x>=y', 'x<y', 'x<=y', 'and', 'or', 'not', 'True', 'False'].map(s => T(s, s.replace(/^x|y$/g, '')))), M('Lists', ['[▯]', 'list(▯)', 'len(▯)', 'max(▯)', 'min(▯)', '.append(▯)', '.remove(▯)', 'range(▯)', 'sum(▯)', 'sorted(▯)', '.sort()', '.insert(▯,)', '.pop(▯)', '.count(▯)', '.index(▯)', '[▯ for i in range()]'].map(s => T(s.replace('▯', ''), s))), M('Type', ['int(▯)', 'float(▯)', 'round(▯,)', 'str(▯)', 'complex(▯,)', 'type(▯)'].map(s => T(s.replace('▯', ''), s))), M('I/O', ['print(▯)', 'input("▯")', 'eval(▯)', '.format(▯)'].map(s => T(s.replace('▯', ''), s)))];
const LIBM = () => [M('Math', [T('from math import *', 'from math import *\n'), ...['fabs(▯)', 'sqrt(▯)', 'exp(▯)', 'pow(▯,)', 'log(▯,)', 'fmod(▯,)', 'ceil(▯)', 'floor(▯)', 'trunc(▯)', 'factorial(▯)', 'gcd(▯,)'].map(s => T(s.replace('▯', ''), s)), M('Const', [T('e', 'e'), T('pi', 'pi')]), M('Trig', ['radians(▯)', 'degrees(▯)', 'sin(▯)', 'cos(▯)', 'tan(▯)', 'asin(▯)', 'acos(▯)', 'atan(▯)', 'atan2(▯,)'].map(s => T(s.replace('▯', ''), s)))]), M('Random', [T('from random import *', 'from random import *\n'), ...['random()', 'uniform(▯,)', 'randint(▯,)', 'choice(▯)', 'sample(▯,)', 'shuffle(▯)', 'seed(▯)'].map(s => T(s.replace('▯', ''), s))]),
  M('TI PlotLib', [T('import ti_plotlib as plt', 'import ti_plotlib as plt\n'), M('Setup', ['plt.cls()', 'plt.grid(▯,,"dotted")', 'plt.window(▯,,,)', 'plt.auto_window(▯,)', 'plt.axes("on")', 'plt.labels("▯","",12,2)', 'plt.title("▯")', 'plt.show_plot()', 'plt.use_buffer()'].map(s => T(s.replace('▯', ''), s))), M('Draw', ['plt.color(▯,,)', 'plt.scatter(▯,,"o")', 'plt.plot(▯,,"o")', 'plt.line(▯,,,,"default")', 'plt.lin_reg(▯,,"center",11)', 'plt.pen("thin","solid")', 'plt.text_at(▯,"","left")'].map(s => T(s.replace('▯', ''), s))), M('Properties', ['plt.xmin', 'plt.xmax', 'plt.ymin', 'plt.ymax', 'plt.m', 'plt.b'].map(s => T(s, s)))]),
  M('Complex', [T('from cmath import *', 'from cmath import *\n'), ...['complex(▯,)', 'rect(▯,)', '.real', '.imag', 'polar(▯)', 'phase(▯)', 'exp(▯)', 'cos(▯)', 'sin(▯)', 'log(▯)', 'sqrt(▯)'].map(s => T(s.replace('▯', ''), s))]), M('Time', [T('from time import *', 'from time import *\n'), ...['sleep(▯)', 'clock()', 'localtime()', 'ticks_cpu()', 'ticks_diff(▯,)'].map(s => T(s.replace('▯', ''), s))]),
  M('TI System', [T('from ti_system import *', 'from ti_system import *\n'), ...['recall_value("▯")', 'store_value("▯",)', 'recall_list("▯")', 'store_list("▯",)', 'eval_function("▯",)', 'get_platform()', 'get_key()', 'get_mouse()', 'while get_key() != "esc":\n  ▯', 'clear_history()', 'get_time_ms()'].map(s => T(s.replace(/▯|\n.*/g, ''), s))]),
  M('TI Draw', [T('from ti_draw import *', 'from ti_draw import *\n'), M('Shape', ['draw_line(▯,,,)', 'draw_rect(▯,,,)', 'fill_rect(▯,,,)', 'draw_circle(▯,,)', 'fill_circle(▯,,)', 'draw_text(▯,,"")', 'draw_arc(▯,,,,,)', 'fill_arc(▯,,,,,)', 'draw_poly(▯,)', 'fill_poly(▯,)', 'plot_xy(▯,,)'].map(s => T(s.replace('▯', ''), s))), M('Control', ['clear()', 'clear_rect(▯,,,)', 'set_color(▯,,)', 'set_pen("thin","solid")', 'set_window(▯,,,)', 'get_screen_dim()', 'use_buffer()', 'paint_buffer()'].map(s => T(s.replace('▯', ''), s)))]),
  M('TI Image', [T('from ti_image import *', 'from ti_image import *\n'), ...['new_image(▯,,(,,))', 'copy_image(▯)', '.show_image(▯,)', '.get_pixel(▯,)', '.set_pixel(▯,,(,,))', '.w', '.h'].map(s => T(s.replace('▯', ''), s))])]; void fns; void shellMods;
const names = src => [...new Set([...src.matchAll(/^\s*(?:def\s+(\w+)|for\s+(\w+)|(\w+)\s*(?:[-+*/]?=)(?!=))/gm)].map(m => m[1] ? m[1] + '(▯)' : m[2] || m[3]))].sort();

/* ---------- editor page ---------- */
G.pyEditor = (host, st, fixed, editor, live) => {
  let timer = 0; const nm = el('b', '', st.name), pos = el('span', 'cpos'), msg = el('span', 'cmsg'), bar = el('div', 'cbarp', nm, msg, pos), say = (t, bad) => { msg.textContent = t; msg.className = 'cmsg ' + (bad ? 'bad' : 'good'); };
  const ed = editor(st.text, { label: 'Python program', py: true, fixed, move: i => { pos.textContent = `${i + 1}/${ed.t.value.split('\n').length}`; }, change: v => { st.text = v; nm.textContent = '* ' + st.name; msg.textContent = ''; clearTimeout(timer); timer = setTimeout(G.commit, 500); } });
  async function check() { try { await load(); } catch (e) { return say(e.message, 1), false; } const Sk = self.Sk; Sk.configure({ output() {}, read: f => Sk.builtinFiles.files[f], __future__: Sk.python3 }); try { Sk.compile(ed.t.value, st.name, 'exec', true); } catch (e) { const l = (e.traceback && e.traceback[0] && e.traceback[0].lineno) || (e.$lineno) || 1; ed.error(l - 1); say(e.toString().replace(/ on line \d+$/, ''), 1); return false; } nm.textContent = st.name; say(`“${st.name}” saved. No syntax errors.`); G.commit(); return true; }
  async function run() { if (!await check()) return; const P = G.prob.pages; let j = P.findIndex(p => p.panes.some(a => a.app === 'code' && a.state.lang === 'Shell')); if (j >= 0) G.ui.goto(G.doc.at[0], j); else G.ui.addPage('code', { ...G.apps.code.init(), lang: 'Shell', name: 'Python Shell' }); G.ui.active().api.file(st); }
  host.append(bar, ed.node); pos.textContent = `1/${st.text.split('\n').length}`; return { go: ed.go, focus: () => ed.t.focus(), target: ed.t, flush: () => { clearTimeout(timer); G.commit(); }, destroy: () => clearTimeout(timer), cmd: n => { if (n === 'check') return check(), true; if (n === 'run') return run(), true; const f = ed.cmd(n); if (f) f(); return !!f; },
    menu: () => [M('Actions', [G.code.pyItems()[0], G.code.pyItems()[1], { label: 'Create Copy…', act: async () => { const v = await G.dialog({ title: 'Create Copy', fields: [{ id: 'n', label: 'Name', value: st.name.replace('.py', '2') }], ok: 'OK', onok: v => /^[A-Za-z_]\w*$/.test(v.n.trim()) ? undefined : 'Use letters, digits and _' }); if (v) G.ui.addPage('code', { ...G.apps.code.init(), lang: 'Python', name: v.n.trim() + '.py', text: ed.t.value }); } }, { label: 'Rename…', act: async () => { const v = await G.dialog({ title: 'Rename', fields: [{ id: 'n', label: 'Name', value: st.name.replace('.py', '') }], ok: 'OK', onok: v => /^[A-Za-z_]\w*$/.test(v.n.trim()) ? undefined : 'Use letters, digits and _' }); if (v) { st.name = v.n.trim() + '.py'; nm.textContent = st.name; G.commit(); G.ui.bezel(); } } }, G.code.pyItems()[2]]), M('Run', [{ label: 'Run', hint: 'ctrl R', act: run }, { label: 'Check Syntax & Save', hint: 'ctrl B', act: check }, { label: 'Go to Shell', act: G.code.pyItems()[2].act }]), M('Edit', [{ label: 'Indent', act: ed.indent }, { label: 'Dedent', act: ed.dedent }, { label: 'Comment/Uncomment', hint: 'ctrl T', act: ed.comment }, { label: 'Insert Multi-Line String', act: () => ed.ins('"""\n▯\n"""') }, { label: 'Find…', hint: 'ctrl F', act: () => ed.find() }, { label: 'Replace…', hint: 'ctrl H', act: () => ed.find(true) }, { label: 'Go to Line…', hint: 'ctrl G', act: ed.goto }]), M('Built-ins', live(PYM(), ed)), ...live(LIBM().slice(0, 3), ed), M('More Modules', live(LIBM().slice(3), ed)), M('Variables', () => { const n = names(ed.t.value); return n.length ? n.map(s => ({ label: s.replace('▯', ''), act: () => ed.ins(s) })) : [{ label: 'No names in this program yet', disabled: true }]; })] };
};

/* ---------- shell page ---------- */
G.pyShell = (host, st, live) => {
  st.hist = Array.isArray(st.hist) ? st.hist : []; let past = [], at = -1, lastFile = null, alive = true, fresh = true, asking = null; const bar = el('div', 'cbarp', el('b', '', 'Python Shell'), el('span', 'cmsg')), log = el('div', 'pylog'), pre = el('pre', 'pyout'), line = el('div', 'pyin'), pr = el('span', 'pyp', '>>> '), t = el('textarea', 'pyt'); t.rows = 1; t.dataset.py = 1; t.spellcheck = false; t.autocapitalize = 'off'; t.setAttribute('autocorrect', 'off'); t.setAttribute('aria-label', 'Python Shell entry'); line.append(pr, t); log.append(pre, line); host.append(bar, log); host.classList.add('pysh');
  const add = (s, c) => { const L = st.hist.at(-1); if (L && L[1] === (c || '') && L[0].length < 4000 && c !== 'in') L[0] += s; else st.hist.push([s, c || '']); while (st.hist.length > 400) st.hist.shift(); if (alive) paint(); }; let raf = 0; const paint = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; pre.replaceChildren(...st.hist.map(([s, c]) => el('span', c ? 'py-' + c : '', s))); log.scrollTop = log.scrollHeight; }); };
  const o = () => ({ over: host, write: s => add(s), clear: () => { st.hist = []; paint(); }, closed: () => { if (alive) { line.hidden = false; t.focus({ preventScroll: true }); } }, ask: p => new Promise(ok => { add(String(p), ''); G.os.sink(null); pr.textContent = ''; line.hidden = false; t.value = ''; t.focus(); asking = v => { asking = null; pr.textContent = '>>> '; add(v + '\n', ''); line.hidden = true; ok(v); }; log.scrollTop = log.scrollHeight; }), fresh });
  async function exec(src, opt) { line.hidden = true; const e = await py.run(src, { ...o(), ...opt }); fresh = false; asking = null; pr.textContent = '>>> '; if (e) add((st.hist.length && !st.hist.at(-1)[0].endsWith('\n') ? '\n' : '') + e + '\n', 'er'); line.hidden = false; if (alive) { if (!G.os.open()) t.focus({ preventScroll: true }); G.commit(); } return e; }
  const isExpr = s => { try { self.Sk.configure({ output() {}, read: f => self.Sk.builtinFiles.files[f], __future__: self.Sk.python3 }); self.Sk.compile(`(${s}\n)`, 'x', 'eval', true); return true; } catch (e) { try { self.Sk.compile(`_=(${s}\n)`, 'x', 'exec', true); return true; } catch (z) { return false; } } };
  async function enter() {
    const s = t.value; if (asking) { t.value = ''; size(); return asking(s); } if (/:\s*$/.test(s.split('\n').at(-1)) || s.includes('\n') && s.split('\n').at(-1).trim()) { const ind = /^ */.exec(s.split('\n').at(-1))[0] + (/:\s*$/.test(s) ? '  ' : ''); t.setRangeText('\n' + ind, t.selectionStart, t.selectionEnd, 'end'); return size(); }
    t.value = ''; size(); at = -1; if (!s.trim()) return; past.push(s); add('>>> ' + s.trimEnd().replace(/\n/g, '\n... ') + '\n', 'in'); try { await load(); } catch (e) { return add(e.message + '\n', 'er'); } await exec(!/\n/.test(s.trim()) && isExpr(s) ? `__r__=(${s})\nif __r__ is not None: print(repr(__r__))\n` : s + '\n', {});
  }
  const size = () => { t.rows = Math.max(1, t.value.split('\n').length); }; t.addEventListener('input', size); t.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); enter(); } else if (/^Arrow(Up|Down)$/.test(e.key) && !t.value.includes('\n')) { e.preventDefault(); if (!past.length) return; at = at < 0 ? past.length : at; at = Math.max(0, Math.min(past.length, at + (e.key === 'ArrowUp' ? -1 : 1))); t.value = past[at] || ''; size(); t.setSelectionRange(1e6, 1e6); } }); log.addEventListener('click', e => { if (e.target === log) t.focus(); });
  const api = { focus: () => t.focus(), target: t, destroy: () => { alive = false; if (py.busy) py.stop(); }, async file(f) { lastFile = f; fresh = true; add(`>>> #Running ${f.name}\n>>> from ${f.name.replace('.py', '')} import *\n`, 'in'); const e = await exec(f.text + '\n', { file: f.name, fresh: true }); api.err = e; }, cmd: n => n === 'run' ? (lastFile ? api.file(lastFile) : G.toast('Run a program from its editor first'), true) : n === 'top' ? (log.scrollTop = 0, true) : n === 'end' ? (log.scrollTop = 1e9, true) : false,
    menu: () => { const ed = { ins: s => { t.focus(); s = s.replace(/\n$/, ''); const z = s.indexOf('▯'), p = t.selectionStart; t.setRangeText(s.replace('▯', ''), p, t.selectionEnd, 'end'); if (z >= 0) t.setSelectionRange(p + z, p + z); size(); } }; return [M('Actions', [G.code.pyItems()[0], G.code.pyItems()[1]]), M('Run', [{ label: 'Rerun Last Program', hint: 'ctrl R', disabled: !lastFile && 'No program has run here yet', act: () => api.file(lastFile) }, { label: 'Go to Python Editor', items: G.pyFiles().length ? G.pyFiles().map(f => ({ label: f.st.name, act: () => G.ui.goto(f.i, f.j) })) : [{ label: 'No Python programs yet', disabled: true }] }, { label: 'Run…', items: G.pyFiles().length ? G.pyFiles().map(f => ({ label: f.st.name, act: () => api.file(f.st) })) : [{ label: 'No Python programs yet', disabled: true }] }, { label: 'Clear History', act: () => { st.hist = []; paint(); G.commit(); } }, { label: 'Reinitialize Shell', act: () => { fresh = true; st.hist = []; add('Python Shell reinitialized\n'); G.commit(); } }]), M('Edit', [{ label: 'Copy Everything', act: () => G.copyText(st.hist.map(h => h[0]).join('')) }]), M('Built-ins', live(PYM(), ed)), ...live(LIBM().slice(0, 3), ed), M('More Modules', live(LIBM().slice(3), ed)), M('Variables', () => { const n = self.Sk && self.Sk.globals ? Object.keys(self.Sk.globals).filter(k => !/^_|\$/.test(k)).sort() : []; return n.length ? n.map(k => ({ label: k, act: () => ed.ins(k) })) : [{ label: 'No variables yet', disabled: true }]; })]; } };
  if (!st.hist.length) add('Python Shell. Type a line after >>> and press enter.\n', 'q'); paint(); return api;
};
})(self.Venus);
