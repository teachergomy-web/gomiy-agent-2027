/**
 * International Morse Code dictionary (A-Z) and synchronized Web Audio CW radio player
 * for MISSION 04｜密碼通訊室 (SECRET COMMUNICATION ROOM).
 *
 * Playback sequence:
 *   1. Standalone vintage radio tuning / signal-search static (~2.0s with smooth fade-out)
 *   2. Brief silent separation gap (static fully ended — zero overlap with Morse)
 *   3. Elementary-school-paced International Morse Code CW transmission (1:3 dot-to-dash)
 *   4. Clean tail-out & completion callback
 */

export interface MorseEntry {
  readonly letter: string;
  readonly code: string;
}

export const MORSE_ALPHABET: readonly MorseEntry[] = [
  { letter: 'A', code: '.-' },
  { letter: 'B', code: '-...' },
  { letter: 'C', code: '-.-.' },
  { letter: 'D', code: '-..' },
  { letter: 'E', code: '.' },
  { letter: 'F', code: '..-.' },
  { letter: 'G', code: '--.' },
  { letter: 'H', code: '....' },
  { letter: 'I', code: '..' },
  { letter: 'J', code: '.---' },
  { letter: 'K', code: '-.-' },
  { letter: 'L', code: '.-..' },
  { letter: 'M', code: '--' },
  { letter: 'N', code: '-.' },
  { letter: 'O', code: '---' },
  { letter: 'P', code: '.--.' },
  { letter: 'Q', code: '--.-' },
  { letter: 'R', code: '.-.' },
  { letter: 'S', code: '...' },
  { letter: 'T', code: '-' },
  { letter: 'U', code: '..-' },
  { letter: 'V', code: '...-' },
  { letter: 'W', code: '.--' },
  { letter: 'X', code: '-..-' },
  { letter: 'Y', code: '-.--' },
  { letter: 'Z', code: '--..' },
] as const;

export const MORSE_CODE_MAP: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(MORSE_ALPHABET.map((entry) => [entry.letter, entry.code])),
);

/**
 * Classroom-paced International Morse timing constants (in seconds).
 * Strictly preserves 1:3 dot-to-dash ratio (0.24s : 0.72s) for elementary students,
 * preceded by an independent 2.0s radio tuning static stage (0.35s fade-out)
 * and a 0.5s clean silence gap before the first Morse tone begins.
 */
export const MORSE_TIMING = {
  staticIntroSec: 2.0,
  staticFadeOutSec: 0.35,
  postStaticGapSec: 0.5,
  dotSec: 0.24,
  dashSec: 0.72,
  intraCharGapSec: 0.24,
  interLetterGapSec: 1.2,
  interWordGapSec: 2.8,
  tailOutSec: 0.5,
} as const;

export type MorsePlaybackSpeed = 0.5 | 0.75 | 1;

export const MORSE_PLAYBACK_SPEEDS: readonly MorsePlaybackSpeed[] = [
  0.5,
  0.75,
  1,
] as const;

export type MorsePlaybackPhase = 'idle' | 'static' | 'morse' | 'completed';

export interface MorseToneSegment {
  readonly startSec: number;
  readonly endSec: number;
  readonly kind: 'dot' | 'dash';
  readonly wordIndex: number;
  readonly letterIndex: number;
}

export interface MorseTimeline {
  readonly segments: readonly MorseToneSegment[];
  /** Timestamp (sec) when the standalone radio tuning static fully ends */
  readonly staticEndSec: number;
  /** Timestamp (sec) when the first Morse tone starts (strictly after staticEndSec) */
  readonly morseStartSec: number;
  readonly totalDurationSec: number;
  readonly totalDurationMs: number;
  readonly speed: MorsePlaybackSpeed;
}

