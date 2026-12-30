// Som da Torre das Runas: efeitos e música gerados no navegador (sem arquivos de áudio).
// Feito com @audiorective/core. Gerar o pacote: python3 som/build-som.py (embute no HTML).
import { AudioProcessor, createEngine } from '@audiorective/core';

const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const rnd = a => a[Math.floor(Math.random() * a.length)];

// ganho que segue o valor com suavidade (sem estalos)
const smooth = (ctx, g) => v => g.gain.setTargetAtTime(v, ctx.currentTime, 0.04);

/* ---------- Mesa: volume geral, liga/desliga, compressor e eco de salão ---------- */
class Mesa extends AudioProcessor {
  constructor(ctx) {
    const input = new GainNode(ctx), master = new GainNode(ctx, { gain: 0.8 });
    const comp = new DynamicsCompressorNode(ctx, { threshold: -14, knee: 10, ratio: 4, attack: 0.004, release: 0.2 });
    const send = new GainNode(ctx), verb = new ConvolverNode(ctx), wet = new GainNode(ctx, { gain: 0.32 });
    super(ctx, ({ param }) => ({
      params: {
        volume: param({ default: 0.8, min: 0, max: 1, bind: { set: smooth(ctx, master) } }),
      },
    }));
    verb.buffer = Mesa.impulse(ctx, 1.7);
    this.input_ = input; this.send = send; this.out = comp;
    this.defineGraph(() => [[input, master], [send, verb], [verb, wet], [wet, master], [master, comp]]);
  }
  static impulse(ctx, sec) { // eco de salão de pedra, gerado por ruído que decai
    const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    return b;
  }
  get input() { return this.input_; }
  get output() { return this.out; }
}

/* ---------- vozes básicas, usadas por efeitos e música ---------- */
class Vozes {
  constructor(ctx, dest, send) { this.ctx = ctx; this.dest = dest; this.send = send; this.live = 0; this.noise = null; }
  noiseBuf() {
    if (!this.noise) { const n = this.ctx.sampleRate, b = this.ctx.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.noise = b; }
    return this.noise;
  }
  track(node, end) { this.live++; node.onended = () => { this.live--; }; node.stop(end); }
  env(t, peak, a, dur) { // ganho com ataque e queda exponencial
    const g = new GainNode(this.ctx, { gain: 0 });
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
    return g;
  }
  route(g, wet) { g.connect(this.dest); if (wet && this.send) { const s = new GainNode(this.ctx, { gain: wet }); g.connect(s); s.connect(this.send); } }
  // sino / harpa: senoide + harmônico leve
  bell(t, midi, vol = 0.2, dur = 0.6, wet = 0.5, type = 'sine') {
    const f = mtof(midi), g = this.env(t, vol, 0.004, dur), o = new OscillatorNode(this.ctx, { type, frequency: f });
    const o2 = new OscillatorNode(this.ctx, { type: 'sine', frequency: f * 2.01 }), g2 = new GainNode(this.ctx, { gain: 0.25 });
    o.connect(g); o2.connect(g2); g2.connect(g); this.route(g, wet);
    o.start(t); o2.start(t); this.track(o, t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  // tom com glissando (zap, sopro de corneta etc.)
  tone(t, f0, f1, type, vol, dur, wet = 0.2, lp = 0) {
    const g = this.env(t, vol, 0.01, dur), o = new OscillatorNode(this.ctx, { type, frequency: f0 });
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    let src = o; if (lp) { const f = new BiquadFilterNode(this.ctx, { type: 'lowpass', frequency: lp, Q: 1 }); o.connect(f); src = f; }
    src.connect(g); this.route(g, wet); o.start(t); this.track(o, t + dur + 0.05);
  }
  // ruído filtrado (vento, fogo, estalo)
  hiss(t, type, f0, f1, q, vol, a, dur, wet = 0.3) {
    const s = new AudioBufferSourceNode(this.ctx, { buffer: this.noiseBuf(), loop: true }), f = new BiquadFilterNode(this.ctx, { type, frequency: f0, Q: q });
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + a + dur);
    const g = this.env(t, vol, a, dur); s.connect(f); f.connect(g); this.route(g, wet);
    s.start(t, Math.random() * 0.5); this.track(s, t + a + dur + 0.05);
  }
  // tambor grave (bumbo de guerra)
  drum(t, f = 70, vol = 0.5, dur = 0.35) { this.tone(t, f * 2.2, f * 0.6, 'sine', vol, dur, 0.15); }
}

/* ---------- Efeitos sonoros ---------- */
const PENTA = [0, 2, 4, 7, 9]; // escala pentatônica (soa "mágica" e nunca desafina)
class Efeitos extends AudioProcessor {
  constructor(ctx, send) {
    const out = new GainNode(ctx, { gain: 0.8 }), wet = new GainNode(ctx, { gain: 0.8 }); // o eco segue o mesmo volume
    const so = smooth(ctx, out), sw = smooth(ctx, wet);
    super(ctx, ({ param }) => ({
      params: { volume: param({ default: 0.8, min: 0, max: 1, bind: { set: v => { so(v); sw(v); } } }) },
    }));
    wet.connect(send); this.out = out; this.v = new Vozes(ctx, out, wet); this.last = {}; this.tapStep = 0; this.tapAt = 0;
  }
  get output() { return this.out; }
  // evita empilhar o mesmo som muitas vezes (cliques rápidos, tiros da torre)
  gate(id, ms, cap = 28) {
    const now = performance.now(); if (now - (this.last[id] || 0) < ms || this.v.live > cap) return false;
    this.last[id] = now; return true;
  }
  get t() { return this.context.currentTime + 0.01; }
  penta(step, base = 72) { const o = Math.floor(step / 5); return base + 12 * o + PENTA[((step % 5) + 5) % 5]; }

