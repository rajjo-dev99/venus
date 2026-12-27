/* Connected sensors, in one shape for the Data Collection page:
   { name, detail, channels: [{ name, unit, on, set(on), value, read(), zero, rev, aperiodic }], minPeriod, start(period, onvalue, collecting), stop(), close() }
   value is what the sensor sent; read() is that value after Reverse and Zero. */
(function (G) {
'use strict';
const GD_SERVICE = 'd91714ef-28b9-4f91-ba16-f0d9a604f112';
const D = G.devices = { sensors: [], calcs: [], changed: () => G.emit('devices') };
const unit = u => (u || '').replace(/^\((.*)\)$/, '$1').trim(), stopped = m => { const e = new Error(m); e.name = 'NotFoundError'; return e; };

/* ---------- which links can work in this browser ---------- */
const safe = () => self.isSecureContext ? '' : 'Devices can only be reached from a page opened over https or on localhost.';
const framed = () => { try { return self.top !== self; } catch (e) { return true; } };
const inside = f => framed() && document.featurePolicy && !document.featurePolicy.allowsFeature(f) ? 'This preview doesn’t allow devices. Open Venus from your own web address, such as GitHub Pages, or from localhost.' : '';
D.why = {
  bluetooth: () => safe() || (!navigator.bluetooth ? /Linux/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent) && self.chrome ? 'Chrome on Linux keeps Bluetooth for web pages switched off. Use the USB cable instead.' : 'This browser can’t use Bluetooth sensors. Use Chrome or Edge on a computer or an Android phone.' : inside('bluetooth')),
  hid: () => safe() || (!navigator.hid ? 'This browser can’t reach USB sensors. Use Chrome or Edge on a computer.' : inside('hid')),
  usb: () => safe() || (!navigator.usb ? 'This browser can’t reach USB calculators. Use Chrome or Edge on a computer.' : inside('usb')),
  serial: () => 'serial' in navigator ? inside('serial') : 'This browser can’t reach serial devices. Use Chrome or Edge on a computer, over https.'
};

/* ---------- Vernier Go Direct, through Vernier’s own library ---------- */
D.goDirect = async (bluetooth, known) => {
  const no = D.why[bluetooth ? 'bluetooth' : 'hid'](); if (no) throw new Error(no); let native = known;
  if (native) { /* allowed earlier */ } else if (bluetooth) native = await navigator.bluetooth.requestDevice({ filters: [{ namePrefix: 'GDX' }], optionalServices: [GD_SERVICE] }); else { native = (await navigator.hid.requestDevice({ filters: [{ vendorId: 0x08F7, productId: 0x0010 }] }))[0]; if (!native) throw stopped('No device was chosen'); }
  let d; try { d = await self.godirect.createDevice(native, { open: true, startMeasurements: false }); } catch (e) { throw new Error('Couldn’t connect. Check that the sensor is on, charged and not connected to another program.'); }
  const w = wrapDirect(d); w.native = native; const s = add(w); if (!bluetooth) navigator.hid.addEventListener('disconnect', e => { if (e.device === native) drop(s); }); return s;
};
function wrapDirect(d) {
  d.enableDefaultSensors(); const s = { id: G.uid(), kind: 'godirect', name: d.name || 'Go Direct sensor', detail: d.orderCode || '', battery: null, live: null };
  s.channels = d.sensors.map(q => { const m = q.specs.measurementInfo || {}; return { name: q.name, unit: unit(q.unit), get on() { return q.enabled; }, set: v => q.setEnabled(v), get value() { return q.value; }, aperiodic: m.mode === 1, min: m.minPeriod || 10, q }; });
  Object.defineProperty(s, 'minPeriod', { get: () => Math.max(10, ...s.channels.filter(c => c.on).map(c => c.min)) / 1000 });
  s.channels.forEach(c => c.q.on('value-changed', () => s.live && s.live(c)));
  s.start = async (p, f) => { s.live = null; try { await d.stop(); } catch (e) { /* not running */ } s.channels.forEach(c => { c.q.value = null; }); const ms = Math.max(s.minPeriod * 1000, Math.round(p * 1000)); s.live = f; await d.start(ms); return ms / 1000; };
  s.stop = async () => { s.live = null; try { await d.stop(); } catch (e) { /* already off */ } }; s.close = async () => { s.live = null; try { await d.close(); } catch (e) { /* already gone */ } drop(s); };
  d.on('device-closed', () => drop(s)); if (d.getBatteryLevel) Promise.resolve().then(() => d.getBatteryLevel()).then(b => { if (b > 0) { s.battery = b; D.changed(); } }).catch(() => {}); return s;
}

/* ---------- Go!Link, Go!Temp, Go!Motion ---------- */
D.go = async known => {
  const no = D.why.hid(); if (no) throw new Error(no); const g = new self.VenusGo.GoSensor(known || await self.VenusGo.choose()); try { await g.open(); } catch (e) { await g.close(); throw e; } let last = null;
  const c = { name: g.cal.name || g.kind, unit: g.cal.unit, on: true, set: () => {}, get value() { return last; }, min: g.minPeriod * 1000 }, s = { id: G.uid(), kind: 'go', name: g.kind, detail: g.cal.name, channels: [c], minPeriod: g.minPeriod, battery: null, g, native: g.hid };
  if (/^°[CF]$/.test(c.unit)) s.swap = () => { g.fahrenheit = !g.fahrenheit; c.unit = g.fahrenheit ? '°F' : '°C'; last = null; c.zero = 0; D.changed(); };
  s.start = async (p, f) => { await g.stop(); last = null; return g.start(p, v => { last = v; f(c); }); }; s.stop = () => g.stop(); s.close = async () => { await g.close(); drop(s); };
  navigator.hid.addEventListener('disconnect', e => { if (e.device === g.hid) drop(s); }); return add(s);
};
const skip = new WeakSet(); // disconnected by hand: stays off until it is chosen again
function add(s) {
  if (!s.practice) D.sensors.filter(q => q.practice).forEach(q => q.close()); if (s.native) { skip.delete(s.native); const c = s.close; s.close = () => { skip.add(s.native); return c(); }; }
  s.channels.forEach(c => { c.zero = 0; c.rev = false; c.read = () => { const v = c.value; return v === null || v === undefined ? undefined : (c.rev ? -v : v) - c.zero; }; }); D.sensors.push(s); D.changed(); return s;
}
D.add = add; D.drop = s => drop(s);

/* USB sensors that were allowed before reconnect by themselves while a Data Collection page is open */
D.pages = 0; let waking = false;
D.wake = async () => {
  if (waking || D.why.hid()) return; waking = true;
  try { for (const h of await navigator.hid.getDevices()) { if (h.vendorId !== 0x08F7 || skip.has(h) || D.sensors.some(s => s.native === h)) continue; try { const s = h.productId === 0x10 ? await D.goDirect(false, h) : [2, 3, 4].includes(h.productId) ? await D.go(h) : null; if (s) G.toast(s.name + ' is connected'); } catch (e) { G.toast(D.explain(e)); } } } catch (e) { /* the list isn’t available here */ } finally { waking = false; }
};
if (navigator.hid) navigator.hid.addEventListener('connect', e => { if (e.device.vendorId !== 0x08F7) return; skip.delete(e.device); if (D.pages) setTimeout(D.wake, 400); else G.toast('A sensor was plugged in. Open a Data Collection page to use it.'); });
function drop(s) { const i = D.sensors.indexOf(s); if (i < 0) return; D.sensors.splice(i, 1); s.gone = true; if (s.lost) s.lost(); D.changed(); }

/* ---------- calculators ---------- */
D.connectCalc = async usb => {
  const no = self.VenusNspire ? D.why.usb() : 'The calculator link isn’t included in this copy of Venus.'; if (no) throw new Error(no); usb = usb || await self.VenusNspire.choose(); if (D.calcs.some(c => c.link.usb === usb)) throw new Error('That calculator is already connected');
  const link = new self.VenusNspire.Link(usb); await link.open(); let info; try { info = await link.info(); } catch (e) { await link.close(); throw e; } const c = { id: G.uid(), link, info, name: info.name || usb.productName || 'Calculator', shot: null }; D.calcs.push(c); D.changed(); return c;
};
D.dropCalc = async c => { const i = D.calcs.indexOf(c); if (i >= 0) D.calcs.splice(i, 1); D.changed(); await c.link.close(); };
if (navigator.usb) { navigator.usb.addEventListener('disconnect', e => { const c = D.calcs.find(q => q.link.usb === e.device); if (c) { G.toast(c.name + ' was unplugged'); D.dropCalc(c); } }); }
D.cradle = async () => { const no = self.VenusNspire ? D.why.usb() : 'The calculator link isn’t included in this copy of Venus.'; if (no) throw new Error(no); return self.VenusNspire.inspect(await self.VenusNspire.choose('cradle')); };

/* the same words wherever a link fails */
D.explain = e => e.name === 'NotFoundError' ? 'No device was chosen' : e.name === 'NotAllowedError' || e.name === 'SecurityError' ? 'The browser or the page didn’t allow that device' : e.message || 'Something went wrong';
D.setup = () => { const d = G.el('div', 'help'); [['Any computer', 'Use Chrome or Edge. Open Venus from an https address or from localhost. Close TI’s and Vernier’s own programs first, because only one program can use a device at a time.'], ['Windows', 'A calculator may need the WinUSB driver. The free tool Zadig can assign it. TI’s own software stops seeing that calculator until its driver is put back in Device Manager.'], ['Linux', 'Add udev rules that let your account use USB vendor 0451 (calculators) and 08f7 (Vernier), then plug the device in again.'], ['Android', 'Bluetooth sensors work in Chrome. USB sensors and calculators need a computer.'], ['iPhone and iPad', 'No browser there offers Bluetooth or USB devices to web pages.']].forEach(([a, b]) => d.append(G.el('h3', '', a), G.el('p', '', b))); G.dialog({ title: 'Connecting devices', body: d, ok: 'Close', cancel: false }); };
D.cradleDialog = async () => {
  const b = G.el('div', 'help', G.el('p', '', 'Venus can’t collect readings from a Lab Cradle yet. Texas Instruments hasn’t published how a computer talks to it, and no open driver exists.'), G.el('h3', '', 'What works today'), G.el('p', '', 'Plug the same Vernier sensors into a Go!Link, one at a time, and collect here. Or collect with the cradle on a calculator, then type or paste the readings into a spreadsheet page.'), G.el('h3', '', 'Help add support'), G.el('p', '', 'If you have a cradle, plug it in and choose Check my cradle. Venus records how it describes itself and whether it answers, and saves that as a small text file.'));
  const v = await G.dialog({ title: 'TI-Nspire Lab Cradle', body: b, ok: 'Check my cradle', cancel: true, onok: () => D.why.usb() || undefined }); if (!v) return; let r; try { G.toast('Checking the cradle…'); r = await D.cradle(); } catch (e) { return G.toast(D.explain(e)); }
  const ok = await G.dialog({ title: 'Cradle report', text: 'This describes the cradle. No readings were taken.', body: G.el('pre', '', JSON.stringify(r, null, 1)), ok: 'Save the report' }); if (ok) G.saveFile('lab cradle report.json', JSON.stringify(r, null, 1), 'application/json');
};
})(self.Venus);
