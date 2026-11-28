/**
 * Lightweight browser-native Web Audio API sound synthesizer.
 * Produces restrained, cinematic intelligence-center UI feedback
 * with zero external audio assets or paid dependencies.
 */

type AudioContextConstructor = typeof AudioContext;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private masterGain: GainNode | null = null;
  private doorBusGain: GainNode | null = null;
  private doorActiveSources: Set<AudioScheduledSourceNode> = new Set();
  private activeEffectSources: Set<AudioScheduledSourceNode> = new Set();

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      try {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(enabled ? 1 : 0, now);
      } catch {
        // Ignore if audio context is closed
      }
    }
    if (!enabled) {
      this.stopDoorSequenceAudio();
      for (const source of this.activeEffectSources) {
        try {
          source.stop();
        } catch {
          // Already stopped
        }
      }
      this.activeEffectSources.clear();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') {
      return null;
    }

    if (!this.ctx) {
      const AudioCtx: AudioContextConstructor | undefined =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: AudioContextConstructor })
          .webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore browser autoplay restrictions until next user gesture
      });
    }

    return this.ctx;
  }

  /**
   * Unified master gain bus so toggling global mute immediately silences every active sound.
   */
  private getMasterOutput(ctx: AudioContext): GainNode {
    if (!this.masterGain) {
      const master = ctx.createGain();
      master.gain.setValueAtTime(this.enabled ? 1 : 0, ctx.currentTime);
      master.connect(ctx.destination);
      this.masterGain = master;
    } else if (this.enabled && this.masterGain.gain.value === 0) {
      this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.masterGain.gain.setValueAtTime(1, ctx.currentTime);
    }
    return this.masterGain;
  }

  private trackEffectSource(source: AudioScheduledSourceNode): void {
    this.activeEffectSources.add(source);
    source.onended = () => {
      this.activeEffectSources.delete(source);
    };
  }

  /**
   * Subtle high-tech confirmation sweep when clicking START MISSION.
   */
  public playStartMission(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(0.11, now + 0.025);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    masterGain.connect(this.getMasterOutput(ctx));

    // Primary resonant tone
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(380, now);
    osc1.frequency.exponentialRampToValueAtTime(760, now + 0.14);
    osc1.frequency.exponentialRampToValueAtTime(1020, now + 0.3);
    osc1.connect(masterGain);

    // Harmonic shimmer
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(760, now + 0.04);
    osc2.frequency.exponentialRampToValueAtTime(1520, now + 0.28);
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.35, now);
    osc2.connect(shimmerGain);
    shimmerGain.connect(masterGain);

    osc1.start(now);
    osc2.start(now + 0.04);
    osc1.stop(now + 0.36);
    osc2.stop(now + 0.36);
  }

  /**
   * Crisp two-tone metallic lock-in chime when selecting an agent grade.
   */
  public playSelectGrade(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [587.33, 880]; // D5 -> A5 clean fifth interval

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.09 : 0.11, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);

      osc.connect(gain);
      gain.connect(this.getMasterOutput(ctx));

      osc.start(start);
      osc.stop(start + 0.26);
    });
  }

  /**
   * Soft downward cue when returning to the home screen.
   */
  public playNavigateBack(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.16);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.getMasterOutput(ctx));

    osc.start(now);
    osc.stop(now + 0.2);
  }

  /**
   * Short crisp confirmation tick when re-enabling sound.
   */
  public playToggleOn(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.07);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.07, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(gain);
    gain.connect(this.getMasterOutput(ctx));

    osc.start(now);
    osc.stop(now + 0.12);
  }

  /**
   * Subtle tactile feedback when dimming (excluding) or restoring an agent card.
   */
  public playToggleAgent(excluding: boolean): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    if (excluding) {
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.085);
    } else {
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(560, now + 0.09);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.075, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.getMasterOutput(ctx));

    osc.start(now);
    osc.stop(now + 0.11);
  }

  /**
   * Clean tactical step-switch sound for moving between Mission 01 conditions.
   */
  public playStepChange(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.11);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    osc.connect(gain);
    gain.connect(this.getMasterOutput(ctx));

    osc.start(now);
    osc.stop(now + 0.14);
  }

  /**
   * Restrained low double-tone alert when identity verification fails.
   */
  public playAlert(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [260, 210].forEach((freq, idx) => {
      const start = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.055, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);

      osc.connect(gain);
      gain.connect(this.getMasterOutput(ctx));

      osc.start(start);
      osc.stop(start + 0.12);
    });
  }

  /**
   * Cinematic ascending gold confirmation fanfare for Mission 01 success.
   */
  public playMissionSuccess(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const chordNotes = [523.25, 659.25, 783.99, 1046.5]; // C5 -> E5 -> G5 -> C6

    chordNotes.forEach((freq, idx) => {
      const start = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = idx === chordNotes.length - 1 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(
        idx === chordNotes.length - 1 ? 0.13 : 0.09,
        start + 0.02,
      );
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        start + (idx === chordNotes.length - 1 ? 0.68 : 0.34),
      );

      osc.connect(gain);
      gain.connect(this.getMasterOutput(ctx));

      osc.start(start);
      osc.stop(start + 0.72);
    });
  }

  /**
   * Short crisp digital blip when pressing a direction arrow key.
   */
  public playKeyTap(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.04);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(gain);
    gain.connect(this.getMasterOutput(ctx));

    osc.start(now);
    osc.stop(now + 0.06);
  }

  /**
   * Crisp metallic optical gimbal click when rotating a laser mirror 90 degrees.
   */
  public playMirrorRotate(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Mechanical servo tick
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(540, now);
    osc1.frequency.exponentialRampToValueAtTime(920, now + 0.055);

    gain1.gain.setValueAtTime(0.0001, now);
    gain1.gain.exponentialRampToValueAtTime(0.075, now + 0.008);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    osc1.connect(gain1);
    gain1.connect(this.getMasterOutput(ctx));
    osc1.start(now);
    osc1.stop(now + 0.08);

    // Subtle glass harmonic shimmer
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1480, now + 0.015);
    osc2.frequency.exponentialRampToValueAtTime(1760, now + 0.09);

    gain2.gain.setValueAtTime(0.0001, now + 0.015);
    gain2.gain.exponentialRampToValueAtTime(0.032, now + 0.028);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc2.connect(gain2);
    gain2.connect(this.getMasterOutput(ctx));
    osc2.start(now + 0.015);
    osc2.stop(now + 0.12);
  }

  /**
   * Ceremonial classified-intel unlock chime when teacher manually reveals the mission clue.
   */
  public playClueReveal(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880, 1108.73]; // A4 major arpeggio shimmer

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = idx >= 3 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(
        idx === notes.length - 1 ? 0.12 : 0.08,
        start + 0.018,
      );
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        start + (idx === notes.length - 1 ? 0.72 : 0.3),
      );

      osc.connect(gain);
      gain.connect(this.getMasterOutput(ctx));

      osc.start(start);
      osc.stop(start + 0.76);
    });
  }

  /**
   * Crisp three-tone confirmation chime when a single Mission 03 sentence is decoded.
   */
  public playSentenceDecoded(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = idx === 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.095, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + (idx === 2 ? 0.36 : 0.22));

      osc.connect(gain);
      gain.connect(this.getMasterOutput(ctx));

      osc.start(start);
      osc.stop(start + 0.4);
    });
  }

  /**
   * Electronic security alarm (pulsing dual-tone siren) for wrong passcode on Mission 05.
   * Automatically respects global soundEnabled via getContext().
   */
  public playSecurityAlarm(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pulseCount = 4;

    for (let i = 0; i < pulseCount; i += 1) {
      const start = now + i * 0.28;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, start);
      osc.frequency.setValueAtTime(340, start + 0.12);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.075, start + 0.015);
      gain.gain.setValueAtTime(0.065, start + 0.21);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);

      osc.connect(gain);
      gain.connect(this.getMasterOutput(ctx));
      this.trackEffectSource(osc);

      osc.start(start);
      osc.stop(start + 0.26);
    }
  }

  /**
   * Electronic authorization & lock-release chime for correct passcode on Mission 05.
   * Automatically respects global soundEnabled via getContext().
   */
  public playSecurityUnlock(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [587.33, 783.99, 1046.5, 1318.51]; // D5 -> G5 -> C6 -> E6 crisp tech unlock

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = idx >= 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(
        idx === notes.length - 1 ? 0.12 : 0.09,
        start + 0.016,
      );
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        start + (idx === notes.length - 1 ? 0.56 : 0.24),
      );

      osc.connect(gain);
      gain.connect(this.getMasterOutput(ctx));

      osc.start(start);
      osc.stop(start + 0.6);
    });
  }

  /**
   * Electronic optical camera lens activation sound for Mission 05 identity scan.
   * Automatically respects global soundEnabled via getContext().
   */
  public playCameraActivate(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.34);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.085, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    osc.connect(gain);
    gain.connect(this.getMasterOutput(ctx));

    osc.start(now);
    osc.stop(now + 0.44);
  }

  /**
   * High-tech optical laser scanner sweep for horizontal/vertical facial scan passes on Mission 05.
   * Layers a resonant bandpass-swept laser beam, rapid electronic pulse modulation,
   * crisp laser ignition chirp, and subtle high-frequency optical sizzle.
   * Automatically respects global soundEnabled via getContext().
   */
  public playScanSweep(direction: 'horizontal' | 'vertical' = 'horizontal'): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = 1.56;
    const isHorizontal = direction === 'horizontal';

    // Master envelope bus for this laser pass
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(0.95, now + 0.045);
    masterGain.gain.setValueAtTime(0.9, now + duration - 0.18);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    masterGain.connect(this.getMasterOutput(ctx));

    // 1. Crisp laser-beam ignition chirp at pass start
    const igniteOsc = ctx.createOscillator();
    const igniteGain = ctx.createGain();
    igniteOsc.type = 'sine';
    igniteOsc.frequency.setValueAtTime(isHorizontal ? 2600 : 3000, now);
    igniteOsc.frequency.exponentialRampToValueAtTime(isHorizontal ? 1200 : 1480, now + 0.065);
    igniteGain.gain.setValueAtTime(0.0001, now);
    igniteGain.gain.exponentialRampToValueAtTime(0.07, now + 0.008);
    igniteGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    igniteOsc.connect(igniteGain);
    igniteGain.connect(masterGain);
    this.trackEffectSource(igniteOsc);
    igniteOsc.start(now);
    igniteOsc.stop(now + 0.085);

    // 2. Core resonant laser beam (sawtooth through sweeping high-Q bandpass filter)
    const beamOsc = ctx.createOscillator();
    beamOsc.type = 'sawtooth';
    const baseFreq = isHorizontal ? 210 : 255;
    const peakFreq = isHorizontal ? 390 : 465;
    beamOsc.frequency.setValueAtTime(baseFreq, now);
    beamOsc.frequency.exponentialRampToValueAtTime(peakFreq, now + duration * 0.52);
    beamOsc.frequency.exponentialRampToValueAtTime(baseFreq * 1.28, now + duration);

    const beamFilter = ctx.createBiquadFilter();
    beamFilter.type = 'bandpass';
    beamFilter.Q.setValueAtTime(7.5, now);
    beamFilter.frequency.setValueAtTime(isHorizontal ? 950 : 1180, now);
    beamFilter.frequency.exponentialRampToValueAtTime(
      isHorizontal ? 2650 : 3150,
      now + duration * 0.52,
    );
    beamFilter.frequency.exponentialRampToValueAtTime(
      isHorizontal ? 1320 : 1620,
      now + duration,
    );

    // Rapid LFO modulation for signature pulsing laser-line texture
    const lfo = ctx.createOscillator();
    const lfoPitchDepth = ctx.createGain();
    const lfoAmpDepth = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(isHorizontal ? 26 : 34, now);
    lfoPitchDepth.gain.setValueAtTime(14, now);
    lfoAmpDepth.gain.setValueAtTime(0.022, now);

    const beamGain = ctx.createGain();
    beamGain.gain.setValueAtTime(0.062, now);

    lfo.connect(lfoPitchDepth);
    lfoPitchDepth.connect(beamOsc.frequency);
    lfo.connect(lfoAmpDepth);
    lfoAmpDepth.connect(beamGain.gain);

    beamOsc.connect(beamFilter);
    beamFilter.connect(beamGain);
    beamGain.connect(masterGain);

    // 3. Thin high-frequency crystalline laser carrier harmonic
    const carrierOsc = ctx.createOscillator();
    const carrierGain = ctx.createGain();
    carrierOsc.type = 'sine';
    carrierOsc.frequency.setValueAtTime(isHorizontal ? 1980 : 2350, now);
    carrierOsc.frequency.exponentialRampToValueAtTime(
      isHorizontal ? 3200 : 3750,
      now + duration * 0.55,
    );
    carrierOsc.frequency.exponentialRampToValueAtTime(
      isHorizontal ? 2280 : 2680,
      now + duration,
    );
    carrierGain.gain.setValueAtTime(0.02, now);
    carrierOsc.connect(carrierGain);
    carrierGain.connect(masterGain);

    // 4. Delicate optical laser air-sizzle (narrow-band filtered noise)
    const noiseLen = Math.floor(ctx.sampleRate * duration);
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const noiseData = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i += 1) {
      noiseData[i] = Math.random() * 2 - 1;
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.Q.setValueAtTime(4.5, now);
    noiseFilter.frequency.setValueAtTime(isHorizontal ? 3400 : 4100, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(
      isHorizontal ? 5400 : 6200,
      now + duration * 0.52,
    );
    noiseFilter.frequency.exponentialRampToValueAtTime(
      isHorizontal ? 3800 : 4500,
      now + duration,
    );

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.014, now);

    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(masterGain);

    this.trackEffectSource(beamOsc);
    this.trackEffectSource(lfo);
    this.trackEffectSource(carrierOsc);
    this.trackEffectSource(noiseSrc);

    beamOsc.start(now);
    lfo.start(now);
    carrierOsc.start(now);
    noiseSrc.start(now);

    const stopAt = now + duration + 0.04;
    beamOsc.stop(stopAt);
    lfo.stop(stopAt);
    carrierOsc.stop(stopAt);
    noiseSrc.stop(stopAt);
  }

  /**
   * Crisp camera shutter capture sound for Mission 05 agent photo capture.
   * Automatically respects global soundEnabled via getContext().
   */
  public playPhotoCapture(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Short filtered noise burst for physical shutter click
    const bufferSize = Math.floor(ctx.sampleRate * 0.055);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.Q.setValueAtTime(1.4, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.14, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.getMasterOutput(ctx));
    noise.start(now);

    // Subtle high-tech confirmation ping
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now + 0.04);
    osc.frequency.exponentialRampToValueAtTime(1560, now + 0.14);

    oscGain.gain.setValueAtTime(0.0001, now + 0.04);
    oscGain.gain.exponentialRampToValueAtTime(0.065, now + 0.055);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    osc.connect(oscGain);
    oscGain.connect(this.getMasterOutput(ctx));
    osc.start(now + 0.04);
    osc.stop(now + 0.22);
  }

  /**
   * Authoritative confirmation chime when teacher confirms the agent photo.
   * Automatically respects global soundEnabled via getContext().
   */
  public playPhotoConfirm(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [659.25, 880.0, 1318.51]; // E5 -> A5 -> E6

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = idx === 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.09, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        start + (idx === 2 ? 0.48 : 0.22),
      );

      osc.connect(gain);
      gain.connect(this.getMasterOutput(ctx));

      osc.start(start);
      osc.stop(start + 0.5);
    });
  }

  /**
   * Sleek dispenser slide & luminous authorization chord when the GOMY ID card ejects.
   * Automatically respects global soundEnabled via getContext().
   */
  public playCardEject(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Mechanical card slide servo sweep
    const slideOsc = ctx.createOscillator();
    const slideGain = ctx.createGain();
    slideOsc.type = 'triangle';
    slideOsc.frequency.setValueAtTime(220, now);
    slideOsc.frequency.exponentialRampToValueAtTime(520, now + 0.35);
    slideGain.gain.setValueAtTime(0.0001, now);
    slideGain.gain.exponentialRampToValueAtTime(0.06, now + 0.04);
    slideGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    slideOsc.connect(slideGain);
    slideGain.connect(this.getMasterOutput(ctx));
    slideOsc.start(now);
    slideOsc.stop(now + 0.4);

    // Ceremonial bright authorization triad
    const chord = [523.25, 659.25, 783.99, 1046.5]; // C5 -> E5 -> G5 -> C6
    chord.forEach((freq, idx) => {
      const start = now + 0.24 + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = idx >= 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(
        idx === chord.length - 1 ? 0.1 : 0.07,
        start + 0.02,
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.65);

      osc.connect(gain);
      gain.connect(this.getMasterOutput(ctx));
      osc.start(start);
      osc.stop(start + 0.68);
    });
  }

  /**
   * Internal dedicated master bus for Mission 05 Stage 6 long-form door sequence sounds,
   * guaranteeing immediate silence on global mute toggle or component unmount.
   */
  private getDoorSequenceBus(ctx: AudioContext): GainNode {
    if (!this.doorBusGain) {
      const bus = ctx.createGain();
      bus.gain.setValueAtTime(1, ctx.currentTime);
      bus.connect(this.getMasterOutput(ctx));
      this.doorBusGain = bus;
    } else {
      this.doorBusGain.gain.cancelScheduledValues(ctx.currentTime);
      this.doorBusGain.gain.setValueAtTime(1, ctx.currentTime);
    }
    return this.doorBusGain;
  }

  private trackDoorSource(source: AudioScheduledSourceNode): void {
    this.doorActiveSources.add(source);
    source.onended = () => {
      this.doorActiveSources.delete(source);
    };
  }

  /**
   * Immediately halts all active Mission 05 Stage 6 door opening audio nodes.
   */
  public stopDoorSequenceAudio(): void {
    if (this.ctx && this.doorBusGain) {
      const now = this.ctx.currentTime;
      try {
        this.doorBusGain.gain.cancelScheduledValues(now);
        this.doorBusGain.gain.setValueAtTime(0.0001, now);
      } catch {
        // Ignore if context is already closed
      }
    }
    for (const source of this.doorActiveSources) {
      try {
        source.stop();
      } catch {
        // Already stopped
      }
    }
    this.doorActiveSources.clear();
  }

  /**
   * Stage 6 Phase 1 (0.0s - 1.5s): Sequential electronic unlock pulses & tech activation chime.
   * Respects global soundEnabled via getContext().
   */
  public playDoorElectronicUnlock(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const bus = this.getDoorSequenceBus(ctx);
    const now = ctx.currentTime;

    // 6 sequential ascending frame-segment unlock pulses across 0.0s - 1.15s
    const pulses = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
    pulses.forEach((freq, idx) => {
      const start = now + idx * 0.17;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.06, start + 0.14);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.068, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

      osc.connect(gain);
      gain.connect(bus);
      this.trackDoorSource(osc);
      osc.start(start);
      osc.stop(start + 0.24);
    });

    // Concluding golden lock-ready tech ping at ~1.12s
    const chimeStart = now + 1.1;
    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(1046.5, chimeStart);
    chime.frequency.exponentialRampToValueAtTime(1318.51, chimeStart + 0.18);
    chimeGain.gain.setValueAtTime(0.0001, chimeStart);
    chimeGain.gain.exponentialRampToValueAtTime(0.09, chimeStart + 0.02);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, chimeStart + 0.38);

    chime.connect(chimeGain);
    chimeGain.connect(bus);
    this.trackDoorSource(chime);
    chime.start(chimeStart);
    chime.stop(chimeStart + 0.4);
  }

  /**
   * Stage 6 Phase 2 (1.5s - 2.5s): Heavy mechanical deadbolt release & pressurized metallic clunk.
   * Respects global soundEnabled via getContext().
   */
  public playDoorMechanicalRelease(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const bus = this.getDoorSequenceBus(ctx);
    const now = ctx.currentTime;

    // Twin heavy metallic deadbolt thuds (t+0.0s & t+0.26s)
    [0, 0.26].forEach((offset, idx) => {
      const start = now + offset;
      const thud = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(idx === 0 ? 135 : 108, start);
      thud.frequency.exponentialRampToValueAtTime(38, start + 0.22);

      thudGain.gain.setValueAtTime(0.0001, start);
      thudGain.gain.exponentialRampToValueAtTime(0.18, start + 0.015);
      thudGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);

      thud.connect(thudGain);
      thudGain.connect(bus);
      this.trackDoorSource(thud);
      thud.start(start);
      thud.stop(start + 0.3);
    });

    // Pneumatic hydraulic seal depressurization hiss (0.18s - 0.96s)
    const hissLen = Math.floor(ctx.sampleRate * 0.8);
    const hissBuffer = ctx.createBuffer(1, hissLen, ctx.sampleRate);
    const data = hissBuffer.getChannelData(0);
    for (let i = 0; i < hissLen; i += 1) {
      const tNorm = i / hissLen;
      const env = Math.sin(Math.min(1, tNorm * 4) * Math.PI * 0.5) * Math.exp(-tNorm * 2.2);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const hiss = ctx.createBufferSource();
    hiss.buffer = hissBuffer;
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1650, now + 0.16);
    bandpass.frequency.exponentialRampToValueAtTime(620, now + 0.96);
    bandpass.Q.setValueAtTime(1.8, now + 0.16);

    const hissGain = ctx.createGain();
    hissGain.gain.setValueAtTime(0.0001, now + 0.16);
    hissGain.gain.exponentialRampToValueAtTime(0.11, now + 0.26);
    hissGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.96);

    hiss.connect(bandpass);
    bandpass.connect(hissGain);
    hissGain.connect(bus);
    this.trackDoorSource(hiss);
    hiss.start(now + 0.16);
    hiss.stop(now + 0.98);
  }

  /**
   * Stage 6 Phase 3 (2.5s - 6.0s): 3.5-second heavy metallic bulkhead door slide with smooth
   * acceleration, sustained rail rumble, and controlled deceleration.
   * Respects global soundEnabled via getContext().
   */
  public playDoorHeavySlide(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const bus = this.getDoorSequenceBus(ctx);
    const now = ctx.currentTime;
    const duration = 3.5;

    // Low-pass filtered mechanical steel rail rumble
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const rumbleBuf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const ch = rumbleBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < sampleCount; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      ch[i] = last * 3.4;
    }

    const rumble = ctx.createBufferSource();
    rumble.buffer = rumbleBuf;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(150, now);
    lowpass.frequency.linearRampToValueAtTime(340, now + 1.1);
    lowpass.frequency.setValueAtTime(320, now + 2.5);
    lowpass.frequency.linearRampToValueAtTime(120, now + duration);

    const rumbleGain = ctx.createGain();
    rumbleGain.gain.setValueAtTime(0.0001, now);
    rumbleGain.gain.exponentialRampToValueAtTime(0.24, now + 0.55);
    rumbleGain.gain.setValueAtTime(0.22, now + 2.75);
    rumbleGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    rumble.connect(lowpass);
    lowpass.connect(rumbleGain);
    rumbleGain.connect(bus);
    this.trackDoorSource(rumble);
    rumble.start(now);
    rumble.stop(now + duration + 0.04);

    // Subtle deep hydraulic servo motor hum tracking slide velocity
    const servo = ctx.createOscillator();
    const servoGain = ctx.createGain();
    servo.type = 'sawtooth';
    servo.frequency.setValueAtTime(52, now);
    servo.frequency.linearRampToValueAtTime(78, now + 1.0);
    servo.frequency.setValueAtTime(75, now + 2.55);
    servo.frequency.linearRampToValueAtTime(46, now + duration);

    const servoFilter = ctx.createBiquadFilter();
    servoFilter.type = 'lowpass';
    servoFilter.frequency.setValueAtTime(210, now);

    servoGain.gain.setValueAtTime(0.0001, now);
    servoGain.gain.exponentialRampToValueAtTime(0.055, now + 0.45);
    servoGain.gain.setValueAtTime(0.05, now + 2.8);
    servoGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    servo.connect(servoFilter);
    servoFilter.connect(servoGain);
    servoGain.connect(bus);
    this.trackDoorSource(servo);
    servo.start(now);
    servo.stop(now + duration + 0.04);
  }

  /**
   * Stage 6 Phase 4 (6.0s - 7.0s): Heavy door end-stop lock & central blue energy core ignition.
   * Respects global soundEnabled via getContext().
   */
  public playDoorOpenEnergyIgnite(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const bus = this.getDoorSequenceBus(ctx);
    const now = ctx.currentTime;

    // Solid pneumatic door-stop thud at t=0
    const stopThud = ctx.createOscillator();
    const stopGain = ctx.createGain();
    stopThud.type = 'sine';
    stopThud.frequency.setValueAtTime(110, now);
    stopThud.frequency.exponentialRampToValueAtTime(34, now + 0.24);
    stopGain.gain.setValueAtTime(0.0001, now);
    stopGain.gain.exponentialRampToValueAtTime(0.2, now + 0.015);
    stopGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

    stopThud.connect(stopGain);
    stopGain.connect(bus);
    this.trackDoorSource(stopThud);
    stopThud.start(now);
    stopThud.stop(now + 0.32);

    // Rising crystalline energy core ignition shimmer (0.12s - 1.0s)
    const harmonics = [261.63, 392.0, 523.25, 783.99];
    harmonics.forEach((freq, idx) => {
      const start = now + 0.1 + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx >= 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq * 0.92, start);
      osc.frequency.exponentialRampToValueAtTime(freq, start + 0.45);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(idx === 3 ? 0.055 : 0.045, start + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.92);

      osc.connect(gain);
      gain.connect(bus);
      this.trackDoorSource(osc);
      osc.start(start);
      osc.stop(start + 0.96);
    });
  }

  /**
   * Stage 6 Phase 5 (7.0s - 10.0s): Deep cinematic sci-fi research lab ambience during the
   * 3.0-second forward camera push-in, resolving into a clean completion chord at t = 10.0s.
   * Respects global soundEnabled via getContext().
   */
  public playLabCameraPushAmbience(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const bus = this.getDoorSequenceBus(ctx);
    const now = ctx.currentTime;
    const duration = 3.0;

    // Warm deep sub-harmonic lab core drone (C2 + G2 + C3)
    const droneFreqs = [65.41, 98.0, 130.81];
    droneFreqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 1.015, now + duration);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(240 + idx * 140, now);
      filter.frequency.linearRampToValueAtTime(520 + idx * 220, now + duration * 0.85);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.085 : 0.042, now + 0.65);
      gain.gain.setValueAtTime(idx === 0 ? 0.08 : 0.04, now + 2.45);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.35);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      this.trackDoorSource(osc);
      osc.start(now);
      osc.stop(now + duration + 0.4);
    });

    // Subtle holographic upper shimmer swelling gently toward the core
    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(523.25, now);
    shimmer.frequency.linearRampToValueAtTime(659.25, now + duration);
    shimmerGain.gain.setValueAtTime(0.0001, now);
    shimmerGain.gain.exponentialRampToValueAtTime(0.028, now + 1.4);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.25);

    shimmer.connect(shimmerGain);
    shimmerGain.connect(bus);
    this.trackDoorSource(shimmer);
    shimmer.start(now);
    shimmer.stop(now + duration + 0.3);
  }
}

export const soundEngine = new SoundEngine();
