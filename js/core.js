/* Document model, storage, undo, calculation queue, and shared interface pieces. */
(function (root) {
'use strict';
const E = root.VenusEngine, { el } = root.VenusMath;
const APP = 'Venus', VERSION = 1, KEY = 'venus:v1:';
const uid = () => Math.random().toString(36).slice(2, 9);
const G = root.Venus = { APP, VERSION, el, uid, apps: {}, order: [], target: null, listeners: {} };
G.on = (e, f) => { (G.listeners[e] = G.listeners[e] || []).push(f); };
G.emit = (e, ...a) => (G.listeners[e] || []).forEach(f => f(...a));

/* ---------- icons (drawn for this app) ---------- */
const P = {
  calc: 'M4 3h12v14H4zM4 7.5h12M7 11h1.5M11.5 11H13M7 14h1.5M11.5 14H13', graph: 'M3 3v14h14M4.5 14.5C7 14.5 7 6 10 6s3 5 6.5 5', geo: 'M3 16h14L6 4zM3 16', sheet: 'M3 4h14v12H3zM3 8h14M3 12h14M8 4v12', stats: 'M3 17h14M5 17v-5M8.5 17V7M12 17V4M15.5 17v-8', notes: 'M5 3h7l3 3v11H5zM7.5 9h5M7.5 12h5', probe: 'M8 3h4M9 3v5l-4.5 8h11L11 8V3M6.5 13h7',
  code: 'M7 6l-4 4 4 4M13 6l4 4-4 4M11.500 4l-3 12', question: 'M4 3h12v14H4zM8 8c0-3 4-3 4 0 0 1.500-2 1.500-2 3M10 13.500h.01', graph3: 'M10 3v9M10 12L3 16M10 12l7 4M4.500 9c2-3 4 1 5.500-1s3.500-3 5.500 0', device: 'M5 2h10v16H5zM7 4.500h6v5H7zM7.500 12h.01M10 12h.01M12.500 12h.01M7.500 15h.01M10 15h.01M12.500 15h.01', link: 'M8 12l4-4M9 6l2-2a3 3 0 014.500 4.500L13 11M11 14l-2 2a3 3 0 01-4.500-4.500L7 9', bundle: 'M3 7l7-4 7 4v7l-7 4-7-4zM3 7l7 4 7-4M10 11v7', send: 'M10 14V4M6 8l4-4 4 4M4 14v3h12v-3', get: 'M10 4v10M6 10l4 4 4-4M4 14v3h12v-3', refresh: 'M15.500 7A6 6 0 104 10M16 3v4h-4M4.500 13A6 6 0 0016 10', print: 'M6 8V3h8v5M6 14H3V8h14v6h-3M6 12h8v5H6z', screen: 'M3 4h14v10H3zM7 17h6M10 14v3', new: 'M5 3h7l3 3v11H5zM10 8.5v5M7.5 11h5', open: 'M3 6h5l1.5 2H17v8H3z', save: 'M4 4h10l2 2v10H4zM7 4v4h5V4M7 16v-5h6v5', undo: 'M8 5L4 9l4 4M4 9h8a4 4 0 010 8h-2', redo: 'M12 5l4 4-4 4M16 9H8a4 4 0 000 8h2', cut: 'M6.5 13.5L14 4M13.5 13.5L6 4M5.5 13a2 2 0 100 4 2 2 0 000-4M14.5 13a2 2 0 100 4 2 2 0 000-4', copy: 'M7 7h9v10H7zM4 13V3h9', paste: 'M5 4h10v13H5zM8 3h4v3H8z',
  add: 'M10 4v12M4 10h12', var: 'M7 4C4 8 4 12 7 16M13 4c3 4 3 8 0 12M8 8l4 4M12 8l-4 4', layout: 'M3 4h14v12H3zM10 4v12', camera: 'M3 6h3l1.5-2h5L14 6h3v10H3zM10 8a3 3 0 100 6 3 3 0 000-6', prev: 'M12 5l-5 5 5 5', next: 'M8 5l5 5-5 5', up: 'M5 12l5-5 5 5', down: 'M5 8l5 5 5-5', tools: 'M4 6h12M4 10h12M4 14h12M8 4.5v3M13 8.5v3M6.5 12.5v3', pages: 'M3 3h6v6H3zM11 3h6v6h-6zM3 11h6v6H3zM11 11h6v6h-6z', keys: 'M3 5h14v10H3zM6 8h.01M10 8h.01M14 8h.01M6 11h8', book: 'M4 4h5l1 1 1-1h5v11h-5l-1 1-1-1H4zM10 5v11', folder: 'M3 5h5l1.5 2H17v8H3z',
  close: 'M5 5l10 10M15 5L5 15', more: 'M4 10h.01M10 10h.01M16 10h.01', menu: 'M3 5h14M3 10h14M3 15h14', eye: 'M2 10s3-5 8-5 8 5 8 5-3 5-8 5-8-5-8-5M10 8a2 2 0 100 4 2 2 0 000-4', hide: 'M3 3l14 14M5 6.5C3 8 2 10 2 10s3 5 8 5c1.4 0 2.600-.4 3.700-1M8 5.200C8.600 5 9.300 5 10 5c5 0 8 5 8 5s-.7 1.200-2 2.500', trash: 'M4 6h12M8 6V4h4v2M6 6l1 11h6l1-11', zoomin: 'M9 4a5 5 0 100 10A5 5 0 009 4M13 13l4 4M9 7v4M7 9h4', zoomout: 'M9 4a5 5 0 100 10A5 5 0 009 4M13 13l4 4M7 9h4', home: 'M3 10l7-6 7 6M5 9v7h10V9', trace: 'M3 14c4 0 4-8 7-8s3 5 7 5M10 3v14', table: 'M3 4h14v12H3zM3 8h14M10 4v12', list: 'M4 6h1M4 10h1M4 14h1M8 6h8M8 10h8M8 14h8', play: 'M6 4l10 6-10 6z', stop: 'M5 5h10v10H5z', select: 'M5 3l10 7-4.500 1L13 16l-2 1-2.300-5L5 15z', check: 'M4 10l4 4 8-9', gear: 'M10 7a3 3 0 100 6 3 3 0 000-6M10 2.500v2M10 15.500v2M2.500 10h2M15.500 10h2M4.700 4.700l1.400 1.400M13.900 13.900l1.400 1.400M4.700 15.300l1.400-1.400M13.900 6.100l1.400-1.400', approx: 'M4 8c2-3 4-3 6-1s4 2 6-1M4 14c2-3 4-3 6-1s4 2 6-1', bold: 'M6 4h5a3 3 0 010 6H6zM6 10h6a3 3 0 010 6H6z', italic: 'M9 4h6M5 16h6M12 4L8 16', under: 'M6 4v6a4 4 0 008 0V4M5 17h10', sup: 'M4 7l6 8M10 7l-6 8M13 4.500c0-2 3-2 3 0 0 1-3 2-3 3.500h3', sub: 'M4 4l6 8M10 4l-6 8M13 13.500c0-2 3-2 3 0 0 1-3 2-3 3.500h3', bullets: 'M4 6h.01M4 10h.01M4 14h.01M8 6h8M8 10h8M8 14h8', head: 'M5 4v12M14 4v12M5 10h9', math: 'M4 5h7M4 5l4 5-4 5h7M13 8l4 5M17 8l-4 5'
};
G.icon = (n, cls) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 20 20'); s.setAttribute('class', 'ic ' + (cls || '')); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', P[n] || P.more); s.append(p); return s; };
G.btn = (o) => { const b = el('button', 'btn ' + (o.cls || '')); b.type = 'button'; if (o.icon) b.append(G.icon(o.icon)); if (o.text) b.append(el('span', '', o.text)); if (o.title) { b.title = o.title; b.setAttribute('aria-label', o.title); } if (o.pressed !== undefined) b.setAttribute('aria-pressed', o.pressed); if (o.disabled) b.disabled = true; if (o.act) b.addEventListener('click', e => o.act(e, b)); if (o.keep) b.addEventListener('mousedown', e => e.preventDefault()); return b; };

