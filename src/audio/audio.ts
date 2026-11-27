import { store } from '../state/store';

// ---------------------------------------------------------------------------
// Fully synthesised sound: no audio files. A soft tanpura-and-pluck score in
// a Yaman-like scale, railway ambience (rumble + wheel clack), station wind
// and birds, rain, and gentle UI sounds. All quiet by design.
// ---------------------------------------------------------------------------

type Ambience = 'none' | 'station' | 'travel' | 'cabin' | 'menu';

class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  music!: GainNode;
  sfx!: GainNode;
  amb!: GainNode;
  noiseBuf!: AudioBuffer;
  ambNodes: AudioNode[] = [];
  ambMode: Ambience = 'none';
  rain = false;
  rainNodes: AudioNode[] = [];
  timers: number[] = [];
  musicTimer = 0;
  nextNoteTime = 0;
  beat = 0;

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain();
    this.master.connect(c.destination);
    this.music = c.createGain(); this.music.connect(this.master);
    this.sfx = c.createGain(); this.sfx.connect(this.master);
    this.amb = c.createGain(); this.amb.connect(this.master);
    this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.applySettings();
    store.subscribe(() => this.applySettings());
    this.startMusic();
    const mode = this.ambMode; this.ambMode = 'none'; this.setAmbience(mode);
  }

  applySettings() {
    if (!this.ctx) return;
    const s = store.get().settings;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.muted ? 0 : s.master, t, 0.1);
    this.music.gain.setTargetAtTime(s.music * 0.35, t, 0.2);
    this.sfx.gain.setTargetAtTime(s.sfx * 0.6, t, 0.05);
    this.amb.gain.setTargetAtTime(s.ambience * 0.5, t, 0.2);
  }

  // ---------- helpers ----------
  private noise(dest: AudioNode, type: BiquadFilterType, freq: number, q: number, gain: number, loop = true) {
    const c = this.ctx!;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf; src.loop = loop;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(dest);
    src.start();
    return { src, f, g };
  }
  private tone(freq: number, dur: number, opts: { type?: OscillatorType; gain?: number; attack?: number; dest?: AudioNode; when?: number; slide?: number; filter?: number } = {}) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t = opts.when ?? c.currentTime;
    const o = c.createOscillator();
    o.type = opts.type ?? 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (opts.slide) o.frequency.exponentialRampToValueAtTime(opts.slide, t + dur);
    const g = c.createGain();
    const peak = opts.gain ?? 0.3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + (opts.attack ?? 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node: AudioNode = o;
    if (opts.filter) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opts.filter; o.connect(f); node = f; }
    node.connect(g); g.connect(opts.dest ?? this.sfx);
    o.start(t); o.stop(t + dur + 0.05);
  }

  // ---------- music ----------
  private startMusic() {
    const c = this.ctx!;
    // delay echo for the plucks
    const delay = c.createDelay(); delay.delayTime.value = 0.42;
    const fb = c.createGain(); fb.gain.value = 0.32;
    const wet = c.createGain(); wet.gain.value = 0.35;
    delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(this.music);
    const SA = 146.83; // D3
    // tanpura-ish drone: Pa, Sa, Sa, Sa(low)
    const drone = [SA * 1.5, SA * 2, SA * 2, SA];
    // Yaman-flavoured scale degrees (ratios)
    const scale = [1, 9 / 8, 5 / 4, 45 / 32, 3 / 2, 27 / 16, 15 / 8, 2, 9 / 4, 5 / 2];
    const phrase = [0, 2, 4, 3, 2, 1, 0, -1, 4, 5, 7, 6, 4, 3, 2, -1, 7, 6, 5, 4, 3, 4, 2, -1, 1, 2, 3, 4, 2, 1, 0, -1];
    this.nextNoteTime = c.currentTime + 0.3;
    const beat = 0.55;
    const tick = () => {
      if (!this.ctx) return;
      while (this.nextNoteTime < c.currentTime + 1.2) {
        const t = this.nextNoteTime;
        const d = drone[this.beat % 4];
        this.tone(d, 2.4, { type: 'triangle', gain: 0.05, attack: 0.04, dest: this.music, when: t, filter: 900 });
        if (this.beat % 2 === 0) {
          const deg = phrase[(this.beat / 2) % phrase.length];
          if (deg >= 0 && Math.random() < 0.85) {
            const f = SA * 2 * scale[deg];
            this.tone(f, 1.6, { type: 'triangle', gain: 0.07, attack: 0.008, dest: delay, when: t, filter: 2200 });
            this.tone(f, 1.6, { type: 'sine', gain: 0.06, attack: 0.008, dest: this.music, when: t });
          }
        }
        this.beat++;
        this.nextNoteTime += beat;
      }
    };
    this.musicTimer = window.setInterval(tick, 250);
  }

  // ---------- ambience ----------
  setAmbience(mode: Ambience) {
    if (mode === this.ambMode) return;
    this.ambMode = mode;
    if (!this.ctx) return;
    const c = this.ctx;
    this.ambNodes.forEach((n) => { try { (n as AudioBufferSourceNode).stop?.(); } catch { /* */ } n.disconnect(); });
    this.ambNodes = [];
    this.timers.forEach((t) => clearInterval(t));
    this.timers = [];
    if (mode === 'none') return;
    if (mode === 'station' || mode === 'menu') {
      const w = this.noise(this.amb, 'bandpass', 500, 0.5, 0.06);
      this.ambNodes.push(w.src, w.g);
      const lfo = c.createOscillator(); lfo.frequency.value = 0.07;
      const lg = c.createGain(); lg.gain.value = 250; lfo.connect(lg); lg.connect(w.f.frequency); lfo.start();
      this.ambNodes.push(lfo);
      this.timers.push(window.setInterval(() => { if (Math.random() < 0.45) this.bird(); }, 1800));
    }
    if (mode === 'travel' || mode === 'cabin' || mode === 'menu') {
      const vol = mode === 'travel' ? 1 : mode === 'cabin' ? 0.6 : 0.35;
      const r = this.noise(this.amb, 'lowpass', 160, 0.7, 0.25 * vol);
      this.ambNodes.push(r.src, r.g);
      let k = 0;
      this.timers.push(window.setInterval(() => {
        // da-dum ... da-dum: wheels over rail joints
        const t = c.currentTime;
        const pat = [0, 0.11, 0.62, 0.73];
        if (k++ % 2 === 0) pat.forEach((o) => this.clack(t + o, 0.12 * vol));
      }, 620));
    }
  }
  setRain(on: boolean) {
    if (on === this.rain) return;
    this.rain = on;
    if (!this.ctx) return;
    this.rainNodes.forEach((n) => { try { (n as AudioBufferSourceNode).stop?.(); } catch { /* */ } n.disconnect(); });
    this.rainNodes = [];
    if (on) { const r = this.noise(this.amb, 'highpass', 1800, 0.3, 0.07); this.rainNodes.push(r.src, r.g); }
  }
  private clack(t: number, gain: number) {
    const c = this.ctx!;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 2;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    src.connect(f); f.connect(g); g.connect(this.amb);
    src.start(t, Math.random()); src.stop(t + 0.1);
  }
  private bird() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const base = 2200 + Math.random() * 1600;
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) this.tone(base, 0.09, { gain: 0.025, dest: this.amb, when: t + i * 0.13, slide: base * (1.2 + Math.random() * 0.3) });
  }

  // ---------- sfx ----------
  whistle() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const f of [587, 740, 880]) this.tone(f, 1.1, { type: 'sawtooth', gain: 0.05, attack: 0.08, when: t, filter: 1600 });
    for (const f of [587, 740, 880]) this.tone(f, 0.7, { type: 'sawtooth', gain: 0.045, attack: 0.06, when: t + 1.25, filter: 1600 });
  }
  click() { this.tone(880, 0.05, { type: 'square', gain: 0.04, filter: 2000 }); }
  key() { this.tone(520 + Math.random() * 60, 0.04, { type: 'square', gain: 0.03, filter: 1500 }); }
  good() { this.tone(660, 0.12, { gain: 0.12 }); this.tone(990, 0.2, { gain: 0.1, when: (this.ctx?.currentTime ?? 0) + 0.08 }); }
  bad() { this.tone(220, 0.18, { type: 'triangle', gain: 0.12, slide: 180 }); }
  step() { this.tone(120 + Math.random() * 30, 0.05, { type: 'triangle', gain: 0.05, filter: 400 }); }
  talk() { this.tone(300 + Math.random() * 120, 0.05, { type: 'square', gain: 0.02, filter: 900 }); }
  win() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [587, 740, 880, 1174].forEach((f, i) => this.tone(f, 0.5, { type: 'triangle', gain: 0.1, when: t + i * 0.11 }));
  }
  postcard() {
    if (!this.ctx) return;
    const c = this.ctx; const t = c.currentTime;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(800, t); f.frequency.exponentialRampToValueAtTime(3000, t + 0.3);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    src.connect(f); f.connect(g); g.connect(this.sfx); src.start(t); src.stop(t + 0.4);
    [1174, 1568].forEach((fr, i) => this.tone(fr, 0.6, { gain: 0.06, when: t + 0.25 + i * 0.1 }));
  }
}

export const audio = new AudioEngine();