export interface MorsePlaybackFrame {
  /** Normalized progress in [0, 1] across the entire transmission (static + Morse) */
  readonly progress: number;
  /** Elapsed milliseconds since start of transmission */
  readonly elapsedMs: number;
  /** Total precomputed transmission length in milliseconds (including static intro) */
  readonly totalDurationMs: number;
  /** Current sequential playback stage */
  readonly phase: 'static' | 'morse';
  /** Whether the CW Morse carrier tone is currently keyed ON */
  readonly isToneActive: boolean;
  /** Current Morse signal kind when keyed ON */
  readonly activeKind: 'dot' | 'dash' | null;
  /** Deterministic audio-clock-synced signal amplitude in [0, 1] for waveform display */
  readonly signalLevel: number;
}

export interface MorsePlaybackCallbacks {
  onFrame: (frame: MorsePlaybackFrame) => void;
  onComplete: (totalDurationMs: number) => void;
}

/**
 * Computes deterministic, clock-locked signal envelope level for a given timestamp.
 * Guarantees waveform visuals strictly follow real audio timing and freeze on pause.
 */
export function computeAudioSignalFrame(
  timeline: MorseTimeline,
  clampedSec: number,
): MorsePlaybackFrame {
  const progress =
    timeline.totalDurationSec > 0
      ? Math.min(1, Math.max(0, clampedSec / timeline.totalDurationSec))
      : 0;

  // Stage 1: Standalone radio tuning static (0 .. staticEndSec)
  if (clampedSec < timeline.staticEndSec) {
    const fadeIn = Math.min(1, clampedSec / 0.14);
    const remainingStatic = Math.max(0, timeline.staticEndSec - clampedSec);
    const fadeOut = Math.min(1, remainingStatic / MORSE_TIMING.staticFadeOutSec);
    const tuningFlutter =
      0.58 +
      0.24 * Math.abs(Math.sin(clampedSec * 19.5)) +
      0.18 * Math.abs(Math.cos(clampedSec * 33.0 + 0.7));
    const signalLevel = Math.max(0, Math.min(1, fadeIn * fadeOut * tuningFlutter));

    return {
      progress,
      elapsedMs: Math.round(clampedSec * 1000),
      totalDurationMs: timeline.totalDurationMs,
      phase: 'static',
      isToneActive: false,
      activeKind: null,
      signalLevel,
    };
  }

  // Stage 2: Clean silent gap + Morse CW transmission (staticEndSec .. totalDurationSec)
  let activeKind: 'dot' | 'dash' | null = null;
  let signalLevel = 0;

  for (let i = 0; i < timeline.segments.length; i += 1) {
    const seg = timeline.segments[i];
    if (clampedSec >= seg.startSec && clampedSec < seg.endSec) {
      activeKind = seg.kind;
      const edgeFade = Math.min(
        1,
        (clampedSec - seg.startSec) / 0.012,
        (seg.endSec - clampedSec) / 0.012,
      );
      const baseStrength = seg.kind === 'dash' ? 1.0 : 0.88;
      signalLevel = Math.max(0.25, Math.min(1, edgeFade * baseStrength));
      break;
    }
    if (seg.startSec > clampedSec) {
      break;
    }
  }

  return {
    progress,
    elapsedMs: Math.round(clampedSec * 1000),
    totalDurationMs: timeline.totalDurationMs,
    phase: 'morse',
    isToneActive: activeKind !== null,
    activeKind,
    signalLevel,
  };
}

/**
 * Deterministically builds the full sequential timeline:
 * [0 .. staticIntroSec] standalone radio static -> [postStaticGapSec] silence -> Morse tones -> tailOut.
 */
