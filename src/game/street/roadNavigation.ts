import { HORIZONTAL_ROADS, VERTICAL_ROADS } from '../scenes/sceneData';

export interface Point2D {
  x: number;
  z: number;
}

/** Projeta uma coordenada do mundo para o eixo da via mais próxima. */
export function projectToRoad(
  x: number,
  z: number
): { x: number; z: number; roadType: 'h' | 'v'; roadCoord: number } {
  const clampedX = Math.max(VERTICAL_ROADS[0], Math.min(VERTICAL_ROADS[VERTICAL_ROADS.length - 1], x));
  const clampedZ = Math.max(HORIZONTAL_ROADS[0], Math.min(HORIZONTAL_ROADS[HORIZONTAL_ROADS.length - 1], z));

  let bestH: number = HORIZONTAL_ROADS[0];
  let bestHDist = Infinity;
  for (const rz of HORIZONTAL_ROADS) {
    const d = Math.abs(z - rz);
    if (d < bestHDist) {
      bestHDist = d;
      bestH = rz;
    }
  }

  let bestV: number = VERTICAL_ROADS[0];
  let bestVDist = Infinity;
  for (const rx of VERTICAL_ROADS) {
    const d = Math.abs(x - rx);
    if (d < bestVDist) {
      bestVDist = d;
      bestV = rx;
    }
  }

  if (bestHDist <= bestVDist) {
    return { x: clampedX, z: bestH, roadType: 'h', roadCoord: bestH };
  }
  return { x: bestV, z: clampedZ, roadType: 'v', roadCoord: bestV };
}

interface GraphNode {
  x: number;
  z: number;
  edges: { to: number; dist: number }[];
}

/**
 * Calcula a rota mais curta seguindo a malha viária entre dois pontos do bairro.
 * Retorna uma polilinha `[origem, ..., destino]`.
 */
export function computeRoadRoute(
  startX: number,
  startZ: number,
  endX: number,
  endZ: number
): Point2D[] {
  const startProj = projectToRoad(startX, startZ);
  const endProj = projectToRoad(endX, endZ);

  const nodes: GraphNode[] = [];
  const rows = HORIZONTAL_ROADS.length;
  const cols = VERTICAL_ROADS.length;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      nodes.push({ x: VERTICAL_ROADS[c], z: HORIZONTAL_ROADS[r], edges: [] });
    }
  }

  const connect = (a: number, b: number) => {
    const dist = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z);
    nodes[a].edges.push({ to: b, dist });
    nodes[b].edges.push({ to: a, dist });
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      if (c + 1 < cols) connect(idx, idx + 1);
      if (r + 1 < rows) connect(idx, idx + cols);
    }
  }

  const attachProjected = (proj: ReturnType<typeof projectToRoad>): number => {
    const idx = nodes.length;
    nodes.push({ x: proj.x, z: proj.z, edges: [] });

    if (proj.roadType === 'h') {
      const r = HORIZONTAL_ROADS.indexOf(proj.roadCoord as (typeof HORIZONTAL_ROADS)[number]);
      let leftCol = 0;
      let rightCol = cols - 1;
      for (let c = 0; c < cols; c++) {
        if (VERTICAL_ROADS[c] <= proj.x) leftCol = c;
        if (VERTICAL_ROADS[c] >= proj.x) {
          rightCol = c;
          break;
        }
      }
      connect(idx, r * cols + leftCol);
      if (rightCol !== leftCol) connect(idx, r * cols + rightCol);
    } else {
      const c = VERTICAL_ROADS.indexOf(proj.roadCoord as (typeof VERTICAL_ROADS)[number]);
      let topRow = 0;
      let botRow = rows - 1;
      for (let r = 0; r < rows; r++) {
        if (HORIZONTAL_ROADS[r] <= proj.z) topRow = r;
        if (HORIZONTAL_ROADS[r] >= proj.z) {
          botRow = r;
          break;
        }
      }
      connect(idx, topRow * cols + c);
      if (botRow !== topRow) connect(idx, botRow * cols + c);
    }
    return idx;
  };

  const startIdx = attachProjected(startProj);
  const endIdx = attachProjected(endProj);

  if (startProj.roadType === endProj.roadType && startProj.roadCoord === endProj.roadCoord) {
    connect(startIdx, endIdx);
  }

  // Dijkstra simples (14 nós no máximo)
  const n = nodes.length;
  const dist = new Array<number>(n).fill(Infinity);
  const prev = new Array<number>(n).fill(-1);
  const visited = new Array<boolean>(n).fill(false);
  dist[startIdx] = 0;

  for (let step = 0; step < n; step++) {
    let u = -1;
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      if (!visited[i] && dist[i] < best) {
        best = dist[i];
        u = i;
      }
    }
    if (u === -1 || u === endIdx) break;
    visited[u] = true;

    for (const edge of nodes[u].edges) {
      const alt = dist[u] + edge.dist;
      if (alt < dist[edge.to]) {
        dist[edge.to] = alt;
        prev[edge.to] = u;
      }
    }
  }

  const roadPath: Point2D[] = [];
  let cur = endIdx;
  while (cur !== -1) {
    roadPath.push({ x: nodes[cur].x, z: nodes[cur].z });
    cur = prev[cur];
  }
  roadPath.reverse();

  const result: Point2D[] = [{ x: startX, z: startZ }];
  for (const pt of roadPath) {
    const last = result[result.length - 1];
    if (Math.hypot(pt.x - last.x, pt.z - last.z) > 0.25) result.push(pt);
  }
  const tail = result[result.length - 1];
  if (Math.hypot(endX - tail.x, endZ - tail.z) > 0.25) {
    result.push({ x: endX, z: endZ });
  }
  return result;
}

/** Comprimento total da rota em metros. */
export function routeDistance(points: Point2D[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
  }
  return total;
}
