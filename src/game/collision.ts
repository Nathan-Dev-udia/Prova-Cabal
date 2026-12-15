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

export interface OBB2D {
  x: number;
  z: number;
  halfL: number;
  halfW: number;
  heading: number;
}

export interface OBBCollisionResult {
  x: number;
  z: number;
  hit: boolean;
  pushX: number;
  pushZ: number;
}

/**
 * Resolve colisão 2D entre uma caixa orientada (OBB, ex.: carro) e obstáculos AABB
 * usando Separating Axis Theorem (SAT) nos 4 eixos possíveis.
 */
export function resolveOBBvsAABBs(
  obb: OBB2D,
  obstacles: AABB[],
  worldBounds: AABB
): OBBCollisionResult {
  let x = obb.x;
  let z = obb.z;
  const ux = Math.cos(obb.heading);
  const uz = -Math.sin(obb.heading);
  const vx = Math.sin(obb.heading);
  const vz = Math.cos(obb.heading);
  const { halfL, halfW } = obb;

  const axes: [number, number][] = [
    [1, 0],
    [0, 1],
    [ux, uz],
    [vx, vz],
  ];

  let hit = false;
  let totalPushX = 0;
  let totalPushZ = 0;

  for (let pass = 0; pass < 3; pass++) {
    let movedThisPass = false;

    for (const box of obstacles) {
      const bcx = (box.minX + box.maxX) * 0.5;
      const bcz = (box.minZ + box.maxZ) * 0.5;
      const bhx = (box.maxX - box.minX) * 0.5;
      const bhz = (box.maxZ - box.minZ) * 0.5;

      const dx = x - bcx;
      const dz = z - bcz;

      let minOverlap = Infinity;
      let bestAx = 0;
      let bestAz = 0;
      let separated = false;

      for (const [ax, az] of axes) {
        const obbProj =
          Math.abs(ux * ax + uz * az) * halfL +
          Math.abs(vx * ax + vz * az) * halfW;
        const aabbProj = Math.abs(ax) * bhx + Math.abs(az) * bhz;
        const centerDist = Math.abs(dx * ax + dz * az);
        const overlap = obbProj + aabbProj - centerDist;

        if (overlap <= 0) {
          separated = true;
          break;
        }
        if (overlap < minOverlap) {
          minOverlap = overlap;
          const sign = dx * ax + dz * az >= 0 ? 1 : -1;
          bestAx = ax * sign;
          bestAz = az * sign;
        }
      }

      if (!separated) {
        const px = bestAx * minOverlap;
        const pz = bestAz * minOverlap;
        x += px;
        z += pz;
        totalPushX += px;
        totalPushZ += pz;
        hit = true;
        movedThisPass = true;
      }
    }

    if (!movedThisPass) break;
  }

  const worldHx = Math.abs(ux) * halfL + Math.abs(vx) * halfW;
  const worldHz = Math.abs(uz) * halfL + Math.abs(vz) * halfW;
  const clampedX = Math.max(worldBounds.minX + worldHx, Math.min(worldBounds.maxX - worldHx, x));
  const clampedZ = Math.max(worldBounds.minZ + worldHz, Math.min(worldBounds.maxZ - worldHz, z));

  if (clampedX !== x || clampedZ !== z) {
    totalPushX += clampedX - x;
    totalPushZ += clampedZ - z;
    x = clampedX;
    z = clampedZ;
    hit = true;
  }

  return { x, z, hit, pushX: totalPushX, pushZ: totalPushZ };
}
