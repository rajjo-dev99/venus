/* Practice sensors: made-up readings from textbook equations, with a little random scatter, so a lesson can be
   rehearsed without equipment. They are never offered as measurements: every run, graph and file made with one says "Practice".
   Some follow a clock (and may run faster than real time); others have a knob for the quantity the experimenter would set. */
(function (G) {
'use strict';
const D = G.devices, gauss = s => s * Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
/* strong acid with strong base, from the balance of charges: 25 mL of 0.100 M HCl, v mL of 0.100 M NaOH */
const titrate = v => { const d = (0.1 * 25 - 0.1 * v) / (25 + v), h = (d + Math.sqrt(d * d + 4e-14)) / 2; return -Math.log10(d < 0 ? 1e-14 / ((-d + Math.sqrt(d * d + 4e-14)) / 2) : h); };
const P = D.practiceKinds = {
  cooling: { n: 'Water cooling in a beaker', ch: [['Temperature', '°C', t => 24 + 61 * Math.exp(-t / 900), 0.08]], speed: 60 },
  ramp: { n: 'Cart rolling down a ramp', ch: [['Position', 'm', t => Math.min(2, 0.2 + 0.4 * t * t), 0.002]], speed: 1 },
  bob: { n: 'Mass bouncing on a spring', ch: [['Position', 'm', t => 0.6 + 0.05 * Math.exp(-t / 60) * Math.sin(2 * Math.PI * t / 0.9), 0.0008]], speed: 1 },
  soda: { n: 'Citric acid and baking soda', ch: [['Temperature', '°C', t => 24 - 7 * (1 - Math.exp(-t / 18)) + 0.008 * t, 0.05]], speed: 10 },
  yeast: { n: 'Yeast and sugar', ch: [['CO₂ gas', 'ppm', t => 480 + 2.4 * (t - 40 * (1 - Math.exp(-t / 40))), 4]], speed: 20 },
  spring: { n: 'Stretching a spring', knob: ['Extension', 'cm', 0, 10, 0.5, 0], ch: [['Force', 'N', x => 0.25 * x, 0.01]] },
  light: { n: 'Lamp and light sensor', knob: ['Distance', 'cm', 10, 100, 5, 20], ch: [['Illuminance', 'lux', x => 40 / (x / 100) ** 2, 1.5]] },
  ohm: { n: 'Resistor on a power supply', knob: ['Supply', 'V', 0, 6, 0.5, 0], ch: [['Voltage', 'V', x => x, 0.01], ['Current', 'A', x => x / 100, 0.0002]] },
  sound: { n: 'Speaker and sound level sensor', knob: ['Distance', 'cm', 10, 160, 10, 10], ch: [['Sound level', 'dB', x => 90 - 20 * Math.log10(x / 10), 0.3]] },
  acid: { n: 'Acid and alkali titration', knob: ['Volume added', 'mL', 0, 40, 0.5, 0], ch: [['pH', '', titrate, 0.02]] },
  gas: { n: 'Air in a syringe', knob: ['Volume', 'mL', 6, 20, 1, 10], ch: [['Pressure', 'kPa', x => 1000 / x, 0.4]] }
};
D.practice = kind => {
  const k = P[kind]; if (!k) throw new Error('There is no practice version of that'); D.sensors.filter(s => s.practice).forEach(s => s.close()); if (D.sensors.length) throw new Error('Disconnect your sensors before you use a practice one');
  let timer = 0; const knob = k.knob && { label: k.knob[0], unit: k.knob[1], min: k.knob[2], max: k.knob[3], step: k.knob[4], value: k.knob[5] };
  const s = { id: G.uid(), kind: 'practice', practice: kind, name: 'Practice: ' + k.n.toLowerCase(), detail: k.speed > 1 ? `runs ${k.speed} times faster than real time` : 'made-up readings', battery: null, minPeriod: 0.02, knob };
  s.channels = k.ch.map(([name, unit, f, n]) => ({ name, unit, on: true, set(v) { this.on = v; }, value: null, f, n }));
  const emit = (t, f) => { s.channels.forEach(c => { c.value = c.f(knob ? knob.value : t) + gauss(c.n); }); s.channels.forEach(c => f(c)); };
  s.start = async (p, f, go) => { clearInterval(timer); let i = 0; const t0 = performance.now(), v = k.speed || 1; timer = setInterval(() => { if (!go) return emit(0, f); const due = Math.floor((performance.now() - t0) / 1000 * v / p); for (let q = 0; i <= due && q < 2000 && timer; q++) emit(i++ * p, f); }, go ? Math.max(20, Math.min(100, p / v * 1000)) : 250); return p; };
  s.stop = async () => { clearInterval(timer); timer = 0; s.channels.forEach(c => { c.value = null; }); }; s.close = async () => { clearInterval(timer); timer = 0; D.drop(s); };
  return D.add(s);
};
})(self.Venus);
