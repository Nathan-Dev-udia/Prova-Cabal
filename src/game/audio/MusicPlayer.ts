import type { CaseLocation, MusicThemeId } from '../caseTypes';

const MASTER_GAIN = 0.22;
const FADE_IN_SEC = 1.0;
const FADE_OUT_SEC = 0.7;
const SCHEDULER_INTERVAL_MS = 120;
const SCHEDULE_AHEAD_SEC = 0.35;

/** Converte nota MIDI para frequência em Hz (A4 = 69 -> 440 Hz). */
function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface BarPattern {
  /** Acorde do compasso (notas MIDI para pad/Rhodes). */
  chord: number[];
  /** Nota MIDI do baixo (ou null para silêncio). */
  bass?: number[];
  /** Motivo melódico indexado por subdivisão (em passos de colcheia/semínima). */
  melody: (number | null)[];
}

interface ThemeDefinition {
  bpm: number;
  stepsPerBar: number;
  padWave: OscillatorType;
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  padGain: number;
  leadGain: number;
  bassGain: number;
  leadCutoffHz: number;
  bars: BarPattern[];
}

/**
 * Temas procedurais neo-noir distintos para cada local de investigação.
 * Progressões pensadas para loop contínuo e escuta prolongada sem fadiga.
 */
const THEMES: Record<MusicThemeId, ThemeDefinition> = {
  // Casa 14 (Clara Nogueira / Marcos Tavares): Ré menor melancólico, 64 BPM, 4/4 (8 colcheias/compasso)
  casa_14: {
    bpm: 64,
    stepsPerBar: 8,
    padWave: 'triangle',
    leadWave: 'sine',
    bassWave: 'triangle',
    padGain: 0.24,
    leadGain: 0.22,
    bassGain: 0.34,
    leadCutoffHz: 1350,
    bars: [
      // Dm9
      {
        chord: [50, 57, 60, 64],
        bass: [38, 38],
        melody: [69, null, 65, null, 64, null, null, null],
      },
      // Bbmaj7
      {
        chord: [46, 53, 57, 62],
        bass: [34, 34],
        melody: [null, null, 62, null, 65, null, 64, null],
      },
      // Gm7
      {
        chord: [43, 50, 55, 58],
        bass: [31, 38],
        melody: [62, null, 60, null, 58, null, null, null],
      },
      // A7sus4 -> A7
      {
        chord: [45, 52, 57, 61],
        bass: [33, 33],
        melody: [null, null, 61, null, 64, null, 57, null],
      },
    ],
  },

  // Sobrado Nº 18 (Anísio Valadão — Jantar de Bodas): Lá menor sombrio, valsa lenta 3/4 a 58 BPM (6 colcheias/compasso)
  casa_18: {
    bpm: 58,
    stepsPerBar: 6,
    padWave: 'sine',
    leadWave: 'triangle',
    bassWave: 'sine',
    padGain: 0.25,
    leadGain: 0.18,
    bassGain: 0.36,
    leadCutoffHz: 1200,
    bars: [
      // Am (valsa clássica contida)
      {
        chord: [45, 52, 57, 60],
        bass: [33],
        melody: [64, null, 69, null, 67, null],
      },
      // Fmaj7
      {
        chord: [41, 48, 53, 57],
        bass: [29],
        melody: [64, null, 65, null, 64, null],
      },
      // Dm7
      {
        chord: [50, 53, 57, 60],
        bass: [38],
        melody: [62, null, 65, null, 64, null],
      },
      // E7
      {
        chord: [40, 47, 52, 56],
        bass: [28],
        melody: [60, null, 59, null, 56, null],
      },
    ],
  },

  // 2ª DP (Delegacia): Dó menor Dórico investigativo, 76 BPM, groove contido de contrabaixo e Rhodes
  precinct: {
    bpm: 76,
    stepsPerBar: 8,
    padWave: 'triangle',
    leadWave: 'triangle',
    bassWave: 'triangle',
    padGain: 0.22,
    leadGain: 0.19,
    bassGain: 0.35,
    leadCutoffHz: 1550,
    bars: [
      // Cm7
      {
        chord: [48, 55, 58, 63],
        bass: [36, 43],
        melody: [67, null, null, 63, null, 65, null, null],
      },
      // Fm7
      {
        chord: [41, 48, 53, 56],
        bass: [29, 36],
        melody: [68, null, 67, null, 65, null, null, null],
      },
      // Abmaj7
      {
        chord: [44, 51, 55, 60],
        bass: [32, 39],
        melody: [null, 63, null, 65, 67, null, 63, null],
      },
      // G7alt / G7
      {
        chord: [43, 50, 55, 59],
        bass: [31, 38],
        melody: [62, null, null, 59, null, 60, null, null],
      },
    ],
  },

  // Tema investigativo padrão para futuros casos em Mi menor (62 BPM)
  investigation_default: {
    bpm: 62,
    stepsPerBar: 8,
    padWave: 'triangle',
    leadWave: 'sine',
    bassWave: 'triangle',
    padGain: 0.23,
    leadGain: 0.2,
    bassGain: 0.33,
    leadCutoffHz: 1300,
    bars: [
      // Em9
      {
        chord: [40, 47, 54, 59],
        bass: [28, 35],
        melody: [67, null, 66, null, 64, null, null, null],
      },
      // Cmaj7
      {
        chord: [48, 52, 55, 59],
        bass: [36, 36],
        melody: [null, null, 64, null, 67, null, 66, null],
      },
      // Am7
      {
        chord: [45, 52, 55, 60],
        bass: [33, 40],
        melody: [64, null, 62, null, 60, null, null, null],
      },
      // B7sus4
      {
        chord: [47, 52, 54, 59],
        bass: [35, 35],
        melody: [null, null, 59, null, 62, null, 60, null],
      },
    ],
  },
};

