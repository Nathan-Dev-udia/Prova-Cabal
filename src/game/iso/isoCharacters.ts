export type IsoFacingDir = 'dl' | 'dr' | 'ul' | 'ur';
export type WalkFrame = 0 | 1 | 2 | 3;
export type OfficerVariant = 'clipboard' | 'guard';

const detectiveCache = new Map<string, HTMLCanvasElement>();
const officerCache = new Map<OfficerVariant, HTMLCanvasElement>();

function createSpriteCanvas(w = 32, h = 44): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function drawRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawFlippedOrNormal(
  source: HTMLCanvasElement,
  flipX: boolean
): HTMLCanvasElement {
  if (!flipX) return source;
  const { canvas, ctx } = createSpriteCanvas(source.width, source.height);
  ctx.translate(source.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(source, 0, 0);
  return canvas;
}

/**
 * Gera e armazena em cache o sprite hi-bit 16-bit (32x44 px) do detetive.
 */
export function getDetectiveSprite(
  dir: IsoFacingDir,
  frame: WalkFrame,
  flashlightOn: boolean
): HTMLCanvasElement {
  const key = `${dir}_${frame}_${flashlightOn ? 1 : 0}`;
  const cached = detectiveCache.get(key);
  if (cached) return cached;

  const isBack = dir === 'ul' || dir === 'ur';
  const flipX = dir === 'dl' || dir === 'ul';

  const { canvas: baseCanvas, ctx } = createSpriteCanvas(32, 44);
  const stepA = frame === 1;
  const stepB = frame === 3;
  const bob = stepA || stepB ? 1 : 0;

  // Sombra suave sob os pés no próprio sprite (ancoragem extra)
  drawRect(ctx, 10, 41, 12, 2, 'rgba(5, 8, 16, 0.35)');

  // --- PERNAS E BOTAS (jeans azul-escuro + botas de couro) ---
  const backLegX = stepA ? 11 : stepB ? 16 : 13;
  const frontLegX = stepA ? 17 : stepB ? 11 : 15;
  const backFootY = stepA ? 37 : stepB ? 39 : 38;
  const frontFootY = stepA ? 39 : stepB ? 37 : 38;

  // Perna traseira
  drawRect(ctx, backLegX - 1, 28, 5, backFootY - 27, '#0b0e14');
  drawRect(ctx, backLegX, 28, 3, backFootY - 28, '#1e293b');
  drawRect(ctx, backLegX, backFootY, 4, 3, '#0b0e14');
  drawRect(ctx, backLegX + 1, backFootY, 3, 2, '#29201b');

  // Perna dianteira
  drawRect(ctx, frontLegX - 1, 28, 6, frontFootY - 27, '#0b0e14');
  drawRect(ctx, frontLegX, 28, 4, frontFootY - 28, '#263954');
  drawRect(ctx, frontLegX + 1, 29, 2, frontFootY - 30, '#334c6e');
  drawRect(ctx, frontLegX, frontFootY, 5, 3, '#0b0e14');
  drawRect(ctx, frontLegX + 1, frontFootY, 4, 2, '#3d2e24');

  // --- TRONCO (jaqueta escura de investigador + camisa + distintivo) ---
  const yB = bob;
  drawRect(ctx, 9, 16 + yB, 14, 14, '#0b0e14');
  drawRect(ctx, 10, 17 + yB, 12, 12, '#273142');
  drawRect(ctx, 11, 17 + yB, 5, 11, '#344258'); // destaque de luz da jaqueta
  drawRect(ctx, 18, 18 + yB, 4, 10, '#1c2432'); // sombra lateral

  if (!isBack) {
    // Camisa clara e distintivo dourado no peito
    drawRect(ctx, 14, 17 + yB, 5, 10, '#cbd5e1');
    drawRect(ctx, 15, 17 + yB, 3, 9, '#e2e8f0');
    drawRect(ctx, 15, 19 + yB, 2, 2, '#eab308'); // distintivo
    drawRect(ctx, 15, 19 + yB, 1, 1, '#fef08a');
    // Cinto e fivela
    drawRect(ctx, 10, 26 + yB, 12, 2, '#111827');
    drawRect(ctx, 16, 26 + yB, 2, 2, '#ca8a04');
  } else {
    // Costas da jaqueta + gola + faixa traseira
    drawRect(ctx, 11, 16 + yB, 10, 2, '#475569');
    drawRect(ctx, 11, 25 + yB, 10, 2, '#1c2432');
  }

  // Braço traseiro (balanço oposto)
  const backArmShift = stepA ? -1 : stepB ? 1 : 0;
  drawRect(ctx, 8, 18 + yB + backArmShift, 3, 8, '#0b0e14');
  drawRect(ctx, 9, 19 + yB + backArmShift, 2, 5, '#1e2736');
  drawRect(ctx, 9, 24 + yB + backArmShift, 2, 2, '#d8a686');

  // --- CABEÇA E CABELO SOMBREADO ---
  drawRect(ctx, 10, 5 + yB, 12, 12, '#0b0e14');
  // Cabelo castanho escuro em camadas
  drawRect(ctx, 11, 6 + yB, 10, 4, '#2c1b14');
  drawRect(ctx, 12, 6 + yB, 7, 2, '#4a2f23');
  drawRect(ctx, 11, 9 + yB, 3, 4, '#2c1b14'); // costeleta/nuca

  if (!isBack) {
    // Rosto voltado para frente/lado (+X antes de espelhar)
    drawRect(ctx, 13, 9 + yB, 8, 7, '#e2b89b');
    drawRect(ctx, 13, 9 + yB, 8, 1, '#c69374'); // sombra sob a franja
    drawRect(ctx, 14, 15 + yB, 6, 1, '#c69374'); // queixo
    // Olhos
    drawRect(ctx, 16, 11 + yB, 1, 2, '#0f172a');
    drawRect(ctx, 19, 11 + yB, 1, 2, '#0f172a');
  } else {
    // Costas da cabeça: cabelo cobrindo nuca
    drawRect(ctx, 11, 8 + yB, 10, 7, '#2c1b14');
    drawRect(ctx, 12, 7 + yB, 7, 3, '#432a1f');
    drawRect(ctx, 13, 15 + yB, 6, 1, '#c69374');
  }

  // --- BRAÇO DIANTEIRO + LANTERNA ---
  if (flashlightOn) {
    // Braço estendido segurando lanterna metálica com lente acesa
    drawRect(ctx, 17, 19 + yB, 7, 3, '#0b0e14');
    drawRect(ctx, 17, 20 + yB, 5, 2, '#344258');
    drawRect(ctx, 22, 20 + yB, 2, 2, '#e2b89b');
    // Corpo da lanterna
    drawRect(ctx, 23, 19 + yB, 5, 3, '#0b0e14');
    drawRect(ctx, 24, 20 + yB, 3, 1, '#64748b');
    drawRect(ctx, 27, 20 + yB, 1, 2, '#fef08a');
  } else {
    const frontArmShift = stepA ? 1 : stepB ? -1 : 0;
    drawRect(ctx, 19, 18 + yB + frontArmShift, 4, 8, '#0b0e14');
    drawRect(ctx, 20, 19 + yB + frontArmShift, 2, 5, '#344258');
    drawRect(ctx, 20, 24 + yB + frontArmShift, 2, 2, '#e2b89b');
  }

  const finalCanvas = drawFlippedOrNormal(baseCanvas, flipX);
  detectiveCache.set(key, finalCanvas);
  return finalCanvas;
}

/**
 * Gera e armazena em cache o sprite hi-bit 16-bit (32x44 px) do policial da Polícia Civil.
 */
export function getOfficerSprite(variant: OfficerVariant): HTMLCanvasElement {
  const cached = officerCache.get(variant);
  if (cached) return cached;

  const { canvas, ctx } = createSpriteCanvas(32, 44);

  // Sombra base
  drawRect(ctx, 10, 41, 12, 2, 'rgba(5, 8, 16, 0.35)');

  // Pernas e coturnos
  drawRect(ctx, 11, 28, 4, 11, '#0b0e14');
  drawRect(ctx, 12, 28, 2, 9, '#172554');
  drawRect(ctx, 11, 38, 4, 3, '#090d14');

  drawRect(ctx, 17, 28, 4, 11, '#0b0e14');
  drawRect(ctx, 18, 28, 2, 9, '#1e3a8a');
  drawRect(ctx, 17, 38, 4, 3, '#090d14');

  // Tronco / Farda Polícia Civil
  drawRect(ctx, 9, 16, 14, 13, '#0b0e14');
  drawRect(ctx, 10, 17, 12, 11, '#172554');
  drawRect(ctx, 11, 17, 10, 8, '#1e3a8a'); // camisa policial
  // Colete tático / bolsos
  drawRect(ctx, 11, 19, 10, 6, '#1e293b');
  drawRect(ctx, 12, 20, 3, 3, '#334155');
  drawRect(ctx, 17, 20, 3, 3, '#334155');
  // Distintivo dourado + cinto tático
  drawRect(ctx, 18, 18, 2, 2, '#eab308');
  drawRect(ctx, 10, 26, 12, 2, '#090d14');
  drawRect(ctx, 15, 26, 2, 2, '#eab308');

  // Cabeça e quepe policial
  drawRect(ctx, 10, 5, 12, 12, '#0b0e14');
  // Quepe
  drawRect(ctx, 10, 5, 12, 4, '#172554');
  drawRect(ctx, 11, 5, 10, 2, '#1e3a8a');
  drawRect(ctx, 15, 6, 2, 2, '#eab308'); // brasão do quepe
  drawRect(ctx, 10, 9, 13, 2, '#090d14'); // pala do quepe

  // Rosto
  drawRect(ctx, 11, 10, 10, 6, '#deb395');
  drawRect(ctx, 11, 10, 10, 1, '#b98365');
  drawRect(ctx, 13, 12, 1, 2, '#0f172a');
  drawRect(ctx, 18, 12, 1, 2, '#0f172a');

  if (variant === 'clipboard') {
    // Braço esquerdo segurando prancheta de madeira com papel
    drawRect(ctx, 7, 18, 3, 7, '#0b0e14');
    drawRect(ctx, 8, 19, 2, 5, '#1e3a8a');
    drawRect(ctx, 6, 22, 6, 7, '#0b0e14');
    drawRect(ctx, 7, 23, 4, 5, '#92400e'); // prancheta
    drawRect(ctx, 8, 24, 3, 3, '#f8fafc'); // folha branca
    // Braço direito anotando
    drawRect(ctx, 21, 18, 3, 7, '#0b0e14');
    drawRect(ctx, 21, 19, 2, 5, '#1e3a8a');
    drawRect(ctx, 19, 23, 2, 2, '#deb395');
  } else {
    // Postura de guarda com braços ao lado do colete
    drawRect(ctx, 7, 18, 3, 8, '#0b0e14');
    drawRect(ctx, 8, 19, 2, 5, '#1e3a8a');
    drawRect(ctx, 8, 24, 2, 2, '#deb395');

    drawRect(ctx, 22, 18, 3, 8, '#0b0e14');
    drawRect(ctx, 22, 19, 2, 5, '#1e3a8a');
    drawRect(ctx, 22, 24, 2, 2, '#deb395');
  }

  officerCache.set(variant, canvas);
  return canvas;
}
