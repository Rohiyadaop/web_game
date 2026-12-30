import { CharacterDef, CharacterMusicSpec } from './types';

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterMusic: GainNode | null = null;
  private masterSfx: GainNode | null = null;
  private musicTimer: number | null = null;
  private currentMusicSpec: CharacterMusicSpec | null = null;
  private stepIndex = 0;
  private musicVol = 0.28;
  private sfxVol = 0.65;
  private voiceEnabled = true;

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterMusic = this.ctx.createGain();
      this.masterMusic.gain.value = this.musicVol;
      this.masterMusic.connect(this.ctx.destination);

      this.masterSfx = this.ctx.createGain();
      this.masterSfx.gain.value = this.sfxVol;
      this.masterSfx.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureCtx();
  }

  public setVolumes(music: number, sfx: number, voice: boolean): void {
    this.musicVol = Math.max(0, Math.min(1, music));
    this.sfxVol = Math.max(0, Math.min(1, sfx));
    this.voiceEnabled = voice;
    if (this.masterMusic && this.ctx) {
      this.masterMusic.gain.setTargetAtTime(this.musicVol, this.ctx.currentTime, 0.05);
    }
    if (this.masterSfx && this.ctx) {
      this.masterSfx.gain.setTargetAtTime(this.sfxVol, this.ctx.currentTime, 0.05);
    }
  }

  public startCharacterMusic(spec: CharacterMusicSpec): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (this.currentMusicSpec === spec && this.musicTimer !== null) return;
    this.stopMusic();
    this.currentMusicSpec = spec;
    this.stepIndex = 0;

    const sixteenthMs = (60 / spec.bpm / 4) * 1000;
    const playStep = () => {
      if (!this.ctx || !this.masterMusic || !this.currentMusicSpec) return;
      if (this.musicVol <= 0.005) {
        this.stepIndex = (this.stepIndex + 1) % 16;
        return;
      }
      const now = this.ctx.currentTime;
      const step = this.stepIndex % 16;
      const { rootMidi, scale, style } = this.currentMusicSpec;

      // Kick / Dhol / Sub808 beat
      const isKick =
        style === 'dhol'
          ? step === 0 || step === 3 || step === 6 || step === 10 || step === 12
          : style === 'sub808' || style === 'trap'
          ? step === 0 || step === 6 || step === 10
          : style === 'rock' || style === 'brass'
          ? step === 0 || step === 4 || step === 8 || step === 12 || step === 14
          : step === 0 || step === 4 || step === 8 || step === 12;

      if (isKick) {
        this.triggerDrum(now, style === 'sub808' ? 42 : style === 'dhol' ? 92 : 62, 0.24, style === 'dhol' ? 0.52 : 0.45);
      }

      // Snare / Clap
      const isSnare = style === 'dhol' ? step === 4 || step === 12 || step === 14 : step === 4 || step === 12;
      if (isSnare) {
        this.triggerNoiseHit(now, style === 'dhol' ? 0.09 : 0.07, style === 'dhol' ? 900 : 1800, 0.18);
      }

      // Hi-hat ticks
      if (style === 'trap' || style === 'sub808' || style === 'synth') {
        if (step % 2 === 0 || (style === 'trap' && step === 13) || (style === 'trap' && step === 15)) {
          this.triggerNoiseHit(now, 0.03, 7200, 0.06);
        }
      } else if (step % 2 === 1) {
        this.triggerNoiseHit(now, 0.025, 5800, 0.05);
      }

      // Bassline
      if (step === 0 || step === 6 || step === 8 || step === 14) {
        const noteOffset = step === 6 ? scale[1] : step === 14 ? scale[2] : 0;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = style === 'sub808' || style === 'dhol' ? 'sine' : style === 'brass' || style === 'rock' ? 'sawtooth' : 'triangle';
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = style === 'brass' ? 750 : style === 'synth' ? 620 : 420;
        osc.frequency.setValueAtTime(midiToHz(rootMidi + noteOffset), now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.24, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(filter);
        filter.connect(g);
        g.connect(this.masterMusic);
        osc.start(now);
        osc.stop(now + 0.3);
      }

      // Melodic motif unique per style
      const playLead =
        style === 'synth'
          ? step % 2 === 0
          : style === 'sitar' || style === 'shadow'
          ? step === 0 || step === 2 || step === 5 || step === 9 || step === 12
          : style === 'funk'
          ? step === 2 || step === 7 || step === 10 || step === 15
          : style === 'royal'
          ? step === 0 || step === 4 || step === 7 || step === 12
          : step === 0 || step === 3 || step === 8 || step === 11;

      if (playLead) {
        const degree = (step * 3 + (step > 8 ? 1 : 0)) % scale.length;
        const freq = midiToHz(rootMidi + 24 + scale[degree]);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type =
          style === 'sitar' || style === 'brass' || style === 'royal'
            ? 'sawtooth'
            : style === 'synth' || style === 'rock'
            ? 'square'
            : 'triangle';
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = style === 'sitar' ? 1600 : style === 'shadow' ? 900 : 1200;
        filter.Q.value = style === 'sitar' ? 4 : 1.5;

        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.085, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        osc.connect(filter);
        filter.connect(g);
        g.connect(this.masterMusic);
        osc.start(now);
        osc.stop(now + 0.22);
      }

      this.stepIndex = (this.stepIndex + 1) % 16;
    };

    playStep();
    this.musicTimer = window.setInterval(playStep, sixteenthMs);
  }

  public stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.currentMusicSpec = null;
  }

  private triggerDrum(now: number, freq: number, dur: number, vol: number): void {
    if (!this.ctx || !this.masterMusic) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 2.1, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.masterMusic);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private triggerNoiseHit(now: number, dur: number, filterHz: number, vol: number): void {
    if (!this.ctx || !this.masterMusic) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = filterHz;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterMusic);
    noise.start(now);
  }

  public playHit(heavy = false): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterSfx || this.sfxVol <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(heavy ? 185 : 260, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + (heavy ? 0.18 : 0.1));
    g.gain.setValueAtTime(heavy ? 0.42 : 0.25, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.2 : 0.11));
    osc.connect(g);
    g.connect(this.masterSfx);
    osc.start(now);
    osc.stop(now + (heavy ? 0.22 : 0.12));

    // Crunch snap
    const bufLen = Math.floor(ctx.sampleRate * 0.06);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(heavy ? 0.28 : 0.16, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    src.connect(g2);
    g2.connect(this.masterSfx);
    src.start(now);
  }

  public playGuard(parry = false): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterSfx || this.sfxVol <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = parry ? 'sine' : 'square';
    osc.frequency.setValueAtTime(parry ? 880 : 280, now);
    osc.frequency.exponentialRampToValueAtTime(parry ? 1480 : 120, now + (parry ? 0.24 : 0.08));
    g.gain.setValueAtTime(parry ? 0.34 : 0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (parry ? 0.28 : 0.09));
    osc.connect(g);
    g.connect(this.masterSfx);
    osc.start(now);
    osc.stop(now + (parry ? 0.3 : 0.1));
  }

  public playSpecial(behavior: string): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterSfx || this.sfxVol <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = behavior === 'beam' ? 'sawtooth' : behavior === 'shockwave' ? 'sine' : 'triangle';
    if (behavior === 'beam') {
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.38);
    } else if (behavior === 'shockwave') {
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.45);
    } else {
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(840, now + 0.18);
    }
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(g);
    g.connect(this.masterSfx);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  public playUltimate(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterSfx || this.sfxVol <= 0.01) return;
    const now = ctx.currentTime;
    [220, 330, 440, 660].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      osc.frequency.setValueAtTime(hz, now + i * 0.045);
      osc.frequency.exponentialRampToValueAtTime(hz * 1.5, now + 0.5 + i * 0.045);
      g.gain.setValueAtTime(0.14, now + i * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterSfx!);
      osc.start(now + i * 0.045);
      osc.stop(now + 0.75);
    });
  }

  public playKoBell(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterSfx || this.sfxVol <= 0.01) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 1046.5].forEach((hz) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(hz, now);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
      osc.connect(g);
      g.connect(this.masterSfx!);
      osc.start(now);
      osc.stop(now + 1.15);
    });
  }

  public playUiClick(confirm = false): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterSfx || this.sfxVol <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(confirm ? 540 : 380, now);
    osc.frequency.exponentialRampToValueAtTime(confirm ? 820 : 460, now + 0.06);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.masterSfx);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /**
   * Original voice personality synthesis (non-cloned):
   * Plays an arcade character chirp + speaks original catchphrase with distinct pitch/rate.
   */
  public speakCharacterLine(char: CharacterDef, text: string): void {
    if (!this.voiceEnabled) return;
    const ctx = this.ensureCtx();
    if (ctx && this.masterSfx && this.sfxVol > 0.01) {
      const now = ctx.currentTime;
      const root = char.voice.synthRootHz;
      [1, 1.25, 1.5].forEach((mult, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(root * mult, now + idx * 0.055);
        g.gain.setValueAtTime(0.08, now + idx * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.09);
        osc.connect(g);
        g.connect(this.masterSfx!);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.1);
      });
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.pitch = char.voice.pitch;
        utter.rate = char.voice.rate;
        utter.volume = Math.min(0.8, Math.max(0.2, this.sfxVol));
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore speech synthesis restrictions in headless / muted contexts
      }
    }
  }
}

export const soundEngine = new SoundEngine();