export function resolveLocationMusic(location: CaseLocation): {
  themeId: MusicThemeId;
  trackUrl?: string;
  volume: number;
} {
  const defaultTheme: MusicThemeId =
    location.locationKind === 'precinct' ? 'precinct' : 'investigation_default';
  return {
    themeId: location.music?.themeId ?? defaultTheme,
    trackUrl: location.music?.trackUrl,
    volume: Math.max(0, Math.min(1, location.music?.volume ?? 1)),
  };
}

/**
 * Gerenciador de trilha sonora por local (interiores de casas/vítimas e delegacia).
 * Suporta arquivos em `public/` via `trackUrl` com fallback automático para temas
 * procedurais neo-noir em Web Audio API.
 */
export class MusicPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private themeGain: GainNode | null = null;

  private activeKey: string | null = null;
  private activeThemeId: MusicThemeId | null = null;
  private activeVolume = 1;
  private userVolume = 0.75;
  private isMuted = false;
  private disposed = false;
  private sessionId = 0;

  private schedulerTimer: number | null = null;
  private stopFadeTimer: number | null = null;
  private nextStepTime = 0;
  private stepIndex = 0;

  private externalAudio: HTMLAudioElement | null = null;
  private externalFadeTimer: number | null = null;
  private pendingExternalPlay = false;

  public playForLocation(location: CaseLocation): void {
    if (this.disposed) return;

    const spec = resolveLocationMusic(location);
    const nextKey = spec.trackUrl
      ? `url:${spec.trackUrl}:${spec.volume}`
      : `theme:${spec.themeId}:${spec.volume}`;

    if (nextKey === this.activeKey) {
      this.unlock();
      return;
    }

    this.cancelTimers();
    this.stopExternalImmediate();

    this.sessionId += 1;
    this.activeKey = nextKey;
    this.activeThemeId = spec.themeId;
    this.activeVolume = spec.volume;

    if (spec.trackUrl) {
      this.startExternal(spec.trackUrl, spec.themeId, spec.volume, this.sessionId);
    } else {
      this.startProcedural(spec.themeId, spec.volume);
    }
  }

  public stop(): void {
    if (this.disposed || this.activeKey === null) return;
    this.activeKey = null;
    this.pendingExternalPlay = false;
    const stopSession = ++this.sessionId;

    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }

    if (this.ctx && this.themeGain) {
      const now = this.ctx.currentTime;
      this.themeGain.gain.cancelScheduledValues(now);
      this.themeGain.gain.setValueAtTime(this.themeGain.gain.value, now);
      this.themeGain.gain.linearRampToValueAtTime(0, now + FADE_OUT_SEC);
      this.stopFadeTimer = window.setTimeout(() => {
        this.stopFadeTimer = null;
        if (this.sessionId === stopSession) {
          this.activeThemeId = null;
        }
      }, FADE_OUT_SEC * 1000 + 60);
    } else {
      this.activeThemeId = null;
    }

    this.fadeOutExternal();
  }

  /** Desbloqueia áudio suspenso pela política de autoplay após gesto do jogador. */
  public unlock(): void {
    if (this.disposed) return;

    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => {
        if (this.ctx && this.activeThemeId && this.schedulerTimer !== null) {
          // Realinha próximo passo se o contexto ficou parado antes do primeiro clique
          if (this.nextStepTime < this.ctx.currentTime) {
            this.nextStepTime = this.ctx.currentTime + 0.05;
          }
        }
      }).catch(() => {});
    }

    if (this.pendingExternalPlay && this.externalAudio && !this.isMuted) {
      void this.externalAudio.play().then(() => {
        this.pendingExternalPlay = false;
      }).catch(() => {});
    }
  }

  public setVolume(volume: number): void {
    this.userVolume = Math.max(0, Math.min(1, volume));
    this.applyOutputVolume();
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    this.applyOutputVolume();
  }

  private applyOutputVolume(): void {
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      const target = this.isMuted ? 0 : MASTER_GAIN * this.userVolume;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(target, now + 0.15);
    }

    if (this.externalAudio) {
      if (this.isMuted) {
        this.externalAudio.volume = 0;
      } else {
        this.externalAudio.volume = this.targetExternalVolume();
        if (this.externalAudio.paused && this.activeKey?.startsWith('url:')) {
          void this.externalAudio.play().catch(() => {
            this.pendingExternalPlay = true;
          });
        }
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.sessionId += 1;
    this.activeKey = null;
    this.activeThemeId = null;
    this.cancelTimers();
    this.stopExternalImmediate();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.themeGain = null;
  }

  private targetExternalVolume(): number {
    return this.isMuted ? 0 : Math.min(1, MASTER_GAIN * 1.45 * this.activeVolume * this.userVolume);
  }

  private cancelTimers(): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.stopFadeTimer !== null) {
      window.clearTimeout(this.stopFadeTimer);
      this.stopFadeTimer = null;
    }
    if (this.externalFadeTimer !== null) {
      window.clearInterval(this.externalFadeTimer);
      this.externalFadeTimer = null;
    }
  }

  private ensureAudioGraph(): AudioContext | null {
    if (this.ctx) return this.ctx;
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;

      const ctx = new AudioCtor();
      const master = ctx.createGain();
      master.gain.setValueAtTime(this.isMuted ? 0 : MASTER_GAIN * this.userVolume, ctx.currentTime);

      const themeGain = ctx.createGain();
      themeGain.gain.setValueAtTime(0, ctx.currentTime);

      const warmFilter = ctx.createBiquadFilter();
      warmFilter.type = 'lowpass';
      warmFilter.frequency.setValueAtTime(1600, ctx.currentTime);
      warmFilter.Q.setValueAtTime(0.6, ctx.currentTime);

      // Eco sutil e abafado para ambiência de sala fechada
      const delay = ctx.createDelay(1.0);
      delay.delayTime.setValueAtTime(0.36, ctx.currentTime);
      const feedback = ctx.createGain();
      feedback.gain.setValueAtTime(0.26, ctx.currentTime);
      const wetFilter = ctx.createBiquadFilter();
      wetFilter.type = 'lowpass';
      wetFilter.frequency.setValueAtTime(900, ctx.currentTime);
      const wetGain = ctx.createGain();
      wetGain.gain.setValueAtTime(0.28, ctx.currentTime);

      themeGain.connect(warmFilter);
      warmFilter.connect(master);

      warmFilter.connect(delay);
      delay.connect(wetFilter);
      wetFilter.connect(feedback);
      feedback.connect(delay);
      wetFilter.connect(wetGain);
      wetGain.connect(master);

      master.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
      this.themeGain = themeGain;
      return ctx;
    } catch {
      return null;
    }
  }

  private startProcedural(themeId: MusicThemeId, volume: number): void {
    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.themeGain) return;

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    this.activeThemeId = themeId;
    this.stepIndex = 0;
    this.nextStepTime = ctx.currentTime + 0.08;

    const now = ctx.currentTime;
    this.themeGain.gain.cancelScheduledValues(now);
    this.themeGain.gain.setValueAtTime(0.0001, now);
    this.themeGain.gain.linearRampToValueAtTime(volume, now + FADE_IN_SEC);

    this.schedulerTimer = window.setInterval(() => {
      this.scheduleAhead();
    }, SCHEDULER_INTERVAL_MS);
    this.scheduleAhead();
  }

  private scheduleAhead(): void {
    if (!this.ctx || !this.activeThemeId || this.ctx.state !== 'running') return;
    const theme = THEMES[this.activeThemeId];
    const stepDuration = 60 / theme.bpm / 2; // colcheia em segundos

    while (this.nextStepTime < this.ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      const barIndex = Math.floor(this.stepIndex / theme.stepsPerBar) % theme.bars.length;
      const stepInBar = this.stepIndex % theme.stepsPerBar;
      const bar = theme.bars[barIndex];

      if (stepInBar === 0) {
        const barDuration = stepDuration * theme.stepsPerBar;
        this.triggerPadChord(bar.chord, this.nextStepTime, barDuration * 0.96, theme);
      }

      if (bar.bass && bar.bass.length > 0) {
        const bassInterval = Math.max(1, Math.floor(theme.stepsPerBar / bar.bass.length));
        if (stepInBar % bassInterval === 0) {
          const bassIdx = Math.floor(stepInBar / bassInterval);
          const midi = bar.bass[bassIdx];
          if (midi !== undefined) {
            this.triggerNote(
              midi,
              this.nextStepTime,
              stepDuration * bassInterval * 0.85,
              theme.bassWave,
              theme.bassGain,
              420,
              0.04
            );
          }
        }
      }

      const melodyMidi = bar.melody[stepInBar] ?? null;
      if (melodyMidi !== null) {
        this.triggerNote(
          melodyMidi,
          this.nextStepTime,
          stepDuration * 1.9,
          theme.leadWave,
          theme.leadGain,
          theme.leadCutoffHz,
          0.025
        );
      }

      this.nextStepTime += stepDuration;
      this.stepIndex += 1;
    }
  }

  private triggerPadChord(chord: number[], time: number, duration: number, theme: ThemeDefinition): void {
    const perVoiceGain = theme.padGain / Math.max(1, chord.length);
    for (const midi of chord) {
      this.triggerNote(midi, time, duration, theme.padWave, perVoiceGain, 1050, 0.35);
    }
  }

  private triggerNote(
    midi: number,
    time: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    cutoffHz: number,
    attackSec: number
  ): void {
    if (!this.ctx || !this.themeGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, time);

    const safeAttack = Math.min(attackSec, duration * 0.4);
    const releaseStart = Math.max(time + safeAttack, time + duration * 0.65);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + safeAttack);
    gain.gain.setValueAtTime(peakGain, releaseStart);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.themeGain);

    osc.start(time);
    osc.stop(time + duration + 0.03);
    osc.onended = () => {
      osc.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
  }

  private startExternal(url: string, fallbackTheme: MusicThemeId, volume: number, session: number): void {
    const audio = new Audio(url);
    audio.loop = true;
    audio.volume = 0;
    this.externalAudio = audio;

    const handleError = () => {
      if (this.disposed || this.sessionId !== session) return;
      this.stopExternalImmediate();
      this.startProcedural(fallbackTheme, volume);
    };

    audio.addEventListener('error', handleError, { once: true });

    const target = this.targetExternalVolume();
    void audio.play().then(() => {
      if (this.disposed || this.sessionId !== session) return;
      this.pendingExternalPlay = false;
      this.fadeExternalVolume(audio, target, FADE_IN_SEC);
    }).catch(() => {
      if (this.disposed || this.sessionId !== session) return;
      // Autoplay bloqueado antes do primeiro gesto: aguarda unlock() ou erro de arquivo
      this.pendingExternalPlay = true;
      audio.volume = target;
    });
  }

  private fadeExternalVolume(audio: HTMLAudioElement, target: number, durationSec: number): void {
    if (this.externalFadeTimer !== null) {
      window.clearInterval(this.externalFadeTimer);
      this.externalFadeTimer = null;
    }
    const start = audio.volume;
    const steps = Math.max(1, Math.round((durationSec * 1000) / 40));
    let step = 0;
    this.externalFadeTimer = window.setInterval(() => {
      step += 1;
      const t = Math.min(1, step / steps);
      audio.volume = Math.max(0, Math.min(1, start + (target - start) * t));
      if (t >= 1 && this.externalFadeTimer !== null) {
        window.clearInterval(this.externalFadeTimer);
        this.externalFadeTimer = null;
      }
    }, 40);
  }

  private fadeOutExternal(): void {
    const audio = this.externalAudio;
    if (!audio) return;
    if (this.externalFadeTimer !== null) {
      window.clearInterval(this.externalFadeTimer);
      this.externalFadeTimer = null;
    }
    const start = audio.volume;
    if (start <= 0.005 || audio.paused) {
      this.stopExternalImmediate();
      return;
    }
    const steps = Math.max(1, Math.round((FADE_OUT_SEC * 1000) / 40));
    let step = 0;
    this.externalFadeTimer = window.setInterval(() => {
      step += 1;
      const t = Math.min(1, step / steps);
      audio.volume = Math.max(0, start * (1 - t));
      if (t >= 1) {
        this.stopExternalImmediate();
      }
    }, 40);
  }

  private stopExternalImmediate(): void {
    if (this.externalFadeTimer !== null) {
      window.clearInterval(this.externalFadeTimer);
      this.externalFadeTimer = null;
    }
    if (this.externalAudio) {
      this.externalAudio.pause();
      this.externalAudio.src = '';
      this.externalAudio = null;
    }
    this.pendingExternalPlay = false;
  }
}
