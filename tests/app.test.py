"""Drives the running app. Usage: python3 tests/app.test.py [url]   (needs playwright and Chrome)"""
import sys, json, re, os, tempfile
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8123/'
res = []; errs = []
def ok(id, name, c, extra=''):
    res.append((id, name, bool(c))); print(('ok   ' if c else 'FAIL ') + id, name, '' if c else repr(extra)[:300])
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    def fresh(w=1280, h=800, **k):
        c = b.new_context(viewport={'width': w, 'height': h}, accept_downloads=True, **k); g = c.new_page()
        g.on('console', lambda x: errs.append(x.text) if x.type == 'error' else None); g.on('pageerror', lambda e: errs.append(e.stack[:500]))
        g.goto(URL); g.wait_for_selector('body.ready'); g.wait_for_timeout(300); g.evaluate("()=>{Venus.setView({preview:'computer'});Venus.ui.showSide('keys')}"); g.wait_for_timeout(150); return g
    J = lambda g, s, *a: g.evaluate(s, *a)
    def new(g, n=None):
        J(g, "()=>Venus.openDoc(Venus.newDoc('T'))"); g.wait_for_timeout(80)
        if n: g.keyboard.press(f'Alt+Digit{n}'); g.wait_for_timeout(200)
    st = lambda g: J(g, '()=>JSON.parse(JSON.stringify(Venus.pane.state))')
    vs = lambda g: J(g, '()=>JSON.parse(JSON.stringify(Venus.prob.vars))')
    def calc(g, s, key='Enter'):
        g.locator('.centry .medit').click(); g.keyboard.type(s); g.keyboard.press(key)
        g.wait_for_function("()=>{const r=Venus.pane.state.rows;return r.length&&!r[r.length-1].wait}", timeout=25000); g.wait_for_timeout(60)
        r = st(g)['rows'][-1]; return J(g, "r=>r.e?'! '+r.e:VenusEngine.lin(r.v,Venus.doc.settings.digits)", r)
    def menu(g, *path):
        g.locator('#pmenu').click()
        for x in path: g.locator('.pop .mi', has=g.locator('.ml', has_text=re.compile('^' + re.escape(x) + '$'))).first.click(); g.wait_for_timeout(60)
    def cv(g, x, y, sel='.gbox canvas'):
        q = g.locator(sel).first.bounding_box(); return q['x'] + x, q['y'] + y
    g = fresh()
    # ---- calculator
    g.wait_for_timeout(1500); ok('C1', 'example entries are calculated, not stored answers', all('v' in r for r in st(g)['rows']), st(g))
    new(g, 1)
    ok('C2', 'typed fraction becomes a template', calc(g, '1/3') == '1/3' and any(isinstance(i, dict) and i['t'] == 'frac' for i in st(g)['rows'][-1]['m']))
    r = calc(g, 'x^2'); ok('C3', 'power template', r == 'x^2', r)
    r = calc(g, 'solve(x^2-5x+6=0,x)'); ok('C4', 'solve typed by keyboard inside the brackets', r == 'x=2 or x=3', r)
    new(g, 1); g.locator('.centry .medit').click(); g.keyboard.type('solve(x^2'); g.keyboard.press('ArrowRight'); g.keyboard.type('-5x+6=0,x'); g.keyboard.press('Enter'); g.wait_for_timeout(500); r = J(g, '()=>VenusEngine.lin(Venus.pane.state.rows.at(-1).v)'); ok('C5', 'arrow leaves the power, then solve', r == 'x=2 or x=3', r); r = calc(g, '1/(x+1)+1/2'); ok('C5b', 'typed fractions read left to right', r in ('1/(x+1)+1/2', '(x+3)/(2·(x+1))'), r); r = calc(g, 'e^(2x)/x^3*4-1'); ok('C5c', 'mixed powers and fractions', r == '4·e^(2·x)/x^3-1', r)
    r = calc(g, 'piecewise(1,2<1,2pi,2>1)'); ok('C5d', 'pi becomes π, piecewise stays a word', r == '2·π', r)
    r = calc(g, '1/3', 'Control+Enter'); ok('C6', 'Ctrl+Enter gives a decimal', r == '0.333333', r)
    r = calc(g, '+1'); ok('C7', 'starting with an operator uses the last answer', r.startswith('1.33333'), r)
    calc(g, 'a:=7'); r = calc(g, 'a*6'); ok('C8', 'variables', r == '42' and vs(g)['a']['src'] == '7', r)
    r = calc(g, '2+'); ok('C9', 'errors explain the problem and keep the entry', 'incomplete' in r and J(g, '()=>Venus.target.text()') == '2+', r)
    J(g, '()=>Venus.target.clear()'); g.keyboard.press('ArrowUp'); g.wait_for_timeout(50); ok('C10', 'up arrow recalls the last entry', '2+' in J(g, '()=>Venus.target.text()')); J(g, '()=>Venus.target.clear()')
    g.locator('.cres').first.click(); ok('C11', 'tapping an answer copies it to the entry line', 'x=2' in J(g, '()=>Venus.target.text()')); J(g, '()=>Venus.target.clear()')
    calc(g, 'sqrt(8'); g.locator('.cout .btn').last.click(); g.wait_for_timeout(300); ok('C12', 'exact/decimal switch', '2.82843' in g.locator('.cres').last.inner_text(), g.locator('.cres').last.inner_text())
    menu(g, 'Calculus', 'Definite Integral'); g.keyboard.type('0'); g.keyboard.press('Tab'); g.keyboard.type('3'); g.keyboard.press('Tab'); g.keyboard.type('x^2'); g.keyboard.press('Enter'); g.wait_for_timeout(600); r = J(g, '()=>{const r=Venus.pane.state.rows.at(-1);return r.e||VenusEngine.lin(r.v)}'); ok('C13', 'definite integral template from the menu', r == '9', r)
    menu(g, 'Matrix & Vector', 'Create', '2 by 2 Matrix')
    for c in '1234': g.keyboard.type(c); g.keyboard.press('Tab')
    g.keyboard.type('^-1'); g.keyboard.press('Enter'); g.wait_for_timeout(500); r = J(g, '()=>{const r=Venus.pane.state.rows.at(-1);return r.e||VenusEngine.lin(r.v)}'); ok('C14', 'matrix template and inverse', r == '[[-2,1][3/2,-1/2]]', r)
    J(g, "()=>{Venus.calc('factor(2^211-1)').then(r=>window.zz=r)}"); g.wait_for_timeout(300); J(g, '()=>Venus.cancel()'); g.wait_for_timeout(400); r = calc(g, '1+1'); ok('C15', 'a long calculation can be stopped and the next one works', r == '2', r)
    menu(g, 'Finance', 'Finance Solver…'); d = g.locator('dialog input')
    for i, v in enumerate(['24', '12', '100000', '', '0']): d.nth(i).fill(v)
    g.locator('dialog .primary').click(); r = g.locator('.derr').inner_text(); ok('C16', 'loan solver', '4707.3' in r.replace('−', '-'), r); g.keyboard.press('Escape'); g.locator('dialog header .btn').click() if g.locator('dialog').count() else None
    # ---- keypad
    new(g, 1)
    def keyp(*ks):
        g.set_default_timeout(4000)
        for k in ks: g.locator('.key').filter(has=g.locator('span', has_text=re.compile('^' + re.escape(k) + '$'))).first.click()
    keyp('7', '×', '8', 'Enter'); g.wait_for_timeout(300); r = J(g, '()=>VenusEngine.lin(Venus.pane.state.rows.at(-1).v)'); ok('K1', 'keypad digits and Enter', r == '56', r)
    keyp('shift', '√', '9', '▶', '+', '2', 'x²', 'Enter'); g.wait_for_timeout(300); r = J(g, '()=>{const r=Venus.pane.state.rows.at(-1);return r.e||VenusEngine.lin(r.v)}'); ok('K2', 'shift keys and templates', r == '7', r)
    g.locator('.kseg button', has_text='f(x)').click(); keyp('factor'); g.locator('.kseg button', has_text='123').click(); keyp('9', '1', 'Enter'); g.wait_for_timeout(300); r = J(g, '()=>VenusEngine.lin(Venus.pane.state.rows.at(-1).v)'); ok('K3', 'function tab', r == '7·13', r)
    g.locator('.kseg button', has_text='abc').click(); keyp('q', 'shift', 'W', '⌫', '↵'); g.wait_for_timeout(300); r = J(g, '()=>VenusEngine.lin(Venus.pane.state.rows.at(-1).v)'); ok('K4', 'letters, shift and delete', r == 'q', r)
    g.locator('.kseg .kang').click(); ok('K5', 'angle key', J(g, '()=>Venus.doc.settings.angle') == 'deg'); g.locator('.kseg button', has_text='123').click(); keyp('sin', '3', '0', 'Enter'); g.wait_for_timeout(300); r = J(g, '()=>VenusEngine.lin(Venus.pane.state.rows.at(-1).v)'); ok('K6', 'sin 30 degrees', r == '1/2', r)
    n_dead = []
    for tab in ['123', 'f(x)', 'abc', 'αβγ']:
        g.locator('.kseg button', has_text=re.compile('^' + re.escape(tab) + '$')).click()
        for i in range(g.locator('.key').count()):
            k = g.locator('.key').nth(i); nm = k.locator('span').inner_text()
            if nm in ('shift', 'Enter', '↵', '≈', '◀', '▶', '⌫', 'size…'): continue
            J(g, '()=>Venus.target.clear()'); k.click(); 
            if not J(g, '()=>Venus.target.root.length'): n_dead.append(nm)
    ok('K7', 'every keypad key types something', not n_dead, n_dead)
    # ---- graphs
    new(g, 2); g.locator('.gbar .medit').click(); g.keyboard.type('x^2'); g.keyboard.press('ArrowRight'); g.keyboard.type('-4'); g.keyboard.press('Enter'); g.wait_for_timeout(300)
    ok('G1', 'plot a function', vs(g).get('f1', {}).get('src') == 'x^2-4', vs(g)); g.keyboard.type('x+2'); g.keyboard.press('Enter'); g.wait_for_timeout(300)
    def px(g): return J(g, "()=>{const c=document.querySelector('.gbox canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let b=0,r=0;for(let i=0;i<d.length;i+=4){if(d[i]<60&&d[i+2]>170)b++;if(d[i]>170&&d[i+1]<80&&d[i+2]<70)r++}return[b,r]}")
    q = px(g); ok('G2', 'both curves are drawn', q[0] > 300 and q[1] > 300, q)
    def two(t, a, b_, *pick):
        menu(g, 'Analyze Graph', t); g.wait_for_timeout(60)
        for v in pick: g.locator('dialog select').select_option(v); g.locator('dialog .primary').click(); g.wait_for_timeout(80)
        w = st(g)['win']; bb = g.locator('.gbox canvas').bounding_box()
        for x in ([a] if b_ is None else [a, b_]): g.mouse.click(bb['x'] + (x - w['x0']) / (w['x1'] - w['x0']) * bb['width'], bb['y'] + bb['height'] * .3); g.wait_for_timeout(80)
        m = st(g)['marks']; return m[-1].get('r') if m else None
    r = two('Zero', 1, 3, 'f1'); ok('G3', 'zero', r and abs(r['x'] - 2) < 1e-9, r); r = two('Minimum', -2, 3, 'f1'); ok('G4', 'minimum', r and abs(r['x']) < 1e-6 and r['y'] == -4, r); r = two('Intersection', 2, 5); ok('G5', 'intersection', r and abs(r['x'] - 3) < 1e-9 and abs(r['y'] - 5) < 1e-9, r); r = two('Integral', 0, 3, 'f1'); ok('G6', 'integral', r and abs(r['v'] + 3) < 1e-9, r); r = two('Bounded Area', -2, 3); ok('G7', 'area between curves', r and abs(r['v'] - 125 / 6) < 1e-6, r); r = two('dy/dx and Tangent', 1, None, 'f1'); ok('G8', 'tangent slope', r and abs(r['k'] - 2) < 1e-6, r)
    menu(g, 'Trace', 'Graph Trace'); g.wait_for_timeout(100); g.keyboard.press('ArrowRight'); t = g.locator('.ginfo').inner_text(); ok('G9', 'trace shows coordinates', 'f' in t and '(' in t, t)
    notes = ''
    for _ in range(60): g.keyboard.press('ArrowLeft'); g.wait_for_timeout(30); notes += g.locator('.ginfo').inner_text()
    ok('G10', 'trace stops at a zero', 'zero' in notes, notes[-80:]); g.keyboard.press('Escape')
    w0 = st(g)['win']; x, y = cv(g, 300, 200); g.mouse.move(x, y); g.mouse.wheel(0, -200); g.wait_for_timeout(500); w1 = st(g)['win']; ok('G11', 'wheel zooms in', w1['x1'] - w1['x0'] < w0['x1'] - w0['x0']); g.mouse.down(); g.mouse.move(x + 80, y + 30, steps=4); g.mouse.up(); g.wait_for_timeout(100); w2 = st(g)['win']; ok('G12', 'drag pans', w2['x0'] < w1['x0'] and w2['y0'] > w1['y0'])
    menu(g, 'Window / Zoom', 'Zoom – Standard'); w = st(g)['win']; ok('G13', 'standard view', w['x0'] == -10 and w['x1'] == 10); menu(g, 'Table', 'Split-screen Table'); t = g.locator('.gtable').inner_text(); ok('G14', 'table of values', 'f1' in t and '−4' in t); menu(g, 'Table', 'Remove Table')
    g.locator('.gbar .medit').click(); g.keyboard.type('a*sin(b*x'); g.keyboard.press('Enter'); g.wait_for_timeout(300); ok('G15', 'sliders appear for unknown letters', g.locator('.gsl').count() == 2, g.locator('.gmsg').inner_text()); J(g, "()=>{const i=document.querySelector('.gsl input');i.value=3;i.dispatchEvent(new Event('input'));i.dispatchEvent(new Event('change'))}"); ok('G16', 'slider changes the variable', vs(g)['a']['src'] == '3')
    menu(g, 'Graph Entry/Edit', 'Equation or inequality'); g.locator('.gbar .medit').click(); g.keyboard.type('x^2'); g.keyboard.press('ArrowRight'); g.keyboard.type('+y^2'); g.keyboard.press('ArrowRight'); g.keyboard.type('<=25'); g.keyboard.press('Enter'); g.wait_for_timeout(300); ok('G17', 'inequality region', st(g)['fns'][-1]['k'] == 'rel' and not g.locator('.gmsg.bad').count(), st(g)['fns'][-1])
    menu(g, 'Graph Entry/Edit', 'Polar'); g.locator('.gbar .medit').click(); g.keyboard.type('4cos(2theta'); g.keyboard.press('Enter'); g.wait_for_timeout(300); ok('G18', 'polar curve', vs(g).get('r1', {}).get('params') == ['θ'], [vs(g).get('r1'), g.locator('.gmsg').inner_text()])
    menu(g, 'Graph Entry/Edit', 'Parametric'); e = g.locator('.gbar .medit'); e.nth(0).click(); g.keyboard.type('3cos(t'); e.nth(1).click(); g.keyboard.type('2sin(t'); g.keyboard.press('Enter'); g.wait_for_timeout(300); ok('G19', 'parametric curve', st(g)['fns'][-1]['k'] == 'par', g.locator('.gmsg').inner_text())
    menu(g, 'Graph Entry/Edit', 'Function'); g.locator('.gbar .medit').click(); g.keyboard.type('foo(x'); g.keyboard.press('Enter'); g.wait_for_timeout(100); ok('G20', 'a bad function is explained', 'Unknown' in g.locator('.gmsg').inner_text()); J(g, '()=>Venus.target.clear()')
    n = len(st(g)['fns']); g.locator('.gbar [title="Function list"]').click(); g.locator('.gfn [title^="Delete"]').last.click(); ok('G21', 'delete from the list', len(st(g)['fns']) == n - 1); g.locator('.gfn .gsrc').first.click(); ok('G22', 'edit from the list', J(g, '()=>Venus.target.text()').startswith('x^'), J(g, '()=>Venus.target.text()')); J(g, '()=>Venus.target.clear()'); g.keyboard.type('x^3'); g.keyboard.press('Enter'); g.wait_for_timeout(200); ok('G23', 'marks follow an edited function', vs(g)['f1']['src'] == 'x^3')
    with g.expect_download() as dl: menu(g, 'Actions', 'Save as an Image…')
    f = dl.value.path(); ok('G24', 'saves a PNG', open(f, 'rb').read(4) == b'\x89PNG')
    # ---- geometry
    new(g, 3)
    def tool(gp, n): g.locator('.geotools .btn', has_text=re.compile(gp)).click(); g.locator('.pop .mi', has=g.locator('.ml', has_text=re.compile('^' + re.escape(n) + '$'))).click(); g.wait_for_timeout(50)
    def tap(x, y): g.mouse.click(*cv(g, x, y)); g.wait_for_timeout(40)
    tool('Shapes', 'Triangle'); tap(200, 350); tap(500, 350); tap(300, 120); o = st(g)['objs']; ok('E1', 'triangle from three taps', [q['t'] for q in o] == ['pt', 'pt', 'pt', 'poly'], o)
    tool('Triangle|Measure', 'Triangle') if False else None
    tool('Measure', 'Area'); tap(330, 280); g.wait_for_timeout(100); ok('E2', 'area measurement', st(g)['objs'][-1]['t'] == 'marea', st(g)['objs'][-1])
    tool('Construct', 'Perpendicular bisector'); tap(200, 350); tap(500, 350); tool('^Perpendicular|Construct', 'Angle bisector'); tap(500, 350); tap(200, 350); tap(300, 120); ok('E3', 'bisectors', [q['t'] for q in st(g)['objs']][-2:] == ['pbis', 'abis'], st(g)['objs'][-2:])
    tool('Transform', 'Rotation…'); g.locator('dialog input').fill('90'); g.locator('dialog .primary').click(); tap(300, 200) if False else None; tap(350, 350 - 230 * 0) if False else None; tap(400, 235); tap(200, 350); g.wait_for_timeout(80); ok('E4', 'rotate a shape', any(q['t'] == 'rot' for q in st(g)['objs']), [q['t'] for q in st(g)['objs']])
    g.locator('.geotools .btn').first.click(); a0 = next(q for q in st(g)['objs'] if q['t'] == 'pt'); x, y = cv(g, 200, 350); g.mouse.move(x, y); g.mouse.down(); g.mouse.move(x - 50, y + 20, steps=4); g.mouse.up(); g.wait_for_timeout(80); a1 = next(q for q in st(g)['objs'] if q['t'] == 'pt'); ok('E5', 'dragging a point moves it', a1['x'] < a0['x'] - 1 and a1['y'] < a0['y'], [a0, a1])
    n = len(st(g)['objs']); g.keyboard.press('Delete'); g.wait_for_timeout(60); m = len(st(g)['objs']); ok('E6', 'deleting a point removes what depends on it', m < n - 3, [n, m]); g.keyboard.press('Control+z'); g.wait_for_timeout(150); ok('E7', 'undo restores the drawing', len(st(g)['objs']) == n, len(st(g)['objs']))
    gt = J(g, "()=>{const k=[];document.querySelectorAll('.geotools .btn').forEach((b,i)=>{if(!i)return;b.click();document.querySelectorAll('.pop .ml').forEach(m=>k.push(m.textContent));Venus.closePop()});return k}"); ok('E8', 'tool list', len(gt) >= 28, gt)
    new(g, 3); tool('Shapes', 'Circle'); tap(300, 200); tap(380, 200); tool('Circle|Shapes', 'Circle'); tap(360, 200) if False else None; tap(420, 260); tap(350, 260); tool('Points', 'Intersection'); tap(300, 120); tap(420, 330); g.wait_for_timeout(60); ok('E9', 'circle intersections', sum(q['t'] == 'int' for q in st(g)['objs']) == 2, [q['t'] for q in st(g)['objs']]); tool('Construct', 'Tangents to a circle'); tap(100, 60); tap(300, 120); ok('E10', 'tangents', sum(q['t'] == 'tang' for q in st(g)['objs']) == 2, [q['t'] for q in st(g)['objs']])
    # ---- spreadsheet
    new(g, 4)
    def cell(c, r, v): J(g, "()=>0"); x = g.locator(f'.sc[data-c="{c}"][data-r="{r}"]'); x.click(); g.keyboard.type(v); g.keyboard.press('Enter'); g.wait_for_timeout(30)
    T = lambda c, r: g.locator(f'.sc[data-c="{c}"][data-r="{r}"]').inner_text()
    for i, v in enumerate(['2', '4', '6', '9']): cell(0, i, v)
    cell(1, 0, '=a1*10'); g.wait_for_timeout(60); ok('S1', 'cell formula', T(1, 0) == '20', T(1, 0)); cell(1, 1, '=sum(a1:a4)'); g.wait_for_timeout(60); ok('S2', 'range function', T(1, 1) == '21', T(1, 1)); cell(0, 0, '3'); g.wait_for_timeout(60); ok('S3', 'recalculates', T(1, 0) == '30' and T(1, 1) == '22', [T(1, 0), T(1, 1)])
    cell(2, 0, '=c1+1'); g.wait_for_timeout(50); ok('S4', 'loop is reported', T(2, 0) == 'Error'); g.locator('.sc[data-c="2"][data-r="0"]').click(); ok('S5', 'reason shown', 'itself' in g.locator('.gmsg').inner_text()); g.keyboard.press('Escape'); g.keyboard.press('Delete'); g.wait_for_timeout(60)
    g.locator('.sch[data-col="0"] .snm').click(); g.locator('dialog input').fill('mass'); g.locator('dialog .primary').click(); g.wait_for_timeout(100); ok('S6', 'named column becomes a list', vs(g)['mass']['src'] == '{3,4,6,9}', vs(g))
    g.locator('.sch[data-col="3"] .sfm').click(); g.locator('dialog input').fill('mass^2'); g.locator('dialog .primary').click(); g.wait_for_timeout(100); ok('S7', 'column formula', T(3, 3) == '81', T(3, 3))
    g.locator('.sc[data-c="1"][data-r="0"]').click(); g.keyboard.press('Shift+ArrowDown'); g.keyboard.press('Shift+ArrowDown'); g.keyboard.press('Shift+ArrowDown'); g.keyboard.press('Control+d'); g.wait_for_timeout(100); ok('S8', 'fill down shifts references', st(g)['cells']['1,3'] == '=a4*10' and T(1, 3) == '90', st(g)['cells'])
    g.locator('.sc[data-c="0"][data-r="1"]').click(); menu(g, 'Insert', 'Insert Row'); g.wait_for_timeout(80); ok('S9', 'insert row moves references', st(g)['cells']['1,4'] == '=a5*10', st(g)['cells']); menu(g, 'Actions', 'Delete Row'); g.wait_for_timeout(80); ok('S10', 'delete row', st(g)['cells']['1,3'] == '=a4*10')
    menu(g, 'Statistics', 'Stat Calculations', 'Regression…'); s = g.locator('dialog select'); s.nth(0).select_option('0'); s.nth(1).select_option('1'); g.locator('dialog input').fill('G'); g.locator('dialog .primary').click(); g.wait_for_timeout(150); ok('S11', 'regression into cells', st(g)['cells'].get('6,1') == 'm' and abs(float(st(g)['cells']['7,1']) - 10) < 1e-9, st(g)['cells']); ok('S12', 'fit saved as a function', any(v.get('params') for v in vs(g).values()))
    with g.expect_download() as dl: menu(g, 'Actions', 'Export as CSV…')
    csv = open(dl.value.path(), encoding='utf-8-sig').read(); ok('S13', 'CSV export', csv.startswith('mass,') and '\n3,30' in csv, csv[:80])
    tf = os.path.join(tempfile.mkdtemp(), 'd.csv'); open(tf, 'w').write('Time s,Name\n1,"a, b"\n2,c\n'); new(g, 4)
    with g.expect_file_chooser() as fc: menu(g, 'Actions', 'Import a CSV File…')
    fc.value.set_files(tf); g.wait_for_timeout(300); ok('S14', 'CSV import with headings', st(g)['cells'].get('1,0') == 'a, b' and st(g)['cols'][0].get('name') == 'time_s', st(g))
    # ---- statistics
    new(g, 1); calc(g, 'm:={2,4,4,5,7,9,20}'); calc(g, 'n:={1,2,3,4,5,6,7}'); calc(g, 'team:={"red","blue","red"}'); g.keyboard.press('Alt+Digit5'); g.wait_for_timeout(200)
    x = g.locator('.dbar select'); x.nth(0).select_option('m'); g.wait_for_timeout(150); t = g.locator('.dsum').inner_text(); ok('D1', 'summary of a list', '7.28571' in t and 'Median' in t, t)
    for v in ['dot', 'hist', 'box', 'nprob']: g.locator('.dbar select').nth(2).select_option(v); g.wait_for_timeout(120)
    q = px(g); ok('D2', 'one-list plots draw', q[0] > 20 and not errs, [q, errs]); g.locator('.dbar select').nth(0).select_option('n'); g.locator('.dbar select').nth(1).select_option('m'); g.wait_for_timeout(100); g.locator('.dbar select').nth(3).select_option('quad'); g.wait_for_timeout(150); ok('D3', 'fitted curve with r²', 'r²' in g.locator('.dsum').inner_text()); g.locator('.dsum .btn').click(); ok('D4', 'save the fit as a function', 'f1' in vs(g)); g.locator('.dbar select').nth(1).select_option(''); g.locator('.dbar select').nth(0).select_option('team'); g.wait_for_timeout(150); ok('D5', 'categories give a bar chart', 'red' in g.locator('.dsum').inner_text()); g.locator('.dbar select').nth(2).select_option('pie'); g.wait_for_timeout(100)
    # ---- notes
    new(g, 6); g.locator('.npad').click(); g.keyboard.type('Area is '); g.keyboard.press('Control+m'); g.keyboard.type('6*7'); g.keyboard.press('Enter'); g.wait_for_timeout(500); g.keyboard.type(' cm'); g.wait_for_timeout(700); ok('N1', 'maths box calculates', '42' in g.locator('.mres').inner_text(), g.locator('.npad').inner_text()); ok('N2', 'typing continues after the box', g.locator('.npad').inner_text().strip().endswith('cm'), g.locator('.npad').inner_text())
    J(g, "()=>{Venus.setVars({k:{src:'5'}})}"); g.keyboard.press('Control+m'); g.keyboard.type('k*2'); g.keyboard.press('Enter'); g.wait_for_timeout(500); J(g, "()=>{Venus.setVars({k:{src:'8'}})}"); g.wait_for_timeout(600); ok('N3', 'maths boxes update with variables', '16' in g.locator('.mres').nth(1).inner_text(), g.locator('.mres').all_inner_texts()); g.locator('.npad').press('Control+a'); g.locator('[title^="Bold"]').click(); g.wait_for_timeout(700); ok('N4', 'formatting is stored', '<b>' in st(g)['html'] or 'bold' in st(g)['html'], st(g)['html'])
    # ---- data collection
    new(g, 7); g.locator('.pstart .capp', has_text='Type readings in').click(); i = g.locator('.phand input'); 
    for a, b_ in [('1', '2'), ('2', '4.1'), ('3', '5.9')]: g.locator('.phand input').nth(0).fill(a); g.locator('.phand input').nth(1).fill(b_); g.keyboard.press('Enter'); g.wait_for_timeout(60)
    ok('P1', 'typed readings', st(g)['runs'][0]['y'] == [2, 4.1, 5.9], st(g)); menu(g, 'Fitted curve', 'Linear (mx+b)'); g.wait_for_timeout(150); ok('P2', 'curve fit', 'r²' in g.locator('.gmsg').inner_text()); g.locator('.dbar .btn', has_text='Send to lists').click(); g.locator('dialog .primary').click(); g.wait_for_timeout(100); ok('P3', 'send to lists', vs(g)['run1y']['src'] == '{2,4.1,5.9}', vs(g))
    g.locator('.dbar select').select_option('mic'); J(g, '()=>{Venus.pane.state.dur=2;Venus.pane.state.rate=20}'); g.locator('.dbar .btn', has_text='Collect').click(); g.wait_for_timeout(3200); r = st(g)['runs'][-1]; ok('P4', 'microphone level recorded (fake device)', len(r['y']) > 20, r); g.locator('.dbar select').select_option('serial'); g.wait_for_timeout(60); print('     serial message:', g.locator('.gmsg').inner_text() or 'available')
    # ---- documents, pages, persistence
    new(g, 1); calc(g, 'q:=3'); g.keyboard.press('Alt+Digit2'); g.wait_for_timeout(150); ok('W1', 'pages share variables in a problem', 'q' in vs(g)); g.locator('#tools [title="Page layout"]').click(); g.locator('.pop .mi', has_text='Side by side').click(); g.wait_for_timeout(150); g.locator('.capp', has_text='Calculator').click(); g.wait_for_timeout(200); ok('W2', 'split page', g.locator('.pane').count() == 2)
    calc(g, 'f1(x):=x^2'); g.wait_for_timeout(100); ok('W3', 'panels are linked', 'f1' in vs(g)); g.locator('#menubar button', has_text='Insert').click(); g.locator('.pop .mi', has_text='New problem').click(); g.wait_for_timeout(100); ok('W4', 'a new problem has its own variables', vs(g) == {}); g.keyboard.press('Alt+PageUp'); g.wait_for_timeout(100); ok('W5', 'page keys', 'q' in vs(g))
    g.locator('#sidetabs button', has_text='Page sorter').click(); ok('W6', 'page sorter', g.locator('.pcard').count() == 3, g.locator('.pcard').count()); n = J(g, '()=>Venus.prob.pages.length'); g.locator('.pcard.on .btn').click(); g.locator('.pop .mi', has_text='Duplicate').click(); g.wait_for_timeout(100); ok('W7', 'duplicate a page', J(g, '()=>Venus.prob.pages.length') == n + 1); g.keyboard.press('Control+z'); g.wait_for_timeout(100); ok('W8', 'undo', J(g, '()=>Venus.prob.pages.length') == n); g.keyboard.press('Control+y'); g.wait_for_timeout(100); ok('W9', 'redo', J(g, '()=>Venus.prob.pages.length') == n + 1)
    with g.expect_download() as dl: g.keyboard.press('Control+s')
    f = dl.value.path(); before = json.load(open(f)); name = dl.value.suggested_filename; ok('W10', 'save to a file', name.endswith('.venus') and before['v'] == 1, name); f2 = os.path.join(tempfile.mkdtemp(), 'x.venus'); open(f2, 'w').write(open(f).read())
    with g.expect_file_chooser() as fc: g.keyboard.press('Control+o')
    fc.value.set_files(f2); g.wait_for_timeout(500); after = J(g, '()=>JSON.parse(JSON.stringify(Venus.doc))'); strip = lambda d: [[p['vars'], [[q['layout'], [(a['app'], a['state']) for a in q['panes']]] for q in p['pages']]] for p in d['problems']]; same = json.dumps(strip(before), sort_keys=True) == json.dumps(strip(after), sort_keys=True); ok('W11', 'file opens with identical contents', same)
    J(g, "()=>{try{Venus.validate({problems:[{pages:[{panes:[{app:'notes',state:{html:'<img src=x onerror=window.pwned=1><b>hi</b>',boxes:{}}}]}]}]});}catch(e){}}"); J(g, "()=>Venus.openDoc(Venus.validate({problems:[{vars:{'__proto__':{src:'1'}},pages:[{panes:[{app:'notes',state:{html:'<img src=x onerror=\"window.pwned=1\"><script>window.pwned=1</script><b>hi</b>',boxes:{}}}]}]}]}))"); g.wait_for_timeout(300); ok('W12', 'a hostile file can’t run code', J(g, '()=>window.pwned') is None and 'hi' in g.locator('.npad').inner_text())
    bad = J(g, "()=>{try{Venus.validate({a:1});return ''}catch(e){return e.message}}"); ok('W13', 'a wrong file is refused', 'document' in bad, bad)
    new(g, 1); calc(g, '12*12'); g.wait_for_timeout(700); g.reload(); g.wait_for_selector('body.ready'); g.wait_for_timeout(300); ok('W14', 'work survives a reload', '144' in g.locator('.clog').inner_text(), g.locator('.clog').inner_text())
    g.locator('#side input[type=search]').count(); g.locator('#sidetabs button', has_text='Utilities').click(); g.locator('#catq').fill('median'); ok('W15', 'catalogue search', g.locator('.cfn').count() >= 1); g.locator('.centry .medit').click(); g.locator('.cfn').first.click(); ok('W16', 'catalogue inserts', 'median(' in J(g, '()=>Venus.target.text()'), J(g, '()=>Venus.target.text()'))
    g.locator('#status button', has_text='Settings').click(); g.locator('dialog select').first.select_option('deg'); g.locator('dialog input[type=number]').fill('4'); g.locator('dialog .primary').click(); g.wait_for_timeout(100); J(g, '()=>Venus.target.clear()'); r = calc(g, '2/7', 'Control+Enter'); ok('W17', 'settings apply', r == '0.2857' and J(g, '()=>Venus.doc.settings.angle') == 'deg', r)
    for mm in ['File', 'Edit', 'View', 'Insert', 'Page', 'Window', 'Help']: g.locator('#menubar button', has_text=re.compile('^' + mm + '$')).click(); ok('W18', mm + ' menu opens', g.locator('.pop .mi').count() > 1); g.keyboard.press('Escape')
    J(g, "()=>{const s={};for(let i=0;i<2000;i++){s['0,'+i]=String(i);s['1,'+i]='=a'+(i+1)+'*2'}Venus.openDoc(Venus.newDoc('big','sheet'));Venus.pane.state.cells=s;window.t0=performance.now();Venus.emit('render')}"); g.wait_for_timeout(1500); ms = J(g, "()=>{const t=performance.now();const i=document.querySelector('.sin');i.focus();i.value='5';i.dispatchEvent(new Event('input'));i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));return performance.now()-t}"); ok('X1', f'2000 rows of formulas recalculate ({ms:.0f} ms)', ms < 1500, ms)
    # ---- phone and narrow screens
    for w, h in [(390, 844), (360, 640), (820, 1180)]:
        m = fresh(w, h, has_touch=True, is_mobile=w < 700, device_scale_factor=2); over = J(m, '()=>document.documentElement.scrollWidth>innerWidth+1||document.body.scrollHeight>innerHeight+1'); bad = []
        for k in range(1, 8):
            m.keyboard.press(f'Alt+Digit{k}'); m.wait_for_timeout(250)
            if J(m, '()=>document.documentElement.scrollWidth>innerWidth+1'): bad.append(k)
            if J(m, "()=>document.querySelector('#page').clientHeight") < 150: bad.append(('short', k, J(m, "()=>document.querySelector('#page').clientHeight")))
        ok('R1', f'{w}×{h}: nothing overflows on any page', not over and not bad, bad); 
        if w == 390:
            m.locator('#m-menu').tap(); m.wait_for_timeout(80); ok('R2', 'phone menu', m.locator('.pop .mi').count() >= 7); m.keyboard.press('Escape'); m.keyboard.press('Alt+Digit1'); m.wait_for_timeout(200)
            for kx in ['8', '÷', '2', '▶', 'Enter']: m.locator('.key').filter(has=m.locator('span', has_text=re.compile('^' + kx + '$'))).first.tap()
            m.wait_for_timeout(400); ok('R3', 'keypad by touch', J(m, '()=>VenusEngine.lin(Venus.pane.state.rows.at(-1).v)') == '4', J(m, '()=>JSON.stringify(Venus.pane.state.rows)')); m.keyboard.press('Alt+Digit4'); m.wait_for_timeout(200); m.locator('.sc[data-c="0"][data-r="1"]').tap(); m.wait_for_timeout(100); m.locator('.key.n').first.tap(); m.locator('.key.go').tap(); m.wait_for_timeout(150); ok('R4', 'spreadsheet by touch', J(m, '()=>Venus.pane.state.cells["0,1"]') == '7', J(m, '()=>JSON.stringify(Venus.pane.state.cells)'))
        m.context.close()
    ok('Z1', 'no console errors', not errs, errs[:5]); b.close()
f = [r for r in res if not r[2]]; print(f'\n{len(res) - len(f)} passed, {len(f)} failed'); sys.exit(1 if f else 0)