/* ---------- documents ---------- */
const DEF = { angle: 'rad', mode: 'auto', complex: 'real', digits: 6, fix: -1, exp: 'norm', base: 'dec', size: 'fit', zoom: 100, weight: 2, cas: 'on', student: '' };
G.newPage = app => ({ id: uid(), layout: 'one', panes: [app ? { app, state: G.apps[app].init() } : { app: null, state: {} }] });
G.newDoc = (name, app) => ({ v: VERSION, id: uid(), name: name || 'Untitled', settings: { ...DEF, ...G.prefs() }, problems: [{ id: uid(), name: '', vars: {}, pages: [G.newPage(app)] }], at: [0, 0, 0] });
G.docs = []; G.cur = 0;
/* Everything is kept on this device, in the browser's own database (IndexedDB). A copy sits in memory so reads are instant.
   What hasn't reached the database when the page closes waits in localStorage and is put back on the next start. */
let db = null, live = false; const mem = new Map(), dirty = new Set(), LS = { get: k => { try { return root.localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { root.localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del: k => { try { root.localStorage.removeItem(k); } catch (e) { /* unavailable */ } } };
const openDb = () => db || (db = new Promise(ok => { let r; try { r = root.indexedDB.open('venus', 1); } catch (e) { return ok(null); } r.onupgradeneeded = () => { for (const n of ['kv', 'files']) r.result.createObjectStore(n); r.result.createObjectStore('bundles', { keyPath: 'id' }); }; r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = r.onblocked = () => ok(null); }));
/* Until December 2026 this program was called Luna, and its database too. The first start copies that database here, in one step; the old one is left alone. */
const bringOver = async d => {
  if (LS.get('venus:moved')) return; const old = await new Promise(ok => { let r; try { r = root.indexedDB.open('luna'); } catch (e) { return ok(null); } r.onupgradeneeded = () => r.transaction.abort(); r.onsuccess = () => ok(r.result); r.onerror = e => { e.preventDefault(); ok(null); }; });
  if (old) {
    const names = ['kv', 'files', 'bundles'].filter(n => old.objectStoreNames.contains(n)), all = {}; if (names.length) await new Promise((ok, no) => { const t = old.transaction(names, 'readonly'); names.forEach(n => { const s = t.objectStore(n), k = s.getAllKeys(), v = s.getAll(); v.onsuccess = () => { all[n] = k.result.map((q, i) => [q, v.result[i]]); }; }); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); }); old.close();
    if (names.length) await new Promise((ok, no) => { const t = d.transaction(names, 'readwrite'); names.forEach(n => { const s = t.objectStore(n); all[n].forEach(([k, v]) => { const h = s.getKey(k); h.onsuccess = () => { if (h.result === undefined) { if (n === 'bundles') s.put(v); else s.put(v, k); } }; }); }); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); });
  }
  LS.set('venus:moved', '1');
};
G.db = async (name, mode, f) => { const d = await openDb(); if (!d) return null; return new Promise((ok, no) => { let q; const t = d.transaction(name, mode); try { q = f(t.objectStore(name)); } catch (e) { return no(e); } t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(new Error('This device has no room left for that')); }); };
const send = (k, v) => { dirty.add(k); const done = ok => { if (ok && mem.get(k) === v) dirty.delete(k); if (!ok) { G.stored = false; G.emit('saved', false); } }; G.db('kv', 'readwrite', s => v === undefined ? s.delete(k) : s.put(v, k)).then(r => done(r !== null || live), () => done(false)); };
const store = { get: k => mem.has(k) ? mem.get(k) : null, set(k, v) { if (mem.get(k) === v) return live || LS.get(KEY + k) === v; mem.set(k, v); if (live) { send(k, v); return true; } return LS.set(KEY + k, v); }, del(k) { mem.delete(k); if (live) send(k, undefined); else LS.del(KEY + k); }, keys: () => [...mem.keys()],
  async load() {
    const d = await openDb(); live = !!d; if (d) { try { await bringOver(d); } catch (e) { console.warn('Earlier documents were not copied; trying again next time', e); } const [k, v] = await Promise.all([G.db('kv', 'readonly', s => s.getAllKeys()), G.db('kv', 'readonly', s => s.getAll())]); k.forEach((n, i) => mem.set(n, v[i])); }
    try { for (const w of ['luna:waiting', 'venus:waiting']) { const wait = JSON.parse(LS.get(w) || '{}'); for (const k in wait) { mem.set(k, wait[k]); if (live) send(k, wait[k]); } LS.del(w); } for (const old of ['ganit:v1:', 'luna:v1:', live ? KEY : '']) if (old) Object.keys(root.localStorage).filter(k => k.startsWith(old)).forEach(k => { const n = k.slice(old.length), v = LS.get(k); if (!mem.has(n)) { mem.set(n, v); if (live) send(n, v); } LS.del(k); }); if (!live) Object.keys(root.localStorage).filter(k => k.startsWith(KEY)).forEach(k => mem.set(k.slice(KEY.length), LS.get(k))); } catch (e) { /* storage is switched off */ }
  },
  park() { if (!live || !dirty.size) return; const o = {}; dirty.forEach(k => { if (mem.has(k)) o[k] = mem.get(k); }); LS.set('venus:waiting', JSON.stringify(o)); }
};
root.addEventListener('pagehide', () => store.park()); document.addEventListener('visibilitychange', () => { if (document.hidden) store.park(); });
/* ask the browser never to clear this storage by itself */
G.keepData = async () => { try { return navigator.storage && navigator.storage.persist ? await navigator.storage.persisted() || await navigator.storage.persist() : false; } catch (e) { return false; } };
G.store = store;
G.setStyle = s => { E.STYLE.fix = Number.isInteger(s.fix) ? s.fix : -1; E.STYLE.exp = s.exp || 'norm'; E.STYLE.base = s.base || 'dec'; };
G.prefs = () => { try { return JSON.parse(store.get('prefs') || '{}'); } catch (e) { return {}; } };
Object.defineProperties(G, {
  s: { get: () => G.scratch || G.docs[G.cur] }, doc: { get: () => G.s.doc },
  prob: { get: () => G.doc.problems[G.doc.at[0]] }, page: { get: () => G.prob.pages[G.doc.at[1]] }, pane: { get: () => G.page.panes[G.doc.at[2]] || G.page.panes[0] }
});
const APPS = () => new Set(Object.keys(G.apps));
G.validate = d => { // check a document that came from a file; returns a clean copy or throws
  const bad = m => { throw new Error(m || 'This file isn’t a ' + APP + ' document'); }, str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  if (!d || typeof d !== 'object' || !Array.isArray(d.problems) || !d.problems.length) bad(); if (d.v > VERSION) bad('This document was made with a newer version'); const ok = APPS();
  const probs = d.problems.slice(0, 50).map(p => {
    const vars = {}; for (const k in p.vars || {}) { const v = p.vars[k]; if (/^[\w.α-ωΑ-Ω]{1,40}$/.test(k) && k !== '__proto__' && v && typeof v.src === 'string') { vars[k] = { src: v.src }; if (Array.isArray(v.params)) vars[k].params = v.params.map(String); if (v.link) vars[k].link = String(v.link); if (v.lock) vars[k].lock = 1; if (v.lib === 'pub' || v.lib === 'priv') vars[k].lib = v.lib; } }
    return { id: uid(), name: str(p.name, 80), vars, ...(Number.isInteger(p.src) ? { src: p.src } : {}), pages: (Array.isArray(p.pages) && p.pages.length ? p.pages : [G.newPage()]).slice(0, 200).map(q => ({ id: uid(), layout: G.LAYOUTS[q.layout] ? q.layout : 'one', ...(Array.isArray(q.split) && q.split.length === 2 && q.split.every(v => v >= .2 && v <= .8) ? { split: q.split } : {}), panes: (Array.isArray(q.panes) ? q.panes : []).slice(0, 4).map(a => { if (!a || !ok.has(a.app)) return { app: null, state: {} }; const base = G.apps[a.app].init(), st = a.state && typeof a.state === 'object' ? a.state : {}; for (const k in base) if (st[k] !== undefined && typeof st[k] === typeof base[k] && Array.isArray(st[k]) === Array.isArray(base[k])) base[k] = st[k]; const o = { app: a.app, state: base }, S = a.src; if (Array.isArray(S) && S.length === 3 && S.every(Number.isInteger)) o.src = S; if (a.fixed) o.fixed = true; if (Array.isArray(a.miss)) o.miss = a.miss.slice(0, 9).map(q => str(q, 60)); return o; }) })) };
  });
  probs.forEach(p => p.pages.forEach(q => { while (q.panes.length < G.LAYOUTS[q.layout].n) q.panes.push({ app: null, state: {} }); }));
  const s = { ...DEF }; for (const k in DEF) if (d.settings && typeof d.settings[k] === typeof DEF[k]) s[k] = d.settings[k]; if (!['rad', 'deg', 'grad'].includes(s.angle)) s.angle = 'rad'; if (!['auto', 'exact', 'approx'].includes(s.mode)) s.mode = 'auto'; if (!['real', 'rect', 'polar'].includes(s.complex)) s.complex = 'real'; if (!['on', 'off'].includes(s.cas)) s.cas = 'on'; s.student = str(s.student, 80); if (!['norm', 'sci', 'eng'].includes(s.exp)) s.exp = 'norm'; if (!['dec', 'hex', 'bin'].includes(s.base)) s.base = 'dec'; if (!(Number.isInteger(s.fix) && s.fix >= -1 && s.fix <= 12)) s.fix = -1; s.digits = Math.max(1, Math.min(14, Math.round(s.digits)));
  const tns = d.tns && typeof d.tns.id === 'string' ? { tns: { id: str(d.tns.id, 40), name: str(d.tns.name, 120) } } : {}; return { v: VERSION, id: uid(), ...tns, name: str(d.name, 80) || 'Untitled', settings: s, problems: probs, at: [0, 0, 0] };
};
G.textOf = m => root.VenusMath.serial(m || []);
G.LAYOUTS = { one: { n: 1, name: 'One panel' }, lr: { n: 2, name: 'Side by side' }, tb: { n: 2, name: 'Top and bottom' }, l2: { n: 3, name: 'One left, two right' }, t2: { n: 3, name: 'One top, two below' }, r2: { n: 3, name: 'Two left, one right' }, b2: { n: 3, name: 'Two top, one below' }, quad: { n: 4, name: 'Four panels' } };
const wrap = doc => ({ doc, last: JSON.stringify(doc), undo: [], redo: [], dirty: false });
/* The Scratchpad: two pages, Calculate and Graph, that belong to no document and keep their own variables. */
let pad = null; G.scratchPages = () => { const d = G.newDoc('Scratchpad', 'calc'); d.id = 'scratchpad'; d.problems[0].pages.push(G.newPage('graph')); return d; };
G.openScratch = () => { if (G.scratch) return; G.flush(); if (!pad) { let d = null; try { d = G.validate(JSON.parse(store.get('scratch'))); } catch (e) { /* first time */ } if (!d || d.problems[0].pages.length !== 2) d = G.scratchPages(); d.id = 'scratchpad'; d.name = 'Scratchpad'; pad = wrap(d); } G.scratch = pad; bump(); G.emit('render'); };
G.closeScratch = quiet => { if (!G.scratch) return; G.persist(); G.scratch = null; bump(); if (!quiet) G.emit('render'); };
G.scratchSettings = o => { if (!pad) { G.openScratch(); G.closeScratch(true); } Object.assign(pad.doc.settings, o); pad.last = JSON.stringify(pad.doc); store.set('scratch', pad.last); };
G.clearScratch = () => { const at = pad ? pad.doc.at : [0, 0, 0]; pad = wrap(G.scratchPages()); pad.doc.at = at; if (G.scratch) G.scratch = pad; store.set('scratch', JSON.stringify(pad.doc)); bump(); };
G.openDoc = doc => { G.closeScratch(true); const i = G.docs.findIndex(s => s.doc.id === doc.id); if (i >= 0) G.cur = i; else { G.docs.push(wrap(doc)); G.cur = G.docs.length - 1; } bump(); G.persist(); G.emit('render'); };
G.closeDoc = i => { G.persist(); G.closeScratch(true); G.docs.splice(i, 1); if (!G.docs.length) G.docs.push(wrap(G.newDoc())); G.cur = Math.min(G.cur > i ? G.cur - 1 : G.cur, G.docs.length - 1); bump(); G.persist(); G.emit('render'); };
G.persist = () => { let ok = true; if (pad) ok = store.set('scratch', JSON.stringify(pad.doc)); for (const s of G.docs) ok = store.set('doc:' + s.doc.id, JSON.stringify({ ...s.doc, saved: s.doc.saved || Date.now() })) && ok; store.set('open', JSON.stringify({ ids: G.docs.map(s => s.doc.id), cur: G.cur })); if (!ok && !G.warned) { G.warned = true; G.toast('This browser isn’t letting ' + APP + ' keep your work. Use File, then Save.'); } G.stored = ok; G.emit('saved', ok); };
let saveT = 0; G.touch = () => { clearTimeout(saveT); saveT = setTimeout(() => { if (G.docs.length) { G.doc.saved = Date.now(); G.persist(); if (!G.scratch) G.folder.mark(G.doc.id); } }, 500); };
G.flush = () => { clearTimeout(saveT); if (G.docs.length) G.persist(); };
G.commit = () => { const s = G.s, now = JSON.stringify(s.doc); if (now === s.last) return; if (Math.abs(now.length - s.last.length) < 60) { const bare = d => JSON.stringify({ ...d, at: 0, saved: 0 }); if (bare(s.doc) === bare(JSON.parse(s.last))) { s.last = now; return; } } s.undo.push(s.last); if (s.undo.length > 80) s.undo.shift(); s.redo = []; s.last = now; G.touch(); G.emit('commit'); };
G.moved = () => { const s = G.s, o = JSON.parse(s.last); if (o.problems[s.doc.at[0]] && o.problems[s.doc.at[0]].pages[s.doc.at[1]]) { o.at = s.doc.at; s.last = JSON.stringify(o); } G.touch(); }; // turning a page isn't an edit, but undo should stay on the page
const travel = (a, b) => { const s = G.s; if (!s[a].length) return; s[b].push(s.last); s.last = s[a].pop(); s.doc = JSON.parse(s.last); if (!s.doc.problems[s.doc.at[0]] || !s.doc.problems[s.doc.at[0]].pages[s.doc.at[1]]) s.doc.at = [0, 0, 0]; bump(); G.touch(); G.emit('render'); };
G.undo = () => travel('undo', 'redo'); G.redo = () => travel('redo', 'undo');
G.library = () => store.keys().filter(k => k.startsWith('doc:')).map(k => { try { const d = JSON.parse(store.get(k)); return { id: d.id, name: d.name, saved: d.saved || 0, pages: d.problems.reduce((n, p) => n + p.pages.length, 0) }; } catch (e) { return null; } }).filter(Boolean).sort((a, b) => b.saved - a.saved);
G.loadStored = id => { try { const d = JSON.parse(store.get('doc:' + id)); return d && d.problems ? d : null; } catch (e) { return null; } };
G.boot = () => { let o = null; try { o = JSON.parse(store.get('open')); } catch (e) { /* first visit */ } const ds = o && o.ids ? o.ids.map(G.loadStored).filter(Boolean) : []; ds.forEach(d => { d.settings = { ...DEF, ...d.settings }; G.docs.push(wrap(d)); }); G.cur = Math.max(0, Math.min(o ? o.cur : 0, G.docs.length - 1)); return !!ds.length; };

/* ---------- variables ---------- */
let version = 0, cached = null; const bump = () => { version++; cached = null; }; G.bump = bump;
G.ctx = () => { // evaluation context with parsed variables, rebuilt only after a change
  if (cached) return cached; const vars = {}; for (const k in G.prob.vars) vars[k] = { src: G.prob.vars[k].src, params: G.prob.vars[k].params }; const s = G.doc.settings; G.setStyle(s); return (cached = E.newCtx({ vars, angle: s.angle, mode: s.mode, complex: s.complex, digits: s.digits }));
};
G.setVars = (set, del, from) => { let ch = false; const V = G.prob.vars; for (const k in set || {}) { const v = set[k], o = V[k]; if (o && o.lock && v.lock === undefined) continue; if (o && o.src === v.src && (v.lock === undefined || !!v.lock === !!o.lock) && String(o.params) === String(v.params)) continue; V[k] = { ...v }; ch = true; } for (const k of del || []) if (V[k]) { delete V[k]; ch = true; } if (ch) { bump(); G.emit('vars', from); } return ch; };
G.fnOf = (src, names) => E.compile(src, names, G.ctx());
G.now = (src, o) => E.evaluate(src, { ...pick(), mode: 'approx', ...(o || {}) }); // numeric, immediate
const pick = () => { const s = G.doc.settings; return { vars: G.prob.vars, angle: s.angle, mode: s.cas === 'off' ? 'approx' : s.mode, complex: s.complex, digits: s.digits }; };
G.listVal = name => { const v = G.prob.vars[name]; if (!v || v.params || v.src[0] !== '{') return null; const c = G.ctx().vars[name]; if (!c.list) { try { c.list = E.parse(v.src).a.map(x => { try { return x.t === 'q' ? x.v : E.isConst(x) ? E.cnum(x)[0] : NaN; } catch (e) { return NaN; } }); } catch (e) { c.list = []; } } return c.list; };
G.listNames = () => Object.keys(G.prob.vars).filter(k => k !== 'ans' && !G.prob.vars[k].params && G.prob.vars[k].src[0] === '{').sort();
G.freeName = b => { let i = 1; while (G.prob.vars[b + i]) i++; return b + i; };

/* ---------- calculation queue ---------- */
const LIMIT = 20000; let worker = null, ready = false, busy = null, queue = [], main = false;
const WORKER_URL = 'js/worker.js';
function start() {
  ready = false; try { worker = new Worker(WORKER_URL); worker.onmessage = e => { if (e.data.ready) { ready = true; G.engineReady = true; G.emit('engine', true); return next(); } if (busy && e.data.id === busy.id && !('res' in e.data)) { const b = busy, q = e.data; if (q.tell) b.io.tell(q.tell); else Promise.resolve(b.io.ask(q.q)).then(v => { if (busy === b) worker.postMessage({ reply: q.ask, v }); }); return; } if (busy && e.data.id === busy.id) { const b = busy; clearTimeout(b.t); busy = null; b.done(e.data.res); next(); } }; const w = worker; setTimeout(() => { if (!ready && worker === w) { w.terminate(); worker = null; useMain(); } }, 15000); worker.onerror = e => { e.preventDefault(); if (!ready) { worker = null; useMain(); } }; } catch (e) { worker = null; useMain(); }
}
function useMain() { // opened from disk: browsers block workers there, so calculate in the page
  if (main) return; main = true; const s = document.createElement('script'); s.src = 'vendor/algebrite.js'; s.onload = () => { E.setAlgebra(root.Algebrite); ready = G.engineReady = true; G.emit('engine', true); next(); }; s.onerror = () => G.toast('The algebra engine couldn’t load. Reload the page to try again.'); document.head.append(s);
}
function next() { if (busy || !queue.length || !ready) return; busy = queue.shift(); if (main) { const b = busy; if (b.io) { E.runProgram(b.src, b.opts, q => new Promise((ok, no) => { if (b.stop) return no(new Error('Stopped')); b.no = no; if (q.io === 'breathe') return setTimeout(() => b.stop ? no(new Error('Stopped')) : ok()); Promise.resolve(b.io.ask(q)).then(ok); }), q => b.io.tell(q)).then(r => { busy = null; b.done(b.stop ? { ok: false, error: 'Stopped' } : r); next(); }); return; } setTimeout(() => { busy = null; b.done(E.evaluate(b.src, b.opts)); next(); }); return; } if (!busy.io) busy.t = setTimeout(() => stop('That took too long, so it was stopped'), LIMIT); worker.postMessage({ id: busy.id, src: busy.src, opts: busy.opts, prog: !!busy.io }); }
function stop(msg) { if (!busy) return; if (main) { busy.stop = true; if (busy.no) busy.no(new Error('Stopped')); return; } const b = busy; clearTimeout(b.t); busy = null; worker.terminate(); start(); b.done({ ok: false, error: msg }); }
/* with algebra turned off, a document works like a numeric calculator */
const CASFN = new Set('solve csolve zeros czeros expand texpand simplify completesquare propfrac taylor limit tangentline normalline impdif'.split(' ')); const NOCAS = 'Algebra is turned off in this document';
const numericOnly = src => { let bad = null; try { const a = E.parse(src, E.knownIn(G.prob.vars)); if (E.some(a, n => n.t === 'c' && (CASFN.has(n.n) || n.n === 'integral' && n.a.length < 4))) bad = NOCAS; } catch (e) { /* the engine reports it */ } return bad; };
G.calc = (src, o) => new Promise(done => { if (G.doc.settings.cas === 'off') { const bad = numericOnly(src), d0 = done; if (bad) return done({ ok: false, error: bad }); done = r => { if (r.ok && r.value && !Object.keys(r.set || {}).length) { const f = E.syms(r.value).filter(n => n[0] !== '$'); if (f.length) r = { ok: false, error: `“${f[0]}” has no value` }; } d0(r); }; } const p = pick(), vars = {}; let src2 = src; for (const k in p.vars) vars[k] = { src: p.vars[k].src, params: p.vars[k].params, ...(p.vars[k].lock ? { lock: 1 } : {}) }; const { io, ...rest } = o || {}; try { src2 = G.libraries(src, vars); } catch (e) { return done({ ok: false, error: e.message }); } src = src2; const prog = E.programCall(src, vars); if (prog && !io) return done({ ok: false, error: 'Run programs in a Calculator page or in the Scratchpad' }); queue.push({ id: uid(), src, opts: { ...p, vars, ...rest }, done, io: prog ? io : null }); next(); });
G.running = () => !!(busy && busy.io);
G.cancel = () => stop('Stopped'); start();

/* ---------- typing into whatever is active ---------- */
const isField = t => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA');
G.setTarget = t => { G.target = t; };
document.addEventListener('focusin', e => { const t = e.target; if (isField(t) && !t.closest('.dialog') && !/checkbox|radio|range|color|file/.test(t.type)) G.target = t; else if (t.isContentEditable) G.target = t; });
const TEXT = { frac: ['/', 0], sup: ['^()', 1], sqrt: ['√()', 1], root: ['root(,)', 2], abs: ['abs()', 1], int: ['∫(,x)', 3], dint: ['∫(,x,,)', 4], diff: ['d(,x)', 3], diff2: ['d(,x,2)', 5], sum: ['Σ(,k,1,)', 6], prod: ['Π(,k,1,)', 6], lim: ['limit(,x,)', 4], log: ['log(,)', 2], mat: ['[,;,]', 5], cases: ['piecewise(,,,)', 4], sys: ['{,}', 2] };
const PYT = { '^()': ['**', 0], '^2': ['**2', 0], '√()': ['sqrt()', 1], 'π': ['pi', 0], 'ᴇ': ['e', 0], '≤': ['<=', 0], '≥': ['>=', 0], '≠': ['!=', 0], '→': ['=', 0], ':=': ['=', 0], 'e^': ['exp()', 1], '−': ['-', 0], '·': ['*', 0] };
const typeInto = (t, s, back) => { if (t.dataset && t.dataset.py && PYT[s]) [s, back] = PYT[s]; t.focus(); if (isField(t)) { const a = t.selectionStart == null ? t.value.length : t.selectionStart, b = t.selectionEnd == null ? a : t.selectionEnd; t.setRangeText(s, a, b, 'end'); const p = a + s.length - (back || 0); try { t.setSelectionRange(p, p); } catch (e) { /* number inputs */ } t.dispatchEvent(new Event('input', { bubbles: true })); } else document.execCommand('insertText', false, s); };
G.send = k => { // k: {ins}, {fn}, {tpl, a, b} or {key}
  const top = G.os && G.os.top(); if (top && top.dialog) { G.dialogText = 1; top.key(k.ins !== undefined ? k.ins : k.fn ? k.fn + '(' : k.type || (k.tpl ? TEXT[k.tpl][0] : '')); G.dialogText = 0; return; }
  let t = G.target; if (!t || t.node && !t.node.isConnected || t.tagName && !t.isConnected) { G.emit('needtarget'); t = G.target; if (!t || t.node && !t.node.isConnected || t.tagName && !t.isConnected) return G.toast('Tap a place to type first'); }
  if (t.node) { t.focus(); if (k.ins !== undefined) t.insert(k.ins); else if (k.type) t.type(k.type); else if (k.fn) t.fn(k.fn); else if (k.tpl) t.template(k.tpl, k.a, k.b); else if (k.key) t.key(new KeyboardEvent('keydown', { key: k.key, ctrlKey: !!k.ctrl, shiftKey: !!k.shift })); return; }
  if (k.ins !== undefined || k.type) return typeInto(t, k.ins !== undefined ? k.ins : ({ '-': '-', '*': '*', '/': '/' }[k.type] || k.type)); if (k.fn) return typeInto(t, k.fn + '()', 1); if (k.tpl) return typeInto(t, ...TEXT[k.tpl]);
  if (k.key === 'Backspace') { t.focus(); if (isField(t)) { const a = t.selectionStart, b = t.selectionEnd; if (a === b && a > 0) t.setRangeText('', a - 1, a, 'end'); else t.setRangeText('', a, b, 'end'); t.dispatchEvent(new Event('input', { bubbles: true })); } else document.execCommand('delete'); return; }
  if (isField(t) && /^Arrow(Left|Right)$/.test(k.key)) { t.focus(); if (!t.dispatchEvent(new KeyboardEvent('keydown', { key: k.key, bubbles: true, cancelable: true }))) return; const p = Math.max(0, t.selectionStart + (k.key === 'ArrowLeft' ? -1 : 1)); t.focus(); t.setSelectionRange(p, p); return; }
  t.focus(); const ev = new KeyboardEvent('keydown', { key: k.key, bubbles: true, cancelable: true, ctrlKey: !!k.ctrl }); if (t.dispatchEvent(ev) && k.key === 'Enter' && t.isContentEditable) document.execCommand('insertParagraph');
};

/* ---------- popups, dialogs, messages ---------- */
let pop = null, lastFocus = null;
G.closePop = back => { if (!pop) return false; const p = pop; pop = null; p.remove(); document.querySelectorAll('[aria-expanded=true]').forEach(b => b.setAttribute('aria-expanded', 'false')); if (back && lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true }); return true; };
document.addEventListener('pointerdown', e => { if (pop && !pop.contains(e.target) && !(e.target.closest && e.target.closest('[aria-expanded=true]'))) G.closePop(); }, true);
G.popup = (node, at, o) => { // at: element or {x,y}
  G.closePop(); lastFocus = document.activeElement; pop = el('div', 'pop ' + (o && o.cls || ''), node); document.body.append(pop);
  const w = pop.offsetWidth, h = pop.offsetHeight, W = innerWidth, H = innerHeight, r = at.getBoundingClientRect ? at.getBoundingClientRect() : { left: at.x, right: at.x, top: at.y, bottom: at.y };
  let x = Math.max(8, Math.min(r.left, W - w - 8)), y = r.bottom + 4; if (y + h > H - 8) y = r.top - h - 4 >= 8 ? r.top - h - 4 : Math.max(8, H - h - 8); pop.style.left = x + 'px'; pop.style.top = y + 'px'; if (at.setAttribute) at.setAttribute('aria-expanded', 'true'); return pop;
};
/* items: {label, act, hint, checked, disabled (reason), items, icon} or '-' or {title} */
G.menuList = (items, o) => {
  o = o || {}; const box = el('div', 'menu'); box.setAttribute('role', 'menu');
  const fill = (list, title, back) => {
    box.replaceChildren(); if (back) { const b = el('button', 'mi mback'); b.type = 'button'; b.append(G.icon('prev'), el('span', '', title)); b.addEventListener('click', () => { back(); }); b.addEventListener('mousedown', e => e.preventDefault()); box.append(b); }
    list.filter(Boolean).forEach(i => {
      if (i === '-') return box.append(el('hr')); if (i.title) return box.append(el('div', 'mtitle', i.title));
      const b = el('button', 'mi'); b.type = 'button'; b.setAttribute('role', i.checked !== undefined ? 'menuitemcheckbox' : 'menuitem'); if (i.checked !== undefined) b.setAttribute('aria-checked', !!i.checked);
      b.append(el('span', 'mk', i.checked ? G.icon('check') : i.icon ? G.icon(i.icon) : null), el('span', 'ml', i.label)); if (i.hint) b.append(el('span', 'mh', i.hint)); if (i.items) b.append(G.icon('next', 'mn'));
      if (i.disabled) { b.setAttribute('aria-disabled', 'true'); if (typeof i.disabled === 'string') { b.append(el('span', 'mwhy', i.disabled)); b.title = i.disabled; } }
      b.addEventListener('mousedown', e => e.preventDefault());
      b.addEventListener('click', () => { if (i.disabled) return; if (i.items) { fill(i.items, i.label, () => fill(list, title, back)); first(); return; } if (!o.stay) G.closePop(); i.act(); if (o.after) o.after(); }); box.append(b);
    });
  };
  const all = () => [...box.querySelectorAll('.mi')], first = () => { if (o.focus !== false) { const f = all()[0]; if (f) f.focus(); } };
  box.addEventListener('keydown', e => { const a = all(), i = a.indexOf(document.activeElement); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); a[(i + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length].focus(); } else if (e.key === 'ArrowRight' && a[i] && a[i].querySelector('.mn')) { e.preventDefault(); e.stopPropagation(); a[i].click(); } else if (e.key === 'ArrowLeft' && a[0].classList.contains('mback')) { e.preventDefault(); e.stopPropagation(); a[0].click(); } else if (/^\d$/.test(e.key)) { const t = a.filter(q => !q.classList.contains('mback'))[+e.key - 1]; if (t) { e.preventDefault(); t.click(); } } });
  fill(items); box.first = first; return box;
};
G.menu = (items, at) => { const m = G.menuList(items); G.popup(m, at); m.first(); };
let toastT = 0; G.toast = m => { const t = document.getElementById('toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 4200); };
/* dialog({title, fields:[{id,label,type,value,options,hint}], body, ok, onok(values) -> error text | undefined}) */
G.dialog = o => new Promise(done => {
  G.closePop(); const back = document.activeElement, d = el('dialog', 'dialog ' + (o.cls || '')), f = el('form'); f.method = 'dialog'; f.noValidate = true; const h = el('h2', '', o.title); h.id = 'dlg-' + uid(); d.setAttribute('aria-labelledby', h.id);
  f.append(el('header', '', h, G.btn({ icon: 'close', title: 'Close', act: () => close(null) }))); const b = el('div', 'dbody'); if (o.text) b.append(el('p', '', o.text)); if (o.body) b.append(o.body); const get = {};
  for (const x of o.fields || []) { const id = 'f-' + uid(); let i; if (x.type === 'select') { i = el('select'); x.options.forEach(q => { const [v, l] = Array.isArray(q) ? q : [q, q]; const n = el('option', '', l); n.value = v; i.append(n); }); i.value = x.value; } else { i = el('input'); i.type = x.type || 'text'; if (x.type === 'checkbox') i.checked = x.value; else i.value = x.value === undefined ? '' : x.value; if (x.placeholder) i.placeholder = x.placeholder; i.autocomplete = 'off'; i.spellcheck = false; } i.id = id; get[x.id] = () => x.type === 'checkbox' ? i.checked : i.value; const l = el('label', '', x.label); l.htmlFor = id; const r = el('div', 'field' + (x.type === 'checkbox' ? ' check' : ''), ...(x.type === 'checkbox' ? [i, l] : [l, i])); if (x.hint) r.append(el('small', '', x.hint)); b.append(r); }
  const er = el('p', 'derr'); er.setAttribute('role', 'alert'); b.append(er); f.append(b); if (o.ok !== false) { const ft = el('footer'); if (o.cancel !== false) ft.append(G.btn({ text: typeof o.cancel === 'string' ? o.cancel : 'Cancel', act: () => close(null) })); const ok = el('button', 'btn primary' + (o.danger ? ' danger' : ''), el('span', '', o.ok || 'OK')); ok.type = 'submit'; ft.append(ok); f.append(ft); }
  const inside = G.ui && G.ui.hh && G.ui.hh() && !o.big && !/wide|full/.test(o.cls || '') && !document.body.classList.contains('content') && !document.querySelector('dialog:modal'); let layer = null;
  const close = v => { if (!d.isConnected && !layer) return; if (layer) { const l = layer; layer = null; G.os.pop(l); done(v); return; } d.close(); d.remove(); if (back && back.isConnected) back.focus({ preventScroll: true }); done(v); };
  f.addEventListener('submit', e => { e.preventDefault(); const v = {}; for (const k in get) v[k] = get[k](); const m = o.onok && o.onok(v); if (typeof m === 'string') { er.textContent = m; return; } close(v); });
  d.addEventListener('cancel', e => { e.preventDefault(); close(null); }); d.addEventListener('keydown', e => e.stopPropagation()); d.append(f); const first = () => { const i = b.querySelector('input,select,textarea') || f.querySelector('footer .primary'); if (i) { i.focus({ preventScroll: true }); if (i.select) i.select(); } };
  if (!inside) { document.body.append(d); d.showModal(); if (o.ready) o.ready(d, close); return first(); }
  /* on the calculator's screen: the keypad works in it */
  const scrim = el('div', 'tmw dim', d); d.classList.add('inside'); d.setAttribute('open', ''); d.setAttribute('role', 'dialog'); let last = null; d.addEventListener('focusin', e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) last = e.target; });
  layer = { node: scrim, dialog: true, modal: true, close, gone: () => { if (layer) { layer = null; done(null); } }, key: (k, e) => {
    const t = d.contains(document.activeElement) ? document.activeElement : last, field = t && /INPUT|TEXTAREA/.test(t.tagName) && !/checkbox|radio/.test(t.type), all = [...d.querySelectorAll('input,select,textarea,button')].filter(n => !n.disabled && n.offsetParent && !n.closest('header'));
    if (/^(home|scratch|doc)$/.test(k)) { close(null); return false; } if (k === 'esc') { close(null); return true; } if (k === 'enter' && t && t.tagName === 'BUTTON' && t.type !== 'submit') { t.click(); return true; } if (k === 'enter' || k === 'click') { if (t && t.type === 'checkbox' && k === 'click') t.checked = !t.checked; else f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { cancelable: true })); return true; }
    if (k === 'tab') { const n = all[(all.indexOf(t) + (e && e.shiftKey ? all.length - 1 : 1)) % all.length]; if (n) { n.focus(); if (n.select) n.select(); } return true; } if (t && t.tagName === 'SELECT' && /^(up|down|left|right)$/.test(k)) { if (e) return false; t.selectedIndex = Math.max(0, Math.min(t.options.length - 1, t.selectedIndex + (/up|left/.test(k) ? -1 : 1))); t.dispatchEvent(new Event('change', { bubbles: true })); return true; }
    if (e) return false; if (t && t.type === 'checkbox') { t.checked = !t.checked; return true; } if (field) { if (k === 'up' || k === 'down') { const n = all[(all.indexOf(t) + (k === 'up' ? all.length - 1 : 1)) % all.length]; if (n) n.focus(); } else if (k === 'left' || k === 'right') { const p = Math.max(0, t.selectionStart + (k === 'left' ? -1 : 1)); t.setSelectionRange(p, p); } else if (k === 'del') { const a = t.selectionStart, z = t.selectionEnd; t.setRangeText('', a === z ? Math.max(0, a - 1) : a, z, 'end'); t.dispatchEvent(new Event('input', { bubbles: true })); } else { const s = k === 'space' ? ' ' : k; if (s.length < 3 || G.dialogText) { t.setRangeText(s, t.selectionStart, t.selectionEnd, 'end'); t.dispatchEvent(new Event('input', { bubbles: true })); } } } return true;
  } }; G.os.push(layer); if (o.ready) o.ready(d, close); first();
});
G.confirm = (title, text, ok) => G.dialog({ title, text, ok, danger: true }).then(v => v !== null);

