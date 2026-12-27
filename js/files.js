/* Files: choosing several at once, zip packages, and a larger store (IndexedDB) for lesson bundles. */
(function (G) {
'use strict';
const { el } = G;
/* files as { name, bytes } */
G.pickFiles = (accept, many) => new Promise(done => { const i = el('input'); i.type = 'file'; if (accept) i.accept = accept; i.multiple = !!many; i.hidden = true; document.body.append(i); i.addEventListener('change', async () => { const l = [...i.files]; i.remove(); done(await G.readFiles(l)); }); i.addEventListener('cancel', () => { i.remove(); done([]); }); i.click(); });
G.readFiles = async list => { const out = []; for (const f of list) { if (f.size > 6e7) { G.toast(f.name + ' is larger than 60 MB, so it was left out'); continue; } try { out.push({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) }); } catch (e) { G.toast(f.name + ' couldn’t be read'); } } return out; };
G.size = n => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB' : (n / 1048576).toFixed(1) + ' MB';

/* ---------- zip: written without compression, read with it ---------- */
const TAB = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; }); const crc = b => { let c = 0xFFFFFFFF; for (const x of b) c = TAB[(c ^ x) & 255] ^ c >>> 8; return (c ^ 0xFFFFFFFF) >>> 0; };
G.zip = files => {
  const parts = [], dir = []; let at = 0; const t = new Date(), time = t.getHours() << 11 | t.getMinutes() << 5 | t.getSeconds() >> 1, date = (t.getFullYear() - 1980) << 9 | (t.getMonth() + 1) << 5 | t.getDate();
  for (const f of files) { const n = new TextEncoder().encode(f.name), h = new DataView(new ArrayBuffer(30)), c = crc(f.bytes), put = (v, o) => { v.setUint16(o, 0x0800, true); v.setUint16(o + 2, 0, true); v.setUint16(o + 4, time, true); v.setUint16(o + 6, date, true); v.setUint32(o + 8, c, true); v.setUint32(o + 12, f.bytes.length, true); v.setUint32(o + 16, f.bytes.length, true); v.setUint16(o + 20, n.length, true); }; h.setUint32(0, 0x04034B50, true); h.setUint16(4, 20, true); put(h, 6); const d = new DataView(new ArrayBuffer(46)); d.setUint32(0, 0x02014B50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); put(d, 8); d.setUint32(42, at, true); parts.push(h.buffer, n, f.bytes); dir.push(d.buffer, n); at += 30 + n.length + f.bytes.length; }
  const size = dir.reduce((s, b) => s + (b.byteLength || b.length), 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054B50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true); return new Blob([...parts, ...dir, e.buffer], { type: 'application/zip' });
};
G.unzip = async b => {
  const v = new DataView(b.buffer, b.byteOffset, b.length), bad = () => { throw new Error('This isn’t a zip file Venus can read'); }; let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054B50) e--; if (e < 0) bad(); const n = v.getUint16(e + 10, true), out = []; let p = v.getUint32(e + 16, true), total = 0; if (n > 2000) bad();
  for (let i = 0; i < n; i++) { if (p + 46 > b.length || v.getUint32(p, true) !== 0x02014B50) bad(); const how = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), us = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true), name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl)); p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); if (name.endsWith('/')) continue; total += us; if (total > 2e8) throw new Error('That package is too large to open here'); const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true); let d = b.slice(s, s + cs); if (how === 8) d = new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); else if (how) bad(); out.push({ name: name.split(/[\\/]/).pop(), bytes: d }); } return out;
};

/* ---------- larger things kept on this device ---------- */
const memory = new Map(), spare = new Map();
G.bundles = {
  async all() { const r = await G.db('bundles', 'readonly', s => s.getAll()); return (r || [...memory.values()]).sort((a, b) => a.name.localeCompare(b.name)); },
  async save(b) { b.changed = Date.now(); if (await G.db('bundles', 'readwrite', s => s.put(b)) === null) { memory.set(b.id, b); G.toast('This browser won’t keep the bundle after you close the page. Save it to a file.'); } G.keepData(); }, async remove(id) { memory.delete(id); await G.db('bundles', 'readwrite', s => s.delete(id)); }
};
G.files = { async get(k) { const v = await G.db('files', 'readonly', s => s.get(k)); return v || spare.get(k) || null; }, async put(k, v) { spare.set(k, v); try { if (await G.db('files', 'readwrite', s => s.put(v, k)) !== null) spare.delete(k); } catch (e) { G.toast(e.message); } }, async del(k) { spare.delete(k); await G.db('files', 'readwrite', s => s.delete(k)); } };

