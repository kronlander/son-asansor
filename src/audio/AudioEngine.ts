export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientNodes: AudioNode[] = [];
  private volume = 0.8;
  private heartbeatTimer = 0;
  private musicInterval: number | null = null;

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();

    // Master compressor to prevent clipping during loud jumpscares/explosions
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 18;
    comp.ratio.value = 6;
    comp.connect(this.ctx.destination);

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volume;
    this.masterGain.connect(comp);

    this.dryGain = this.ctx.createGain();
    this.dryGain.gain.value = 0.85;
    this.dryGain.connect(this.masterGain);

    // Spatial Convolution Reverb Bus
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this.createImpulseResponse(2.2, 2.6);
    this.reverbGain = this.ctx.createGain();
    this.reverbGain.gain.value = 0.35;
    this.reverbNode.connect(this.reverbGain);
    this.reverbGain.connect(this.masterGain);

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0.28;
    this.ambientGain.connect(this.masterGain);
  }

  private createImpulseResponse(duration: number, decay: number): AudioBuffer {
    const rate = this.ctx!.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = this.ctx!.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return impulse;
  }

  private route(node: AudioNode, wet = 0.4) {
    if (!this.dryGain || !this.reverbNode) return;
    node.connect(this.dryGain);
    if (wet > 0 && this.ctx) {
      const send = this.ctx.createGain();
      send.gain.value = wet;
      node.connect(send);
      send.connect(this.reverbNode);
    }
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
    }
  }

  stopAmbient() {
    for (const n of this.ambientNodes) {
      try {
        (n as AudioScheduledSourceNode).stop?.();
        n.disconnect();
      } catch {
        // ignore
      }
    }
    this.ambientNodes = [];
  }

  stopMusic() {
    if (this.musicInterval !== null) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }

  startMusic(mood: 'intro' | 'ending_good' | 'ending_dark') {
    this.init();
    this.stopMusic();
    if (!this.ctx) return;

    const chords =
      mood === 'ending_good'
        ? [
            [261.63, 329.63, 392.0, 523.25],
            [196.0, 246.94, 293.66, 392.0],
            [220.0, 261.63, 329.63, 440.0],
            [174.61, 220.0, 261.63, 349.23],
          ]
        : mood === 'intro'
          ? [
              [220.0, 261.63, 329.63, 440.0],
              [174.61, 220.0, 261.63, 329.63],
              [146.83, 174.61, 220.0, 293.66],
              [164.81, 196.0, 246.94, 329.63],
            ]
          : [
              [110.0, 130.81, 164.81, 207.65],
              [103.83, 123.47, 155.56, 196.0],
            ];

    let step = 0;
    const playStep = () => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const chord = chords[Math.floor(step / 4) % chords.length];
      const note = chord[step % chord.length];
      step++;

      // Warm detuned dual-oscillator cinema pad
      for (const detune of [-7, 7]) {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = mood === 'ending_dark' ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(note, now);
        osc.detune.value = detune;

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(mood === 'ending_good' ? 1600 : 880, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.085, now + 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 2.1);

        osc.connect(filter);
        filter.connect(gain);
        this.route(gain, 0.75);
        osc.start(now);
        osc.stop(now + 2.2);
      }

      // Deep sub bass on downbeat
      if (step % 4 === 1) {
        const sub = this.ctx.createOscillator();
        const sg = this.ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(chord[0] * 0.25, now);
        sg.gain.setValueAtTime(0.001, now);
        sg.gain.linearRampToValueAtTime(0.16, now + 0.15);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 2.4);
        sub.connect(sg);
        this.route(sg, 0.35);
        sub.start(now);
        sub.stop(now + 2.5);
      }
    };

    playStep();
    this.musicInterval = window.setInterval(playStep, mood === 'ending_dark' ? 950 : 680);
  }

  startAmbient(mode: 'diner' | 'alley' | 'poolrooms' | 'maze') {
    this.init();
    this.stopAmbient();
    if (!this.ctx || !this.ambientGain) return;

    // Adjust spatial reverb amount per environment
    if (this.reverbGain) {
      this.reverbGain.gain.value = mode === 'poolrooms' ? 0.72 : mode === 'maze' ? 0.45 : 0.3;
    }

    // Layered sub-drone (root + detuned fifth)
    const rootFreq = mode === 'diner' ? 55 : mode === 'poolrooms' ? 46 : 41;
    for (const ratio of [1, 1.498]) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      osc.type = mode === 'poolrooms' ? 'sine' : 'sawtooth';
      osc.frequency.value = rootFreq * ratio;
      filter.type = 'lowpass';
      filter.frequency.value = mode === 'diner' ? 120 : 165;

      const g = this.ctx.createGain();
      g.gain.value = mode === 'diner' ? 0.08 : 0.16;
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.ambientGain);
      osc.start();
      this.ambientNodes.push(osc, filter, g);
    }

    // Pink-filtered rain / water / air ambience with slow wind LFO
    const bufSize = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.04) * 0.45;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = mode === 'poolrooms' ? 520 : mode === 'alley' ? 980 : 720;
    bp.Q.value = mode === 'poolrooms' ? 1.4 : 0.65;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.12;
    lfoGain.gain.value = 240;
    lfo.connect(lfoGain);
    lfoGain.connect(bp.frequency);
    lfo.start();

    const ng = this.ctx.createGain();
    ng.gain.value = mode === 'diner' ? 0.12 : mode === 'alley' ? 0.28 : 0.18;
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.ambientGain);
    noise.start();
    this.ambientNodes.push(noise, bp, ng, lfo, lfoGain);
  }

  playFootstep(water = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // 1. Sub heel thump
    const thump = this.ctx.createOscillator();
    const tg = this.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(95 + Math.random() * 20, now);
    thump.frequency.exponentialRampToValueAtTime(34, now + 0.07);
    tg.gain.setValueAtTime(water ? 0.14 : 0.22, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    thump.connect(tg);
    this.route(tg, water ? 0.55 : 0.25);
    thump.start(now);
    thump.stop(now + 0.09);

    // 2. Surface grit / water splash
    const dur = water ? 0.22 : 0.075;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.pow(1 - i / bufSize, water ? 1.3 : 2.6);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = water ? 'bandpass' : 'lowpass';
    filter.frequency.value = water ? 1050 + Math.random() * 450 : 480 + Math.random() * 140;

    const g = this.ctx.createGain();
    g.gain.value = water ? 0.24 : 0.15;
    src.connect(filter);
    filter.connect(g);
    this.route(g, water ? 0.65 : 0.2);
    src.start(now);
  }

  playCameraFlash() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Mechanical shutter click
    const click = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime(1100, now);
    click.frequency.exponentialRampToValueAtTime(140, now + 0.04);
    cg.gain.setValueAtTime(0.3, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    click.connect(cg);
    this.route(cg, 0.3);
    click.start(now);
    click.stop(now + 0.05);

    // Capacitor flash discharge whine
    const whine = this.ctx.createOscillator();
    const wg = this.ctx.createGain();
    whine.type = 'sine';
    whine.frequency.setValueAtTime(1750, now + 0.07);
    whine.frequency.exponentialRampToValueAtTime(5400, now + 1.85);
    wg.gain.setValueAtTime(0.001, now + 0.07);
    wg.gain.linearRampToValueAtTime(0.045, now + 0.38);
    wg.gain.exponentialRampToValueAtTime(0.001, now + 1.9);
    whine.connect(wg);
    this.route(wg, 0.25);
    whine.start(now + 0.07);
    whine.stop(now + 1.95);
  }

  playInteract() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.07);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    this.route(g, 0.2);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playPowerOut() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + 1.0);
    g.gain.setValueAtTime(0.38, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    osc.connect(g);
    this.route(g, 0.6);
    osc.start(now);
    osc.stop(now + 1.1);
  }

  playPhoneRing() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Authentic dual-bell rotary telephone ring
    for (let burst = 0; burst < 2; burst++) {
      const start = now + burst * 0.55;
      for (const f of [440, 480]) {
        const osc = this.ctx.createOscillator();
        const mod = this.ctx.createOscillator();
        const modGain = this.ctx.createGain();
        const g = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.value = f;
        mod.frequency.value = 22;
        modGain.gain.value = 0.08;
        mod.connect(modGain);
        modGain.connect(g.gain);

        g.gain.setValueAtTime(0.12, start);
        g.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
        osc.connect(g);
        this.route(g, 0.45);
        osc.start(start);
        mod.start(start);
        osc.stop(start + 0.44);
        mod.stop(start + 0.44);
      }
    }
  }

  playStinger() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = [110, 116.5, 311, 622];
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.85);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(g);
      this.route(g, 0.75);
      osc.start(now);
      osc.stop(now + 0.95);
    }
  }

  playWaterDrip() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const base = 750 + Math.random() * 550;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.9, now + 0.055);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    this.route(g, 0.85);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playExplosion() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Sub punch
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(90, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.8);
    sg.gain.setValueAtTime(0.6, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    sub.connect(sg);
    this.route(sg, 0.65);
    sub.start(now);
    sub.stop(now + 0.95);

    // Debris roar
    const bufSize = Math.floor(this.ctx.sampleRate * 1.8);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 1.15);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(680, now);
    lp.frequency.exponentialRampToValueAtTime(55, now + 1.6);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.55, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
    noise.connect(lp);
    lp.connect(g);
    this.route(g, 0.7);
    noise.start(now);
  }

  playMenuClick() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.045);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(g);
    this.route(g, 0.15);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playMenuHover() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.025);
    g.gain.setValueAtTime(0.035, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(g);
    this.route(g, 0.1);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  updateHeartbeat(dt: number, danger: number) {
    if (danger < 0.2 || !this.ctx) return;
    this.heartbeatTimer -= dt;
    const interval = Math.max(0.34, 1.05 - danger * 0.72);
    if (this.heartbeatTimer <= 0) {
      this.heartbeatTimer = interval;
      const now = this.ctx.currentTime;
      for (const [offset, freq, amp] of [
        [0, 58, 0.28],
        [0.14, 46, 0.18],
      ]) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + offset);
        osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.11);
        g.gain.setValueAtTime(amp * danger, now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);
        osc.connect(g);
        this.route(g, 0.2);
        osc.start(now + offset);
        osc.stop(now + offset + 0.14);
      }
    }
  }

  playJumpscare() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = [88, 175, 415, 622, 880, 1244];
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.65, now + 0.9);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      osc.connect(g);
      this.route(g, 0.75);
      osc.start(now);
      osc.stop(now + 1.0);
    }

    const bufSize = Math.floor(this.ctx.sampleRate * 0.75);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 0.8);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.5, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    noise.connect(ng);
    this.route(ng, 0.6);
    noise.start(now);
  }

  playDoorbell() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [880, 659.25];
    notes.forEach((freq, i) => {
      const t = now + i * 0.22;
      for (const mult of [1, 1.5]) {
        const osc = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * mult, t);
        g.gain.setValueAtTime(mult === 1 ? 0.16 : 0.05, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.connect(g);
        this.route(g, 0.55);
        osc.start(t);
        osc.stop(t + 0.58);
      }
    });
  }

  playObjectiveChime() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(330, now);
    osc.frequency.setValueAtTime(495, now + 0.09);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(g);
    this.route(g, 0.4);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  playThunder() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Distant lightning crack + rolling thunder through reverb
    const bufSize = Math.floor(this.ctx.sampleRate * 2.5);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const crack = i < this.ctx.sampleRate * 0.12 ? 1.4 : 0.85;
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 1.15) * crack;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    lp.frequency.exponentialRampToValueAtTime(48, now + 2.2);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.45, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
    src.connect(lp);
    lp.connect(g);
    this.route(g, 0.85);
    src.start(now);
  }

  playSolarisShot() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.28);

    sub.type = 'sine';
    sub.frequency.setValueAtTime(180, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.25);

    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.connect(g);
    sub.connect(g);
    this.route(g, 0.65);
    osc.start(now);
    sub.start(now);
    osc.stop(now + 0.34);
    sub.stop(now + 0.34);
  }
}
