import type { AABB } from './types';

/**
 * Resolve colisão AABB em um único eixo, com deslizamento suave pelas paredes.
 * Chamada uma vez por eixo (x e depois z) a cada passo de movimento.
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
