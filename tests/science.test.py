"""Data Collection and the science experiments, in the running app, using Venus's own practice sensors.
Usage: python3 tests/science.test.py [url]
This does not test real sensors: attaching one needs the hardware and a person to answer the browser's prompt."""
import sys, os, re
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8123/'
res, errs = [], []


def ok(id, name, c, extra=''):
    res.append(bool(c)); print(('ok   ' if c else 'FAIL ') + id, name, '' if c else repr(extra)[:500])


J = lambda g, s, *a: g.evaluate(s, *a)
w = lambda g, t=200: g.wait_for_timeout(t)
st = lambda g: J(g, '()=>Venus.pane.state')
run = lambda g: J(g, '()=>Venus.pane.state.runs.at(-1)')
msg = lambda g: g.locator('.gmsg').inner_text()
near = lambda a, b, t: abs(a - b) <= t


def menu(g, *path):
    J(g, '()=>Venus.ui.pageMenu(document.querySelector(".dbar"))')
    for p in path: g.locator('.pop .mi, #os .ti', has_text=p).last.click(); w(g, 60)


def fit(g):
    w(g, 150); return {k: float(v.replace('−', '-').replace('ᴇ', 'e')) for k, v in re.findall(r'(\S+) = ([−\d.ᴇ]+)', msg(g))}


def experiment(g, title):
    J(g, "()=>Venus.openDoc(Venus.newDoc('Lab','probe'))"); w(g, 150)
    g.locator('.pstart .capp', has_text='Choose an experiment').click(); g.locator('.exlist .capp', has_text=title).click(); w(g, 250)
    J(g, '()=>Venus.ui.turn(1)'); w(g, 200)


