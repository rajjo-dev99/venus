"""Handheld, .tns files, storage and class tools, in the running app.
Usage: python3 tests/teacher.test.py [url]
Not covered here: saving to a chosen folder and device links through the interface. Both need a person to answer the browser's own prompt."""
import sys, os, re, json, base64, tempfile, io, zipfile
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8123/'
res, errs = [], []


def ok(id, name, c, extra=''):
    res.append(bool(c))
    print(('ok   ' if c else 'FAIL ') + id, name, '' if c else repr(extra)[:500])


def J(g, s, *a): return g.evaluate(s, *a)
def w(g, t=200): g.wait_for_timeout(t)


def hk(g, *keys):
    for k in keys:
        g.locator(f'.hk[data-k="{k}"]').first.click()
        w(g, 40)


def new(g, app=None):
    J(g, "a=>Venus.openDoc(Venus.newDoc('T',a||undefined))", app)
    w(g)


LAST = "()=>{const r=Venus.pane.state.rows.at(-1);return r.e||VenusEngine.lin(r.v)}"


def handheld(g):
    ok('H1', 'opens with the keypad beside a handheld screen', g.locator('.hpad').count() == 1 and g.locator('#hbar .htab').count() == 4)
    r = J(g, "()=>{const i=document.querySelector('.disc img'),b=i.getBoundingClientRect();return[i.naturalWidth,Math.abs(b.width-b.height),b.width]}")
    ok('H0', 'the photo of Venus loads and is round', r[0] == 440 and r[1] < 1 and r[2] > 60, r)
    names = g.locator('#wsw button').all_inner_texts()
    ok('H2', 'five workspaces', names == ['Content', 'Class', 'Documents', 'Review', 'Portfolio'], names)
    bad = []
    for m in g.locator('#menubar button').all():
        m.click(); w(g, 80)
        bad += J(g, "()=>[...document.querySelectorAll('.pop .mi')].filter(n=>{const k=[...n.children].filter(c=>c.getBoundingClientRect().width).map(c=>c.getBoundingClientRect()),l=n.querySelector('.ml');return l.scrollWidth>l.clientWidth+1||l.getBoundingClientRect().height>24||k.some((r,i)=>i&&r.top<k[i-1].bottom-1&&r.left<k[i-1].right-1)}).map(n=>n.textContent)")
        g.keyboard.press('Escape')
    ok('H9', 'menu labels sit on one line, clear of their icons', not bad, bad)
    new(g, 'calc')
    hk(g, '7', '×', '8', 'enter'); w(g, 400)
    ok('H3', 'keypad calculation', J(g, LAST) == '56', J(g, LAST))
    hk(g, 'ctrl', 'x²', '9'); g.locator('.mk.right').click(); hk(g, '+', '2', '^', '3', 'enter'); w(g, 400)
    ok('H4', 'ctrl functions, touchpad and powers', J(g, LAST) == '11', J(g, LAST))
    hk(g, 'menu')
    n = g.locator('#os .ti').count()
    hk(g, 'esc')
    ok('H5', 'menu key opens, esc closes', n > 3 and g.locator('#os .ti').count() == 0, n)
    hk(g, 'ctrl', 'doc'); g.locator('#os .ti', has_text='Graphs').first.click(); w(g)
    ok('H6', 'ctrl doc adds a page', J(g, '()=>Venus.pane.app') == 'graph')
    g.locator('.gbar .medit').click(); hk(g, '▯⁄▯'); g.locator('#os .tgb[aria-label^=Piecewise]').click(); w(g, 100)
    ok('H7', 'piecewise template opens in the graph entry line', g.locator('.gbar .m-cases').count() == 1)
    for lay in ['both', 'alone', 'keypad']:
        g.locator('.hlay').select_option(lay); w(g, 500)
        n = g.locator('.hk').count()
        ok('H8', lay + ' layout draws the keys', n >= 40, n)


