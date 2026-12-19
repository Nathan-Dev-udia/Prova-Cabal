import type { TimeOfDay } from '../../store/useGameStore';

export interface CarAudioState {
  isDriving: boolean;
  speed: number;
  maxSpeed: number;
  isAccelerating: boolean;
  isBraking: boolean;
  isHandbraking: boolean;
  isReversing: boolean;
}

export interface StreetAudioFrame {
  isInterior: boolean;
  timeOfDay: TimeOfDay;
  isPaused: boolean;
  car: CarAudioState;
}

const RAIN_BASE_GAIN = 0.16;
const CAR_BASE_GAIN = 0.15;

/**
 * Gera buffer de ruído rosa (3 s em loop) para soar como chuva natural,
 * sem o chiado agudo do ruído branco puro.
 */
function createPinkNoiseBuffer(ctx: AudioContext, seconds = 3): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const out = buffer.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;

  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    b6 = white * 0.115926;
    out[i] = Math.max(-1, Math.min(1, pink * 0.11));
  }

  // Suaviza o encontro entre o fim e o início do loop
  const fadeSamples = Math.min(600, Math.floor(length * 0.05));
  for (let i = 0; i < fadeSamples; i++) {
    const t = i / fadeSamples;
    const tail = out[length - fadeSamples + i];
    const head = out[i];
    out[i] = head * t + tail * (1 - t);
    out[length - fadeSamples + i] = tail * t + head * (1 - t);
  }

  return buffer;
}

/**
 * Síntese procedural contínua de chuva e veículo (motor, aceleração, rodagem e freio)
 * via Web Audio API, mantendo o projeto sem dependência obrigatória de arquivos externos.
 */