export function buildMorseTimeline(
  words: readonly string[],
  speed: MorsePlaybackSpeed = 1,
): MorseTimeline {
  const safeSpeed: MorsePlaybackSpeed =
    speed === 0.5 || speed === 0.75 || speed === 1 ? speed : 1;
  const speedScale = 1 / safeSpeed;
  const dotSec = MORSE_TIMING.dotSec * speedScale;
  const dashSec = MORSE_TIMING.dashSec * speedScale;
  const intraCharGapSec = MORSE_TIMING.intraCharGapSec * speedScale;
  const interLetterGapSec = MORSE_TIMING.interLetterGapSec * speedScale;
  const interWordGapSec = MORSE_TIMING.interWordGapSec * speedScale;

  const segments: MorseToneSegment[] = [];
  const staticEndSec = MORSE_TIMING.staticIntroSec;
  const morseStartSec = staticEndSec + MORSE_TIMING.postStaticGapSec;
  let cursor = morseStartSec;

  const normalizedWords = words
    .map((w) => w.trim().toUpperCase())
    .filter((w) => w.length > 0);

  normalizedWords.forEach((word, wordIndex) => {
    const letters = Array.from(word).filter((ch) => Boolean(MORSE_CODE_MAP[ch]));

    letters.forEach((letter, letterIndex) => {
      const pattern = MORSE_CODE_MAP[letter];
      if (!pattern) return;

      for (let symIdx = 0; symIdx < pattern.length; symIdx += 1) {
        const symbol = pattern[symIdx];
        const kind: 'dot' | 'dash' = symbol === '-' ? 'dash' : 'dot';
        const duration = kind === 'dash' ? dashSec : dotSec;

        segments.push({
          startSec: cursor,
          endSec: cursor + duration,
          kind,
          wordIndex,
          letterIndex,
        });

        cursor += duration;
        if (symIdx < pattern.length - 1) {
          cursor += intraCharGapSec;
        }
      }

      if (letterIndex < letters.length - 1) {
        cursor += interLetterGapSec;
      }
    });

    if (wordIndex < normalizedWords.length - 1) {
      cursor += interWordGapSec;
    }
  });

  const totalDurationSec = cursor + MORSE_TIMING.tailOutSec;
  return {
    segments,
    staticEndSec,
    morseStartSec,
    totalDurationSec,
    totalDurationMs: Math.round(totalDurationSec * 1000),
    speed: safeSpeed,
  };
}

type AudioContextConstructor = typeof AudioContext;

/**
 * Self-contained Web Audio vintage Morse radio player with:
 * - Strictly sequential standalone static intro followed by clean CW Morse audio (zero overlap)
 * - Exact millisecond pause/resume across both static and Morse stages (never restarts static on resume)
 * - Full replay from 0.00s including static intro
 * - Leak-free stop/unmount cleanup and live mute synchronization
 */
export class MorseRadioPlayer {
  private ctx: AudioContext | null = null;
  private activeMasterGain: GainNode | null = null;
  private activeSources: AudioScheduledSourceNode[] = [];
  private rafId: number | null = null;
  private playing = false;
  private paused = false;
  private pausedAtSec = 0;
  private lastElapsedSec = 0;
  private lastMuted: boolean | null = null;
  private activeOffsetSec = 0;
  private activeTotalDurationSec = 0;
  private activeTimeline: MorseTimeline | null = null;
  private activeAudioStartCtxTime: number | null = null;
  private activePerfStart = 0;
  private activeSpeed: MorsePlaybackSpeed = 1;
  private lastWords: readonly string[] = [];
  private lastCallbacks: MorsePlaybackCallbacks | null = null;
  private sessionId = 0;