def moved(g):
    """Work saved while the program was called Luna. The old database is made on a plain page before Venus first starts."""
    c = g.context.browser.new_context(accept_downloads=True); q = c.new_page(); q.goto(URL + 'README.md')
    q.evaluate("""async()=>{const r=indexedDB.open('luna',1);r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('files');r.result.createObjectStore('bundles',{keyPath:'id'})};
      const d=await new Promise(o=>{r.onsuccess=()=>o(r.result)}),t=d.transaction(['kv','files','bundles'],'readwrite'),doc=(id,name)=>JSON.stringify({v:1,id,name,settings:{},problems:[{id:'a',name:'',vars:{},pages:[{id:'b',layout:'one',panes:[{app:'calc',state:{rows:[],draft:[]}}]}]}],at:[0,0,0],saved:1});
      t.objectStore('kv').put(doc('d1','Old lesson'),'doc:d1');t.objectStore('files').put(new Uint8Array([1,2,3]),'tns:d1');t.objectStore('bundles').put({id:'b1',name:'Speed',files:[]});await new Promise(o=>{t.oncomplete=o});d.close();localStorage.setItem('luna:waiting',JSON.stringify({'doc:d2':doc('d2','Unsaved lesson')}))}""")
    q.goto(URL); q.wait_for_selector('body.ready'); w(q, 400)
    r = J(q, "async()=>[Venus.library().map(d=>d.name).filter(n=>/lesson/.test(n)).sort(),(await Venus.db('files','readonly',s=>s.get('tns:d1')))?.length,(await Venus.db('bundles','readonly',s=>s.getAll())).map(b=>b.name)]")
    ok('S4', 'documents, files and bundles kept under Luna carry over', r == [['Old lesson', 'Unsaved lesson'], 3, ['Speed']], r)
    J(q, "()=>Venus.store.del('doc:d1')"); w(q, 300); q.reload(); q.wait_for_selector('body.ready'); w(q, 300)
    ok('S5', 'and a deleted one does not come back', J(q, "()=>Venus.library().every(d=>d.name!=='Old lesson')"))
    n = J(q, "async()=>{await Venus.openBytes('x.luna',new TextEncoder().encode(JSON.stringify({v:1,app:'Luna',id:'z',name:'Z',settings:{},problems:[{id:'a',name:'',vars:{},pages:[{id:'b',layout:'one',panes:[{app:'calc',state:{rows:[],draft:[]}}]}]}],at:[0,0,0]})));return 'opened'}")
    ok('S6', 'a .luna file still opens', n == 'opened', n); c.close()


def algebra(g):
    new(g, 'calc')
    J(g, "()=>{Venus.doc.settings.cas='off';Venus.bump()}")
    T = lambda s: J(g, "s=>Venus.calc(s).then(r=>r.ok?r.text:'! '+r.error)", s)
    r = [T('solve(x^2=4,x)'), T('1/3'), T('zz+1'), T('nSolve(x^2=4,x)')]
    ok('A1', 'algebra off: numbers only', r[0].startswith('!') and r[1] == '0.333333' and r[2].startswith('!') and r[3] in ('2', '-2'), r)
    new(g, 'graph3')
    g.locator('.gbar .medit').click(); g.keyboard.type('x^2'); g.keyboard.press('Enter'); w(g, 300)
    ok('A2', '3D surface is added', J(g, '()=>Venus.pane.state.fns.length') == 1)
    new(g, 'notes'); g.locator('.npad').click(); g.keyboard.type('Capture me'); w(g, 700)
    q = J(g, "async()=>{const c=await Venus.snap(),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]<120)n++;return[c.width,n]}")
    ok('A3', 'page capture has the text in it', q[0] > 400 and q[1] > 300, q)


def storage(g):
    new(g, 'calc'); g.locator('.centry .medit').click(); g.keyboard.type('123*3'); g.keyboard.press('Enter'); w(g, 900)
    r = J(g, "async()=>{const k=await Venus.db('kv','readonly',s=>s.getAllKeys());return[k.some(x=>x.startsWith('doc:')),Object.keys(localStorage).some(x=>x.includes('doc:'))]}")
    ok('S1', 'documents are in the device database', r == [True, False], r)
    g.reload(); g.wait_for_selector('body.ready'); w(g, 300)
    ok('S2', 'and come back after a reload', '369' in g.locator('.clog').inner_text())
    g.locator('.centry .medit').click(); g.keyboard.type('5+5'); g.keyboard.press('Enter'); w(g, 150)
    g.reload(); g.wait_for_selector('body.ready'); w(g, 300)
    ok('S3', 'even when the page closes at once', '10' in g.locator('.clog').inner_text(), g.locator('.clog').inner_text())