export class StreetAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  private rainGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainSubGain: GainNode | null = null;

  private carGain: GainNode | null = null;
  private engineOscMain: OscillatorNode | null = null;
  private engineOscSub: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private tireGain: GainNode | null = null;
  private brakeGain: GainNode | null = null;

  private userVolume = 0.85;
  private unlocked = false;
  private disposed = false;
  private lastFrame: StreetAudioFrame = {
    isInterior: false,
    timeOfDay: 'dusk',
    isPaused: true,
    car: {
      isDriving: false,
      speed: 0,
      maxSpeed: 14,
      isAccelerating: false,
      isBraking: false,
      isHandbraking: false,
      isReversing: false,
    },
  };

  public unlock(): void {
    if (this.disposed) return;
    this.unlocked = true;
    const ctx = this.ensureGraph();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    this.applyFrame(this.lastFrame);
  }

  public setVolume(volume: number): void {
    this.userVolume = Math.max(0, Math.min(1, volume));
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.userVolume, now, 0.06);
  }

  public update(frame: StreetAudioFrame): void {
    this.lastFrame = frame;
    if (this.disposed || !this.unlocked) return;
    const ctx = this.ensureGraph();
    if (!ctx || ctx.state !== 'running') return;
    this.applyFrame(frame);
  }

  /** Clique mecânico curto do obturador da câmera do investigador. */
  public playShutter(): void {
    if (this.disposed || !this.unlocked) return;
    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain) return;

    const sampleCount = Math.floor(ctx.sampleRate * 0.022);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const triggerClick = (offsetSec: number, filterFreq: number) => {
      const start = ctx.currentTime + offsetSec;
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, start);
      filter.Q.setValueAtTime(1.5, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.32, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.022);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      src.start(start);
      src.stop(start + 0.025);
    };

    triggerClick(0, 1800);
    triggerClick(0.04, 1200);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.rainGain = null;
    this.rainFilter = null;
    this.rainSubGain = null;
    this.carGain = null;
    this.engineOscMain = null;
    this.engineOscSub = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.tireGain = null;
    this.brakeGain = null;
  }

  private ensureGraph(): AudioContext | null {
    if (this.ctx) return this.ctx;
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;

      const ctx = new AudioCtor();
      const master = ctx.createGain();
      master.gain.setValueAtTime(this.userVolume, ctx.currentTime);
      master.connect(ctx.destination);

      const noiseBuffer = createPinkNoiseBuffer(ctx, 3);

      // --- Chuva contínua ---
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuffer;
      rainSrc.loop = true;

      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'lowpass';
      rainFilter.frequency.setValueAtTime(1150, ctx.currentTime);
      rainFilter.Q.setValueAtTime(0.4, ctx.currentTime);

      const rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(0, ctx.currentTime);

      const rainSubFilter = ctx.createBiquadFilter();
      rainSubFilter.type = 'lowpass';
      rainSubFilter.frequency.setValueAtTime(240, ctx.currentTime);

      const rainSubGain = ctx.createGain();
      rainSubGain.gain.setValueAtTime(0, ctx.currentTime);

      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(master);

      rainSrc.connect(rainSubFilter);
      rainSubFilter.connect(rainSubGain);
      rainSubGain.connect(master);
      rainSrc.start();

      // --- Carro (motor + pneus molhados + freio) ---
      const carGain = ctx.createGain();
      carGain.gain.setValueAtTime(0, ctx.currentTime);
      carGain.connect(master);

      const engineOscMain = ctx.createOscillator();
      engineOscMain.type = 'sawtooth';
      engineOscMain.frequency.setValueAtTime(46, ctx.currentTime);

      const engineOscSub = ctx.createOscillator();
      engineOscSub.type = 'triangle';
      engineOscSub.frequency.setValueAtTime(23, ctx.currentTime);

      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.setValueAtTime(180, ctx.currentTime);
      engineFilter.Q.setValueAtTime(1.8, ctx.currentTime);

      const engineGain = ctx.createGain();
      engineGain.gain.setValueAtTime(0.28, ctx.currentTime);

      engineOscMain.connect(engineFilter);
      engineOscSub.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(carGain);
      engineOscMain.start();
      engineOscSub.start();

      // Ruído dos pneus no asfalto molhado
      const tireSrc = ctx.createBufferSource();
      tireSrc.buffer = noiseBuffer;
      tireSrc.loop = true;

      const tireFilter = ctx.createBiquadFilter();
      tireFilter.type = 'bandpass';
      tireFilter.frequency.setValueAtTime(520, ctx.currentTime);
      tireFilter.Q.setValueAtTime(0.9, ctx.currentTime);

      const tireGain = ctx.createGain();
      tireGain.gain.setValueAtTime(0, ctx.currentTime);

      tireSrc.connect(tireFilter);
      tireFilter.connect(tireGain);
      tireGain.connect(carGain);
      tireSrc.start();

      // Atrito de frenagem / derrapagem leve
      const brakeSrc = ctx.createBufferSource();
      brakeSrc.buffer = noiseBuffer;
      brakeSrc.loop = true;

      const brakeFilter = ctx.createBiquadFilter();
      brakeFilter.type = 'bandpass';
      brakeFilter.frequency.setValueAtTime(1550, ctx.currentTime);
      brakeFilter.Q.setValueAtTime(4.2, ctx.currentTime);

      const brakeGain = ctx.createGain();
      brakeGain.gain.setValueAtTime(0, ctx.currentTime);

      brakeSrc.connect(brakeFilter);
      brakeFilter.connect(brakeGain);
      brakeGain.connect(carGain);
      brakeSrc.start();

      this.ctx = ctx;
      this.masterGain = master;
      this.rainGain = rainGain;
      this.rainFilter = rainFilter;
      this.rainSubGain = rainSubGain;
      this.carGain = carGain;
      this.engineOscMain = engineOscMain;
      this.engineOscSub = engineOscSub;
      this.engineFilter = engineFilter;
      this.engineGain = engineGain;
      this.tireGain = tireGain;
      this.brakeGain = brakeGain;
      return ctx;
    } catch {
      return null;
    }
  }

  private applyFrame(frame: StreetAudioFrame): void {
    const ctx = this.ctx;
    if (
      !ctx ||
      !this.rainGain ||
      !this.rainFilter ||
      !this.rainSubGain ||
      !this.carGain ||
      !this.engineOscMain ||
      !this.engineOscSub ||
      !this.engineFilter ||
      !this.engineGain ||
      !this.tireGain ||
      !this.brakeGain
    ) {
      return;
    }

    const now = ctx.currentTime;
    const weatherLevel = frame.timeOfDay === 'day' ? 0.35 : frame.timeOfDay === 'dusk' ? 0.72 : 0.95;
    const indoorFactor = frame.isInterior ? 0.24 : 1.0;
    const pauseFactor = frame.isPaused ? 0.22 : 1.0;

    const targetRain = RAIN_BASE_GAIN * weatherLevel * indoorFactor * pauseFactor;
    const targetRainSub = RAIN_BASE_GAIN * 0.5 * weatherLevel * (frame.isInterior ? 0.45 : 1.0) * pauseFactor;
    const targetCutoff = frame.isInterior ? 360 : frame.timeOfDay === 'day' ? 880 : 1220;

    this.rainGain.gain.setTargetAtTime(targetRain, now, 0.14);
    this.rainSubGain.gain.setTargetAtTime(targetRainSub, now, 0.14);
    this.rainFilter.frequency.setTargetAtTime(targetCutoff, now, 0.18);

    const { car } = frame;
    if (frame.isInterior || !car.isDriving || frame.isPaused) {
      this.carGain.gain.setTargetAtTime(0, now, 0.08);
      this.tireGain.gain.setTargetAtTime(0, now, 0.08);
      this.brakeGain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }

    const absSpeed = Math.abs(car.speed);
    const speedRatio = Math.min(1, absSpeed / Math.max(1, car.maxSpeed));

    // Simula 2 marchas suaves para o motor subir e cair naturalmente ao acelerar
    const gearRatio = speedRatio < 0.48 ? speedRatio / 0.48 : (speedRatio - 0.35) / 0.65;
    const accelBoost = car.isAccelerating ? 10 : 0;
    const rpmHz = 44 + gearRatio * 74 + accelBoost + (car.isReversing ? 8 : 0);

    const filterHz = (car.isAccelerating ? 310 : 175) + speedRatio * 240;
    const engineLvl = 0.24 + (car.isAccelerating ? 0.16 : 0) + speedRatio * 0.12;
    const tireLvl = speedRatio > 0.04 ? 0.04 + speedRatio * 0.28 : 0;
    const brakeLvl =
      car.isBraking && absSpeed > 1.2
        ? Math.min(0.32, (absSpeed / car.maxSpeed) * (car.isHandbraking ? 0.36 : 0.22))
        : 0;

    this.carGain.gain.setTargetAtTime(CAR_BASE_GAIN, now, 0.08);
    this.engineOscMain.frequency.setTargetAtTime(rpmHz, now, 0.07);
    this.engineOscSub.frequency.setTargetAtTime(rpmHz * 0.5, now, 0.07);
    this.engineFilter.frequency.setTargetAtTime(filterHz, now, 0.08);
    this.engineGain.gain.setTargetAtTime(engineLvl, now, 0.08);
    this.tireGain.gain.setTargetAtTime(tireLvl, now, 0.08);
    this.brakeGain.gain.setTargetAtTime(brakeLvl, now, 0.05);
  }
}
