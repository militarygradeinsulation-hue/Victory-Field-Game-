/**
 * Zero-dependency Web Audio synthesizer for Victory Field ballpark atmosphere:
 * crowd murmur scaling, stadium organ/bass music loop, bat crack (scaled by contact),
 * pitch whoosh, catcher mitt pop, foul ping, outfield wall thud, umpire calls,
 * cheers/boos, traffic horns, rain/wind/thunder, walkie-talkie alerts, & replay stingers.
 */
export class BallparkAudio {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private musicEnabled = false;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private crowdBaseLevel = 0.16;
  private masterGain: GainNode | null = null;
  private crowdGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  public isEnabled() {
    return this.enabled;
  }

  public isMusicEnabled() {
    return this.musicEnabled;
  }

  public async setEnabled(on: boolean) {
    this.enabled = on;
    if (on && !this.ctx) {
      this.init();
    }
    if (this.ctx && this.masterGain) {
      if (on && this.ctx.state === 'suspended') {
        try {
          await this.ctx.resume();
        } catch {
          // ignore autoplay block
        }
      }
      this.masterGain.gain.setTargetAtTime(on ? 0.38 : 0, this.ctx.currentTime, 0.12);
    }
    if (on && this.musicEnabled) this.startMusicLoop();
    else this.stopMusicLoop();
  }

  public setMusicEnabled(on: boolean) {
    this.musicEnabled = on;
    if (this.ctx && this.musicGain) {
      this.musicGain.gain.setTargetAtTime(on ? 0.14 : 0, this.ctx.currentTime, 0.2);
    }
    if (this.enabled && on) this.startMusicLoop();
    else this.stopMusicLoop();
  }

  private startMusicLoop() {
    if (this.musicTimer !== null || !this.ctx || !this.musicGain) return;
    // Playful upbeat classic ballpark organ progression (C - F - G7 - C)
    const chords = [
      [261.63, 329.63, 392.0, 523.25], // C
      [349.23, 440.0, 523.25, 698.46], // F
      [293.66, 392.0, 493.88, 587.33], // G7-ish
      [261.63, 329.63, 392.0, 659.25], // Cmaj
    ];
    const melody = [
      523.25, 0, 587.33, 659.25, 523.25, 392.0, 440.0, 0,
      698.46, 0, 659.25, 587.33, 523.25, 440.0, 392.0, 0,
      392.0, 493.88, 587.33, 0, 659.25, 587.33, 493.88, 0,
      523.25, 659.25, 783.99, 659.25, 523.25, 0, 0, 0,
    ];

    this.musicTimer = window.setInterval(() => {
      if (!this.enabled || !this.musicEnabled || !this.ctx || !this.musicGain) return;
      const now = this.ctx.currentTime;
      const step = this.musicStep % melody.length;
      const chordIdx = Math.floor(step / 8) % chords.length;

      // Walking bassline on even steps
      if (step % 2 === 0) {
        const bassNote = chords[chordIdx][(step / 2) % 4] * 0.5;
        this.triggerOrganNote(bassNote, now, 0.24, 0.22, 'triangle');
      }
      // Subtle organ pad on bar downbeat
      if (step % 8 === 0) {
        chords[chordIdx].slice(0, 3).forEach((freq) => {
          this.triggerOrganNote(freq, now, 0.9, 0.08, 'sine');
        });
      }
      // Bright ballpark melody note
      const melFreq = melody[step];
      if (melFreq > 0) {
        this.triggerOrganNote(melFreq, now, 0.19, 0.16, 'sawtooth');
      }
      this.musicStep = (this.musicStep + 1) % melody.length;
    }, 240);
  }

