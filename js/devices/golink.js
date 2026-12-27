/* Vernier Go!Link, Go!Temp and Go!Motion over WebHID.
   Commands, scaling and the sensor memory layout follow Vernier's Go! I/O SDK
   (https://github.com/VernierST/GoIO_SDK), copyright Vernier Software & Technology, BSD-3-Clause.
   Its licence is in vendor/goio-LICENSE.txt. */
(function (root) {
'use strict';
const VID = 0x08F7, PID = { TEMP: 2, LINK: 3, MOTION: 4 }, NAME = { 2: 'Go!Temp', 3: 'Go!Link', 4: 'Go!Motion' };
const CMD = { STATUS: 0x10, READ_LOCAL: 0x17, START: 0x18, STOP: 0x19, INIT: 0x1A, PERIOD: 0x1B, READ_REMOTE: 0x27, ID: 0x28, CHANNEL: 0x29 };
/* sensors with no memory of their own: number -> name, unit, equation, a, b, c, ±10 V input */
const OLD = { 1: ['Thermocouple', '°C', 1, -27.6, 552.6, 0], 2: ['Voltage', 'V', 1, 0, 1, 0, 1], 3: ['Current', 'A', 1, 0, 1, 0], 8: ['Voltage', 'V', 1, 6.25, -2.5, 0], 9: ['Current', 'A', 1, 0.625, -0.25, 0], 10: ['Temperature', '°C', 12, 1.02119e-3, 2.22468e-4, 1.33342e-7], 11: ['Voltage', 'V', 1, 0, 3, 0, 1], 12: ['Light', '', 1, 0.0006, 0.2, 0], 13: ['Heart rate', 'V', 1, 0, 1, 0], 14: ['Voltage', 'V', 1, 0, 1, 0], 15: ['EKG', 'mV', 1, 0, 1, 0], 16: ['Temperature', '°C', 1, -53.073, 58.341, 0], 17: ['CO₂', 'ppm', 1, 0, 2000, 0], 18: ['Oxygen', '%', 1, 0, 6.769, 0] };
const EQ = { 0: v => v, 1: (v, a, b) => b * v + a, 2: (v, a, b, c) => c * v * v + b * v + a, 3: (v, a, b) => a * v ** b, 4: (v, a, b) => a * b ** v, 5: (v, a, b) => a + b * Math.log(v), 6: (v, a, b) => a + b * Math.log(1 / v), 7: (v, a, b) => a * Math.exp(b * v), 8: (v, a, b) => a * Math.exp(b / v), 9: (v, a, b) => a * v ** (b * v), 10: (v, a, b) => a * v ** (b / v), 11: (v, a, b, c) => 1 / (a + b * Math.log(c * v)), 12: (v, a, b, c) => { v = Math.max(0.005, Math.min(4.995, v)); const l = Math.log(v * 15000 / (5 - v)); /* thermistor with a 15 kΩ divider on 5 V */ return 1 / (a + b * l + c * l ** 3) - 273.15; } };
const f32 = (b, i, big) => new DataView(b.buffer, b.byteOffset + i, 4).getFloat32(0, !big), i16 = (b, i, big) => new DataView(b.buffer, b.byteOffset + i, 2).getInt16(0, !big), txt = (b, i, n) => { let s = ''; for (let k = i; k < i + n && b[k]; k++) s += String.fromCharCode(b[k]); return s.trim(); };
/* the 128-byte record stored in a sensor */
function record(b) {
  let x = 0; for (let i = 0; i < 127; i++) x ^= b[i]; if (x !== b[127]) throw new Error('The sensor’s memory couldn’t be read. Unplug it, plug it in again and retry.');
  const n = Math.min(2, b[68]), page = Math.min(n, b[69]), o = 70 + 19 * page; let u = txt(b, o + 12, 7).replace(/^\(|\)$/g, ''); if (/^[CF]$/.test(u)) u = '°' + u; return { id: b[1], name: txt(b, 8, 20), unit: u, eq: b[58], a: f32(b, o), b: f32(b, o + 4), c: f32(b, o + 8), ten: b[57] === 3, min: f32(b, 44), typical: f32(b, 48) };
}
class GoSensor {
  constructor(hid) { this.hid = hid; this.kind = NAME[hid.productId]; this.name = this.kind; this.listeners = []; this.waiting = null; this.flash = null; this.on = null; this.gone = null; this.report = e => this.input(new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength)); }
  get tick() { return this.hid.productId === PID.TEMP ? 0.000128 : 0.001; }
  get minPeriod() { return this.hid.productId === PID.TEMP ? 0.5 : this.hid.productId === PID.MOTION ? 0.02 : 0.005; }
  async open() {
    if (!this.hid.opened) await this.hid.open(); this.hid.addEventListener('inputreport', this.report); await this.cmd(CMD.INIT, this.hid.productId === PID.MOTION ? [2, 0] : [], 3000);
    const p = this.hid.productId; if (p === PID.MOTION) this.cal = { name: 'Position', unit: 'm', eq: 0 }; else if (p === PID.TEMP) this.cal = record(await this.memory(CMD.READ_LOCAL, 128));
    else { const f = await this.memory(CMD.READ_LOCAL, 20); if (f[1] === 0x9C) this.flash = { off: i16(f, 4, 1), low: i16(f, 6, 1), k: f32(f, 8, 1), klow: f32(f, 12, 1) }; await this.identify(); }
    return this;
  }
  async identify() { const r = await this.cmd(CMD.ID), id = r[0]; if (!id) throw new Error('No sensor is plugged into the Go!Link'); if (id >= 20) this.cal = record(await this.memory(CMD.READ_REMOTE, 128)); else { const o = OLD[id]; if (!o) throw new Error('Venus doesn’t know this sensor (number ' + id + ')'); this.cal = { id, name: o[0], unit: o[1], eq: o[2], a: o[3], b: o[4], c: o[5], ten: !!o[6] }; } await this.cmd(CMD.CHANNEL, [this.cal.ten ? 1 : 2]); }
  send(bytes) { const b = new Uint8Array(8); b.set(bytes); const c = this.hid.collections || [], out = c.some(q => q.outputReports && q.outputReports.length), feat = c.some(q => q.featureReports && q.featureReports.length); return !out && feat ? this.hid.sendFeatureReport(0, b) : this.hid.sendReport(0, b); }
  async cmd(id, args, ms) {
    if (this.waiting) throw new Error('The sensor is busy'); const p = new Promise((ok, no) => { const t = setTimeout(() => { this.waiting = null; no(new Error('The sensor didn’t answer. Unplug it, plug it in again and retry.')); }, ms || 1500); this.waiting = { id, bytes: [], done: (e, v) => { clearTimeout(t); this.waiting = null; e ? no(e) : ok(v); } }; });
    p.catch(() => {}); try { await this.send([id, ...(args || [])]); } catch (e) { if (this.waiting) this.waiting.done(new Error('The sensor was unplugged')); } return p;
  }
  memory(cmd, n) { return this.cmd(cmd, [0, n], 4000).then(b => { if (b.length < n) throw new Error('The sensor’s memory stopped part way'); return Uint8Array.from(b.slice(0, n)); }); }
  input(b) {
    const h = b[0], w = this.waiting; if ((h & 0xC0) === 0) return this.measure(b, h & 0x3F); if ((h & 0xC0) === 0xC0 || !w) return; const n = h & 7, first = h & 8, last = h & 16;
    if (first) { if (b[1] !== w.id) return; if (h & 0x20) return w.done(new Error('The sensor refused a request (code ' + b[2] + ')')); w.bytes = Array.from(b.subarray(2, 1 + n)); } else w.bytes.push(...b.subarray(1, 1 + n)); if (last) w.done(null, w.bytes);
  }
  measure(b, n) { if (!this.on) return; if (this.hid.productId === PID.MOTION) return this.on(new DataView(b.buffer, b.byteOffset + 2, 4).getInt32(0, true) * 1e-6); for (let i = 0; i < Math.min(3, n); i++) this.on(this.value(i16(b, 2 + 2 * i))); }
  value(raw) { const c = this.cal, f = this.flash; if (f) raw = Math.floor((raw + (c.ten ? f.off : f.low)) * (c.ten ? f.k : f.klow) + 0.5); const v = c.ten ? 10 / 32768 * raw : 2.5 / 32768 * raw + 2.5, r = (EQ[c.eq] || EQ[0])(v, c.a, c.b, c.c); return this.fahrenheit && c.unit === '°C' ? r * 1.8 + 32 : r; }
  async start(period, on) { const p = Math.max(this.minPeriod, period), t = Math.round(p / this.tick); await this.cmd(CMD.PERIOD, [t & 255, t >> 8 & 255, t >> 16 & 255, t >> 24 & 255]); this.on = on; await this.cmd(CMD.START, this.hid.productId === PID.MOTION ? [0, 0, 0, 0, 0, 0] : []); return p; }
  async stop() { this.on = null; try { await this.cmd(CMD.STOP); } catch (e) { /* unplugged */ } }
  async close() { this.on = null; this.hid.removeEventListener('inputreport', this.report); try { await this.hid.close(); } catch (e) { /* unplugged */ } }
}
const why = () => !root.isSecureContext ? 'Sensors can only be reached from a page opened over https or on localhost.' : !(root.navigator && navigator.hid) ? 'This browser can’t reach USB sensors. Use Chrome or Edge on a computer.' : '';
const choose = async () => { const d = await navigator.hid.requestDevice({ filters: [2, 3, 4].map(p => ({ vendorId: VID, productId: p })) }); if (!d.length) { const e = new Error('No device was chosen'); e.name = 'NotFoundError'; throw e; } return d[0]; };
root.VenusGo = { GoSensor, VID, PID, CMD, EQ, OLD, record, choose, why };
if (typeof module !== 'undefined' && module.exports) module.exports = root.VenusGo;
})(typeof self !== 'undefined' ? self : globalThis);