/* ---------- files ---------- */
G.saveFile = async (name, data, type) => {
  const blob = data instanceof Blob ? data : new Blob([data], { type: type || 'text/plain' });
  if (root.claude && root.claude.use) { try { const dl = await root.claude.use('downloads'); if (dl) { await dl.save({ filename: name, data: blob }); return true; } } catch (e) { G.toast('The file wasn’t saved'); return false; } G.toast('Saving files isn’t available in this view'); return false; }
  const a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true;
};
G.pickFile = accept => new Promise(done => { const i = el('input'); i.type = 'file'; i.accept = accept; i.hidden = true; document.body.append(i); i.addEventListener('change', () => { const f = i.files[0]; i.remove(); if (!f) return done(null); if (f.size > 2e7) { G.toast('That file is too large'); return done(null); } const r = new FileReader(); r.onload = () => done({ name: f.name, text: r.result }); r.onerror = () => { G.toast('That file couldn’t be read'); done(null); }; r.readAsText(f); }); i.addEventListener('cancel', () => { i.remove(); done(null); }); i.click(); });
G.fileName = s => (s || 'Untitled').replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'Untitled';
G.copyText = async s => { try { await navigator.clipboard.writeText(s); G.toast('Copied'); return true; } catch (e) { const t = el('textarea'); t.value = s; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); G.toast(ok ? 'Copied' : 'Copying isn’t allowed here'); return ok; } };

