/* Stand-ins that speak each device's own messages, for testing without hardware.
   They follow the same public sources as the drivers, so they prove the drivers agree with those
   sources. They do not prove that a real device behaves the same way. */
(function (root) {
'use strict';
const u16 = (b, i) => b[i] << 8 | b[i + 1], u32 = (b, i) => b[i] * 16777216 + (b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]), be = (v, n) => Array.from({ length: n }, (_, i) => Math.floor(v / 256 ** (n - 1 - i)) % 256), bytes = s => [...new TextEncoder().encode(s)], cat = (...a) => Uint8Array.from(a.flatMap(x => [...x]));
class Bus { constructor() { this.l = {}; } addEventListener(n, f) { (this.l[n] = this.l[n] || []).push(f); } removeEventListener(n, f) { this.l[n] = (this.l[n] || []).filter(g => g !== f); } fire(n, e) { (this.l[n] || []).slice().forEach(f => f(e)); } }

/* ---------- a calculator: files, folders, details and screen, over the CX or the CX II wrapping ---------- */
class Calc extends Bus {
  constructor(o) {
    super(); Object.assign(this, { vendorId: 0x0451, productId: 0xE012, productName: 'TI-Nspire(tm) Handheld', manufacturerName: 'Texas Instruments', deviceVersionMajor: 1, deviceVersionMinor: 0, deviceVersionSubminor: 0, calcName: 'Test calculator', ps: 64, quiet: false }, o); this.cx2 = this.productId === 0xE022; const ep = (d, n) => ({ direction: d, endpointNumber: n, type: 'bulk', packetSize: this.ps }); this.conf = { configurationValue: 1, interfaces: [{ interfaceNumber: 0, alternate: { interfaceClass: 255, interfaceSubclass: 0, interfaceProtocol: 0, endpoints: [ep('in', 1), ep('out', this.cx2 ? 1 : 2)] } }] }; this.configurations = [this.conf]; this.configuration = null; this.out = []; this.waiting = null; this.rx = []; this.seq = 1; this.nseq = 100; this.files = { '/': { dir: 1 }, '/Examples': { dir: 1 }, '/Examples/Speed.tns': { d: Uint8Array.from({ length: 5000 }, (_, i) => i * 7 % 251) }, '/MyLib': { dir: 1 }, '/a.tns': { d: Uint8Array.of(1, 2, 3) } }; this.log = [];
  }
  async open() { this.opened = true; } async close() { this.opened = false; if (this.waiting) { this.waiting.no(new Error('closed')); this.waiting = null; } this.out = []; this.rx = []; this.ses = null; this.shook = 0; } async selectConfiguration() { this.configuration = this.conf; } async claimInterface() { if (this.busy) throw new Error('busy'); } async clearHalt() {}
  async reset() { if (this.quiet) return; if (this.cx2) this.nn(1, [0, ...new Array(64).fill(65)], 1); else this.raw(this.pk(0, 0x4003, 0, 0x4003, [], 0, 1)); }
  raw(b) { for (let i = 0; i < b.length; i += this.ps) this.out.push(b.slice(i, i + this.ps)); if (b.length % this.ps === 0) this.out.push(new Uint8Array(0)); this.pump(); }
  pump() { if (this.waiting && this.out.length) { const w = this.waiting, d = this.out.shift(); this.waiting = null; w.ok({ status: 'ok', data: new DataView(d.buffer, d.byteOffset, d.length) }); } }
  transferIn() { return new Promise((ok, no) => { if (this.waiting) throw new Error('two reads at once'); this.waiting = { ok, no }; this.pump(); }); }
  async transferOut(ep, b) { b = Uint8Array.from(b); this.rx.push(...b); this.sent = (this.sent || 0) + 1; queueMicrotask(() => this.eat()); return { status: 'ok', bytesWritten: b.length }; }
  eat() { for (;;) { const r = this.rx; if (this.cx2) { if (r.length < 12) return; const n = u16(r, 6); if (r.length < n) return; this.nnse(Uint8Array.from(r.splice(0, n))); } else { if (r.length < 16) return; const n = 16 + (r[12] === 255 ? 4 + u32(r, 16) : r[12]); if (r.length < n) return; this.packet(Uint8Array.from(r.splice(0, n))); } } }
  sum(d) { let c = 0; for (const b of d) { const a = (b << 8 | c >> 8) & 65535; c &= 255; const x = ((((c & 15) << 4) ^ c) << 8) & 65535, y = x >> 5; c = (y >> 7) ^ a ^ x ^ y; c &= 65535; } return c; }
  pk(sa, ss, da, ds, data, ack, seq) { const body = data.length < 255 ? data : [...be(data.length, 4), ...data], h = [0x54, 0xFD, ...be(sa, 2), ...be(ss, 2), ...be(da, 2), ...be(ds, 2), ...be(this.sum(body), 2), data.length < 255 ? data.length : 255, ack || 0, seq || 0]; return cat(h, [h.reduce((a, b) => a + b, 0) & 255], body); }
  nn(svc, data, req, src, dest, seq) { const h = [0, svc, src || 1, dest || 0xFE, 0, req || 0, ...be(12 + data.length, 2), ...be(seq === undefined ? this.nseq++ : seq, 2), 0, 0], b = cat(h, data); let a = 0; for (let i = 0; i < b.length; i += 2) a += b[i] << 8 | (b[i + 1] || 0); while (a > 65535) a = (a >> 16) + (a & 65535); b[10] = (a ^ 65535) >> 8; b[11] = (a ^ 65535) & 255; this.raw(b); }
  nnse(b) { let a = 0; for (let i = 0; i < b.length; i += 2) a += b[i] << 8 | (b[i + 1] || 0); while (a > 65535) a = (a >> 16) + (a & 65535); if (a !== 65535) throw new Error('bad wrapper sum'); const svc = b[1], d = b.slice(12); if (svc & 128) return; if (svc === 1) { this.addr = (this.addr || 0) + 1; if (this.addr === 2) this.nn(2, [0], 1); return; } if (svc === 2) { this.time = u32(d, 1); return; } if (svc === 4) { if (b[5] & 1) this.nn(4 | 128, [], 0, 1, 0xFE, u16(b, 8)); this.packet(d); } }
  packet(b) {
    let h = 0; for (let i = 0; i < 15; i++) h += b[i]; const big = b[12] === 255, body = b.slice(16); if ((h & 255) !== b[15] || this.sum(body) !== u16(b, 10) || u16(b, 0) !== 0x54FD) throw new Error('bad packet'); const from = u16(b, 4), to = u16(b, 8), data = big ? body.slice(4) : body; if (from === 0xFF || from === 0xFE || from === 0xD3) { this.log.push('ack'); this.next(); return; }
    if (!this.cx2) { this.raw(this.pk(0x6401, b[14] ? 0xFF : 0xFE, 0x6400, from, be(to, 2), 0x0A, b[14])); if (!this.greeted && to !== 0x4003) { this.greeted = 1; this.raw(this.pk(0x6401, 0x8013, 0x6400, 0x4050, [2, 0, 0, 0, 0, 0], 0, 9)); } }
    if (from === 0x40DE) { this.ses = null; this.q = []; return; } if (to === 0x4003) return; if (!this.ses || this.ses.from !== from) this.ses = { from, to }; this.serve(to, data);
  }
  say(data) { this.q = this.q || []; this.q.push(data); if (this.cx2) this.next(); else if (this.q.length === 1 && !this.flying) this.next(); }
  next() { this.flying = false; if (!this.q || !this.q.length || !this.ses) return; const d = this.q.shift(); this.seq = this.seq % 255 + 1; const p = this.pk(0x6401, this.ses.to, 0x6400, this.ses.from, [...d], 0, this.cx2 ? 0 : this.seq); if (this.cx2) { this.nn(4, p, 1); if (this.q.length) queueMicrotask(() => this.next()); } else { this.flying = true; this.raw(p); } }
  path(d, i) { let e = i; while (d[e]) e++; return [new TextDecoder().decode(d.slice(i, e)), Math.max(e + 1, i + 9)]; }
  serve(svc, d) {
    const z = s => { const t = bytes(s); while (t.length < 9) t.push(0); if (t[t.length - 1]) t.push(0); return t; }, kids = p => Object.keys(this.files).filter(k => k !== '/' && k.slice(0, k.lastIndexOf('/')) === (p === '/' ? '' : p)), OK = [0xFF, 0];
    if (svc === 0x4020) { if (d[0] === 1) this.say([1, ...be(9e7, 8), ...be(1.2e8, 8), ...be(3e7, 8), ...be(6e7, 8), 0x7F, 0, 1, 0, 6, 0, ...be(1234, 2), 4, 0, 0, 1, 4, 0, 0, 2, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, ...be(320, 2), ...be(240, 2), 16, 0, 0x0F, ...new Array(17).fill(0), ...bytes('1016000000000000000000000TI')]); if (d[0] === 2) this.say([2, ...bytes(this.calcName), 0]); if (d[0] === 3) this.say([3, ...bytes('.tns'), 0, ...bytes('.tcc'), 0]); return; }
    if (svc === 0x4024) { const w = 320, h = 240, enc = []; if (this.gray) { for (let y = 0; y < h; y++) enc.push(127, 0xFF, 31, 0x0F); } else for (let y = 0; y < h; y++) { enc.push(127, 0x00, 0xF8, 0x00, 0xF8); enc.push(256 - 31); for (let i = 0; i < 32; i++) enc.push(0xE0, 0x07, 0x1F, 0x00); } this.say([1, ...be(enc.length, 4), 0, 0, 0, 0, ...be(w, 2), ...be(h, 2), this.gray ? 4 : 16, 0]); for (let i = 0; i < enc.length; i += 253) this.say([2, ...enc.slice(i, i + 253)]); return; }
    if (svc !== 0x4060) return; const c = d[0];
    if (this.up && c === 5) { this.up.d.push(...d.slice(1)); if (this.up.d.length >= this.up.n) { this.files[this.up.p] = { d: Uint8Array.from(this.up.d) }; this.up = null; this.say(OK); } return; }
    if (c === 0x0D) { const [p] = this.path(d, 1); if (!this.files[p]) return this.say([0xFF, 0x0A]); this.dir = kids(p); return this.say(OK); } if (c === 0x0E) { const k = this.dir.shift(); if (!k) return this.say([0xFF, 0x11]); const f = this.files[k]; return this.say([0x10, 0, 20, ...z(k.slice(k.lastIndexOf('/') + 1)), ...be(f.dir ? 0 : f.d.length, 4), ...be(1.7e9, 4), f.dir ? 1 : 0, 0]); } if (c === 0x0F) return this.say(OK);
    if (c === 3 && d[1] === 1) { const [p, i] = this.path(d, 2), n = u32(d, i); if (this.full || !this.files[p.slice(0, p.lastIndexOf('/')) || '/']) return this.say([0xFF, 2]); this.up = { p, n, d: [] }; this.say([4]); if (!n) { this.files[p] = { d: new Uint8Array(0) }; this.up = null; this.say(OK); } return; }
    if (c === 7) { const [p] = this.path(d, 2), f = this.files[p]; if (!f || f.dir) return this.say([0xFF, 0x0A]); this.down = f.d; return this.say([3, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...be(f.d.length, 4)]); } if (c === 4) { const s = this.cx2 ? 1439 : 253; for (let i = 0; i < this.down.length; i += s) this.say([5, ...this.down.slice(i, i + s)]); return; }
    if (c === 0x0A) { const [p] = this.path(d, 2); this.files[p] = { dir: 1 }; return this.say(OK); } if (c === 0x0B || c === 9) { const [p] = this.path(d, 2); if (!this.files[p]) return this.say([0xFF, 0x0A]); for (const k of Object.keys(this.files)) if (k === p || k.startsWith(p + '/')) delete this.files[k]; return this.say(OK); } if (c === 0x21) { const [a, i] = this.path(d, 2), [b] = this.path(d, i); this.files[b] = this.files[a]; delete this.files[a]; return this.say(OK); }
  }
}

/* ---------- Go!Link, Go!Temp, Go!Motion ---------- */
const f32 = (v, big) => { const d = new DataView(new ArrayBuffer(4)); d.setFloat32(0, v, !big); return [...new Uint8Array(d.buffer)]; };
function memory(o) { const b = new Array(128).fill(0), put = (i, a) => a.forEach((v, k) => { b[i + k] = v; }); b[0] = 1; b[1] = o.id; put(8, bytes(o.name)); put(28, bytes(o.name.slice(0, 11))); put(44, f32(0.01)); put(48, f32(0.5)); b[57] = o.op || 14; b[58] = o.eq; b[68] = 0; put(70, [...f32(o.a), ...f32(o.b), ...f32(o.c || 0), ...bytes(o.unit)]); b[127] = b.slice(0, 127).reduce((x, v) => x ^ v, 0); return b; }
class Go extends Bus {
  constructor(o) { super(); Object.assign(this, { vendorId: 0x08F7, productId: 3, collections: [{ outputReports: [{ reportId: 0 }], featureReports: [] }], sensor: 60, wave: k => k * 100, mem: null, log: [] }, o); }
  async open() { this.opened = true; } async close() { this.opened = false; clearInterval(this.t); }
  send(a) { const d = Uint8Array.from({ length: 8 }, (_, i) => a[i] || 0); this.fire('inputreport', { reportId: 0, data: new DataView(d.buffer) }); }
  reply(cmd, data) { let first = true, d = [...data]; do { const n = first ? 6 : 7, p = d.splice(0, n), last = !d.length, h = 0x40 | (first ? 8 : 0) | (last ? 16 : 0) | (p.length + (first ? 1 : 0)); this.send(first ? [h, cmd, ...p] : [h, ...p]); first = false; } while (d.length); }
  async sendReport(id, b) {
    if (b.length !== 8) throw new Error('reports are 8 bytes'); const c = b[0]; this.log.push(c); queueMicrotask(() => {
      if (c === 0x1A) return this.send([0x9A, 0x1A, 0]); if (c === 0x28) return this.reply(c, [this.sensor, 0, 0, 0]); if (c === 0x17 || c === 0x27) { const m = c === 0x27 || this.productId === 2 ? this.mem : [1, 0x9C, 1, 1, 0, 0, 0, 0, ...f32(1, 1), ...f32(1, 1), 0, 0, 0, 0]; return this.reply(c, m.slice(b[1], b[1] + b[2])); }
      if (c === 0x1B) this.period = (b[1] | b[2] << 8 | b[3] << 16 | b[4] << 24) * (this.productId === 2 ? 0.000128 : 0.001); if (c === 0x29) this.channel = b[1]; if (c === 0x18) { let k = 0; this.t = setInterval(() => { const v = this.wave(k++), z = this.productId === 4 ? [1, k & 255, v & 255, v >> 8 & 255, v >> 16 & 255, v >> 24 & 255] : [1, k & 255, v & 255, v >> 8 & 255]; this.send(z); }, this.period * 1000); } if (c === 0x19) clearInterval(this.t); this.reply(c, [0]);
    });
  }
}

/* ---------- a Go Direct sensor with two channels, over USB ---------- */
class GoDirect extends Bus {
  constructor() { super(); Object.assign(this, { vendorId: 0x08F7, productId: 0x10, collections: [{ outputReports: [{ reportId: 0 }] }], sensors: [{ n: 1, name: 'Force', unit: 'N' }, { n: 2, name: 'X-axis acceleration', unit: 'm/s²' }] }); }
  async open() { this.opened = true; } async close() { this.opened = false; clearInterval(this.t); }
  push(b) { let i = 0; while (i < b.length) { const p = b.slice(i, i + 63), d = Uint8Array.from([p.length, ...p]); i += 63; if (this.oninputreport) this.oninputreport({ data: new DataView(d.buffer) }); } }
  async sendReport(id, r) { const b = r.slice(1, 1 + r[0]); this.buf = this.buf ? cat(this.buf, b) : b; if (this.buf.length < this.buf[1]) return; const c = this.buf; this.buf = null; const cmd = c[4], roll = c[2], R = d => { const o = [0x9B, 6 + d.length, 0, 0, cmd, roll, ...d]; setTimeout(() => this.push(o)); }, pad = (s, n) => { const t = bytes(s); while (t.length < n) t.push(0); return t; }, le = (v, n) => be(v, n).reverse();
    if (cmd === 0x55) return R([...pad('GDX-FOR', 16), ...pad('0A000001', 16), ...pad('GDX-FOR 0A000001', 32)]); if (cmd === 0x10) return R([0, 0, 1, 2, 0, 0, 1, 0, 0, 1, 87, 0]); if (cmd === 0x51) return R(le(6, 4)); if (cmd === 0x56) return R(le(2, 4)); if (cmd === 0x50) { const s = this.sensors.find(q => q.n === c[5]), o = new Array(150).fill(0); const put = (i, a) => a.forEach((v, k) => { o[i + k] = v; }); put(0, [s.n]); put(2, le(77 + s.n, 4)); o[7] = 0; put(8, pad(s.name, 60)); put(68, pad(s.unit, 32)); put(124, le(1000, 4)); put(128, le(1e9, 4)); put(136, le(100000, 4)); put(140, le(1000, 4)); return R(o); }
    if (cmd === 0x1B) { this.period = (c[7] | c[8] << 8 | c[9] << 16) / 1000; return R([0]); } if (cmd === 0x18) { this.mask = c[7] | c[8] << 8; let k = 0; clearInterval(this.t); this.t = setInterval(() => { k++; const on = this.sensors.filter(s => this.mask & 1 << s.n), v = on.flatMap(s => f32(s.n === 1 ? k * 0.5 : -k)); this.push([0x20, 9 + v.length, 0, 0, 6, this.mask & 255, this.mask >> 8, 1, 0, ...v]); }, this.period); return R([0]); } if (cmd === 0x19) clearInterval(this.t); return R([0]); }
}
const mocks = { Calc, Go, GoDirect, memory, Bus }; root.VenusMocks = mocks; if (typeof module !== 'undefined' && module.exports) module.exports = mocks;
})(typeof self !== 'undefined' ? self : globalThis);
