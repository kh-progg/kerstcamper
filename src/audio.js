// Alle geluid is ter plekke gesynthetiseerd; geen geluidsbestanden.
let ctx, uit, galm, ruis, motorN, stil = false;
const TOON = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
const lagen = {};

export function start() {
  if (ctx) { ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* oudere iPhone */ } // ook geluid met de stilteschakelaar aan
  ctx = new AC();
  uit = ctx.createGain(); uit.gain.value = stil ? 0 : 0.8;
  const comp = ctx.createDynamicsCompressor(); uit.connect(comp); comp.connect(ctx.destination);
  const n = ctx.sampleRate * 2;
  ruis = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = ruis.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const ir = ctx.createBuffer(2, ctx.sampleRate * 3.2, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2.6; }
  galm = ctx.createConvolver(); galm.buffer = ir;
  const g = ctx.createGain(); g.gain.value = 0.5; galm.connect(g); g.connect(uit);
  ctx.resume();
}
export function demp(v) { stil = v; if (ctx) uit.gain.setTargetAtTime(v ? 0 : 0.8, ctx.currentTime, 0.05); }
export const isStil = () => stil;
// iOS zet geluid stil na vergrendelen of een telefoontje; de volgende tik zet het weer aan
export function wek() { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); }
export function pauze(v) { if (ctx) v ? ctx.suspend() : ctx.resume(); }

function noot(f, { type = 'sine', duur = 0.3, vol = 0.2, na = 0, naar = f, echo = 0, aanzet = 0.005 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + na, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (naar !== f) o.frequency.exponentialRampToValueAtTime(naar, t + duur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + aanzet); g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
  o.connect(g); g.connect(uit);
  if (echo) { const e = ctx.createGain(); e.gain.value = echo; g.connect(e); e.connect(galm); }
  o.start(t); o.stop(t + duur + 0.05);
}
function sis(f, { duur = 0.05, vol = 0.3, na = 0, q = 1.5, type = 'bandpass', echo = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + na, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = ruis; b.type = type; b.frequency.value = f; b.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
  s.connect(b); b.connect(g); g.connect(uit); if (echo) g.connect(galm);
  s.start(t, Math.random()); s.stop(t + duur + 0.05);
}
function laag(naam, maak) { if (!ctx || lagen[naam]) return; const g = ctx.createGain(); g.gain.value = 0; g.connect(uit); lagen[naam] = { g, bronnen: maak(g) }; }
function laagVol(naam, v, tc = 0.6) { if (lagen[naam]) lagen[naam].g.gain.setTargetAtTime(v, ctx.currentTime, tc); }
const lus = (f, type, bestemming) => { const s = ctx.createBufferSource(); s.buffer = ruis; s.loop = true; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; s.connect(b); b.connect(bestemming); s.start(); return b; };

export const klank = {
  tik: (i = 0) => sis(1800 + Math.random() * 2600, { duur: 0.03, vol: 0.1, na: i, q: 3 }),
  klik(i = 0) { sis(2600, { duur: 0.035, vol: 0.55, q: 1 }); sis(700, { duur: 0.05, vol: 0.4, q: 1 }); noot(TOON[i % 12] * 2, { type: 'triangle', duur: 0.5, vol: 0.16, echo: 0.25 }); noot(TOON[(i + 2) % 12] * 2, { type: 'triangle', duur: 0.5, vol: 0.08, na: 0.07, echo: 0.25 }); },
  pak: () => noot(740, { duur: 0.09, vol: 0.1, naar: 990 }),
  fout: () => { noot(150, { type: 'triangle', duur: 0.16, vol: 0.35, naar: 105 }); noot(120, { type: 'triangle', duur: 0.2, vol: 0.3, naar: 85, na: 0.13 }); },
  plof() { noot(110, { duur: 0.5, vol: 0.6, naar: 38 }); sis(900, { duur: 0.35, vol: 0.45, q: 0.6 }); [0, 2, 4, 5, 7, 9].forEach((n, i) => noot(TOON[n] * 2, { type: 'triangle', duur: 0.7, vol: 0.09, na: 0.05 + i * 0.055, echo: 0.35 })); },
  toeter: () => { [0, 0.17].forEach((na, i) => [415, 523].forEach((f) => noot(f, { type: 'square', duur: i ? 0.26 : 0.11, vol: 0.05, na }))); },
  schaap: () => { for (let i = 0; i < 9; i++) noot(i % 2 ? 330 : 365, { type: 'sawtooth', duur: 0.075, vol: 0.05, na: i * 0.055 }); },
  kiwi: () => { noot(1300, { duur: 0.18, vol: 0.07, naar: 2300 }); noot(1300, { duur: 0.22, vol: 0.07, naar: 2500, na: 0.22 }); },
  lampen() { sis(3200, { duur: 0.03, vol: 0.5 }); [261.63, 329.63, 392, 523.25, 659.25].forEach((f, i) => noot(f, { type: 'triangle', duur: 2.2, vol: 0.11, na: 0.08 + i * 0.03, echo: 0.4 })); },
  lampUit: () => sis(2200, { duur: 0.03, vol: 0.45, echo: 1 }),
  druppel: () => noot(1500, { duur: 0.16, vol: 0.22, naar: 2300, echo: 1.6 }),
  worm: (i, n) => noot(TOON[Math.floor((i / Math.max(1, n)) * 11)] * 2, { duur: 1.3, vol: 0.1, echo: 0.9, aanzet: 0.01 }),
  slot() { [130.81, 261.63, 329.63, 392, 523.25, 783.99, 1046.5].forEach((f, i) => noot(f, { type: i < 2 ? 'triangle' : 'sine', duur: 5, vol: 0.13, na: i * 0.05, echo: 0.9, aanzet: 0.12 })); noot(65.4, { duur: 3, vol: 0.4, aanzet: 0.2 }); },
  dingdong: () => { noot(783.99, { duur: 0.9, vol: 0.18, echo: 0.4 }); noot(587.33, { duur: 1.2, vol: 0.18, na: 0.2, echo: 0.4 }); },
  strand() {
    laag('zee', (g) => { const b = lus(480, 'lowpass', g); const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 0.11; lg.gain.value = 300; l.connect(lg); lg.connect(b.frequency); l.start(); });
    laagVol('zee', 0.07, 1.5);
  },
  strandUit: () => laagVol('zee', 0, 1.2),
  motor(aan) {
    laag('motor', (g) => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; f.connect(g); motorN = [52, 78.5].map((h) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; o.connect(f); o.start(); return o; }); });
    laagVol('motor', aan ? 0.1 : 0, aan ? 0.4 : 0.08);
  },
  toeren(k) { if (motorN) motorN.forEach((o, i) => o.frequency.setTargetAtTime([52, 78.5][i] * (1 + k), ctx.currentTime, 0.2)); },
  grot() { laag('grot', (g) => { [55, 55.4, 82.6].forEach((f) => { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(g); o.start(); }); g.connect(galm); }); laagVol('grot', 0.09, 2); },
  grotUit: () => laagVol('grot', 0, 0.5),
};
export const tril = (p) => { try { navigator.vibrate?.(p); } catch { /* niet elk toestel trilt */ } };