  toque() { // tocar na torre: sininho que sobe quando você clica rápido
    if (!this.gate('toque', 40)) return;
    const now = performance.now(); this.tapStep = now - this.tapAt < 450 ? (this.tapStep + 1) % 8 : 0; this.tapAt = now;
    this.v.bell(this.t, this.penta(this.tapStep), 0.16, 0.45, 0.45);
  }
  compra() { // comprar familiar: duas notas que sobem
    if (!this.gate('compra', 60)) return; const t = this.t;
    this.v.bell(t, 79, 0.16, 0.3, 0.3, 'triangle'); this.v.bell(t + 0.07, 84, 0.16, 0.5, 0.4, 'triangle');
  }
  invocacao(primeira) { // orbe de mana voando até a casa
    if (!this.gate('invoc', 120)) return; const t = this.t;
    this.v.hiss(t, 'bandpass', 500, 3500, 3, 0.12, 0.25, 0.55, 0.5);
    const n = primeira ? [72, 76, 79, 84, 88] : [76, 79, 84];
    n.forEach((m, i) => this.v.bell(t + 0.1 + i * 0.07, m, 0.11, 0.7, 0.6));
  }
  melhoria() {
    if (!this.gate('melh', 80)) return; const t = this.t;
    [67, 71, 74, 79].forEach((m, i) => this.v.bell(t + i * 0.05, m, 0.1, 0.8, 0.5, 'triangle'));
  }
  circulo() { // novo Círculo Arcano: acorde de vitória
    if (!this.gate('circ', 500)) return; const t = this.t;
    [60, 64, 67, 72].forEach(m => this.v.bell(t, m, 0.09, 1.8, 0.6, 'triangle'));
    [72, 76, 79, 84, 88, 91].forEach((m, i) => this.v.bell(t + 0.15 + i * 0.08, m, 0.1, 0.9, 0.6));
  }
  cometa() {
    if (!this.gate('cometa', 200)) return; const t = this.t;
    for (let i = 0; i < 8; i++) this.v.bell(t + i * 0.035, 84 + PENTA[i % 5] + 12 * Math.floor(i / 5), 0.07, 0.5, 0.6);
    this.v.hiss(t, 'highpass', 3000, 8000, 0.7, 0.06, 0.02, 0.5, 0.5);
  }
  reliquia() {
    if (!this.gate('relic', 200)) return; const t = this.t + 0.15;
    [74, 78, 81, 86, 90].forEach((m, i) => this.v.bell(t + i * 0.09, m, 0.12, 1.0, 0.6, 'triangle'));
  }
  hordaChega() { // corneta grave + tambores
    const t = this.t; const v = this.v;
    v.tone(t, mtof(50), mtof(50), 'sawtooth', 0.12, 1.3, 0.4, 900); v.tone(t, mtof(57), mtof(57), 'sawtooth', 0.08, 1.3, 0.4, 900);
    v.tone(t + 1.1, mtof(53), mtof(53), 'sawtooth', 0.12, 1.4, 0.4, 900); v.tone(t + 1.1, mtof(57), mtof(57), 'sawtooth', 0.08, 1.4, 0.4, 900);
    [0, 0.5, 1.0, 1.25].forEach(d => v.drum(t + d, 62, 0.5));
  }
  golpe() { // toque em inimigo
    if (!this.gate('golpe', 45)) return; const t = this.t;
    this.v.tone(t, 900, 220, 'triangle', 0.13, 0.12, 0.1); this.v.hiss(t, 'bandpass', 2500, 900, 1.5, 0.08, 0.002, 0.08, 0.05);
  }
  raio() { // o raio contínuo do cristal: um zumbido mágico bem baixinho, em pedaços que se emendam enquanto ele está aceso
    if (!this.gate('raio', 260, 20)) return; const t = this.t;
    this.v.hiss(t, 'bandpass', 640, 680, 14, 0.07, 0.18, 0.32, 0.25); this.v.hiss(t, 'bandpass', 1900, 2300, 9, 0.025, 0.18, 0.3, 0.35);
  }
  abate(chefe) {
    if (!this.gate('abate', 50)) return; const t = this.t;
    this.v.hiss(t, 'lowpass', 2400, 300, 0.8, chefe ? 0.3 : 0.16, 0.002, chefe ? 0.6 : 0.22, 0.2);
    this.v.bell(t + 0.04, rnd([86, 88, 91]), 0.07, 0.35, 0.4);
    if (chefe) this.v.drum(t, 45, 0.6, 0.7);
  }
  escudo() { // inimigo batendo no escudo
    if (!this.gate('escudo', 160)) return;
    const t = this.t; this.v.tone(t, 200, 90, 'sine', 0.18, 0.18, 0.1); this.v.hiss(t, 'lowpass', 800, 200, 0.7, 0.07, 0.002, 0.12, 0.1);
  }
  feitico(id) {
    const t = this.t, v = this.v;
    if (id === 'fogo') { v.hiss(t, 'lowpass', 600, 3000, 0.8, 0.28, 0.08, 0.5, 0.3); v.drum(t + 0.15, 48, 0.55, 0.6); v.hiss(t + 0.15, 'lowpass', 1800, 150, 0.6, 0.22, 0.005, 0.9, 0.4); }
    else if (id === 'raio') { v.tone(t, 2400, 120, 'sawtooth', 0.12, 0.35, 0.3, 4000); v.hiss(t, 'highpass', 2000, 6000, 0.7, 0.18, 0.002, 0.3, 0.4); v.drum(t + 0.05, 40, 0.5, 0.8); }
    else if (id === 'gelo') { v.hiss(t, 'bandpass', 4000, 1200, 2, 0.14, 0.3, 1.6, 0.6); [88, 91, 95, 98, 100].forEach((m, i) => v.bell(t + i * 0.09, m, 0.06, 0.9, 0.7)); }
    else if (id === 'cura') { [62, 66, 69, 74].forEach((m, i) => v.bell(t + i * 0.06, m, 0.1, 1.4, 0.6, 'triangle')); v.hiss(t, 'bandpass', 800, 2400, 2, 0.06, 0.4, 0.9, 0.6); }
  }
  vitoria() {
    const t = this.t; [67, 71, 74, 79].forEach((m, i) => this.v.bell(t + i * 0.12, m, 0.13, 0.7, 0.5, 'triangle'));
    [79, 83, 86].forEach(m => this.v.bell(t + 0.55, m, 0.09, 1.8, 0.6, 'triangle'));
  }
  derrota() {
    const t = this.t; [69, 65, 62, 57].forEach((m, i) => this.v.tone(t + i * 0.22, mtof(m), mtof(m) * 0.98, 'triangle', 0.13, 0.5, 0.5, 1800));
  }
}

/* ---------- Música ambiente gerada (nunca repete igual) ---------- */
// dia: calmo, ré menor modal (Dm, B♭, F, C); horda: mais rápida, com tambores (Dm, B♭, Gm, A)
const MOODS = {
  dia:   { bpm: 66, chords: [[50, 57, 62, 65, 69], [46, 53, 62, 65, 70], [41, 53, 60, 65, 69], [48, 55, 60, 64, 67]], pad: 1400, harp: 0.45, drums: false },
  noite: { bpm: 60, chords: [[50, 57, 62, 65, 69], [46, 53, 62, 65, 70], [43, 55, 62, 67, 70], [45, 52, 61, 64, 69]], pad: 900, harp: 0.3, drums: false },
  horda: { bpm: 92, chords: [[50, 57, 62, 65, 69], [46, 53, 62, 65, 70], [43, 55, 62, 67, 70], [45, 52, 61, 64, 69]], pad: 1100, harp: 0.55, drums: true },
};
class Musica extends AudioProcessor {
  constructor(ctx, send) {
    const out = new GainNode(ctx, { gain: 0.5 }), wet = new GainNode(ctx, { gain: 0.5 }); // o eco segue o mesmo volume
    const so = smooth(ctx, out), sw = smooth(ctx, wet);
    super(ctx, ({ param }) => ({
      params: { volume: param({ default: 0.5, min: 0, max: 1, bind: { set: v => { so(v); sw(v); } } }) },
    }));
    wet.connect(send); this.out = out; this.v = new Vozes(ctx, out, wet); this.mood = 'dia'; this.next = 'dia';
    this.timer = 0; this.step = 0; this.at = 0; this.chord = 0;
  }
  get output() { return this.out; }
  setMood(m) { if (MOODS[m]) this.next = m; }
  tocar() { if (this.timer) return; this.at = this.context.currentTime + 0.1; this.step = 0; this.timer = setInterval(() => this.agendar(), 60); this.agendar(); }
  parar() { clearInterval(this.timer); this.timer = 0; }
  // agenda as notas dos próximos 0,3 s (relógio do áudio, sem atrasos)
  agendar() {
    const ctx = this.context; if (ctx.state !== 'running') return;
    if (this.at < ctx.currentTime) this.at = ctx.currentTime + 0.05; // voltou de uma pausa
    while (this.at < ctx.currentTime + 0.3) { this.nota(this.at, this.step); this.at += 60 / MOODS[this.mood].bpm / 2; this.step++; }
  }
  nota(t, s) { // s = colcheia; 16 colcheias = 2 compassos por acorde
    if (s % 16 === 0) { this.mood = this.next; this.chord = (s / 16) % 4; }
    const M = MOODS[this.mood], ch = M.chords[this.chord], beat = 60 / M.bpm, v = this.v;
    if (s % 16 === 0) { // acorde longo (pad) + baixo
      const len = beat * 8;
      ch.slice(1, 4).forEach(m => this.pad(t, m, len, M.pad));
      v.tone(t, mtof(ch[0] - 12), mtof(ch[0] - 12), 'sine', 0.16, len * 0.95, 0.1);
    }
    // harpa: notas do acorde em ordem meio aleatória
    const e = s % 16;
    if (Math.random() < M.harp * (e % 2 === 0 ? 1 : 0.6)) {
      const pool = ch.slice(2).concat(ch.slice(2).map(m => m + 12));
      v.bell(t, rnd(pool), 0.05 + Math.random() * 0.03, beat * 2.2, 0.6, 'triangle');
    }
    if (M.drums) {
      if (e % 4 === 0) v.drum(t, 55, e % 8 === 0 ? 0.34 : 0.22, 0.4);
      if (e === 14 || e === 15) v.drum(t, 85, 0.16, 0.2);
      if (e % 2 === 1) v.hiss(t, 'highpass', 7000, 7000, 0.7, 0.018, 0.002, 0.05, 0.05);
    }
  }
  pad(t, m, len, lp) { // dois osciladores desafinados com filtro: "coro" suave
    const ctx = this.context, g = new GainNode(ctx, { gain: 0 }), f = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: lp, Q: 0.5 });
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.045, t + len * 0.35); g.gain.setValueAtTime(0.045, t + len * 0.7); g.gain.linearRampToValueAtTime(0, t + len * 1.05);
    for (const d of [-6, 6]) { const o = new OscillatorNode(ctx, { type: 'sawtooth', frequency: mtof(m), detune: d }); o.connect(f); o.start(t); this.v.track(o, t + len * 1.06); }
    f.connect(g); this.v.route(g, 0.7);
  }
}

/* ---------- motor ---------- */
export function criar(context) { // context opcional: usado para testes offline
  return createEngine((ctx, { defineGraph }) => {
    const mesa = new Mesa(ctx);
    const efeitos = new Efeitos(ctx, mesa.send);
    const musica = new Musica(ctx, mesa.send);
    defineGraph(() => [[efeitos, mesa], [musica, mesa], [mesa, ctx.destination]]);
    return { mesa, efeitos, musica };
  }, context ? { context } : undefined);
}
