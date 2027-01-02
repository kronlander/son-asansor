/**
 * Procedural Web Audio API horror sound engine for THE LAST ELEVATOR.
 * Generates all sound effects and ambience in real-time without external assets.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private humOsc1: OscillatorNode | null = null;
  private humOsc2: OscillatorNode | null = null;
  private humGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private volume = 1.0;
  private muted = false;

  public init(): void {
    if (this.ctx) {
      if (this.ctx.state !== 'running') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;
    this.masterGain.connect(this.ctx.destination);
    this.noiseBuffer = this.createNoiseBuffer(2.0);
    if (this.ctx.state !== 'running') {
      void this.ctx.resume();
    }
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.03);
    }
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.03);
    }
  }

  private createNoiseBuffer(durationSec: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public startAmbience(): void {
    this.init();
    if (!this.ctx || !this.masterGain || this.humOsc1) return;

    const now = this.ctx.currentTime;
    this.humGain = this.ctx.createGain();
    this.humGain.gain.setValueAtTime(0.001, now);
    this.humGain.gain.exponentialRampToValueAtTime(0.22, now + 0.8);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;

    this.humOsc1 = this.ctx.createOscillator();
    this.humOsc1.type = 'sawtooth';
    this.humOsc1.frequency.value = 54;

    this.humOsc2 = this.ctx.createOscillator();
    this.humOsc2.type = 'triangle';
    this.humOsc2.frequency.value = 109;

    this.humOsc1.connect(filter);
    this.humOsc2.connect(filter);
    filter.connect(this.humGain);
    this.humGain.connect(this.masterGain);

    this.humOsc1.start(now);
    this.humOsc2.start(now);
    this.startMusic();
  }

  private startMusic(): void {
    if (!this.ctx || !this.masterGain || this.musicTimer !== null) return;
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.42;
    this.musicGain.connect(this.masterGain);

    // Haunted shaft echo/delay bus
    const delay = this.ctx.createDelay(1.0);
    delay.delayTime.value = 0.42;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.42;
    const echoFilter = this.ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.value = 1150;
    delay.connect(echoFilter);
    echoFilter.connect(feedback);
    feedback.connect(delay);
    echoFilter.connect(this.musicGain);

    // Haunting minor/diminished arpeggio motif + dark chord roots
    const melody = [261.63, 311.13, 392.0, 369.99, 415.3, 392.0, 311.13, 246.94];
    const bassRoots = [65.41, 61.74, 51.91, 49.0]; // C2, B1, Ab1, G1
    let step = 0;

    const playStep = () => {
      if (!this.ctx || !this.musicGain) return;
      const now = this.ctx.currentTime;

      // 1. Eerie detuned music-box / piano note with echo
      const freq = melody[step % melody.length];
      const o1 = this.ctx.createOscillator();
      const o2 = this.ctx.createOscillator();
      const noteFilter = this.ctx.createBiquadFilter();
      const ng = this.ctx.createGain();

      o1.type = 'triangle';
      o1.frequency.setValueAtTime(freq, now);
      o2.type = 'sine';
      o2.frequency.setValueAtTime(freq * 1.004, now); // subtle creepy detune

      noteFilter.type = 'lowpass';
      noteFilter.frequency.setValueAtTime(1450, now);

      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.24, now + 0.03);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 1.5);

      o1.connect(noteFilter);
      o2.connect(noteFilter);
      noteFilter.connect(ng);
      ng.connect(this.musicGain);
      ng.connect(delay);

      o1.start(now);
      o2.start(now);
      o1.stop(now + 1.55);
      o2.stop(now + 1.55);

      // 2. Deep dark horror synth pad every 4 steps
      if (step % 4 === 0) {
        const root = bassRoots[Math.floor(step / 4) % bassRoots.length];
        const pad1 = this.ctx.createOscillator();
        const pad2 = this.ctx.createOscillator();
        const padFilter = this.ctx.createBiquadFilter();
        const pg = this.ctx.createGain();

        pad1.type = 'sawtooth';
        pad1.frequency.setValueAtTime(root, now);
        pad2.type = 'triangle';
        pad2.frequency.setValueAtTime(root * 1.498, now); // fifth/tritone tension

        padFilter.type = 'lowpass';
        padFilter.frequency.setValueAtTime(260, now);
        padFilter.frequency.linearRampToValueAtTime(420, now + 1.6);

        pg.gain.setValueAtTime(0.001, now);
        pg.gain.linearRampToValueAtTime(0.28, now + 0.8);
        pg.gain.exponentialRampToValueAtTime(0.001, now + 3.4);

        pad1.connect(padFilter);
        pad2.connect(padFilter);
        padFilter.connect(pg);
        pg.connect(this.musicGain);

        pad1.start(now);
        pad2.start(now);
        pad1.stop(now + 3.5);
        pad2.stop(now + 3.5);
      }

      // 3. Distant industrial shaft clank every 8 steps
      if (step % 8 === 3) {
        const clank = this.ctx.createOscillator();
        const cg = this.ctx.createGain();
        clank.type = 'sine';
        clank.frequency.setValueAtTime(145, now);
        clank.frequency.exponentialRampToValueAtTime(52, now + 0.35);
        cg.gain.setValueAtTime(0.001, now);
        cg.gain.linearRampToValueAtTime(0.16, now + 0.01);
        cg.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        clank.connect(cg);
        cg.connect(delay);
        clank.start(now);
        clank.stop(now + 0.48);
      }

      step++;
    };

    playStep();
    this.musicTimer = window.setInterval(playStep, 850);
  }

  public setAmbienceMoving(moving: boolean): void {
    if (!this.ctx || !this.humOsc1 || !this.humGain) return;
    const now = this.ctx.currentTime;
    this.humOsc1.frequency.setTargetAtTime(moving ? 62 : 48, now, 0.25);
    this.humGain.gain.setTargetAtTime(moving ? 0.28 : 0.16, now, 0.25);
  }

  public stopAmbience(): void {
    if (this.humOsc1) {
      try { this.humOsc1.stop(); } catch { /* ignore */ }
      this.humOsc1.disconnect();
      this.humOsc1 = null;
    }
    if (this.humOsc2) {
      try { this.humOsc2.stop(); } catch { /* ignore */ }
      this.humOsc2.disconnect();
      this.humOsc2 = null;
    }
    if (this.humGain) {
      this.humGain.disconnect();
      this.humGain = null;
    }
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.musicGain) {
      this.musicGain.disconnect();
      this.musicGain = null;
    }
  }

  /** Classic haunting two-tone elevator chime */
  public playDing(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const playTone = (freq: number, startOffset: number, dur: number) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.linearRampToValueAtTime(0.48, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + dur);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.05);
    };

    playTone(880, 0, 0.65);
    playTone(659.25, 0.18, 0.95);
  }

  /** Heavy hydraulic sliding door sound */
  public playDoorOpen(): void {
    this.init();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.6);
    filter.Q.value = 2.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.44, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.8);
  }

  /** Fast heavy steel door slam */
  public playDoorSlam(): void {
    this.init();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Slide whoosh
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(480, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 0.25);

    const whooshGain = this.ctx.createGain();
    whooshGain.gain.setValueAtTime(0.22, now);
    whooshGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    src.connect(filter);
    filter.connect(whooshGain);
    whooshGain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.3);

    // Metallic clank at impact
    const osc = this.ctx.createOscillator();
    const clankGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(135, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.42);
    clankGain.gain.setValueAtTime(0.001, now);
    clankGain.gain.setValueAtTime(0.45, now + 0.18);
    clankGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(clankGain);
    clankGain.connect(this.masterGain);
    osc.start(now + 0.18);
    osc.stop(now + 0.46);
  }

  public playFootstep(heavy = false): void {
    this.init();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Floor impact thud (heavy monster stomp vs human step)
    const thud = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(heavy ? 88 : 135, now);
    thud.frequency.exponentialRampToValueAtTime(heavy ? 28 : 48, now + (heavy ? 0.16 : 0.08));
    thudGain.gain.setValueAtTime(heavy ? 0.52 : 0.24, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.18 : 0.09));
    thud.connect(thudGain);
    thudGain.connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.2);

    // Grit / claw scrape layer
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = heavy ? 'bandpass' : 'lowpass';
    filter.frequency.value = heavy ? 320 : 520;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.58 : 0.36, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.18 : 0.10));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.2);
  }

  public playDoorBang(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const bang = (offset: number, amp: number) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110, now + offset);
      osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.18);
      gain.gain.setValueAtTime(amp, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.24);
    };

    bang(0.05, 0.55);
    bang(0.28, 0.42);
  }

  public playMonsterSting(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const freqs = [92, 97, 138];
    freqs.forEach((f) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.linearRampToValueAtTime(f * 0.85, now + 0.8);

      const filter = this.ctx!.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 600;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.95);
    });
  }

  public playFlashlightClick(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(400, now + 0.03);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playHeartbeat(intensity = 0.6): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const beat = (offset: number, amp: number) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(62, now + offset);
      osc.frequency.exponentialRampToValueAtTime(30, now + offset + 0.14);
      gain.gain.setValueAtTime(amp * intensity, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.18);
    };
    beat(0, 0.35);
    beat(0.18, 0.22);
  }

  public playJumpscare(): void {
    this.init();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Piercing dissonant screech
    [310, 466, 622, 880].forEach((f) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.35, now + 0.15);
      osc.frequency.exponentialRampToValueAtTime(f * 0.55, now + 1.1);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 1.25);
    });

    // Harsh white noise burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.55, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    src.connect(nGain);
    nGain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 1.05);
  }

  public playSavedChime(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.setValueAtTime(659.25, now + 0.08);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  public playSpark(): void {
    this.init();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.24);
  }

  public playPowerDown(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.85);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.92);
  }

  public playSwitchClick(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.045);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playGunshot(): void {
    this.init();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Punchy low-end boom
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.32);
    oscGain.gain.setValueAtTime(0.92, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.36);

    // Crack/blast noise tail
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3200, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + 0.5);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.82, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.55);

    // Metallic shotgun pump-action rack ("chk-chk")
    const rack = (offset: number, freq: number) => {
      const rSrc = this.ctx!.createBufferSource();
      rSrc.buffer = this.noiseBuffer!;
      const bp = this.ctx!.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = 3.5;
      const rg = this.ctx!.createGain();
      rg.gain.setValueAtTime(0.26, now + offset);
      rg.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.06);
      rSrc.connect(bp);
      bp.connect(rg);
      rg.connect(this.masterGain!);
      rSrc.start(now + offset);
      rSrc.stop(now + offset + 0.07);
    };
    rack(0.34, 1850);
    rack(0.45, 2400);
  }

  public playHumanVoice(panicked = false): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const formant = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    const base = panicked ? 240 : 175;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.linearRampToValueAtTime(base * (panicked ? 1.25 : 0.88), now + 0.25);

    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(750, now);
    formant.Q.value = 4.5;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.connect(formant);
    formant.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  public playMonsterRoar(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const carrier = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(115, now);
    carrier.frequency.exponentialRampToValueAtTime(52, now + 0.65);

    mod.type = 'sine';
    mod.frequency.value = 34;
    modGain.gain.value = 65;

    filter.type = 'lowpass';
    filter.frequency.value = 820;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.52, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);

    // Screech overtone layer
    const screech = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    screech.type = 'sawtooth';
    screech.frequency.setValueAtTime(245, now);
    screech.frequency.exponentialRampToValueAtTime(118, now + 0.65);
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.24, now + 0.05);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    screech.connect(sg);
    sg.connect(this.masterGain);
    screech.start(now);
    screech.stop(now + 0.7);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    mod.start(now);
    carrier.start(now);
    mod.stop(now + 0.75);
    carrier.stop(now + 0.75);
  }

  public playDoorStrain(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(185, now);
    osc.frequency.linearRampToValueAtTime(142, now + 0.45);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  public playDryFire(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1100, now);
    osc.frequency.exponentialRampToValueAtTime(350, now + 0.02);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  public playPoliceSiren(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.linearRampToValueAtTime(880, now + 0.45);
    osc.frequency.linearRampToValueAtTime(620, now + 0.9);
    osc.frequency.linearRampToValueAtTime(880, now + 1.35);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1100;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.55);
  }

  /** Authentic dual-tone Emergency Alert System (EAS) warning beep */
  public playEASAlert(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const playDual = (offset: number, dur: number) => {
      [853, 960].forEach((f) => {
        const osc = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + offset);
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(0.26, now + offset + 0.02);
        g.gain.setValueAtTime(0.26, now + offset + dur - 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.02);
      });
    };

    playDual(0.0, 0.55);
    playDual(0.75, 0.55);
  }

  public playCrowdMurmur(): void {
    this.playHumanVoice(false);
    setTimeout(() => this.playHumanVoice(true), 180);
  }

  public playRadioStatic(): void {
    this.init();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1600;
    bp.Q.value = 2.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.24);

    // Walkie-talkie chirp beep
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1350, now + 0.04);
    og.gain.setValueAtTime(0.14, now + 0.04);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(now + 0.04);
    osc.stop(now + 0.15);
  }

  /** Heavy metallic iron-bars gate slam */
  public playGateClang(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    [220, 348, 512].forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.65, now + 0.18);
      g.gain.setValueAtTime(0.18 / (idx + 1), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.25);
    });
  }

  /** Urgent side-door motion sensor double-beep */
  public playSideAlertBeep(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [0, 0.16].forEach((offset) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(980, now + offset);
      g.gain.setValueAtTime(0.11, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.1);
    });
  }
}
