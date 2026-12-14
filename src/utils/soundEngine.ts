class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;
  private musicWanted = false;
  private listenerAttached = false;
  private heartbeatTimer: number | null = null;
  private heartbeatActive = false;
  private heartbeatStartMs = 0;
  private musicTimer: number | null = null;
  private musicActive = false;
  private musicStep = 0;

  constructor() {
    if (typeof window !== 'undefined' && !this.listenerAttached) {
      this.listenerAttached = true;
      const autoUnlock = () => {
        this.unlock();
      };
      window.addEventListener('pointerdown', autoUnlock, { passive: true });
      window.addEventListener('keydown', autoUnlock, { passive: true });
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') {
      return null;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && this.musicWanted && this.musicEnabled && !this.muted && !this.musicActive) {
      this.beginMusicLoop();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopHeartbeat();
      this.pauseMusicLoop();
    } else if (this.musicWanted && this.musicEnabled) {
      this.beginMusicLoop();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.pauseMusicLoop();
    } else if (this.musicWanted && !this.muted) {
      this.beginMusicLoop();
    }
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  private playCheerfulStep(step: number): void {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;

    // 32-step (4 bars of 8 eighth-notes) upbeat C - G - Am - F melody
    const melodyHz: Array<number | null> = [
      // Bar 1 (C)
      523.25, 659.25, 783.99, null, 880.0, 783.99, 659.25, 587.33,
      // Bar 2 (G)
      587.33, 659.25, 783.99, null, 659.25, 587.33, 493.88, 587.33,
      // Bar 3 (Am)
      659.25, 783.99, 880.0, null, 1046.5, 880.0, 783.99, 659.25,
      // Bar 4 (F -> G)
      698.46, 659.25, 587.33, 523.25, 587.33, 659.25, 783.99, null,
    ];

    const bassRoots: Record<number, number> = {
      0: 130.81, // C3
      4: 130.81,
      8: 98.0, // G2
      12: 98.0,
      16: 110.0, // A2
      20: 110.0,
      24: 87.31, // F2
      28: 98.0, // G2
    };

    const chordPads: Record<number, [number, number, number]> = {
      0: [261.63, 329.63, 392.0], // C
      8: [246.94, 293.66, 392.0], // G
      16: [220.0, 261.63, 329.63], // Am
      24: [261.63, 349.23, 440.0], // F
    };

    // 1. Bouncy lead melody
    const noteHz = melodyHz[step % 32];
    if (noteHz) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(noteHz, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    }

    // 2. Warm bouncy bass on downbeats
    const bassHz = bassRoots[step % 32];
    if (bassHz) {
      const bOsc = ctx.createOscillator();
      const bGain = ctx.createGain();
      bOsc.type = 'sine';
      bOsc.frequency.setValueAtTime(bassHz, now);
      bGain.gain.setValueAtTime(0.001, now);
      bGain.gain.linearRampToValueAtTime(0.055, now + 0.02);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      bOsc.connect(bGain);
      bGain.connect(ctx.destination);
      bOsc.start(now);
      bOsc.stop(now + 0.3);
    }

    // 3. Soft chord shimmer at bar start
    const chord = chordPads[step % 32];
    if (chord) {
      for (const freq of chord) {
        const cOsc = ctx.createOscillator();
        const cGain = ctx.createGain();
        cOsc.type = 'sine';
        cOsc.frequency.setValueAtTime(freq, now);
        cGain.gain.setValueAtTime(0.001, now);
        cGain.gain.linearRampToValueAtTime(0.016, now + 0.04);
        cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
        cOsc.connect(cGain);
        cGain.connect(ctx.destination);
        cOsc.start(now);
        cOsc.stop(now + 0.68);
      }
    }

    // 4. Crisp off-beat shaker groove
    if (step % 2 === 1) {
      const hiOsc = ctx.createOscillator();
      const hiGain = ctx.createGain();
      hiOsc.type = 'triangle';
      hiOsc.frequency.setValueAtTime(3400, now);
      hiGain.gain.setValueAtTime(0.012, now);
      hiGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      hiOsc.connect(hiGain);
      hiGain.connect(ctx.destination);
      hiOsc.start(now);
      hiOsc.stop(now + 0.035);
    }
  }

  private beginMusicLoop(): void {
    if (typeof window === 'undefined' || this.musicActive || this.muted || !this.musicEnabled) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.musicActive = true;
    const stepMs = 235; // ~127 BPM upbeat cheerful eighth-note pulse

    const tick = () => {
      if (!this.musicActive || this.muted || !this.musicEnabled) return;
      if (this.ctx && this.ctx.state === 'running') {
        this.playCheerfulStep(this.musicStep);
        this.musicStep = (this.musicStep + 1) % 32;
      }
      this.musicTimer = window.setTimeout(tick, stepMs);
    };
    tick();
  }

  private pauseMusicLoop(): void {
    this.musicActive = false;
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public startCheerfulMusic(resetPhrase = false): void {
    this.musicWanted = true;
    if (resetPhrase) {
      this.musicStep = 0;
    }
    if (!this.muted && this.musicEnabled) {
      this.beginMusicLoop();
    }
  }

  public stopCheerfulMusic(): void {
    this.musicWanted = false;
    this.pauseMusicLoop();
  }

  private playSingleHeartbeat(intensity: number): void {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const baseVol = 0.22 + intensity * 0.14;

    // "Lub" (first deep thump)
    const lubOsc = ctx.createOscillator();
    const lubGain = ctx.createGain();
    lubOsc.type = 'sine';
    lubOsc.frequency.setValueAtTime(72 + intensity * 12, now);
    lubOsc.frequency.exponentialRampToValueAtTime(36, now + 0.11);
    lubGain.gain.setValueAtTime(0.001, now);
    lubGain.gain.linearRampToValueAtTime(baseVol, now + 0.015);
    lubGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    lubOsc.connect(lubGain);
    lubGain.connect(ctx.destination);
    lubOsc.start(now);
    lubOsc.stop(now + 0.14);

    // "Dub" (quick follow-up thump)
    const dubStart = now + 0.125;
    const dubOsc = ctx.createOscillator();
    const dubGain = ctx.createGain();
    dubOsc.type = 'sine';
    dubOsc.frequency.setValueAtTime(62 + intensity * 10, dubStart);
    dubOsc.frequency.exponentialRampToValueAtTime(32, dubStart + 0.09);
    dubGain.gain.setValueAtTime(0.001, dubStart);
    dubGain.gain.linearRampToValueAtTime(baseVol * 0.82, dubStart + 0.012);
    dubGain.gain.exponentialRampToValueAtTime(0.001, dubStart + 0.11);
    dubOsc.connect(dubGain);
    dubGain.connect(ctx.destination);
    dubOsc.start(dubStart);
    dubOsc.stop(dubStart + 0.12);

    // Subtle high-speed suspense tick layered on fast beats
    if (intensity > 0.35) {
      const tickOsc = ctx.createOscillator();
      const tickGain = ctx.createGain();
      tickOsc.type = 'triangle';
      tickOsc.frequency.setValueAtTime(1100 + intensity * 350, now);
      tickGain.gain.setValueAtTime(0.028 * intensity, now);
      tickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      tickOsc.connect(tickGain);
      tickGain.connect(ctx.destination);
      tickOsc.start(now);
      tickOsc.stop(now + 0.04);
    }
  }

  public startHeartbeat(resetTempo = false): void {
    if (typeof window === 'undefined' || this.muted) return;
    if (resetTempo || !this.heartbeatActive) {
      this.heartbeatStartMs = performance.now();
    }
    if (this.heartbeatActive) return;

    this.heartbeatActive = true;
    const scheduleNext = () => {
      if (!this.heartbeatActive || this.muted) return;
      const elapsedSec = (performance.now() - this.heartbeatStartMs) / 1000;
      // Accelerates from ~660ms (90 BPM) down to ~310ms (193 BPM) over 10s
      const progress = Math.min(1, elapsedSec / 10);
      this.playSingleHeartbeat(progress);
      const nextIntervalMs = Math.round(660 - progress * 350);
      this.heartbeatTimer = window.setTimeout(scheduleNext, nextIntervalMs);
    };
    scheduleNext();
  }

  public boostHeartbeat(): void {
    // Jump tempo forward immediately for intense moments
    this.heartbeatStartMs = performance.now() - 6500;
  }

  public stopHeartbeat(): void {
    this.heartbeatActive = false;
    if (this.heartbeatTimer !== null) {
      window.clearTimeout(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  public playCatch(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((f, idx) => {
      const start = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.17);
    });
  }

  public playCorrectNotification(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const freqs = [783.99, 1046.5];
    freqs.forEach((f, idx) => {
      const start = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.24, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  }

  public playWrongNotification(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.linearRampToValueAtTime(165, now + 0.26);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(850, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playWhistle(long = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = long ? 0.55 : 0.28;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const mainGain = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(2850, now);
    osc2.frequency.setValueAtTime(3020, now);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(36, now);
    lfoGain.gain.setValueAtTime(140, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);

    mainGain.gain.setValueAtTime(0.001, now);
    mainGain.gain.exponentialRampToValueAtTime(0.16, now + 0.03);
    mainGain.gain.setValueAtTime(0.14, now + duration - 0.06);
    mainGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc1.connect(mainGain);
    osc2.connect(mainGain);
    mainGain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);
    osc1.stop(now + duration);
    osc2.stop(now + duration);
    lfo.stop(now + duration);
  }

  public playKick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.15);

    gain.gain.setValueAtTime(0.34, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playGoalCelebration(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const bufferSize = Math.floor(ctx.sampleRate * 1.2);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(700, now);
    filter.frequency.linearRampToValueAtTime(1350, now + 0.4);
    filter.frequency.linearRampToValueAtTime(780, now + 1.15);
    filter.Q.value = 0.85;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.2, now + 0.14);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 1.2);

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const start = now + 0.04 + idx * 0.08;
      const dur = idx === notes.length - 1 ? 0.5 : 0.15;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur);
    });
  }

  public playSaveOrMiss(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const ping = ctx.createOscillator();
    const pingGain = ctx.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(920, now + 0.08);
    ping.frequency.exponentialRampToValueAtTime(400, now + 0.32);

    pingGain.gain.setValueAtTime(0.001, now + 0.08);
    pingGain.gain.linearRampToValueAtTime(0.14, now + 0.1);
    pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    ping.connect(pingGain);
    pingGain.connect(ctx.destination);
    ping.start(now + 0.08);
    ping.stop(now + 0.34);
  }

  public playTick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, now);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playVictoryFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const melody = [
      { freq: 523.25, t: 0, dur: 0.16 },
      { freq: 659.25, t: 0.14, dur: 0.16 },
      { freq: 783.99, t: 0.28, dur: 0.16 },
      { freq: 1046.5, t: 0.42, dur: 0.28 },
      { freq: 783.99, t: 0.68, dur: 0.14 },
      { freq: 1046.5, t: 0.82, dur: 0.68 },
    ];

    for (const note of melody) {
      const start = now + note.t;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.2, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + note.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + note.dur);
    }
  }
}

export const soundEngine = new SoundEngine();
