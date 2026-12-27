/* Ready-made lessons for Grades 7 to 10. Each is a .tns file in the lessons folder; opening one makes an editable copy. */
(function (G) {
'use strict';
const { el } = G, got = new Map(), wait = new Map();
self.VenusLesson = (id, b64) => { const s = atob(b64), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); got.set(id, b); };
const bytes = l => got.has(l.id) ? Promise.resolve(got.get(l.id)) : wait.get(l.id) || (() => { const p = new Promise((ok, no) => { const n = document.createElement('script'); n.src = `lessons/${l.id}.js`; n.onload = () => got.has(l.id) ? ok(got.get(l.id)) : no(new Error('That lesson couldn’t be read')); n.onerror = () => { wait.delete(l.id); n.remove(); no(new Error('That lesson couldn’t be loaded. Check that the lessons folder is next to the app.')); }; document.head.append(n); }); wait.set(l.id, p); return p; })();
const open = async l => { try { const b = await bytes(l); if (document.body.classList.contains('content')) G.workspace(''); G.openDoc(await G.openBytes(l.file, b)); G.toast('This is your own copy. Change anything you like.'); } catch (e) { console.warn(e); G.toast(e.message); } };
const save = async l => { try { if (await G.saveFile(l.file, new Blob([await bytes(l)]))) G.toast('Saved ' + l.file); } catch (e) { console.warn(e); G.toast(e.message); } };
G.lessons = { list: () => G.lessonList || [], bytes, open, save,
  pick() {
    const L = G.lessons.list(), box = el('div', 'simgrid lessons'), seg = el('div', 'simareas'), cards = []; let shut;
    L.forEach(l => { const i = el('img'); i.src = `lessons/${l.pic}.jpg`; i.alt = l.alt || ''; i.loading = 'lazy'; const c = el('article', 'lescard', i, el('b', '', l.title), el('span', '', `Grade ${l.g}, ${l.unit}`), el('small', '', `${l.pages} pages, ${l.asks} questions. Simulations: ${l.sims.join(', ')}.`), el('div', 'lesbtn', G.btn({ text: 'Open', cls: 'primary sm', title: `Open ${l.title}`, act: () => { shut(null); open(l); } }), G.btn({ icon: 'save', text: 'Download .tns', cls: 'sm', title: `Download ${l.title} as .tns`, act: () => save(l) }))); cards.push([l, c]); box.append(c); });
    ['All', 7, 8, 9, 10].forEach((a, i) => { const b = G.btn({ text: i ? 'Grade ' + a : a, pressed: !i, act: () => { seg.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); cards.forEach(([l, c]) => { c.hidden = i > 0 && l.g !== a; }); box.scrollTop = 0; } }); seg.append(b); });
    G.dialog({ title: 'Lessons for Grades 7 to 10', cls: 'full', body: el('div', '', el('div', 'simtop', seg), box, el('p', 'quiet simweb', 'Based on the units of Nepal’s CDC science and technology textbooks. Opening a lesson makes your own copy, so you can change every page.')), ok: false, ready: (d, close) => { shut = close; } });
  }
};
})(self.Venus);