def keep(g, xs, knob=True):
    g.locator('.dbar .primary').click(); w(g, 300)
    for x in xs:
        if knob: J(g, "x=>{const i=document.querySelector('.pknob input');i.value=x;i.dispatchEvent(new Event('input'))}", x)
        w(g, 180); g.locator('.keep').click(); g.locator('dialog .primary').click(); w(g, 40)
    g.locator('.dbar .primary').click(); w(g, 150)


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'))
    def fresh(wd=1280, h=800, **k):
        c = b.new_context(viewport={'width': wd, 'height': h}, accept_downloads=True, **k); g = c.new_page(); g.set_default_timeout(8000)
        g.on('console', lambda x: errs.append(x.text) if x.type == 'error' else None); g.on('pageerror', lambda e: errs.append(e.stack[:400])); g.goto(URL); g.wait_for_selector('body.ready'); w(g, 300); return g
    g = fresh()
    J(g, "()=>Venus.openDoc(Venus.newDoc('Lab','probe'))"); w(g)
    ok('V1', 'a new page asks how to collect, sensors first', g.locator('.pstart h3').first.inner_text() == 'Attach a sensor' and g.locator('.pstart .capp').count() == 10 and not g.locator('.dbar').is_visible())
    g.locator('.pstart .capp', has_text='Lab Cradle').click(); ok('V2', 'the Lab Cradle entry says plainly that it can’t collect', 'can’t collect readings from a Lab Cradle' in g.locator('dialog').inner_text()); g.locator('dialog footer .btn').first.click()
    J(g, "()=>{Venus.ui.addPage('calc')}"); w(g); g.locator('#menubar button', has_text='Insert').click(); ok('V3', 'experiments are in the Insert menu', g.locator('.pop .mi', has_text='Science experiment').count() == 1); g.keyboard.press('Escape')
    # ---- clocked experiments, with their fits checked against the numbers the practice sensor is built from
    for title, sec, test in [('Speeding up on a ramp', 3, lambda f, r: near(2 * f['a'], 0.8, .03)), ('bouncing on a spring', 6, lambda f, r: near(6.2832 / f['b'], .9, .01) and r['yl'] == 'Position'), ('hot water cools', 22, lambda f, r: near(f['b'], 24, 1.5) and near(1 / f['c'], 900, 60) and len(r['x']) == 241), ('Breathing yeast', 17, lambda f, r: 2 < f['m'] < 2.6)]:
        experiment(g, title); need = g.locator('.pneed').inner_text(); g.locator('.pdev .btn', has_text='Practice').click(); w(g, 500); g.locator('.dbar .primary').click()
        g.wait_for_function("()=>/kept|r² =/.test(document.querySelector('.gmsg').textContent)&&!document.querySelector('.dbar .primary').textContent.includes('Stop')", timeout=(sec + 8) * 1000); f, r = fit(g), run(g); ok('X1', title + ': collects and fits', need.startswith('You need: a') and r.get('sim') == 1 and r['n'].startswith('Practice') and test(f, r), (need, f, len(r['x'])))
    experiment(g, 'gets cold'); g.locator('.pdev .btn', has_text='Practice').click(); w(g, 400); g.locator('.dbar .primary').click(); w(g, 13500); r = run(g); ok('X2', 'citric acid and baking soda: temperature falls', min(r['y']) < 18.5 and len(r['x']) == 121, (min(r['y']), len(r['x'])))
    for title, xs, test in [('stretch of a spring', [0, 2, 4, 6, 8, 10], lambda f: near(f['a'], .25, .01)), ('Light and distance', [20, 30, 40, 60, 100], lambda f: near(f['a'], 4e5, 1e4)), ('Voltage and current', [1, 2, 3, 4, 5, 6], lambda f: near(f['a'], 100, 2)), ('Squeezing air', [10, 8, 6, 12, 15, 20], lambda f: near(f['a'], 1000, 15))]:
        experiment(g, title); g.locator('.pdev .btn', has_text='Practice').click(); w(g, 500); keep(g, xs); f, r = fit(g), run(g); ok('X3', title + ': kept readings and fit', r['x'] == xs and test(f), (r['x'], f))
    experiment(g, 'alkali titration'); g.locator('.pdev .btn', has_text='Practice').click(); w(g, 400); keep(g, [0, 10, 20, 24, 24.5, 25, 25.5, 26, 30, 40]); r = run(g); ok('X4', 'titration: pH 1 at the start, 7 at 25 mL, over 12 at the end', near(r['y'][0], 1, .1) and near(r['y'][5], 7, .3) and r['y'][-1] > 12 and r['yl'] == 'pH', r['y'])
    experiment(g, 'swing of a pendulum')
    for L in ['0.25', '0.5', '1.0']: g.locator('.phand input').nth(0).fill(L); g.locator('.phand input').nth(1).fill(str(round(2.006 * float(L) ** .5, 3))); g.keyboard.press('Enter'); w(g, 60)
    f = fit(g); ok('X5', 'pendulum: typed readings, named columns, square-root law', near(f['b'], .5, .01) and near(f['a'], 2.006, .02) and 'Length, m' in g.locator('.ptab').inner_text() and 'Period, s' in g.locator('.ptab').inner_text(), (f, g.locator('.ptab').inner_text()[:80]))
    experiment(g, 'Sound and distance'); ok('X6', 'sound: set to the microphone, with averaging', st(g)['src'] == 'mic' and st(g)['avg'] == 2)
    ok('X7', 'every experiment has steps, safety and a question with an answer', J(g, "()=>Venus.experiments.list.length===12&&Venus.experiments.list.every(x=>x.steps.length>2&&x.safe&&x.look.length>1&&Venus.question.keyed({...Venus.question.blank(),set:{},...x.q}))"))
    # ---- sensor set-up and analysis
    experiment(g, 'stretch of a spring'); g.locator('.pdev .btn', has_text='Practice').click(); w(g, 500); J(g, "()=>{const i=document.querySelector('.pknob input');i.value=4;i.dispatchEvent(new Event('input'))}"); w(g, 500); val = lambda: J(g, '()=>Venus.devices.sensors[0].channels[0].read()'); a = val()
    g.locator('.pchip .btn', has_text='Set up').click(); g.locator('.pop .mi', has_text='Zero').first.click(); w(g, 400); z = val(); J(g, "()=>{const i=document.querySelector('.pknob input');i.value=8;i.dispatchEvent(new Event('input'))}"); w(g, 500); y = val(); g.locator('.pchip .btn', has_text='Set up').click(); g.locator('.pop .mi', has_text='Reverse').first.click(); w(g, 400); v = val(); ok('V4', 'zero and reverse', near(a, 1, .06) and near(z, 0, .06) and near(y, 1, .08) and near(v, -1, .08) and 'zeroed' in g.locator('.pchip').inner_text(), (a, z, y, v))
    experiment(g, 'bouncing on a spring'); g.locator('.pdev .btn', has_text='Practice').click(); w(g, 400); menu(g, 'Draw a prediction'); g.locator('dialog input').nth(0).fill('0.5'); g.locator('dialog input').nth(1).fill('0.7'); g.locator('dialog .primary').click(); w(g); B = g.locator('.gbox canvas').bounding_box(); X = lambda q: B['x'] + 60 + (B['width'] - 76) * q; Y = lambda q: B['y'] + B['height'] * q
    g.mouse.move(X(.05), Y(.5)); g.mouse.down(); [g.mouse.move(X(.05 + i * .09), Y(.3 if i % 2 else .6)) for i in range(1, 10)]; g.mouse.up(); w(g); ok('V5', 'draw a prediction before collecting', len(st(g)['pred']['p']) > 6 and 'kept' in msg(g), (st(g).get('pred'), msg(g)))
    g.locator('.dbar .primary').click(); w(g, 6000); menu(g, 'Fitted curve', 'None'); B = g.locator('.gbox canvas').bounding_box(); g.mouse.click(X(.5), Y(.4)); w(g); t = g.locator('.pinfo').inner_text(); ok('V6', 'tap for a reading and its slope', 'Position' in t and 'slope' in t and 'm/s' in t, t); g.locator('.gbox canvas').press('ArrowRight'); w(g, 100); ok('V7', 'arrow keys move along the readings', g.locator('.pinfo').inner_text() != t)
    g.mouse.move(X(.2), Y(.4)); g.mouse.down(); g.mouse.move(X(.35), Y(.5)); g.mouse.move(X(.6), Y(.5)); g.mouse.up(); w(g); t = g.locator('.pinfo').inner_text(); ok('V8', 'drag for mean, change and area of a part', all(k in t for k in ['mean 0.', 'lowest', 'area', 'm·s']), t)
    g.locator('.pinfo .btn', has_text='Fit this part').click(); g.locator('.pop .mi', has_text='Sinusoidal').click(); w(g, 200); ok('V9', 'fit only that part', 'selected part only' in msg(g) and near(6.2832 / fit(g)['b'], .9, .03), msg(g))
    g.mouse.move(X(.7), Y(.4)); g.mouse.down(); g.mouse.move(X(.9), Y(.5)); g.mouse.move(X(.95), Y(.5)); g.mouse.up(); w(g); g.locator('.pinfo .btn', has_text='Strike out').click(); w(g); n = len(run(g)['out']); full = len(run(g)['x']); menu(g, 'Send to lists'); g.locator('dialog .primary').click(); w(g, 100); k = J(g, "()=>Venus.prob.vars.run1y.src.split(',').length"); ok('V10', 'struck-out readings are kept but not used', n > 30 and k == full - n, (n, full, k))
    with g.expect_download() as dl: menu(g, 'Save as CSV')
    t = open(dl.value.path()).read(); ok('V11', 'the CSV marks practice and struck-out readings', 'Position, m (practice)' in t.split('\n')[0] and t.count(',yes') == n and dl.value.suggested_filename.startswith('Practice'), t[:90])
    g.locator('.pview .btn', has_text='Table').click(); w(g); ok('V12', 'table view, and restoring', g.locator('.struck').count() > 0 and not g.locator('.gbox').is_visible()); g.locator('.ptab .btn', has_text='Restore').click(); ok('V13', 'restore brings them back', 'out' not in run(g)); g.locator('.pview .btn', has_text='Graph').click(); w(g)
    g.mouse.click(X(.4), Y(.4)); w(g); g.locator('.pinfo .btn', has_text='Add a note').click(); g.locator('dialog input').fill('Let go here'); g.locator('dialog .primary').click(); w(g); ok('V14', 'a note on the graph', run(g)['marks'][0]['t'] == 'Let go here')
    menu(g, 'Replay this run'); w(g, 700); t1 = msg(g); g.wait_for_function("()=>!/Replaying/.test(document.querySelector('.gmsg').textContent)", timeout=9000); ok('V15', 'replay runs and ends', 'Replaying' in t1 and len(run(g)['x']) == full, t1)
    J(g, "()=>{const s=Venus.pane.state;s.trig='up';s.tv=0.63;s.dur=1;s.fit=''}"); g.locator('.dbar .primary').click(); w(g, 2600); r = run(g); ok('V16', 'a run can wait for a level', len(st(g)['runs']) == 2 and r['x'][0] == 0 and .63 < r['y'][0] < .66 and len(r['x']) == 51, (len(st(g)['runs']), r['y'][:2], len(r['x'])))
    menu(g, 'Show all runs together'); w(g); ok('V17', 'runs can be shown together', st(g)['all'] and not errs, errs); g.screenshot(path='/home/claude/e-all.png')
    J(g, "()=>{const s=Venus.pane.state;s.mode='pick';s.avg=0;s.trig='';Venus.emit('render')}"); w(g, 700); g.locator('.dbar .primary').click(); w(g, 400); g.locator('.keep').click(); w(g, 100); g.locator('.keep').click(); w(g, 100); g.locator('.dbar .primary').click(); w(g, 200); ok('V18', 'numbered readings', run(g)['x'] == [1, 2] and run(g)['xl'] == 'Reading number', run(g))
    w(g, 700); g.reload(); g.wait_for_selector('body.ready'); w(g, 500); s = st(g); ok('V19', 'runs, notes and the practice sensor come back after a reload', len(s['runs']) == 3 and s['runs'][0]['marks'] and J(g, '()=>Venus.devices.sensors.length') == 1, len(s['runs']))
    J(g, '()=>Venus.ui.turn(-1)'); w(g, 300); ok('V20', 'leaving the page lets go of the practice sensor', J(g, '()=>Venus.devices.sensors.length') == 0); g.context.close()
    m = fresh(390, 844, has_touch=True, is_mobile=True); J(m, "()=>Venus.setView({preview:'computer'})"); J(m, "()=>Venus.openDoc(Venus.newDoc('Lab','probe'))"); w(m, 300); bad = J(m, '()=>document.documentElement.scrollWidth>innerWidth+1'); m.screenshot(path='/home/claude/e-ph1.png'); J(m, "()=>Venus.experiments.open('bob')"); J(m, '()=>Venus.ui.turn(1)'); w(m, 300); m.locator('.pdev .btn', has_text='Practice').tap(); w(m, 400); m.locator('.dbar .primary').tap(); w(m, 5800); m.screenshot(path='/home/claude/e-ph2.png'); h = m.locator('.gbox').bounding_box()['height']; ok('V21', 'phone: fits, with a usable graph', not bad and not J(m, '()=>document.documentElement.scrollWidth>innerWidth+1') and h > 110, h); m.context.close()
    ok('Z1', 'no console errors', not errs, errs[:4]); b.close()
print(f'\n{sum(res)} passed, {len(res) - sum(res)} failed'); sys.exit(0 if all(res) else 1)