  private triggerOrganNote(
    freq: number,
    startTime: number,
    dur: number,
    vol: number,
    type: OscillatorType,
  ) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = type === 'sawtooth' ? 1450 : 1900;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, startTime);
    g.gain.linearRampToValueAtTime(vol, startTime + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.musicGain);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.04);
  }

  private stopMusicLoop() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private init() {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicEnabled ? 0.14 : 0;
    this.musicGain.connect(this.masterGain);

    // Reusable warm pink noise buffer
    const sr = this.ctx.sampleRate;
    const len = sr * 2.5;
    this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
    const data = this.noiseBuffer.getChannelData(0);
    let b0 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.96 * b0 + white * 0.08;
      data[i] = b0 * 1.4;
    }

    // Crowd ambient murmur
    const crowdSrc = this.ctx.createBufferSource();
    crowdSrc.buffer = this.noiseBuffer;
    crowdSrc.loop = true;
    const crowdFilter = this.ctx.createBiquadFilter();
    crowdFilter.type = 'bandpass';
    crowdFilter.frequency.value = 460;
    crowdFilter.Q.value = 0.7;
    this.crowdGain = this.ctx.createGain();
    this.crowdGain.gain.value = this.crowdBaseLevel;
    crowdSrc.connect(crowdFilter);
    crowdFilter.connect(this.crowdGain);
    this.crowdGain.connect(this.masterGain);
    crowdSrc.start();

    // Rain / wind ambient loop
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = this.noiseBuffer;
    rainSrc.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'highpass';
    rainFilter.frequency.value = 1100;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;
    rainSrc.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    rainSrc.start();
  }

  public setCrowdBaseLevel(fillPct: number) {
    this.crowdBaseLevel = 0.09 + Math.max(0, Math.min(1, fillPct)) * 0.2;
    if (this.ctx && this.crowdGain) {
      this.crowdGain.gain.setTargetAtTime(this.crowdBaseLevel, this.ctx.currentTime, 0.5);
    }
  }

  public setRainLevel(level: number) {
    if (!this.ctx || !this.rainGain) return;
    this.rainGain.gain.setTargetAtTime(Math.max(0, Math.min(1, level)) * 0.35, this.ctx.currentTime, 0.3);
  }

  public playPitchWhoosh() {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(1400, now);
    f.frequency.exponentialRampToValueAtTime(420, now + 0.16);
    f.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    n.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    n.start(now);
    n.stop(now + 0.2);
  }

  public playMittPop() {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.075);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.55, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);

    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 900;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    n.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    n.start(now);
    n.stop(now + 0.07);
  }

  public playBatCrack(power = 0.85) {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const vol = Math.max(0.35, Math.min(1.0, power));
    // Sharp ash-wood transient
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(840 + vol * 220, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.065);
    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.7 * vol, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.095);

    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1750 + vol * 350;
    f.Q.value = 2.0;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.55 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    n.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    n.start(now);
    n.stop(now + 0.11);
  }

  public playFoulPing() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.05);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playWallThud() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.58, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playUmpireCall(kind: 'strike' | 'out' | 'safe') {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const seq: number[] =
      kind === 'strike' ? [330, 392] : kind === 'out' ? [293.66, 220] : [392, 523.25];
    seq.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + idx * 0.11);
      g.gain.linearRampToValueAtTime(0.11, now + idx * 0.11 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.1);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.11);
    });
  }

  public playCheer(intensity = 0.6) {
    if (!this.enabled || !this.ctx || !this.crowdGain) return;
    const now = this.ctx.currentTime;
    this.crowdGain.gain.cancelScheduledValues(now);
    this.crowdGain.gain.setTargetAtTime(this.crowdBaseLevel + intensity * 0.65, now, 0.14);
    this.crowdGain.gain.setTargetAtTime(this.crowdBaseLevel, now + 1.9, 0.85);
  }

  public playBoo() {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(300, now);
    f.frequency.linearRampToValueAtTime(220, now + 0.9);
    f.Q.value = 1.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.15);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    n.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    n.start(now);
    n.stop(now + 1.15);
  }

  public playTrafficHorn() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [370, 466].forEach((freq) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.02);
      g.gain.setValueAtTime(0.055, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.36);
    });
  }

  public playReplayStinger() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + i * 0.045);
      g.gain.linearRampToValueAtTime(0.12, now + i * 0.045 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.22);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.24);
    });
  }

  public playThunder() {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(140, now);
    f.frequency.exponentialRampToValueAtTime(48, now + 1.8);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.9, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.4);
    n.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    n.start(now);
    n.stop(now + 2.5);
  }

  public playOrganCharge() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes: [number, number, number][] = [
      [392.0, 0.0, 0.13],
      [523.25, 0.15, 0.13],
      [659.25, 0.3, 0.13],
      [783.99, 0.45, 0.24],
      [659.25, 0.72, 0.12],
      [783.99, 0.86, 0.55],
    ];
    notes.forEach(([freq, offset, dur]) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.18, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + dur + 0.05);
    });
    setTimeout(() => this.playCheer(0.45), 1150);
  }

  public playChime() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [880, 1174.66].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.14, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.28);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.3);
    });
  }

  public setSuiteAmbience(inSuite: boolean) {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    this.masterGain.gain.setTargetAtTime(inSuite ? 0.24 : 0.38, this.ctx.currentTime, 0.25);
  }

  public playWalkieAlert() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [1240, 1580, 1240].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.06, now + i * 0.065);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.055);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.06);
    });
  }

  public dispose() {
    this.stopMusicLoop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
