"""Every colour scheme, light and dark: readable text, scheme kept after a reload, and nothing interrupted by a change.
Usage: python3 tests/colour.test.py [url] [folder for screenshots]"""
import sys, os, re
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8123/'; OUT = sys.argv[2] if len(sys.argv) > 2 else ''
res, errs = [], []


def ok(id, name, c, extra=''):
    res.append(bool(c)); print(('ok   ' if c else 'FAIL ') + id, name, '' if c else repr(extra)[:900])


RATIO = """()=>{const p=document.body.appendChild(document.createElement('i')),c=n=>{p.style.color=n[0]==='#'?n:`var(--${n})`;const m=getComputedStyle(p).color.match(/[\\d.]+/g).map(Number);const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])};
const r=(a,b)=>{const x=c(a),y=c(b);return +((Math.max(x,y)+.05)/(Math.min(x,y)+.05)).toFixed(2)};
const text=[['ink','page'],['ink','panel'],['ink','chrome'],['ink','sel'],['mute','page'],['mute','panel'],['mute','chrome'],['on','deep'],['on','deep2'],['on','deep3'],['on2','deep'],['on2','deep2'],['btn-on','btn'],['btn-on','btn-h'],['hbt','hb'],['hbt','hbh'],['#ffffff','hk'],['hks','hk'],['#ffffff','hd'],['hks','hd'],['dk','hn'],['hns','hn'],['dk','ho'],['hos','ho'],['#ffffff','hc'],['#ffffff','hl'],['dk','gold'],['hns','gold'],['dk','kn'],['kns','kn'],['dk','ko'],['ks','deep3'],['tr','b1'],['c1','page'],['c2','page'],['c3','page'],['c4','page'],['c5','page']],line=[['hair','page'],['hair','panel'],['c1','grid'],['c2','grid']];
const out=[];text.forEach(([a,b])=>{const v=r(a,b);if(v<4.5)out.push([a,b,v])});line.forEach(([a,b])=>{const v=r(a,b);if(v<3)out.push([a,b,v])});p.remove();return out}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome')); c = b.new_context(viewport={'width': 1280, 'height': 800}); g = c.new_page(); g.set_default_timeout(8000)
    g.on('console', lambda x: errs.append(x.text) if x.type == 'error' else None); g.on('pageerror', lambda e: errs.append(e.stack[:400])); g.goto(URL); g.wait_for_selector('body.ready'); g.wait_for_timeout(400); J = g.evaluate
    ok('K1', 'instrument colours are the first choice', J('()=>document.documentElement.dataset.scheme') == 'classic')
    J('()=>Venus.ui.turn(1)'); g.locator('#menubar button', has_text='View').click(); g.locator('.pop .mi', has_text='Colour scheme').click(); names = g.locator('.scheme b').all_inner_texts(); ok('K2', 'eight schemes to choose from', names == ['Instrument', 'Venus', 'Sage', 'Lake', 'Lavender', 'Rose', 'Stone', 'Night lamp'], names)
    if OUT: g.wait_for_timeout(200); g.screenshot(path=f'{OUT}/s-pick.png')
    pages = set()
    for i, k in enumerate(['classic', 'venus', 'sage', 'lake', 'lavender', 'rose', 'stone', 'night']):
        g.locator('.scheme').nth(i).click(); pages.add(J("()=>getComputedStyle(document.querySelector('#top')).backgroundColor"))
        for t in ['light', 'dark']:
            if k == 'night' and t == 'light': continue
            if k != 'night': g.locator('dialog .qseg .btn', has_text=t.capitalize()).click()
            bad = J(RATIO.replace("['dk','ho']", "['#ffffff','ho']").replace(",['hns','gold']", '') if k == 'classic' else RATIO); ok('K3', f'{k}, {t}: text is readable', not bad, bad)
    ok('K4', 'each scheme looks different', len(pages) >= 6, pages)
    ok('K5', 'Night lamp is dark on a light device', J("()=>getComputedStyle(document.documentElement).colorScheme") == 'dark' and g.locator('dialog .qseg .btn').first.is_disabled())
    g.locator('.scheme').nth(2).click(); g.locator('dialog .qseg .btn', has_text='Light').click(); g.locator('dialog .primary').click(); g.wait_for_timeout(300)
    px = J("()=>{const v=document.querySelector('#page canvas'),d=v.getContext('2d').getImageData(3,3,1,1).data;const i=document.body.appendChild(document.createElement('i'));i.style.color='var(--page)';const m=getComputedStyle(i).color.match(/\\d+/g).map(Number);i.remove();return [[...d].slice(0,3),m]}"); ok('K6', 'graphs are redrawn in the new colours', px[0] == px[1], px)
    g.wait_for_timeout(600); g.reload(); g.wait_for_selector('body.ready'); g.wait_for_timeout(300); ok('K7', 'the choice is kept on this device', J('()=>[document.documentElement.dataset.scheme,Venus.view.theme]') == ['sage', 'light'])
    J("()=>{Venus.openDoc(Venus.newDoc('Lab','probe'));Venus.experiments.open('bob');Venus.ui.turn(1)}"); g.wait_for_timeout(300); g.locator('.pdev .btn', has_text='Practice').click(); g.wait_for_timeout(400); g.locator('.dbar .primary').click(); g.wait_for_timeout(1200); J("()=>Venus.recolour({scheme:'lake'})"); g.wait_for_timeout(5200); ok('K8', 'changing colours doesn’t stop a run', J('()=>Venus.pane.state.runs.length===1&&Venus.pane.state.runs[0].x.length') == 251, J('()=>Venus.pane.state.runs.map(r=>r.x.length)'))
    J("()=>Venus.recolour({scheme:'nonsense'})"); ok('K9', 'an unknown scheme falls back to the first one', J('()=>document.documentElement.dataset.scheme') == 'classic')
    if OUT:
        J("()=>Venus.openDoc(Venus.library?Venus.docs[0].doc:Venus.doc)")
        for k in ['sage', 'lake', 'lavender', 'rose', 'stone', 'night']:
            for t in ['light', 'dark']: J("([k,t])=>{Venus.recolour({scheme:k,theme:t});}", [k, t]); g.wait_for_timeout(250); g.screenshot(path=f'{OUT}/s-{k}-{t}.png')
    m = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True).new_page(); m.goto(URL); m.wait_for_selector('body.ready'); m.evaluate("()=>Venus.recolour({scheme:'rose'})"); ok('K10', 'phone: still fits', not m.evaluate('()=>document.documentElement.scrollWidth>innerWidth+1'))
    ok('Z1', 'no console errors', not errs, errs[:4]); b.close()
print(f'\n{sum(res)} passed, {len(res) - sum(res)} failed'); sys.exit(0 if all(res) else 1)
