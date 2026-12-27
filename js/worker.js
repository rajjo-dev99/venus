/* Runs exact algebra off the main thread, so a hard problem never freezes the page. */
self.window = self;
importScripts('../vendor/algebrite.js', 'engine-core.js', 'engine-algebra.js', 'engine-functions.js', 'engine-more.js', 'engine-program.js');
self.VenusEngine.setAlgebra(self.Algebrite);
const waiting = new Map(); let n = 0;
/* A program talks to the page while it runs: "tell" shows something, "ask" waits for a reply. */
self.onmessage = async e => {
  const { id, src, opts, prog, reply, v } = e.data; if (reply) { const f = waiting.get(reply); waiting.delete(reply); if (f) f(v); return; }
  const E = self.VenusEngine; if (!prog) return self.postMessage({ id, res: E.evaluate(src, opts) });
  self.postMessage({ id, res: await E.runProgram(src, opts, q => new Promise(ok => { waiting.set(++n, ok); self.postMessage({ id, ask: n, q }); }), q => self.postMessage({ id, tell: q })) });
};
self.postMessage({ ready: true });
