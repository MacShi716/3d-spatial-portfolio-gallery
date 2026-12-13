// 原生 Web Audio 实时合成音效，无任何外部音频文件
let ctx = null, master = null;
let muted = (() => { try { return localStorage.getItem("gallery-muted") === "1"; } catch { return false; } })();
export const isMuted = () => muted;
export function setMuted(v) { muted = v; try { localStorage.setItem("gallery-muted", v ? "1" : "0"); } catch {} if (master) master.gain.value = v ? 0 : 0.5; }
function ensure() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume().catch(() => {}); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  try { ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination); } catch { ctx = null; }
  return ctx;
}
export function unlock() { ensure(); }
function tone(freq, dur, { type = "sine", vol = 0.2, at = 0, slide = 0 } = {}) {
  const c = ensure(); if (!c || muted) return;
  const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, { vol = 0.12, from = 400, to = 2400 } = {}) {
  const c = ensure(); if (!c || muted) return;
  const len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
  s.buffer = buf; f.type = "bandpass"; f.Q.value = 1.2; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur * 0.6);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master); s.start(t);
}
export const sfx = {
  hover: () => tone(1568, 0.09, { vol: 0.07, type: "triangle" }),
  click: () => { tone(880, 0.12, { vol: 0.14 }); tone(1320, 0.16, { vol: 0.1, at: 0.06 }); },
  fly: () => noise(0.7, { vol: 0.09, from: 300, to: 1800 }),
  ripple: () => tone(520, 0.35, { vol: 0.1, slide: 0.6 }),
  themeDay: () => { tone(523, 0.18, { vol: 0.1 }); tone(784, 0.25, { vol: 0.09, at: 0.08 }); tone(1047, 0.3, { vol: 0.07, at: 0.16 }); },
  themeNight: () => { tone(392, 0.3, { vol: 0.1, type: "sawtooth", slide: 0.5 }); tone(196, 0.45, { vol: 0.08, at: 0.1, slide: 0.7 }); },
  close: () => tone(660, 0.12, { vol: 0.08, slide: 0.7 }),
  unmute: () => tone(988, 0.12, { vol: 0.1 }),
};