/* ---------- canvas helpers shared by the graphing pages ---------- */
G.INKS = ['--c1', '--c2', '--c3', '--c4', '--c5', '--c6'];
G.css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
G.palette = () => { const o = {}; for (const k of ['--page', '--ink', '--mute', '--rule', '--grid', '--hair', '--sel', ...G.INKS]) { const d = G.probe || (G.probe = document.body.appendChild(el('span', 'colorprobe'))); d.style.color = `var(${k})`; o[k] = getComputedStyle(d).color; } return o; };
G.fit = (cv, box) => { const r = box.getBoundingClientRect(), d = Math.min(3, root.devicePixelRatio || 1), w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height)); if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + 'px'; cv.style.height = h + 'px'; } const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); return { c, w, h }; };
G.step = (span, px, want) => { const raw = span / Math.max(1, px / (want || 60)), p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };
G.num = (v, d) => { v = Math.abs(v) < 1e-12 ? 0 : v; return E.fmt(v, d || G.doc.settings.digits).replace('-', '−'); };
G.rgba = (c, a) => { const m = c.match(/[\d.]+/g); return /^rgb/.test(c) ? `rgba(${m[0]},${m[1]},${m[2]},${a})` : c; };
/* pan, wheel and pinch on a canvas; h: {down(p,e)->true to claim, move, up, pan(dx,dy), zoom(f,p), tap(p,e)} */
G.gestures = (cv, h) => {
  const pts = new Map(); let claimed = false, moved = 0, start = null; const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => { if (e.button > 0) return; cv.focus({ preventScroll: true }); const p = pos(e); pts.set(e.pointerId, p); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } moved = 0; start = p; claimed = pts.size === 1 && !!(h.down && h.down(p, e)); });
  cv.addEventListener('pointermove', e => { const p = pos(e), o = pts.get(e.pointerId); if (!o) { if (h.hover) h.hover(p, e); return; } moved = Math.max(moved, Math.hypot(p.x - start.x, p.y - start.y)); if (pts.size === 2) { const q = [...pts.entries()].find(([k]) => k !== e.pointerId)[1], d0 = Math.hypot(o.x - q.x, o.y - q.y), d1 = Math.hypot(p.x - q.x, p.y - q.y); if (d0 > 10 && d1 > 10) h.zoom(d0 / d1, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }); h.pan((p.x - o.x) / 2, (p.y - o.y) / 2); } else if (claimed) { if (h.move) h.move(p, e); } else if (moved > 4) h.pan(p.x - o.x, p.y - o.y); pts.set(e.pointerId, p); });
  const end = e => { if (!pts.has(e.pointerId)) return; const p = pos(e), one = pts.size === 1; pts.delete(e.pointerId); if (one) { if (claimed) { if (h.up) h.up(p, e, moved); } else if (moved <= 4 && e.type === 'pointerup') { if (h.tap) h.tap(p, e); } else if (h.panned) h.panned(); claimed = false; } };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('pointerleave', () => { if (!pts.size && h.leave) h.leave(); });
  let wt = 0; cv.addEventListener('wheel', e => { e.preventDefault(); h.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.004), pos(e)); clearTimeout(wt); wt = setTimeout(() => h.panned && h.panned(), 300); }, { passive: false });
};
G.savePNG = async (cv, name) => { const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const c = o.getContext('2d'); c.fillStyle = G.palette()['--page']; c.fillRect(0, 0, o.width, o.height); c.drawImage(cv, 0, 0); const b = await new Promise(r => o.toBlob(r, 'image/png')); return G.saveFile(G.fileName(name) + '.png', b, 'image/png'); };
G.swatches = (cur, pick) => { const s = el('div', 'swatches'); G.INKS.forEach((c, i) => { const b = el('button', 'sw' + (cur === i ? ' on' : '')); b.type = 'button'; b.style.background = `var(${c})`; b.setAttribute('aria-label', ['Blue', 'Red', 'Green', 'Orange', 'Purple', 'Black'][i]); b.addEventListener('click', () => pick(i)); s.append(b); }); return s; };
})(self);
