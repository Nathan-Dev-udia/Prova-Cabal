import type { TimeOfDay } from '../../store/useGameStore';

export interface IsoLightPoint {
  x: number;
  y: number;
  radius: number;
  color: string;
  intensity: number;
}

export interface FlashlightCone {
  x: number;
  y: number;
  angle: number;
  length: number;
  spread: number;
}

/**
 * Gerencia a camada 2D de iluminação atmosférica (entardecer/noite/dia),
 * lanterna direcional e chuva pixelizada da Rua Principal.
 */
export class IsoLightingLayer {
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;

  constructor() {
    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = 1;
    this.lightCanvas.height = 1;
    this.lightCtx = this.lightCanvas.getContext('2d')!;
  }

  private ensureSize(width: number, height: number): void {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    if (this.lightCanvas.width !== w || this.lightCanvas.height !== h) {
      this.lightCanvas.width = w;
      this.lightCanvas.height = h;
    }
  }

  public renderLighting(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    timeOfDay: TimeOfDay,
    isInterior: boolean,
    lights: IsoLightPoint[],
    flashlight?: FlashlightCone
  ): void {
    this.ensureSize(width, height);
    const lctx = this.lightCtx;

    let ambientColor = 'rgba(20, 32, 54, 0.42)';
    if (timeOfDay === 'dusk') {
      ambientColor = isInterior
        ? 'rgba(18, 24, 38, 0.34)'
        : 'rgba(20, 32, 54, 0.42)';
    } else if (timeOfDay === 'night') {
      ambientColor = isInterior
        ? 'rgba(10, 15, 26, 0.58)'
        : 'rgba(8, 14, 28, 0.78)';
    } else {
      ambientColor = isInterior
        ? 'rgba(15, 22, 34, 0.22)'
        : 'rgba(20, 28, 40, 0.08)';
    }

    lctx.save();
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, width, height);
    lctx.fillStyle = ambientColor;
    lctx.fillRect(0, 0, width, height);

    // Recorta pontos de luz (postes, janelas, luminárias, viatura)
    lctx.globalCompositeOperation = 'destination-out';
    for (const light of lights) {
      if (light.radius <= 1 || light.intensity <= 0) continue;
      const grad = lctx.createRadialGradient(
        light.x,
        light.y,
        light.radius * 0.08,
        light.x,
        light.y,
        light.radius
      );
      const cutAlpha = Math.min(0.95, 0.65 * light.intensity);
      grad.addColorStop(0, `rgba(0, 0, 0, ${cutAlpha})`);
      grad.addColorStop(0.55, `rgba(0, 0, 0, ${cutAlpha * 0.45})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      lctx.fillStyle = grad;
      lctx.beginPath();
      lctx.arc(light.x, light.y, light.radius, 0, Math.PI * 2);
      lctx.fill();
    }

    // Recorta cone da lanterna do detetive
    if (flashlight && flashlight.length > 0) {
      const { x, y, angle, length, spread } = flashlight;
      const endX = x + Math.cos(angle) * length;
      const endY = y + Math.sin(angle) * length;
      const grad = lctx.createRadialGradient(x, y, 6, x, y, length);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.96)');
      grad.addColorStop(0.7, 'rgba(0, 0, 0, 0.65)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      lctx.fillStyle = grad;
      lctx.beginPath();
      lctx.moveTo(x, y);
      lctx.arc(x, y, length, angle - spread / 2, angle + spread / 2);
      lctx.closePath();
      lctx.fill();
      void endX;
      void endY;
    }
    lctx.restore();

    // Aplica o filtro escuro com aberturas iluminadas
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.lightCanvas, 0, 0);

    // Halos aditivos suaves de cor (âmbar dos postes, vermelho/azul do giroflex)
    ctx.globalCompositeOperation = 'lighter';
    for (const light of lights) {
      if (light.radius <= 1 || light.intensity <= 0) continue;
      const haloAlpha =
        (timeOfDay === 'day' ? 0.08 : timeOfDay === 'night' ? 0.24 : 0.18) *
        Math.min(1.2, light.intensity);
      const grad = ctx.createRadialGradient(
        light.x,
        light.y,
        2,
        light.x,
        light.y,
        light.radius * 0.92
      );
      grad.addColorStop(0, applyAlpha(light.color, haloAlpha));
      grad.addColorStop(0.5, applyAlpha(light.color, haloAlpha * 0.35));
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(light.x, light.y, light.radius * 0.92, 0, Math.PI * 2);
      ctx.fill();
    }

    // Feixe quente aditivo da lanterna
    if (flashlight && flashlight.length > 0) {
      const { x, y, angle, length, spread } = flashlight;
      const beamAlpha = timeOfDay === 'day' ? 0.14 : 0.26;
      const grad = ctx.createRadialGradient(x, y, 4, x, y, length);
      grad.addColorStop(0, `rgba(254, 243, 199, ${beamAlpha})`);
      grad.addColorStop(0.6, `rgba(253, 224, 71, ${beamAlpha * 0.45})`);
      grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, length, angle - spread / 2, angle + spread / 2);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  public renderRain(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    timeSec: number,
    timeOfDay: TimeOfDay
  ): void {
    if (timeOfDay === 'day') return;

    const dropCount = timeOfDay === 'night' ? 115 : 85;
    const alpha = timeOfDay === 'night' ? 0.34 : 0.26;

    ctx.save();
    ctx.strokeStyle = `rgba(186, 230, 253, ${alpha})`;
    ctx.lineWidth = 1;

    for (let i = 0; i < dropCount; i++) {
      const seedX = (i * 197 + 43) % 1000;
      const seedY = (i * 313 + 71) % 1000;
      const speed = 520 + (i % 5) * 65;

      const x = ((seedX / 1000) * width - timeSec * 140) % width;
      const y = ((seedY / 1000) * height + timeSec * speed) % height;
      const drawX = x < 0 ? x + width : x;

      ctx.beginPath();
      ctx.moveTo(drawX, y);
      ctx.lineTo(drawX - 5, y + 15);
      ctx.stroke();

      // Pequenos anéis de respingo no chão
      if (i % 5 === 0) {
        const splashPhase = (timeSec * 3.2 + i * 0.37) % 1;
        if (splashPhase < 0.35) {
          const r = 2 + splashPhase * 12;
          ctx.strokeStyle = `rgba(186, 230, 253, ${(0.35 - splashPhase) * 0.6})`;
          ctx.beginPath();
          ctx.ellipse(drawX, (seedY * 0.73) % height, r, r * 0.5, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = `rgba(186, 230, 253, ${alpha})`;
        }
      }
    }

    ctx.restore();
  }
}

function applyAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 255;
  const g = parseInt(clean.slice(2, 4), 16) || 255;
  const b = parseInt(clean.slice(4, 6), 16) || 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}
