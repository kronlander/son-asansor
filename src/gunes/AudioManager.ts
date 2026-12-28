export type SurfaceType = 'wood' | 'tile' | 'rug' | 'asphalt' | 'stairs';

export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientOsc: OscillatorNode | null = null;
  private ambientGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private volume = 0.75;

  init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volume;
    this.masterGain.connect(this.ctx.destination);

    this.createNoiseBuffer();
    this.startAmbient();
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  private startAmbient(): void {
    if (!this.ctx || !this.masterGain) return;

    // Deep horror drone
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 44;
    filter.type = 'lowpass';
    filter.frequency.value = 105;
    gain.gain.value = 0.045;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    this.ambientOsc = osc;
    this.ambientGain = gain;

    // Subtle night wind / rain hiss
    if (this.noiseBuffer) {
      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = this.noiseBuffer;
      windSrc.loop = true;
      const windFilter = this.ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 420;
      windFilter.Q.value = 0.8;
      const wGain = this.ctx.createGain();
      wGain.gain.value = 0.018;
      windSrc.connect(windFilter);
      windFilter.connect(wGain);
      wGain.connect(this.masterGain);
      windSrc.start();
      this.windGain = wGain;
    }
  }

  setOutdoorWind(outdoor: boolean): void {
    if (!this.ctx || !this.windGain) return;
    this.windGain.gain.setTargetAtTime(outdoor ? 0.055 : 0.016, this.ctx.currentTime, 0.4);
  }

  setTension(level: number): void {
    if (!this.ctx || !this.ambientGain || !this.ambientOsc) return;
    const t = this.ctx.currentTime;
    this.ambientGain.gain.setTargetAtTime(0.04 + level * 0.11, t, 0.35);
    this.ambientOsc.frequency.setTargetAtTime(44 + level * 20, t, 0.35);
  }

  setPoliceSiren(active: boolean): void {
    if (!this.ctx || !this.masterGain) return;
    if (active && !this.sirenOsc) {
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.value = 680;
      lfo.type = 'sine';
      lfo.frequency.value = 1.6;
      lfoGain.gain.value = 190;
      gain.gain.value = 0.045;

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start();
      lfo.start();
      this.sirenOsc = osc;
      this.sirenGain = gain;
    } else if (!active && this.sirenOsc && this.sirenGain) {
      try {
        this.sirenOsc.stop();
        this.sirenOsc.disconnect();
        this.sirenGain.disconnect();
      } catch {
        // Ignore
      }
      this.sirenOsc = null;
      this.sirenGain = null;
    }
  }

  playTone(freq: number, dur = 0.12, type: OscillatorType = 'sine', gainVal = 0.25): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(gainVal, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur);
  }

  playWhatsAppDing(): void {
    if (!this.ctx || !this.masterGain) return;
    this.playTone(987.77, 0.09, 'sine', 0.22);
    setTimeout(() => this.playTone(1318.51, 0.16, 'sine', 0.22), 70);
  }

  playSendWhoosh(): void {
    this.playTone(620, 0.06, 'triangle', 0.14);
  }

  playClick(): void {
    this.playTone(340, 0.035, 'square', 0.12);
  }

  playDoorCreak(): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.linearRampToValueAtTime(215, t + 0.18);
    osc.frequency.linearRampToValueAtTime(135, t + 0.42);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 520;
    filter.Q.value = 4.0;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.46);
  }

  playFootstep(surface: SurfaceType = 'wood', sprinting = false): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const jitter = 0.9 + Math.random() * 0.2;
    const volBoost = sprinting ? 1.35 : 1.0;

    // 1. Low thud body
    const osc = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    const baseFreq =
      surface === 'rug' ? 72 :
      surface === 'tile' ? 175 :
      surface === 'asphalt' ? 115 :
      surface === 'stairs' ? 145 : 105;

    osc.type = surface === 'tile' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(baseFreq * jitter, t);
    osc.frequency.exponentialRampToValueAtTime(32, t + 0.075);
    thudGain.gain.setValueAtTime((surface === 'rug' ? 0.08 : 0.16) * volBoost, t);
    thudGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(thudGain);
    thudGain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.085);

    // 2. Surface texture noise burst (scuff / grit / tap)
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value =
        surface === 'asphalt' ? 1900 * jitter :
        surface === 'tile' ? 2400 * jitter :
        surface === 'rug' ? 600 * jitter : 1100 * jitter;
      filter.Q.value = surface === 'tile' ? 2.5 : 1.1;

      const nGain = this.ctx.createGain();
      const nPeak =
        surface === 'asphalt' ? 0.13 :
        surface === 'tile' ? 0.08 :
        surface === 'rug' ? 0.035 : 0.065;
      nGain.gain.setValueAtTime(nPeak * volBoost, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);

      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.masterGain);
      src.start(t, Math.random() * 1.2, 0.07);
    }

    // 3. Occasional subtle wooden floorboard creak
    if (surface === 'wood' && Math.random() < 0.22) {
      this.playTone(280 * jitter, 0.09, 'sawtooth', 0.025);
    }
  }

  playBreath(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 680;
    filter.Q.value = 1.6;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.055, t + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t, Math.random(), 0.38);
  }

  playHeartbeat(): void {
    if (!this.ctx || !this.masterGain) return;
    const beat = (delay: number, gainPeak: number) => {
      if (!this.ctx || !this.masterGain) return;
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(62, t);
      osc.frequency.exponentialRampToValueAtTime(28, t + 0.14);
      gain.gain.setValueAtTime(gainPeak, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.17);
    };
    beat(0, 0.32);
    beat(0.18, 0.20);
  }

  playCrowbarSmash(): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    this.playTone(185, 0.25, 'sawtooth', 0.4);
    this.playTone(95, 0.35, 'square', 0.35);

    const bufferSize = this.ctx.sampleRate * 0.35;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.45, t);
    noise.connect(gain);
    gain.connect(this.masterGain);
    noise.start(t);
  }

  playStinger(): void {
    if (!this.ctx || !this.masterGain) return;
    this.playTone(110, 0.7, 'sawtooth', 0.25);
    this.playTone(116.5, 0.7, 'sawtooth', 0.22);
    this.playTone(233, 0.55, 'triangle', 0.18);
  }

  playKnifeEquip(): void {
    this.playTone(1450, 0.08, 'sine', 0.15);
    setTimeout(() => this.playTone(2100, 0.12, 'triangle', 0.12), 45);
  }

  playDialBeep(digit: string): void {
    const freqs: Record<string, number> = {
      '1': 697, '2': 770, '3': 852,
      '4': 941, '5': 1020, '6': 1100,
      '7': 1209, '8': 1336, '9': 1477,
      '0': 941, '*': 852, '#': 1209,
    };
    this.playTone(freqs[digit] || 880, 0.09, 'sine', 0.18);
  }
}
