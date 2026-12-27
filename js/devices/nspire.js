/* TI-Nspire calculator link over WebUSB: device details, files, folders and screen pictures.

   The protocol was learned from libnspire (https://github.com/tangrs/libnspire) and tilibs
   (https://github.com/debrouxl/tilibs), both GPL-licensed, so this file is licensed
   GPL-3.0-or-later. The rest of Venus works without it: delete this file and its script tag
   to leave calculator links out. Full licence text: vendor/gpl-3.0.txt */
(function (root) {
'use strict';
const VID = 0x0451, PID = { CX: 0xE012, CX2: 0xE022, CRADLE: 0xE01C };
const HOST = 0x6400, CALC = 0x6401, HEAD = 16, NHEAD = 12;
const u16 = (b, i) => b[i] << 8 | b[i + 1], u32 = (b, i) => (b[i] * 0x1000000) + (b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]), put16 = (b, i, v) => { b[i] = v >> 8 & 255; b[i + 1] = v & 255; }, put32 = (b, i, v) => { put16(b, i, v / 65536); put16(b, i + 2, v % 65536); };
const join = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
class LinkError extends Error { constructor(m, code) { super(m); this.name = 'LinkError'; this.code = code; } }

/* ---------- checks and text ---------- */
function dataSum(d) { let c = 0; for (const b of d) { const t1 = b << 8 | c >> 8; c &= 255; const t2 = (((c & 15) << 4 ^ c) << 8) & 0xFFFF, t3 = t2 >> 5; c = (t3 >> 7 ^ t1 ^ t2 ^ t3) & 0xFFFF; } return c; }
const headSum = b => { let s = 0; for (let i = 0; i < 15; i++) s += b[i]; return s & 255; };
function ones(b) { let a = 0; for (let i = 0; i + 1 < b.length; i += 2) a += b[i] << 8 | b[i + 1]; if (b.length & 1) a += b[b.length - 1] << 8; while (a > 0xFFFF) a = (a >>> 16) + (a & 0xFFFF); return a; }
const str = s => { const t = new TextEncoder().encode(s), o = new Uint8Array(Math.max(9, t.length + 1)); o.set(t); return o; }; // ends in zero, at least 9 bytes
const text = (b, i, padded) => { let e = i; while (e < b.length && b[e]) e++; return { s: new TextDecoder().decode(b.subarray(i, e)), next: padded ? Math.max(e, i + 8) + 1 : e + 1 }; };

/* ---------- packets ---------- */
function pack(p) { const n = p.data.length, big = n >= 255, b = new Uint8Array(HEAD + (big ? 4 : 0) + n); put16(b, 0, 0x54FD); put16(b, 2, HOST); put16(b, 4, p.from); put16(b, 6, CALC); put16(b, 8, p.to); if (big) put32(b, HEAD, n); b.set(p.data, HEAD + (big ? 4 : 0)); put16(b, 10, dataSum(b.subarray(HEAD))); b[12] = big ? 255 : n; b[13] = p.ack || 0; b[14] = p.seq || 0; b[15] = headSum(b); return b; }
function unpack(b) { if (b.length < HEAD || u16(b, 0) !== 0x54FD || headSum(b) !== b[15]) throw new LinkError('The calculator sent something unreadable', 'bad'); const big = b[12] === 255, all = b.subarray(HEAD, HEAD + (big ? 4 + u32(b, HEAD) : b[12])); if (dataSum(all) !== u16(b, 10)) throw new LinkError('A message from the calculator was damaged', 'bad'); return { from: u16(b, 4), to: u16(b, 8), ack: b[13], seq: b[14], data: big ? all.subarray(4) : all }; }
/* how long the message at the start of b is, or 0 when more bytes are needed to tell */
const need = b => b.length < HEAD ? 0 : b[12] !== 255 ? HEAD + b[12] : b.length < HEAD + 4 ? 0 : HEAD + 4 + u32(b, HEAD);

class Link {
  constructor(usb) { this.usb = usb; this.cx2 = usb.productId === PID.CX2; this.sid = 0x4003; this.dst = 0x4003; this.seq = 1; this.nseq = 0; this.ready = false; this.buf = new Uint8Array(0); this.wait = null; this.queue = Promise.resolve(); this.open_ = false; this.max = this.cx2 ? 1440 : 254; this.limit = 10000; }

  /* ---------- raw USB ---------- */
  async open() {
    const d = this.usb; try { await d.open(); } catch (e) { throw new LinkError(/access|denied/i.test(e.message) ? 'The computer won’t let the browser use this calculator. Close any other calculator program, or see “Windows and Linux setup”.' : 'Couldn’t open the calculator: ' + e.message, 'open'); }
    try {
      if (!d.configuration) await d.selectConfiguration(1); try { await d.reset(); } catch (e) { /* not allowed on some systems; the link usually still works */ }
      if (!d.configuration) await d.selectConfiguration(1); const f = d.configuration.interfaces[0], alt = f.alternate || f.alternates[0];
      try { await d.claimInterface(f.interfaceNumber); } catch (e) { throw new LinkError('Another program is using this calculator, or it needs a USB driver. See “Windows and Linux setup”.', 'claim'); }
      const bulk = alt.endpoints.filter(e => e.type === 'bulk'), i = bulk.find(e => e.direction === 'in'), o = bulk.find(e => e.direction === 'out'); if (!i || !o) throw new LinkError('This USB device has no data channels Venus can use', 'ends');
      this.in = i.endpointNumber; this.out = o.endpointNumber; this.size = i.packetSize || 64; this.open_ = true;
      if (!this.cx2) { try { await this.recv(4000); } catch (e) { if (e.code !== 'time') throw e; } } // it asks for an address after a reset
      await this.send({ from: this.sid, to: this.dst, seq: this.cx2 ? 0 : this.seq, data: Uint8Array.of(0x64, 1, 0xFF, 0) }); this.sid = 0x8000;
    } catch (e) { this.open_ = false; try { await d.close(); } catch (x) { /* already closed */ } throw e; }
    return this;
  }
  async close() { this.open_ = false; try { await this.usb.close(); } catch (e) { /* unplugged */ } }
  async chunk(ms) { // one USB read; a read that ran out of time is kept and reused, because WebUSB can’t cancel it
    if (!this.wait) this.wait = this.usb.transferIn(this.in, this.size); let t; const late = new Promise((r, no) => { t = setTimeout(() => no(new LinkError('The calculator didn’t answer. Check that it is on and awake.', 'time')), ms); });
    let r; try { r = await Promise.race([this.wait, late]); } catch (e) { if (e.code !== 'time') { this.wait = null; throw new LinkError('The calculator was disconnected', 'gone'); } throw e; } finally { clearTimeout(t); }
    this.wait = null; if (r.status === 'stall') { await this.usb.clearHalt('in', this.in); return; } if (r.data && r.data.byteLength) this.buf = join(this.buf, new Uint8Array(r.data.buffer, r.data.byteOffset, r.data.byteLength));
  }
  async take(sizer, ms) { const end = Date.now() + (ms || this.limit); for (;;) { const n = sizer(this.buf); if (n && this.buf.length >= n) { const m = this.buf.slice(0, n); this.buf = this.buf.slice(n); return m; } await this.chunk(Math.max(1, end - Date.now())); } }
  async put(b) { let r; try { r = await this.usb.transferOut(this.out, b); } catch (e) { throw new LinkError('The calculator was disconnected', 'gone'); } if (r.status !== 'ok' || r.bytesWritten !== b.length) throw new LinkError('The calculator didn’t accept the message', 'write'); }

  /* ---------- CX II wrapping ---------- */
  async nput(o) { const b = new Uint8Array(NHEAD + o.data.length); b[0] = o.misc || 0; b[1] = o.svc; b[2] = o.src === undefined ? 0xFE : o.src; b[3] = o.dest === undefined ? 1 : o.dest; b[4] = o.unk || 0; b[5] = o.req || 0; put16(b, 6, b.length); const q = o.seq === undefined ? this.nseq++ & 0xFFFF : o.seq; put16(b, 8, q); b.set(o.data, NHEAD); put16(b, 10, ones(b) ^ 0xFFFF); await this.put(b); return q; }
  async nget(ms) { // next message, answering housekeeping on the way; returns {ack} or {stream}
    const b = await this.take(q => q.length < NHEAD ? 0 : Math.max(NHEAD, u16(q, 6)), ms); if (ones(b) !== 0xFFFF) { this.buf = new Uint8Array(0); return {}; } const svc = b[1], d = b.subarray(NHEAD); if (b[3] !== 0xFE && b[3] !== 0xFF) return {}; if (svc & 0x80) return { ack: u16(b, 8) };
    if (b[5] & 1) await this.nput({ misc: b[0], svc: svc | 0x80, src: b[3], dest: b[2], unk: b[4], req: b[5] & 0xFE, seq: u16(b, 8), data: new Uint8Array(0) });
    if (svc === 1 && d[0] === 0) { await this.nput({ svc, data: Uint8Array.of(1) }); await this.nput({ svc, data: Uint8Array.of(0x80) }); } else if (svc === 2 && d[0] === 0) { const t = new Uint8Array(17); t[0] = 0x80; put32(t, 1, Math.floor(Date.now() / 1000)); await this.nput({ svc, data: t }); this.ready = true; } else if (svc === 8 && d.length === 1 && d[0] === 1) await this.nput({ svc, data: Uint8Array.of(0x81, 3) }); else if (svc === 4) return { stream: d.slice() };
    return {};
  }
  async shake() { const end = Date.now() + this.limit; while (!this.ready) await this.nget(Math.max(1, end - Date.now())); }

  /* ---------- messages ---------- */
  async send(p) { const b = pack(p); if (!this.cx2) return this.put(b); await this.shake(); const q = await this.nput({ svc: 4, req: 1, data: b }), end = Date.now() + this.limit; for (;;) { const m = await this.nget(Math.max(1, end - Date.now())); if (m.ack === q) return; if (m.stream) (this.early = this.early || []).push(m.stream); } }
  async recv(ms) { if (!this.cx2) return unpack(await this.take(need, ms)); await this.shake(); if (this.early && this.early.length) return unpack(this.early.shift()); const end = Date.now() + (ms || this.limit); for (;;) { const m = await this.nget(Math.max(1, end - Date.now())); if (m.stream) return unpack(m.stream); } }
  answer(p, no) { return this.send({ from: no ? 0xD3 : p.seq ? 0xFF : 0xFE, to: p.from, seq: p.seq, ack: 0x0A, data: Uint8Array.of(p.to >> 8, p.to & 255) }); }
  async write(data, from) { await this.send({ from: from || this.sid, to: this.dst, seq: this.cx2 ? 0 : this.seq, data }); if (this.cx2) return; for (;;) { const p = await this.recv(); if (p.to === (from || this.sid) || p.to === this.sid) { if (p.from === 0xFF || p.from === 0xFE) { this.seq = this.seq % 255 + 1; return; } if (p.from === 0xD3) throw new LinkError('The calculator refused that request', 'nack'); } else await this.answer(p, p.to !== 0x40DE); } }
  async read() { for (;;) { const p = await this.recv(); if (p.to === this.sid) { if (!this.cx2) { if (p.from === 0xFF || p.from === 0xFE) continue; await this.answer(p); } return p.data; } if (!this.cx2) await this.answer(p, p.to !== 0x40DE); } }
  /* run f with one service open; calls wait for each other so messages never mix */
  using(service, f) {
    const job = this.queue.then(async () => { if (!this.open_) throw new LinkError('The calculator isn’t connected', 'gone'); this.dst = service; let bad; try { return await f(); } catch (e) { bad = e; throw e; } finally { if (!bad || !['gone', 'time'].includes(bad.code)) { try { await this.write(Uint8Array.of(this.sid >> 8, this.sid & 255), 0x40DE); } catch (e) { /* the next call opens a new session */ } } this.sid = this.sid >= 0x8FFF ? 0x8000 : this.sid + 1; } });
    this.queue = job.catch(() => {}); return job;
  }

  /* ---------- what the app uses ---------- */
  info() {
    return this.using(0x4020, async () => {
      await this.write(Uint8Array.of(1)); const b = (await this.read()).slice(1), big = i => u32(b, i) * 4294967296 + u32(b, i + 4), ver = i => `${b[i]}.${b[i + 1]}.${u16(b, i + 2)}`, o = parseInfo(b, big, ver);
      await this.write(Uint8Array.of(2)); o.name = text(await this.read(), 1).s; await this.write(Uint8Array.of(3)); const e = await this.read(), a = text(e, 1); o.ext = a.s; return o;
    });
  }
  list(path) {
    return this.using(0x4060, async () => {
      await this.write(join([0x0D], str(path), [0])); let r = await this.read(); if (r[1] === 0x0A || r[1] === 0x0F) throw new LinkError(r[1] === 0x0A ? 'That folder isn’t on the calculator any more' : 'The calculator couldn’t open that folder', 'path'); const out = [];
      for (;;) { await this.write(Uint8Array.of(0x0E)); r = await this.read(); if (r[0] === 0xFF) break; const n = text(r, 3, true); out.push({ name: n.s, size: u32(r, n.next), date: new Date(u32(r, n.next + 4) * 1000), dir: !!r[n.next + 8] }); }
      await this.write(Uint8Array.of(0x0F)); await this.read(); return out;
    });
  }
  get(path, on) {
    return this.using(0x4060, async () => {
      await this.write(join([7, 1], str(path))); const r = await this.read(); if (r[0] !== 3) throw new LinkError('The calculator couldn’t read that file', 'path'); const n = u32(r, 11), out = new Uint8Array(n); let got = 0; await this.write(Uint8Array.of(4));
      while (got < n) { const c = (await this.read()).subarray(1); out.set(c.subarray(0, n - got), got); got = Math.min(n, got + c.length); if (on) on(got, n); } await this.write(Uint8Array.of(0xFF, 0)); return out;
    });
  }
  put_(path, bytes, on) {
    return this.using(0x4060, async () => {
      const z = new Uint8Array(4); put32(z, 0, bytes.length); await this.write(join([3, 1], str(path), z)); let r = await this.read(); if (r[0] !== 4) throw new LinkError('The calculator wouldn’t take that file. It may be full, or in a test mode.', 'refused'); const step = this.max - 1;
      for (let i = 0; i < bytes.length; i += step) { await this.write(join([5], bytes.subarray(i, i + step))); if (on && on(Math.min(bytes.length, i + step), bytes.length) === false) throw new LinkError('Stopped', 'stopped'); }
      r = await this.read(); if (u16(r, 0) !== 0xFF00) throw new LinkError('The calculator didn’t confirm the file. Check whether it arrived.', 'refused');
    });
  }
  simple(bytes, why) { return this.using(0x4060, async () => { await this.write(bytes); const r = await this.read(); if (r[0] !== 0xFF || r[1]) throw new LinkError(why, 'refused'); }); }
  mkdir(p) { return this.simple(join([0x0A, 3], str(p), [0]), 'The calculator couldn’t make that folder'); }
  remove(p, dir) { return this.simple(dir ? join([0x0B, 3], str(p), [0]) : join([9, 1], str(p), [0]), 'The calculator couldn’t delete that'); }
  move(a, b) { return this.simple(join([0x21, 1], str(a), str(b), [0]), 'The calculator couldn’t rename that'); }
  screen() {
    return this.using(0x4024, async () => {
      await this.write(Uint8Array.of(0)); const h = await this.read(), n = u32(h, 1), w = u16(h, 9), t = u16(h, 11), bpp = h[13]; if (!w || !t || w > 1024 || t > 1024 || ![4, 16].includes(bpp) || n > w * t * 4) throw new LinkError('The calculator sent a picture Venus can’t read', 'bad'); const z = new Uint8Array(n); let got = 0;
      while (got < n) { const c = (await this.read()).subarray(1); z.set(c.subarray(0, n - got), got); got += c.length; if (!c.length) throw new LinkError('The picture stopped arriving', 'bad'); } return { width: w, height: t, rgba: picture(unrle(z, w * t * bpp / 8, bpp === 16 ? 4 : 1), w, t, bpp) };
    });
  }
}
/* the details block follows the layout in libnspire’s services/devinfo.h */
function parseInfo(b, big, ver) { const L = Link.layout, id = b.subarray(L.id, L.id + 27); return { free: big(L.free), total: big(L.total), os: ver(L.os), battery: { 0: 'On power', 0xF1: 'Low', 0x7F: 'OK' }[b[L.batt]] || 'Not known', charging: !!b[L.charge], cas: [0x0E, 0x0F, 0x10, 0x1C].includes(b[L.hw]), model: { 0x0E: 'TI-Nspire CAS', 0x1E: 'TI-Nspire', 0x0F: 'TI-Nspire CX CAS', 0x1F: 'TI-Nspire CX', 0x10: 'TI-Nspire CM CAS', 0x20: 'TI-Nspire CM', 0x1C: 'TI-Nspire CX II CAS', 0x1D: 'TI-Nspire CX II', 0x2E: 'TI-Nspire CX II-T' }[b[L.hw]] || 'TI-Nspire', serial: text(id, 0).s }; }
/* signed count, then a repeated unit (0 or more) or count+1 units as they are (below 0); colour screens use 4-byte units */
function unrle(z, size, unit) { const o = new Uint8Array(size); let i = 0, j = 0; while (i < z.length && j < size) { const c = z[i++] << 24 >> 24, n = Math.abs(c) + 1; if (c < 0) { const k = z.subarray(i, i + Math.min(n * unit, size - j)); o.set(k, j); i += n * unit; j += n * unit; } else { for (let q = 0; q < n && j < size; q++, j += unit) o.set(z.subarray(i, i + Math.min(unit, size - j)), j); i += unit; } } return o; }
function picture(d, w, h, bpp) { const o = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { let r, g, b; if (bpp === 16) { const v = d[2 * i] | d[2 * i + 1] << 8; r = (v >> 11) * 255 / 31; g = (v >> 5 & 63) * 255 / 63; b = (v & 31) * 255 / 31; } else r = g = b = (i & 1 ? d[i >> 1] & 15 : d[i >> 1] >> 4) * 17; o[4 * i] = r; o[4 * i + 1] = g; o[4 * i + 2] = b; o[4 * i + 3] = 255; } return o; }
Link.layout = { free: 0, total: 8, batt: 32, charge: 34, os: 36, w: 58, hw: 64, id: 82 };

const why = () => !root.isSecureContext ? 'Calculators can only be reached from a page opened over https or on localhost.' : !(root.navigator && navigator.usb) ? 'This browser can’t reach USB calculators. Use Chrome or Edge on a computer.' : '';
/* must run from a click: the browser shows its own list of plugged-in calculators */
async function choose(kind) { const f = kind === 'cradle' ? [{ vendorId: VID, productId: PID.CRADLE }] : [{ vendorId: VID, productId: PID.CX }, { vendorId: VID, productId: PID.CX2 }]; return navigator.usb.requestDevice({ filters: f }); }
/* Lab Cradle: no published way to read its sensors exists, so this only records how the cradle describes itself
   and whether it answers the calculator protocol. The report is what a future driver would start from. */
async function inspect(usb) {
  const o = { device: { vendor: usb.vendorId, product: usb.productId, maker: usb.manufacturerName, name: usb.productName, version: [usb.deviceVersionMajor, usb.deviceVersionMinor, usb.deviceVersionSubminor].join('.') }, interfaces: [], answers: 'not tried' }; const map = c => c.interfaces.forEach(i => (i.alternates || [i.alternate]).forEach(a => o.interfaces.push({ config: c.configurationValue, number: i.interfaceNumber, class: a.interfaceClass, subclass: a.interfaceSubclass, protocol: a.interfaceProtocol, endpoints: a.endpoints.map(e => `${e.direction} ${e.endpointNumber} ${e.type} ${e.packetSize}`) }))); (usb.configurations || []).forEach(map);
  for (const cx2 of [false, true]) { const l = new Link(usb); l.cx2 = cx2; l.limit = 3000; try { await l.open(); const i = await l.info(); o.answers = { protocol: cx2 ? 'CX II' : 'CX', name: i.name, software: i.os }; await l.close(); return o; } catch (e) { o.answers = (cx2 ? o.answers + '; ' : '') + (cx2 ? 'CX II' : 'CX') + ' protocol: ' + e.message; await l.close(); } } return o;
}
root.VenusNspire = { Link, LinkError, PID, VID, choose, inspect, why, _: { pack, unpack, dataSum, ones, unrle, picture, str } };
if (typeof module !== 'undefined' && module.exports) module.exports = root.VenusNspire;
})(typeof self !== 'undefined' ? self : globalThis);