/* ---------- a folder on this device that Venus keeps documents in, as ordinary files ---------- */
const F = G.folder = { handle: null, state: 'none', names: {} }; let timer = 0; const todo = new Set();
F.can = () => 'showDirectoryPicker' in self;
F.load = async () => { try { const f = await G.files.get('folder'); if (!f || !f.handle) return; F.handle = f.handle; F.names = f.names || {}; F.state = await F.handle.queryPermission({ mode: 'readwrite' }) === 'granted' ? 'on' : 'ask'; } catch (e) { F.state = 'none'; } G.emit('folder'); };
const remember = () => G.files.put('folder', { handle: F.handle, names: F.names });
F.choose = async () => { let h; try { h = await self.showDirectoryPicker({ mode: 'readwrite', id: 'venus' }); } catch (e) { if (e.name === 'AbortError') return false; throw new Error('This view doesn’t allow folders. Open Venus from its own web address in Chrome or Edge.'); } F.handle = h; F.names = {}; F.state = 'on'; await remember(); G.library().forEach(d => todo.add(d.id)); await F.sync(); G.emit('folder'); return true; };
F.wake = async () => { if (F.state !== 'ask') return; try { F.state = await F.handle.requestPermission({ mode: 'readwrite' }) === 'granted' ? 'on' : 'ask'; } catch (e) { F.state = 'ask'; } if (F.state === 'on') await F.sync(); G.emit('folder'); };
F.stop = async () => { F.handle = null; F.state = 'none'; F.names = {}; await G.files.del('folder'); G.emit('folder'); };
F.mark = id => { if (F.state === 'none') return; todo.add(id); clearTimeout(timer); timer = setTimeout(() => F.sync(), 1500); };
F.sync = async () => { if (F.state !== 'on') return; for (const id of [...todo]) { const d = G.loadStored(id); todo.delete(id); if (!d) continue; try { let n = F.names[id]; const want = G.fileName(d.name); if (!n || n.want !== want) { let f = want + '.venus', i = 2; const used = new Set(Object.entries(F.names).filter(([k]) => k !== id).map(([, v]) => v.file)); while (used.has(f)) f = `${want} ${i++}.venus`; if (n && n.file !== f) { try { await F.handle.removeEntry(n.file); } catch (e) { /* moved or deleted by the person */ } } n = F.names[id] = { want, file: f }; await remember(); } const w = await (await F.handle.getFileHandle(n.file, { create: true })).createWritable(); await w.write(JSON.stringify({ ...await G.pack(d), app: 'Venus' })); await w.close(); } catch (e) { todo.add(id); F.state = 'ask'; G.emit('folder'); return; } } };
/* a document that came from a calculator carries its original file along, so nothing in it is lost */
const b64 = b => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
G.pack = async d => { if (!d.tns) return d; const b = await G.files.get('tns:' + d.tns.id); return b ? { ...d, tnsFile: b64(b) } : d; };
G.unpack = async o => { const d = G.validate(o); if (d.tns) { const id = d.id; if (typeof o.tnsFile === 'string' && o.tnsFile.length < 8e7) { try { const s = atob(o.tnsFile); await G.files.put('tns:' + id, Uint8Array.from(s, c => c.charCodeAt(0))); d.tns.id = id; } catch (e) { delete d.tns; } } else { const b = await G.files.get('tns:' + d.tns.id); if (b) { await G.files.put('tns:' + id, b); d.tns.id = id; } else delete d.tns; } } return d; };
/* open whatever file this is */
G.openBytes = async (name, bytes) => { const ext = (name.match(/\.([^.]+)$/) || ['', ''])[1].toLowerCase(), head = String.fromCharCode(...bytes.subarray(0, 6)); if (ext === 'tns' || head === '*TIMLP') return G.tns.open(bytes, name); let o; try { o = JSON.parse(new TextDecoder().decode(bytes)); } catch (e) { throw new Error(name + ' isn’t a Venus or TI-Nspire document'); } return G.unpack(o); };
G.toTns = async d => { const r = await G.tns.save(d); if (r.left.length) { const l = G.el('ul', '', ...r.left.map(q => G.el('li', '', q))); const v = await G.dialog({ title: 'Some parts stay in Venus only', text: 'A TI-Nspire document can’t hold these from Venus yet. Everything else is saved.', body: l, ok: 'Save the rest' }); if (!v) return null; } return r.bytes; };
})(self.Venus);
