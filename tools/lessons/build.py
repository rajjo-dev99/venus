"""Turns spec.js and the photos into .tns lessons, using Venus itself to write the files.
Run a server in the app folder first:  python3 -m http.server 8123
Then:  python3 tools/lessons/build.py      (needs playwright, Pillow and Google Chrome)"""
import base64, io, json, os, sys
from PIL import Image, ImageOps
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.dirname(os.path.dirname(HERE)); OUT = os.path.join(APP, 'lessons'); os.makedirs(OUT, exist_ok=True)
credits = json.load(open(os.path.join(HERE, 'photos', 'credits.json'), encoding='utf-8'))
photos = {}
for k in credits:
    im = ImageOps.exif_transpose(Image.open(os.path.join(HERE, 'photos', k + '.jpg'))).convert('RGB'); c = credits[k].get('crop')
    if c: w, h = im.size; im = im.crop((int(c[0] * w), int(c[1] * h), int(c[2] * w), int(c[3] * h)))
    big = ImageOps.fit(im, (420, 280), Image.LANCZOS); b = io.BytesIO(); big.save(b, 'JPEG', quality=88); photos[k] = {'src': 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode(), 'credit': credits[k]}
    ImageOps.fit(im, (360, 240), Image.LANCZOS).save(os.path.join(OUT, k + '.jpg'), quality=80)
JS = open(os.path.join(HERE, 'make.js'), encoding='utf-8').read()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome'); g = b.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e)))
    g.goto('http://127.0.0.1:8123/'); g.wait_for_selector('body.ready'); g.wait_for_timeout(1000); g.add_script_tag(path=os.path.join(HERE, 'spec.js')); g.add_script_tag(content=JS)
    index = []
    for i in range(g.evaluate('LESSONS.length')):
        r = g.evaluate('async ([i, ph]) => makeLesson(LESSONS[i], ph)', [i, photos]); 
        if r['left']: sys.exit(r['meta']['id'] + ' left out: ' + str(r['left']))
        open(os.path.join(OUT, r['meta']['file']), 'wb').write(base64.b64decode(r['b64'])); open(os.path.join(OUT, r['meta']['id'] + '.js'), 'w').write('VenusLesson(%s,"%s");\n' % (json.dumps(r['meta']['id']), r['b64'])); index.append(r['meta']); print(r['meta']['file'], len(r['b64']) * 3 // 4096, 'KB', r['meta']['pages'], 'pages')
    open(os.path.join(APP, 'js', 'lessons-list.js'), 'w', encoding='utf-8').write('/* written by tools/lessons/build.py */\nVenus.lessonList = ' + json.dumps(index, ensure_ascii=False, indent=0) + ';\n'); print(er)
