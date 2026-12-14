import type { AABB } from '../types';

export const TILE_W = 64;
export const TILE_H = 32;
export const ELEV_UNIT = 26;

export interface IsoPoint {
  x: number;
  y: number;
}

/**
 * Converte coordenadas do mundo (wx, wz, elevação wy) para pixels isométricos 2:1.
 */
export function worldToIso(wx: number, wz: number, wy = 0): IsoPoint {
  return {
    x: (wx - wz) * (TILE_W / 2),
    y: (wx + wz) * (TILE_H / 2) - wy * ELEV_UNIT,
  };
}

/**
 * Mapeia entrada na tela (WASD/Setas) para direção normalizada no plano mundial isométrico.
 */
export function screenInputToWorldDir(
  inputX: number,
  inputY: number
): { dx: number; dz: number } {
  if (inputX === 0 && inputY === 0) return { dx: 0, dz: 0 };
  const rawDx = inputX + inputY;
  const rawDz = inputY - inputX;
  const len = Math.hypot(rawDx, rawDz);
  if (len === 0) return { dx: 0, dz: 0 };
  return { dx: rawDx / len, dz: rawDz / len };
}

/**
 * Resolve colisão AABB em um único eixo com deslizamento suave pelas paredes.
 */
export function resolveAxisAABB(
  candidate: number,
  otherAxisPos: number,
  delta: number,
  axis: 'x' | 'z',
  halfExtent: number,
  obstacles: AABB[],
  worldBounds: AABB
): number {
  let pos = candidate;
  const minLimit = (axis === 'x' ? worldBounds.minX : worldBounds.minZ) + halfExtent;
  const maxLimit = (axis === 'x' ? worldBounds.maxX : worldBounds.maxZ) - halfExtent;
  pos = Math.max(minLimit, Math.min(maxLimit, pos));

  if (delta === 0) return pos;

  const otherMin = otherAxisPos - halfExtent;
  const otherMax = otherAxisPos + halfExtent;

  for (const box of obstacles) {
    const obsOtherMin = axis === 'x' ? box.minZ : box.minX;
    const obsOtherMax = axis === 'x' ? box.maxZ : box.maxX;
    if (otherMax <= obsOtherMin || otherMin >= obsOtherMax) continue;

    const obsMin = axis === 'x' ? box.minX : box.minZ;
    const obsMax = axis === 'x' ? box.maxX : box.maxZ;
    const selfMin = pos - halfExtent;
    const selfMax = pos + halfExtent;

    if (selfMax > obsMin && selfMin < obsMax) {
      pos = delta > 0 ? obsMin - halfExtent : obsMax + halfExtent;
    }
  }

  return pos;
}

/**
 * Desenha um losango isométrico centrado em (x, y) com largura w e altura h.
 */
export function drawIsoDiamond(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  stroke?: string
): void {
  const hw = w / 2;
  const hh = h / 2;
  ctx.beginPath();
  ctx.moveTo(x, y - hh);
  ctx.lineTo(x + hw, y);
  ctx.lineTo(x, y + hh);
  ctx.lineTo(x - hw, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

/**
 * Desenha um retângulo no plano mundial projetado em isometria 2:1 na elevação wy.
 */
export function drawIsoRectGround(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wz: number,
  width: number,
  depth: number,
  fill: string,
  originX: number,
  originY: number,
  wy = 0,
  stroke?: string
): void {
  const hw = width / 2;
  const hd = depth / 2;
  const n = worldToIso(wx - hw, wz - hd, wy);
  const e = worldToIso(wx + hw, wz - hd, wy);
  const s = worldToIso(wx + hw, wz + hd, wy);
  const w = worldToIso(wx - hw, wz + hd, wy);

  ctx.beginPath();
  ctx.moveTo(originX + n.x, originY + n.y);
  ctx.lineTo(originX + e.x, originY + e.y);
  ctx.lineTo(originX + s.x, originY + s.y);
  ctx.lineTo(originX + w.x, originY + w.y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

export interface IsoBoxColors {
  top: string;
  left: string;
  right: string;
  stroke?: string;
}

/**
 * Desenha um prisma isométrico 2:1 sombreado com contorno em pixel nítido.
 */
export function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wz: number,
  width: number,
  depth: number,
  height: number,
  colors: IsoBoxColors,
  originX: number,
  originY: number,
  baseY = 0
): void {
  const hw = width / 2;
  const hd = depth / 2;
  const topY = baseY + height;

  const nTop = worldToIso(wx - hw, wz - hd, topY);
  const eTop = worldToIso(wx + hw, wz - hd, topY);
  const sTop = worldToIso(wx + hw, wz + hd, topY);
  const wTop = worldToIso(wx - hw, wz + hd, topY);

  const eBot = worldToIso(wx + hw, wz - hd, baseY);
  const sBot = worldToIso(wx + hw, wz + hd, baseY);
  const wBot = worldToIso(wx - hw, wz + hd, baseY);

  // Face esquerda (sudoeste: W -> S)
  ctx.beginPath();
  ctx.moveTo(originX + wTop.x, originY + wTop.y);
  ctx.lineTo(originX + sTop.x, originY + sTop.y);
  ctx.lineTo(originX + sBot.x, originY + sBot.y);
  ctx.lineTo(originX + wBot.x, originY + wBot.y);
  ctx.closePath();
  ctx.fillStyle = colors.left;
  ctx.fill();

  // Face direita (sudeste: S -> E)
  ctx.beginPath();
  ctx.moveTo(originX + sTop.x, originY + sTop.y);
  ctx.lineTo(originX + eTop.x, originY + eTop.y);
  ctx.lineTo(originX + eBot.x, originY + eBot.y);
  ctx.lineTo(originX + sBot.x, originY + sBot.y);
  ctx.closePath();
  ctx.fillStyle = colors.right;
  ctx.fill();

  // Face superior
  ctx.beginPath();
  ctx.moveTo(originX + nTop.x, originY + nTop.y);
  ctx.lineTo(originX + eTop.x, originY + eTop.y);
  ctx.lineTo(originX + sTop.x, originY + sTop.y);
  ctx.lineTo(originX + wTop.x, originY + wTop.y);
  ctx.closePath();
  ctx.fillStyle = colors.top;
  ctx.fill();

  if (colors.stroke) {
    ctx.strokeStyle = colors.stroke;
    ctx.lineWidth = 1;
    // Contorno externo + arestas visíveis internas
    ctx.beginPath();
    ctx.moveTo(originX + nTop.x, originY + nTop.y);
    ctx.lineTo(originX + eTop.x, originY + eTop.y);
    ctx.lineTo(originX + eBot.x, originY + eBot.y);
    ctx.lineTo(originX + sBot.x, originY + sBot.y);
    ctx.lineTo(originX + wBot.x, originY + wBot.y);
    ctx.lineTo(originX + wTop.x, originY + wTop.y);
    ctx.closePath();
    ctx.moveTo(originX + wTop.x, originY + wTop.y);
    ctx.lineTo(originX + sTop.x, originY + sTop.y);
    ctx.lineTo(originX + eTop.x, originY + eTop.y);
    ctx.moveTo(originX + sTop.x, originY + sTop.y);
    ctx.lineTo(originX + sBot.x, originY + sBot.y);
    ctx.stroke();
  }
}