BUILD = """()=>{const d=Venus.doc,P=d.problems[0],pg=(a,o)=>{const p=Venus.newPage(a);Object.assign(p.panes[0].state,o);P.pages.push(p)};P.pages=[];
P.vars={f1:{params:['x'],src:'x^2-3'},g:{src:'9.81'}};
pg('calc',{rows:[{s:'solve(x^2=9,x)',m:[...'solve(x^2=9,x)'],v:VenusEngine.parse('x=-3 or x=3')}]});
pg('notes',{html:'<h2>Speed</h2><p>v = <b>d/t</b> &lt;5</p>',boxes:{}});
pg('sheet',{cols:[{name:'t'},{name:'d'}],cells:{'0,0':'1','0,1':'2','1,1':'-7','3,0':'=sum(b1:b2)'}});
pg('graph',{fns:[{k:'f',name:'f1',c:0,on:true,s:''}],win:{x0:-5,x1:5,y0:-4,y1:6}});
pg('question',{type:'choice',prompt:'Which is a vector?',set:{opts:['Speed','Velocity'],multi:false},key:{pick:[1]},mode:'self',id:'zz'});
pg('geo',{objs:[{id:'a',t:'pt',x:1,y:1,name:'A',c:0}],n:1});d.at=[0,0,0];Venus.emit('render')}"""
SAVE = "async()=>{const r=await Venus.tns.save(JSON.parse(JSON.stringify(Venus.doc)));let s='';r.bytes.forEach(b=>s+=String.fromCharCode(b));return[btoa(s),r.left]}"
OPEN = """async s=>{const d=await Venus.tns.open(Uint8Array.from(atob(s),c=>c.charCodeAt(0)),'x.tns');Venus.openDoc(d);const P=d.problems[0],S=P.pages.map(p=>p.panes[0].state);
return{apps:P.pages.map(p=>p.panes[0].app),rows:S[0].rows.map(r=>r.s),html:S[1].html,cells:S[2].cells,fns:S[3].fns.map(f=>f.name),x1:S[3].win.x1,q:[S[4].prompt,S[4].set.opts,S[4].key.pick],g:P.vars.g.src}}"""


def tns(g):
    new(g, 'calc'); J(g, BUILD); w(g, 400)
    data, left = J(g, SAVE)
    ok('T1', 'a new document is written as .tns and what cannot go is named', base64.b64decode(data)[:6] == b'*TIMLP' and left == ['1.6 Geometry'], left)
    r = J(g, OPEN, data)
    ok('T2', 'it opens again with the same content', r['apps'] == ['calc', 'notes', 'sheet', 'graph', 'question'] and r['rows'] == ['solve(x^2=9,x)'] and 'Speed' in r['html'] and r['cells'].get('1,1') == '-7' and r['cells'].get('3,0') == '=sum(b1:b2)' and r['fns'] == ['f1'] and r['x1'] == 5 and r['q'] == ['Which is a vector?', ['Speed', 'Velocity'], [1]] and r['g'] == '9.81', r)
    J(g, "()=>{Venus.doc.problems[0].pages[1].panes[0].state.html='<p>Edited here</p>';Venus.commit()}")
    data, left = J(g, SAVE); r = J(g, OPEN, data)
    ok('T3', 'open, edit, save, reopen keeps the edit and the rest', 'Edited here' in r['html'] and r['rows'] == ['solve(x^2=9,x)'] and r['g'] == '9.81' and left == [], (r, left))
    bad = J(g, "async()=>{const o=[];for(const b of [new Uint8Array(0),new Uint8Array(50),new TextEncoder().encode('*TIMLP0500'+'x'.repeat(200))]){try{await Venus.openBytes('a.tns',b);o.push('opened')}catch(e){o.push(e.message)}}return o}")
    ok('T4', 'damaged files are refused with a reason', 'opened' not in bad and all(bad), bad)


QUIZ = """()=>{const q=o=>{const p=Venus.newPage('question');Object.assign(p.panes[0].state,o);return p};Venus.doc.name='Quiz';
Venus.doc.problems[0].pages=[q({type:'choice',prompt:'2+2?',set:{opts:['3','4'],multi:false},key:{pick:[1]},mode:'exam',marks:2}),q({type:'expr',prompt:'Expand (x+1)^2',set:{},key:{t:'x^2+2x+1'},mode:'exam',marks:3}),q({type:'text',prompt:'Why?',set:{},key:{t:'because'},mode:'exam',marks:5})];
Venus.doc.at=[0,0,0];Venus.emit('render');Venus.commit()}"""