  public isPlaying(): boolean {
    return this.playing;
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public getPausedAtSec(): number {
    return this.pausedAtSec;
  }

  public getSpeed(): MorsePlaybackSpeed {
    return this.activeSpeed;
  }

  private sampleLiveElapsedSec(): number {
    const rawElapsedSec =
      this.ctx &&
      this.activeAudioStartCtxTime !== null &&
      this.ctx.state === 'running'
        ? Math.max(0, this.ctx.currentTime - this.activeAudioStartCtxTime)
        : Math.max(
            0,
            ((typeof performance !== 'undefined' ? performance.now() : Date.now()) -
              this.activePerfStart) /
              1000,
          );
    return Math.min(this.activeTotalDurationSec, this.activeOffsetSec + rawElapsedSec);
  }

  /**
   * Live-update audio output volume when the global mute button is toggled mid-playback.
   */
  public setMuted(muted: boolean): void {
    if (!this.activeMasterGain || !this.ctx) return;
    if (this.lastMuted === muted) return;
    this.lastMuted = muted;
    const now = this.ctx.currentTime;
    this.activeMasterGain.gain.cancelScheduledValues(now);
    this.activeMasterGain.gain.setTargetAtTime(muted ? 0.0001 : 1.0, now, 0.02);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx: AudioContextConstructor | undefined =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: AudioContextConstructor })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore browser resume rejection; visual timeline still runs accurately
      });
    }

    return this.ctx;
  }

  private teardownActiveAudio(): void {
    this.sessionId += 1;

    if (this.rafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    for (const source of this.activeSources) {
      try {
        source.stop();
      } catch {
        // Source may already be stopped
      }
      try {
        source.disconnect();
      } catch {
        // Already disconnected
      }
    }
    this.activeSources = [];

    if (this.activeMasterGain) {
      try {
        this.activeMasterGain.disconnect();
      } catch {
        // Already disconnected
      }
      this.activeMasterGain = null;
    }
    this.lastMuted = null;
  }

  /**
   * Immediately halts any active radio transmission, clears paused offset,
   * and releases all Web Audio nodes.
   */
  public stop(): void {
    this.teardownActiveAudio();
    this.playing = false;
    this.paused = false;
    this.pausedAtSec = 0;
    this.lastElapsedSec = 0;
    this.activeOffsetSec = 0;
    this.activeTotalDurationSec = 0;
    this.activeTimeline = null;
    this.activeAudioStartCtxTime = null;
    this.lastWords = [];
    this.lastCallbacks = null;
  }

  /**
   * Pauses an active transmission in place, preserving the exact elapsed timestamp
   * (whether during static intro or Morse tones) so resume() continues without restarting.
   */
  public pause(): boolean {
    if (!this.playing) {
      return false;
    }
    const exactElapsed = Math.max(this.lastElapsedSec, this.sampleLiveElapsedSec());
    this.lastElapsedSec = exactElapsed;
    this.pausedAtSec = exactElapsed;
    if (this.activeTimeline && this.lastCallbacks) {
      this.lastCallbacks.onFrame(computeAudioSignalFrame(this.activeTimeline, exactElapsed));
    }
    this.teardownActiveAudio();
    this.playing = false;
    this.paused = true;
    return true;
  }

  /**
   * Updates Morse playback speed (0.5 / 0.75 / 1).
   * If currently playing or paused, seamlessly remaps the exact elapsed Morse position
   * onto the new speed timeline without restarting radio static or losing progress.
   */
  public setSpeed(
    nextSpeed: MorsePlaybackSpeed,
    soundEnabled: boolean,
    callbacks?: MorsePlaybackCallbacks,
  ): void {
    const prevSpeed = this.activeSpeed;
    if (prevSpeed === nextSpeed) {
      return;
    }
    this.activeSpeed = nextSpeed;

    const activeCallbacks = callbacks ?? this.lastCallbacks;
    if (this.lastWords.length === 0) {
      return;
    }

    const remapSec = (sec: number, targetTimeline: MorseTimeline): number => {
      const maxOffset = Math.max(0, targetTimeline.totalDurationSec - 0.02);
      if (sec <= targetTimeline.morseStartSec) {
        return Math.min(sec, maxOffset);
      }
      const morseElapsed = sec - targetTimeline.morseStartSec;
      const scaledMorseElapsed = morseElapsed * (prevSpeed / nextSpeed);
      return Math.min(maxOffset, targetTimeline.morseStartSec + scaledMorseElapsed);
    };

    if (this.playing) {
      const currentSec = Math.max(this.lastElapsedSec, this.sampleLiveElapsedSec());
      const words = this.lastWords;
      const nextTimeline = buildMorseTimeline(words, nextSpeed);
      const mappedOffset = remapSec(currentSec, nextTimeline);
      this.teardownActiveAudio();
      this.playing = false;
      this.paused = false;
      if (activeCallbacks) {
        this.play(words, soundEnabled, activeCallbacks, mappedOffset, nextSpeed);
      }
      return;
    }

    if (this.paused) {
      const nextTimeline = buildMorseTimeline(this.lastWords, nextSpeed);
      const mappedOffset = remapSec(this.pausedAtSec, nextTimeline);
      this.pausedAtSec = mappedOffset;
      this.lastElapsedSec = mappedOffset;
      this.activeTimeline = nextTimeline;
      this.activeTotalDurationSec = nextTimeline.totalDurationSec;
      if (activeCallbacks) {
        this.lastCallbacks = activeCallbacks;
        activeCallbacks.onFrame(computeAudioSignalFrame(nextTimeline, mappedOffset));
      }
    }
  }

  /**
   * Resumes a paused transmission from its exact preserved timestamp.
   */
  public resume(
    soundEnabled: boolean,
    callbacks?: MorsePlaybackCallbacks,
  ): boolean {
    const activeCallbacks = callbacks ?? this.lastCallbacks;
    if (!this.paused || this.lastWords.length === 0 || !activeCallbacks) {
      return false;
    }
    return this.play(
      this.lastWords,
      soundEnabled,
      activeCallbacks,
      this.pausedAtSec,
      this.activeSpeed,
    );
  }

  /**
   * Plays the full sequential radio transmission (standalone tuning static -> Morse CW),
   * optionally starting from `startOffsetSec` for exact pause/resume continuity.
   * Ignores duplicate calls while already playing unless stop() is invoked first.
   */
  public play(
    words: readonly string[],
    soundEnabled: boolean,
    callbacks: MorsePlaybackCallbacks,
    startOffsetSec = 0,
    speed: MorsePlaybackSpeed = this.activeSpeed,
  ): boolean {
    if (this.playing) {
      return false;
    }

    this.activeSpeed = speed;
    const timeline = buildMorseTimeline(words, speed);
    if (timeline.segments.length === 0) {
      return false;
    }

    const offsetSec = Math.max(
      0,
      Math.min(startOffsetSec, Math.max(0, timeline.totalDurationSec - 0.02)),
    );
    const remainingTotalSec = Math.max(0.02, timeline.totalDurationSec - offsetSec);

    const currentSession = ++this.sessionId;
    this.playing = true;
    this.paused = false;
    this.pausedAtSec = offsetSec;
    this.lastElapsedSec = offsetSec;
    this.activeOffsetSec = offsetSec;
    this.activeTotalDurationSec = timeline.totalDurationSec;
    this.activeTimeline = timeline;
    this.activeAudioStartCtxTime = null;
    this.activePerfStart =
      typeof performance !== 'undefined' ? performance.now() + 30 : Date.now() + 30;
    this.lastMuted = !soundEnabled;
    this.lastWords = words;
    this.lastCallbacks = callbacks;

    const ctx = this.ensureContext();
    let audioStartCtxTime: number | null = null;

    if (ctx) {
      const startTime = ctx.currentTime + 0.03;
      audioStartCtxTime = startTime;
      this.activeAudioStartCtxTime = startTime;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(soundEnabled ? 1.0 : 0.0001, startTime);
      masterGain.connect(ctx.destination);
      this.activeMasterGain = masterGain;

      // ---------------------------------------------------------------------
      // STAGE 1: Standalone Vintage Radio Tuning & Signal-Search Static
      // Scheduled ONLY if offsetSec < timeline.staticEndSec, and strictly
      // fades out & terminates at timeline.staticEndSec (ZERO Morse overlap).
      // ---------------------------------------------------------------------
      if (offsetSec < timeline.staticEndSec - 0.01) {
        const remainingStaticSec = timeline.staticEndSec - offsetSec;
        const staticStopTime = startTime + remainingStaticSec;
        const sampleRate = ctx.sampleRate;
        const frameCount = Math.max(1, Math.ceil(sampleRate * (remainingStaticSec + 0.05)));
        const noiseBuffer = ctx.createBuffer(1, frameCount, sampleRate);
        const channel = noiseBuffer.getChannelData(0);

        // White noise with subtle organic vintage radio crackle bursts
        for (let i = 0; i < frameCount; i += 1) {
          const white = Math.random() * 2 - 1;
          const crackle = Math.random() < 0.0022 ? (Math.random() * 2 - 1) * 1.4 : 0;
          channel[i] = Math.max(-1, Math.min(1, white * 0.65 + crackle));
        }

        const noiseSource = ctx.createBufferSource();
        noiseSource.buffer = noiseBuffer;

        // Sweeping band-pass filter simulating manual analog frequency tuning
        const tuningFilter = ctx.createBiquadFilter();
        tuningFilter.type = 'bandpass';
        tuningFilter.Q.setValueAtTime(1.8, startTime);

        const freqAt = (absSec: number): number => {
          const t = Math.max(0, Math.min(1, absSec / timeline.staticEndSec));
          if (t < 0.35) return 920 + (t / 0.35) * 1280; // 920 -> 2200 Hz
          if (t < 0.72) return 2200 - ((t - 0.35) / 0.37) * 1050; // 2200 -> 1150 Hz
          return 1150 + ((t - 0.72) / 0.28) * 520; // 1150 -> 1670 Hz
        };

        tuningFilter.frequency.setValueAtTime(freqAt(offsetSec), startTime);
        const sweepWaypoints = [0.7, 1.44, timeline.staticEndSec];
        for (const wp of sweepWaypoints) {
          if (wp > offsetSec) {
            tuningFilter.frequency.linearRampToValueAtTime(
              freqAt(wp),
              startTime + (wp - offsetSec),
            );
          }
        }

        const staticGain = ctx.createGain();
        const fadeOutStartAbs = Math.max(
          0,
          timeline.staticEndSec - MORSE_TIMING.staticFadeOutSec,
        );
        const initialGain =
          offsetSec >= fadeOutStartAbs
            ? Math.max(
                0.0001,
                0.15 * ((timeline.staticEndSec - offsetSec) / MORSE_TIMING.staticFadeOutSec),
              )
            : 0.0001;

        staticGain.gain.setValueAtTime(initialGain, startTime);

        if (offsetSec < fadeOutStartAbs) {
          const rampUpEnd = startTime + Math.min(0.11, fadeOutStartAbs - offsetSec);
          staticGain.gain.linearRampToValueAtTime(0.15, rampUpEnd);
          const fadeStartTime = startTime + (fadeOutStartAbs - offsetSec);
          staticGain.gain.setValueAtTime(0.15, Math.max(rampUpEnd, fadeStartTime));
        }
        staticGain.gain.linearRampToValueAtTime(0.0001, staticStopTime);

        noiseSource.connect(tuningFilter);
        tuningFilter.connect(staticGain);
        staticGain.connect(masterGain);

        noiseSource.start(startTime);
        noiseSource.stop(staticStopTime + 0.015);
        this.activeSources.push(noiseSource);

        // Subtle analog heterodyne carrier sweep as the receiver locks onto signal
        const hetOsc = ctx.createOscillator();
        hetOsc.type = 'sine';
        const hetFreqAt = (absSec: number) =>
          1180 - Math.min(1, absSec / timeline.staticEndSec) * 510;
        hetOsc.frequency.setValueAtTime(hetFreqAt(offsetSec), startTime);
        hetOsc.frequency.linearRampToValueAtTime(670, staticStopTime);

        const hetGain = ctx.createGain();
        hetGain.gain.setValueAtTime(0.0001, startTime);
        const hetPeak = offsetSec < fadeOutStartAbs ? 0.018 : 0.008;
        hetGain.gain.linearRampToValueAtTime(
          hetPeak,
          startTime + Math.min(0.18, remainingStaticSec * 0.45),
        );
        hetGain.gain.linearRampToValueAtTime(0.0001, staticStopTime);

        hetOsc.connect(hetGain);
        hetGain.connect(masterGain);
        hetOsc.start(startTime);
        hetOsc.stop(staticStopTime + 0.015);
        this.activeSources.push(hetOsc);
      }

      // ---------------------------------------------------------------------
      // STAGE 2: Clean CW International Morse Code Tone Transmission
      // Strictly starts at timeline.morseStartSec (after static fully ends).
      // ---------------------------------------------------------------------
      const hasRemainingMorse = timeline.segments.some((seg) => seg.endSec > offsetSec);
      if (hasRemainingMorse) {
        const toneGain = ctx.createGain();
        toneGain.gain.setValueAtTime(0.0001, startTime);

        const rampSec = 0.006;
        const peakGain = 0.25;

        for (const seg of timeline.segments) {
          if (seg.endSec <= offsetSec) {
            continue;
          }
          const relStart = Math.max(0, seg.startSec - offsetSec);
          const relEnd = Math.max(relStart + 0.012, seg.endSec - offsetSec);
          const segStart = startTime + relStart;
          const segEnd = startTime + relEnd;

          toneGain.gain.setValueAtTime(0.0001, Math.max(startTime, segStart - 0.001));
          toneGain.gain.linearRampToValueAtTime(peakGain, Math.min(segEnd, segStart + rampSec));
          toneGain.gain.setValueAtTime(peakGain, Math.max(segStart + rampSec, segEnd - rampSec));
          toneGain.gain.linearRampToValueAtTime(0.0001, segEnd);
        }

        const carrierOsc = ctx.createOscillator();
        carrierOsc.type = 'sine';
        carrierOsc.frequency.setValueAtTime(640, startTime);

        // Gentle 2nd harmonic for crisp vintage radio tone clarity
        const harmonicOsc = ctx.createOscillator();
        harmonicOsc.type = 'sine';
        harmonicOsc.frequency.setValueAtTime(1280, startTime);
        const harmonicGain = ctx.createGain();
        harmonicGain.gain.setValueAtTime(0.11, startTime);

        carrierOsc.connect(toneGain);
        harmonicOsc.connect(harmonicGain);
        harmonicGain.connect(toneGain);
        toneGain.connect(masterGain);

        const morseAudioStart = startTime + Math.max(0, timeline.morseStartSec - offsetSec - 0.02);
        const morseAudioStop = startTime + remainingTotalSec + 0.03;
        carrierOsc.start(morseAudioStart);
        harmonicOsc.start(morseAudioStart);
        carrierOsc.stop(morseAudioStop);
        harmonicOsc.stop(morseAudioStop);
        this.activeSources.push(carrierOsc, harmonicOsc);
      }
    }

    const perfStart =
      typeof performance !== 'undefined' ? performance.now() + 30 : Date.now() + 30;

    const tick = () => {
      if (this.sessionId !== currentSession || !this.playing) {
        return;
      }

      const rawElapsedSec =
        ctx && audioStartCtxTime !== null && ctx.state === 'running'
          ? Math.max(0, ctx.currentTime - audioStartCtxTime)
          : Math.max(
              0,
              ((typeof performance !== 'undefined' ? performance.now() : Date.now()) -
                perfStart) /
                1000,
            );

      const elapsedSec = offsetSec + rawElapsedSec;
      const clampedSec = Math.min(elapsedSec, timeline.totalDurationSec);
      this.lastElapsedSec = clampedSec;

      callbacks.onFrame(computeAudioSignalFrame(timeline, clampedSec));

      if (elapsedSec >= timeline.totalDurationSec) {
        this.stop();
        callbacks.onComplete(timeline.totalDurationMs);
        return;
      }

      if (typeof window !== 'undefined') {
        this.rafId = window.requestAnimationFrame(tick);
      }
    };

    // Emit initial frame immediately synchronized to offsetSec
    callbacks.onFrame(computeAudioSignalFrame(timeline, offsetSec));

    if (typeof window !== 'undefined') {
      this.rafId = window.requestAnimationFrame(tick);
    }

    return true;
  }
}
