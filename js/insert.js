/* Adding things to a document: pictures, questions, Python programs and simulations, on a new page or beside what's
   already on this one. Also turns pictures into the bitmaps a TI-Nspire document keeps them in. */
(function (G) {
'use strict';
const { el } = G;
G.isPic = s => /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s || '');
/* pictures are kept at up to twice the width of the calculator's screen, so they stay sharp and documents stay small */
G.picture = async bytes => {
  let b; try { b = await createImageBitmap(new Blob([bytes])); } catch (e) { const u = URL.createObjectURL(new Blob([bytes], { type: /^\s*<(\?xml|svg)/.test(new TextDecoder().decode(bytes.slice(0, 80))) ? 'image/svg+xml' : '' })), i = new Image(); i.src = u; try { await i.decode(); } catch (z) { throw new Error('That file isn’t a picture Venus can open. Use PNG, JPEG, GIF, WebP, BMP or SVG.'); } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); } b = i; }
  const W = b.width || b.naturalWidth || 400, H = b.height || b.naturalHeight || 300, k = Math.min(1, 640 / W, 640 / H), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
  const p = c.toDataURL('image/png'), j = c.toDataURL('image/jpeg', 0.88); return { src: p.length < j.length * 1.3 ? p : j, w: c.width, h: c.height };
};
/* 16-bit bitmap, laid out like the ones in TI documents, and a name made from its content */
G.toBmp = async src => {
  const i = new Image(); i.src = src; await i.decode(); const w = i.naturalWidth, h = i.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, w, h).data, row = Math.ceil(w * 2 / 4) * 4, b = new Uint8Array(66 + row * h), v = new DataView(b.buffer);
  b[0] = 66; b[1] = 77; v.setUint32(2, b.length, true); v.setUint32(10, 66, true); v.setUint32(14, 52, true); v.setInt32(18, w, true); v.setInt32(22, h, true); v.setUint16(26, 1, true); v.setUint16(28, 16, true); v.setUint32(30, 3, true); v.setUint32(34, row * h, true); v.setUint32(54, 0xF800, true); v.setUint32(58, 0x07E0, true); v.setUint32(62, 0x001F, true);
  for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { const k = (y * w + q) * 4; v.setUint16(66 + (h - 1 - y) * row + q * 2, (d[k] >> 3) << 11 | (d[k + 1] >> 2) << 5 | d[k + 2] >> 3, true); }
  let n = ''; for (const s of [0x811c9dc5, 0x1234567, 0x9e3779b9, 0x5bd1e995]) { let a = s; for (let q = 0; q < b.length; q++) a = Math.imul(a ^ b[q], 0x01000193) >>> 0; n += a.toString(16).padStart(8, '0'); } return { bytes: b, name: n.toUpperCase() + '.BMP', w, h };
};
const TYPES = 'image/png,image/jpeg,image/gif,image/webp,image/bmp,image/svg+xml';
const ready = async (bytes, name) => { try { return { ...await G.picture(bytes), name: String(name || '').replace(/\.\w+$/, '').slice(0, 60) }; } catch (e) { G.toast(e.message); return null; } };
G.pickImage = async () => { const f = (await G.pickFiles(TYPES))[0]; return f ? ready(f.bytes, f.name) : null; };
const place = async (bytes, name) => {
  const p = await ready(bytes, name); if (!p) return; let m = G.ui.active(); if (!(m && m.api && m.api.picture)) { G.ui.addPage('notes'); m = G.ui.active(); } await m.api.picture(p);
};
G.insertImage = async () => { const f = (await G.pickFiles(TYPES))[0]; if (f) await place(f.bytes, f.name); };
G.placeImage = place;

/* question kinds, multiple choice first */
const QK = [['Multiple Choice, One Answer', 'choice', { opts: ['', '', '', ''], multi: false }], ['Multiple Choice, Several Answers', 'choice', { opts: ['', '', '', ''], multi: true }], ['True or False', 'choice', { opts: ['True', 'False'], multi: false }], '-', ['Explanation', 'text'], ['Short Text', 'match'], ['Number', 'number'], ['Expression', 'expr'], ['Equation', 'eq'], ['Coordinate Points', 'points'], ['Points on a Graph', 'drop'], ['Lists', 'lists'], ['Chemistry', 'chem'], ['Label a Picture', 'label'], ['Mark a Picture', 'spot']];
const ask = (t, set) => { const s = G.question.blank(); s.type = t; s.set = JSON.parse(JSON.stringify(set || G.question.fresh(t))); G.ui.addPage('question', s); };
G.insertItems = () => [
  { label: 'Image…', icon: 'camera', act: G.insertImage },
  { label: 'Question', icon: 'question', items: QK.map(q => q === '-' ? '-' : { label: q[0], act: () => ask(q[1], q[2]) }) },
  { label: 'Python', icon: 'code', items: G.code.pyItems() },
  { label: 'Simulation…', icon: 'probe', act: () => G.sims.pick() }
];
G.placeItems = () => [['here', 'On this page, beside what’s there'], ['new', 'On a new page']].map(([k, n]) => ({ label: n, checked: G.beside === (k === 'here'), act: () => { G.beside = k === 'here'; G.toast(k === 'here' ? 'New items now go beside what’s on this page, up to four' : 'New items now go on a new page'); } }));
G.beside = false;

/* a picture behind a graph or a drawing, placed in the graph's own units */
G.backdrop = (st, paint, view) => {
  let img = null, of = ''; const get = () => { const b = st.back; if (!b || !G.isPic(b.src)) return null; if (of !== b.src) { of = b.src; img = new Image(); img.src = of; img.decode().then(paint, () => {}); } return img.complete && img.naturalWidth ? img : null; };
  const setup = async () => { const b = st.back, v = await G.dialog({ title: 'Picture', fields: [{ id: 'x', label: 'Centre, x', value: +b.x.toPrecision(4) }, { id: 'y', label: 'Centre, y', value: +b.y.toPrecision(4) }, { id: 'w', label: 'Width', value: +b.w.toPrecision(4) }, { id: 'f', label: 'Strength', type: 'select', value: String(b.f), options: [['1', 'Full'], ['0.6', 'Medium'], ['0.3', 'Faint']] }], onok: v => ![v.x, v.y, v.w].every(q => String(q).trim() && isFinite(+q)) ? 'Use numbers' : +v.w > 0 ? undefined : 'Use a width above zero' }); if (v) { Object.assign(b, { x: +v.x, y: +v.y, w: +v.w, f: +v.f }); paint(); G.commit(); } };
  return {
    draw(c, X, Y) { const i = get(), b = st.back; if (!i) return; const w = X(b.x + b.w / 2) - X(b.x - b.w / 2), h = w * b.r; c.save(); c.globalAlpha = b.f; c.drawImage(i, X(b.x) - w / 2, Y(b.y) - h / 2, w, h); c.restore(); },
    add(p) { const v = view(), r = p.h / p.w; st.back = { src: p.src, r, x: v.x, y: v.y, w: Math.min(v.w * .7, v.h * .8 / r), f: 1 }; paint(); G.commit(); },
    menu: () => ({ label: 'Picture', items: [{ label: st.back ? 'Change Picture…' : 'Add Picture…', act: G.insertImage }, { label: 'Position and Size…', disabled: !st.back && 'Add a picture first', act: setup }, { label: 'Remove Picture', disabled: !st.back && 'Add a picture first', act: () => { delete st.back; paint(); G.commit(); } }] })
  };
};
})(self.Venus);