def lesson(g):
    new(g, 'question'); J(g, QUIZ); w(g, 300)
    g.locator('#menubar button', has_text='Tools').click(); g.locator('.pop .mi', has_text='Save a student copy').click()
    with g.expect_download() as dl: g.locator('dialog .primary').click()
    sc = json.load(open(dl.value.path())); q = [x['panes'][0]['state'] for x in sc['problems'][0]['pages']]
    ok('Q1', 'the student copy has no exam answers', all(s['locked'] and s['key'] == {} for s in q), q)
    td = tempfile.mkdtemp()

    def answer(name, *r):
        c = json.loads(json.dumps(sc)); c['settings']['student'] = name
        for pg, a in zip(c['problems'][0]['pages'], r): pg['panes'][0]['state']['resp'] = a
        f = os.path.join(td, name + '.venus'); json.dump(c, open(f, 'w')); return f
    fs = [answer('Asha Rai', {'pick': [1]}, {'t': '(1+x)^2'}, {'t': 'it is'}), answer('Bikram Oli', {'pick': [0]}, {'t': 'x^2+1'}, {})]
    g.locator('#wsw button', has_text='Class').click(); g.locator('.rempty .btn').click()
    g.locator('dialog input').fill('Grade 8 A'); g.locator('dialog textarea').fill('Asha Rai\nBikram Oli\nChandra Lama'); g.locator('dialog .primary').click(); w(g)
    ok('C1', 'class with three students', g.locator('.person').count() == 3)
    with g.expect_file_chooser() as fc: g.locator('.rhead .btn', has_text='Add returned files').click()
    fc.value.set_files(fs); w(g, 500); g.locator('dialog .primary').click(); w(g, 700)
    ok('C2', 'returned files are matched and marked', g.locator('.marks tbody tr').count() == 3 and '1 of 2 right' in g.locator('.qbn').first.inner_text(), g.locator('#room').inner_text()[:400])
    g.locator('.mk-hand .mkb').first.click(); g.locator('dialog input').fill('4'); g.locator('dialog .primary').click(); w(g)
    ok('C3', 'a written answer is marked by hand', '9 / 10' in g.locator('.marks tbody tr').first.inner_text(), g.locator('.marks tbody tr').first.inner_text())
    g.locator('.rhead .btn', has_text='Save marks').click(); w(g, 500)
    g.reload(); g.wait_for_selector('body.ready'); g.locator('#wsw button', has_text='Portfolio').click(); w(g)
    ok('C4', 'marks reach the portfolio and survive a reload', g.locator('.pf input').first.input_value() == '9', g.locator('.pf').inner_text())
    r = J(g, "async()=>{const z=Venus.zip([{name:'नोट.txt',bytes:new TextEncoder().encode('hello')}]);const b=new Uint8Array(await z.arrayBuffer());let s='';b.forEach(x=>s+=String.fromCharCode(x));return btoa(s)}")
    zf = zipfile.ZipFile(io.BytesIO(base64.b64decode(r)))
    ok('B1', 'bundles are ordinary zip files', zf.testzip() is None and zf.namelist() == ['नोट.txt'], zf.namelist())


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'))

    def fresh(wd=1280, h=800, **k):
        c = b.new_context(viewport={'width': wd, 'height': h}, accept_downloads=True, **k); g = c.new_page(); g.set_default_timeout(8000)
        g.on('console', lambda x: errs.append(x.text) if x.type == 'error' else None); g.on('pageerror', lambda e: errs.append(str(e)[:400]))
        g.goto(URL); g.wait_for_selector('body.ready'); w(g, 300); return g

    for part in [handheld, moved, algebra, storage, tns, lesson]:
        g = fresh()
        try: part(g)
        except Exception as e: ok(part.__name__, 'stopped early', False, str(e)[:450])
        g.context.close()
    m = fresh(390, 844, has_touch=True, is_mobile=True); m.evaluate("()=>Venus.setView({preview:'computer'})"); bad = []
    for s in ['Content', 'Class', 'Documents', 'Review', 'Portfolio']:
        m.locator('#wsw button', has_text=s).tap(); w(m)
        if J(m, '()=>document.documentElement.scrollWidth>innerWidth+1'): bad.append(s)
    ok('R1', 'phone: nothing overflows in any workspace', not bad, bad); m.context.close()
    for wh in [(1024, 700), (1440, 900), (1920, 1080)]:
        k = fresh(*wh)
        o = J(k, "()=>{const l=[...document.querySelectorAll('.hk')].at(-1).getBoundingClientRect(),b=document.querySelector('#bezel').getBoundingClientRect(),r=document.querySelector('#work').getBoundingClientRect();return[l.bottom<=innerHeight,b.left>=r.left-1,b.right<=r.right+1,b.bottom<=r.bottom+1]}")
        ok('R2', f'{wh}: handheld fits', all(o), o); k.context.close()
    ok('Z1', 'no console errors', not errs, errs[:5]); b.close()

print(f'\n{sum(res)} passed, {len(res) - sum(res)} failed')
sys.exit(0 if all(res) else 1)
