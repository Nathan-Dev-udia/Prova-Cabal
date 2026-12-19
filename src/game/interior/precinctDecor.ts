import * as THREE from 'three';
import { makePixelTexture } from '../render/pixelTextures';
import { buildOfficer } from '../street/characters';
import type { AABB } from '../types';

export const PRECINCT_FLOOR_Y = 2.7;
export const PRECINCT_WALL_H = 5.4;

function lambert(color: THREE.ColorRepresentation, extra: THREE.MeshLambertMaterialParameters = {}) {
  return new THREE.MeshLambertMaterial({ color, ...extra });
}

function box(
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  castShadow = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

function cylinder(
  rTop: number,
  rBot: number,
  h: number,
  segments: number,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segments), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function boxAt(
  x: number,
  z: number,
  halfX: number,
  halfZ: number,
  minY = 0,
  maxY = 2.5
): AABB {
  return {
    minX: x - halfX,
    maxX: x + halfX,
    minZ: z - halfZ,
    maxZ: z + halfZ,
    minY,
    maxY,
  };
}

/** Calcula a altura do piso onde o detetive está na delegacia de 2 andares (escada + mezanino). */
export function getPrecinctFloorY(x: number, z: number, currentY: number): number {
  if (x >= 0.1 && x <= 2.5 && z >= -5.9 && z <= -2.1) {
    const t = Math.max(0, Math.min(1, (-2.2 - z) / 3.6));
    return t * PRECINCT_FLOOR_Y;
  }
  if (currentY >= 1.4) return PRECINCT_FLOOR_Y;
  return 0;
}

/**
 * Obstáculos de colisão da 2ª Delegacia de Polícia (20×16 m, 2 andares).
 * Separados por `minY`/`maxY` para que móveis do térreo não bloqueiem o mezanino e vice-versa.
 */
export const PRECINCT_DECOR_OBSTACLES: AABB[] = [
  // --- Térreo: Recepção ---
  boxAt(-0.4, 3.9, 1.9, 0.38, 0, 2.5), // Balcão principal
  boxAt(-5.5, 6.7, 1.2, 0.32, 0, 2.5), // Cadeiras de espera (SW)
  boxAt(3.1, 6.8, 0.28, 0.28, 0, 2.5), // Bebedouro

  // --- Térreo: Bullpen (6 mesas de investigação + arquivos) ---
  boxAt(-2.9, 1.5, 0.68, 0.38, 0, 2.5),
  boxAt(-0.4, 1.5, 0.68, 0.38, 0, 2.5),
  boxAt(-2.9, -1.0, 0.68, 0.38, 0, 2.5),
  boxAt(-0.4, -1.0, 0.68, 0.38, 0, 2.5),
  boxAt(-8.0, 2.2, 0.38, 0.68, 0, 2.5),
  boxAt(-8.0, 0.0, 0.38, 0.68, 0, 2.5),
  boxAt(-2.5, -7.55, 1.3, 0.34, 0, 2.5), // Arquivos ao norte sob o mezanino

  // --- Térreo: Banheiro (NW, porta aberta x: -7.2..-5.8 em z = -3.6) ---
  boxAt(-4.2, -5.8, 0.1, 2.2, 0, 2.5),
  boxAt(-8.6, -3.6, 1.4, 0.1, 0, 2.5),
  boxAt(-5.0, -3.6, 0.8, 0.1, 0, 2.5),
  boxAt(-8.9, -7.1, 0.4, 0.5, 0, 2.5), // Vaso 1
  boxAt(-7.2, -7.1, 0.4, 0.5, 0, 2.5), // Vaso 2
  boxAt(-4.65, -5.5, 0.34, 0.95, 0, 2.5), // Bancada das pias

  // --- Térreo: Copa (SW) ---
  boxAt(-9.55, 5.8, 0.35, 1.35, 0, 2.5), // Balcão café/micro-ondas
  boxAt(-9.55, 4.05, 0.38, 0.38, 0, 2.5), // Frigobar
  boxAt(-6.8, 5.2, 0.55, 0.55, 0, 2.5), // Mesa redonda de café

  // --- Térreo: Sala de Evidências (Leste, porta aberta z: 0.8..2.8 em x = 3.6) ---
  boxAt(3.6, -3.6, 0.1, 4.4, 0, 2.5),
  boxAt(3.6, 3.5, 0.1, 0.7, 0, 2.5),
  boxAt(6.8, 4.2, 3.2, 0.1, 0, 2.5),
  boxAt(7.0, -7.45, 2.1, 0.35, 0, 2.5), // Estantes de evidências ao norte

  // --- Escada central (guarda-corpos laterais em altura total) ---
  boxAt(0.1, -4.0, 0.08, 1.82, 0, 5.4),
  boxAt(2.5, -4.0, 0.08, 1.82, 0, 5.4),

  // --- Andar Superior (mezanino y = 2.7): Guarda-corpos das bordas abertas ---
  boxAt(-2.05, -5.85, 2.15, 0.08, 2.6, 5.4), // Galeria norte (esq da escada)
  boxAt(2.85, -5.85, 0.35, 0.08, 2.6, 5.4), // Galeria norte (dir da escada)
  boxAt(-4.25, -0.8, 0.08, 5.0, 2.6, 5.4), // Borda leste da ala oeste
  boxAt(-7.1, 4.15, 2.9, 0.08, 2.6, 5.4), // Borda sul da ala oeste
  boxAt(3.25, -4.0, 0.08, 1.8, 2.6, 5.4), // Borda oeste da sala do detetive
  boxAt(6.6, -2.25, 3.4, 0.08, 2.6, 5.4), // Borda sul da sala do detetive

  // --- Andar Superior: Sala do Delegado (NW) ---
  boxAt(-7.9, -0.9, 2.1, 0.1, 2.6, 5.4), // Divisória com sala de interrogatório
  boxAt(-8.0, -3.5, 0.8, 0.44, 2.6, 5.4), // Mesa executiva
  boxAt(-9.35, -2.1, 0.42, 0.9, 2.6, 5.4), // Sofá de couro
  boxAt(-8.2, -5.45, 1.2, 0.28, 2.6, 5.4), // Estante de livros

  // --- Andar Superior: Sala de Interrogatório (SW) ---
  boxAt(-7.9, 1.65, 0.65, 0.48, 2.6, 5.4), // Mesa metálica

  // --- Andar Superior: Sala do Investigador (Leste) ---
  boxAt(9.45, -7.1, 0.34, 0.68, 2.6, 5.4), // Arquivos de aço
];

function buildMonitorAndDeskDetails(
  group: THREE.Group,
  x: number,
  y: number,
  z: number,
  facingAngle: number
): void {
  const cluster = new THREE.Group();
  cluster.position.set(x, y, z);
  cluster.rotation.y = facingAngle;

  // Monitor LCD/CRT 2010
  cluster.add(box(0.46, 0.34, 0.12, lambert('#2a2e35'), 0, 0.26, -0.14));
  cluster.add(box(0.1, 0.12, 0.1, lambert('#1e2228'), 0, 0.06, -0.15));
  cluster.add(box(0.24, 0.025, 0.18, lambert('#1e2228'), 0, 0.012, -0.14));
  const screenMat = new THREE.MeshBasicMaterial({ color: '#1e3a5f' });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.27), screenMat);
  screen.position.set(0, 0.26, -0.075);
  cluster.add(screen);

  // Teclado e mouse
  cluster.add(box(0.34, 0.02, 0.12, lambert('#d1d5db'), 0, 0.01, 0.1));
  cluster.add(box(0.05, 0.022, 0.08, lambert('#1f2937'), 0.24, 0.011, 0.12));

  // Pilha de pastas manila
  cluster.add(box(0.22, 0.04, 0.28, lambert('#d6be86'), -0.42, 0.02, 0.0));
  cluster.add(box(0.21, 0.035, 0.27, lambert('#e6d4a8'), -0.4, 0.055, 0.02));

  // Caneca de café e luminária
  cluster.add(cylinder(0.036, 0.034, 0.08, 7, lambert('#e2e8f0'), 0.42, 0.04, 0.08));
  cluster.add(cylinder(0.028, 0.028, 0.01, 7, lambert('#3b2314'), 0.42, 0.081, 0.08));
  cluster.add(box(0.08, 0.28, 0.06, lambert('#374151'), 0.48, 0.14, -0.14));
  cluster.add(box(0.14, 0.05, 0.08, lambert('#eab308'), 0.44, 0.28, -0.1));

  group.add(cluster);
}

function buildBullpenDesk(
  group: THREE.Group,
  x: number,
  z: number,
  facingAngle: number
): void {
  const desk = new THREE.Group();
  desk.position.set(x, 0, z);
  desk.rotation.y = facingAngle;

  const woodMat = lambert('#6b5239');
  const metalMat = lambert('#374151');
  const chairMat = lambert('#1e293b');

  // Tampo e gaveteiro
  desk.add(box(1.36, 0.06, 0.72, woodMat, 0, 0.74, 0));
  desk.add(box(0.4, 0.68, 0.64, metalMat, 0.42, 0.34, 0));
  desk.add(box(0.06, 0.68, 0.64, metalMat, -0.62, 0.34, 0));
  // Puxadores
  for (const dy of [0.56, 0.38, 0.2]) {
    desk.add(box(0.14, 0.025, 0.03, lambert('#9ca3af'), 0.42, dy, 0.33, false));
  }

  // Lixeira ao lado
  desk.add(cylinder(0.13, 0.1, 0.28, 7, lambert('#475569'), -0.5, 0.14, 0.05));

  // Cadeira giratória
  const chairZ = 0.52;
  desk.add(box(0.46, 0.07, 0.44, chairMat, -0.05, 0.46, chairZ));
  desk.add(box(0.44, 0.42, 0.07, chairMat, -0.05, 0.7, chairZ + 0.19));
  desk.add(cylinder(0.03, 0.03, 0.42, 6, metalMat, -0.05, 0.23, chairZ));
  desk.add(box(0.42, 0.03, 0.42, metalMat, -0.05, 0.04, chairZ, false));

  // Detalhes em cima da mesa
  buildMonitorAndDeskDetails(desk, 0, 0.77, 0, 0);
  group.add(desk);
}

function buildCorkboard(
  group: THREE.Group,
  x: number,
  y: number,
  z: number,
  rotY: number,
  w = 1.8,
  h = 1.1
): void {
  const board = new THREE.Group();
  board.position.set(x, y, z);
  board.rotation.y = rotY;
  board.add(box(w + 0.1, h + 0.1, 0.04, lambert('#4a3520'), 0, 0, 0, false));
  board.add(box(w, h, 0.05, lambert('#9c7a4c'), 0, 0, 0.015, false));
  // Papéis e post-its fixados
  const notes = [
    [-w * 0.3, h * 0.18, 0.28, 0.32, '#f5eed8'],
    [-w * 0.05, h * 0.2, 0.24, 0.22, '#fef08a'],
    [w * 0.26, h * 0.16, 0.3, 0.26, '#e2e8f0'],
    [-w * 0.22, -h * 0.18, 0.24, 0.22, '#bae6fd'],
    [w * 0.08, -h * 0.15, 0.28, 0.28, '#fecaca'],
  ] as const;
  for (const [nx, ny, nw, nh, col] of notes) {
    board.add(box(nw, nh, 0.015, lambert(col), nx, ny, 0.048, false));
  }
  group.add(board);
}

function buildFilingCabinet(
  group: THREE.Group,
  x: number,
  y: number,
  z: number,
  rotY = 0
): void {
  const cab = new THREE.Group();
  cab.position.set(x, y, z);
  cab.rotation.y = rotY;
  cab.add(box(0.58, 1.38, 0.62, lambert('#4b5563'), 0, 0.69, 0));
  for (const dy of [1.14, 0.84, 0.54, 0.24]) {
    cab.add(box(0.5, 0.24, 0.03, lambert('#64748b'), 0, dy, 0.32, false));
    cab.add(box(0.14, 0.03, 0.04, lambert('#cbd5e1'), 0, dy + 0.02, 0.34, false));
  }
  group.add(cab);
}

function buildEvidenceTable(
  group: THREE.Group,
  x: number,
  z: number,
  w: number,
  d: number
): void {
  const topMat = lambert('#64748b');
  const legMat = lambert('#334155');
  group.add(box(w, 0.06, d, topMat, x, 0.72, z));
  for (const lx of [-w / 2 + 0.15, w / 2 - 0.15]) {
    for (const lz of [-d / 2 + 0.12, d / 2 - 0.12]) {
      group.add(box(0.08, 0.72, 0.08, legMat, x + lx, 0.36, z + lz));
    }
  }
}

function buildRailing(
  group: THREE.Group,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  baseY: number
): void {
  const railMat = lambert('#1f2937');
  const glassMat = new THREE.MeshLambertMaterial({
    color: '#93c5fd',
    transparent: true,
    opacity: 0.28,
  });
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const cx = (x1 + x2) * 0.5;
  const cz = (z1 + z2) * 0.5;
  const angle = Math.atan2(dx, dz);

  const g = new THREE.Group();
  g.position.set(cx, baseY, cz);
  g.rotation.y = angle;
  g.add(box(0.06, 0.06, len, railMat, 0, 1.0, 0, false));
  g.add(box(0.05, 0.05, len, railMat, 0, 0.06, 0, false));
  g.add(box(0.03, 0.88, len, glassMat, 0, 0.53, 0, false));
  const posts = Math.max(2, Math.round(len / 1.8) + 1);
  for (let i = 0; i < posts; i++) {
    const pz = -len / 2 + (len * i) / (posts - 1);
    g.add(box(0.07, 1.02, 0.07, railMat, 0, 0.51, pz, false));
  }
  group.add(g);
}

/** Constrói toda a arquitetura e decoração viva da 2ª Delegacia de Polícia (2 andares). */
export function buildPrecinctDecor(): THREE.Group {
  const group = new THREE.Group();
  const wallMat = lambert('#7d8796', {
    map: makePixelTexture('#7d8796', 'plaster', 4, 2, 71),
  });
  const slabMat = lambert('#525c6a', {
    map: makePixelTexture('#525c6a', 'tiles', 8, 8, 72),
  });
  const glassWallMat = new THREE.MeshLambertMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.25,
  });
  const frameMat = lambert('#1e293b');
  const darkWood = lambert('#4a3322');

  // --- Pisos especiais do térreo ---
  const bathTile = lambert('#a8bdd1', { map: makePixelTexture('#a8bdd1', 'tiles', 6, 4, 81) });
  const bathFloor = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 4.4), bathTile);
  bathFloor.rotation.x = -Math.PI / 2;
  bathFloor.position.set(-7.1, 0.004, -5.8);
  bathFloor.receiveShadow = true;
  group.add(bathFloor);

  const copaTile = lambert('#c7bfb0', { map: makePixelTexture('#c7bfb0', 'tiles', 5, 4, 82) });
  const copaFloor = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 4.4), copaTile);
  copaFloor.rotation.x = -Math.PI / 2;
  copaFloor.position.set(-7.1, 0.004, 5.8);
  copaFloor.receiveShadow = true;
  group.add(copaFloor);

  const evidTile = lambert('#566273', { map: makePixelTexture('#566273', 'tiles', 6, 10, 83) });
  const evidFloor = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 12.2), evidTile);
  evidFloor.rotation.x = -Math.PI / 2;
  evidFloor.position.set(6.8, 0.004, -1.9);
  evidFloor.receiveShadow = true;
  group.add(evidFloor);

  // --- Térreo: Recepção ---
  group.add(box(3.8, 1.04, 0.72, lambert('#334155'), -0.4, 0.52, 3.9));
  group.add(box(3.96, 0.06, 0.84, lambert('#94a3b8'), -0.4, 1.07, 3.9));
  buildMonitorAndDeskDetails(group, -0.9, 1.1, 3.85, Math.PI);
  // Divisória de acrílico sobre balcão
  group.add(box(2.2, 0.55, 0.04, glassWallMat, 0.35, 1.38, 4.2, false));
  // Policial de plantão atrás do balcão
  const dutyOfficer = buildOfficer();
  dutyOfficer.root.position.set(-0.4, 0, 2.95);
  dutyOfficer.root.rotation.y = 0;
  group.add(dutyOfficer.root);
  // Cadeiras de espera SW
  for (let i = 0; i < 4; i++) {
    const cx = -6.4 + i * 0.62;
    group.add(box(0.5, 0.08, 0.45, lambert('#1e3a8a'), cx, 0.44, 6.7));
    group.add(box(0.5, 0.45, 0.08, lambert('#1e3a8a'), cx, 0.7, 6.9));
    group.add(box(0.06, 0.44, 0.06, frameMat, cx, 0.22, 6.7, false));
  }
  // Bebedouro
  group.add(box(0.42, 0.92, 0.42, lambert('#e2e8f0'), 3.1, 0.46, 6.8));
  group.add(cylinder(0.16, 0.16, 0.42, 9, lambert('#38bdf8', { transparent: true, opacity: 0.78 }), 3.1, 1.13, 6.8));
  // Mural e relógio perto da entrada (preso na parede sul da Sala de Evidências)
  buildCorkboard(group, 6.2, 1.55, 4.32, 0, 1.8, 1.0);
  group.add(cylinder(0.24, 0.24, 0.05, 12, lambert('#f8fafc'), 0, 2.35, 7.95));

  // --- Térreo: Bullpen (6 mesas detalhadas + 2 policiais + arquivos) ---
  buildBullpenDesk(group, -2.9, 1.5, 0);
  buildBullpenDesk(group, -0.4, 1.5, 0);
  buildBullpenDesk(group, -2.9, -1.0, Math.PI);
  buildBullpenDesk(group, -0.4, -1.0, Math.PI);
  buildBullpenDesk(group, -8.0, 2.2, Math.PI / 2);
  buildBullpenDesk(group, -8.0, 0.0, Math.PI / 2);

  const worker1 = buildOfficer();
  worker1.root.position.set(-2.9, 0, 0.65);
  worker1.root.rotation.y = Math.PI * 0.15;
  group.add(worker1.root);

  const worker2 = buildOfficer();
  worker2.root.position.set(-0.4, 0, -1.8);
  worker2.root.rotation.y = -Math.PI * 0.85;
  group.add(worker2.root);

  for (let i = 0; i < 4; i++) {
    buildFilingCabinet(group, -3.5 + i * 0.66, 0, -7.55, 0);
  }

  // --- Térreo: Banheiro (NW) ---
  group.add(box(0.18, 2.6, 4.4, wallMat, -4.2, 1.3, -5.8));
  group.add(box(2.8, 2.6, 0.18, wallMat, -8.6, 1.3, -3.6));
  group.add(box(1.6, 2.6, 0.18, wallMat, -5.0, 1.3, -3.6));
  group.add(box(1.4, 0.45, 0.18, wallMat, -6.5, 2.38, -3.6));
  // Divisória dos vasos e dois vasos sanitários
  group.add(box(0.08, 1.9, 1.6, lambert('#cbd5e1'), -8.05, 0.95, -7.1));
  for (const tx of [-8.9, -7.2]) {
    group.add(box(0.4, 0.72, 0.22, lambert('#f8fafc'), tx, 0.62, -7.65));
    group.add(cylinder(0.21, 0.16, 0.42, 8, lambert('#f8fafc'), tx, 0.21, -7.25));
  }
  // Bancada de pias e espelho
  group.add(box(0.62, 0.82, 1.85, lambert('#cbd5e1'), -4.65, 0.41, -5.5));
  for (const sz of [-5.95, -5.05]) {
    group.add(cylinder(0.18, 0.15, 0.08, 8, lambert('#94a3b8'), -4.65, 0.84, sz));
  }
  group.add(box(0.04, 0.9, 1.7, lambert('#e0f2fe'), -4.32, 1.5, -5.5, false));

  // --- Térreo: Copa (SW) ---
  group.add(box(0.68, 0.88, 2.65, lambert('#78716c'), -9.55, 0.44, 5.8));
  group.add(box(0.44, 0.3, 0.34, lambert('#e2e8f0'), -9.55, 1.03, 6.45)); // Micro-ondas
  group.add(cylinder(0.09, 0.11, 0.22, 8, lambert('#1e293b'), -9.55, 0.99, 5.5)); // Garrafa térmica
  group.add(cylinder(0.08, 0.09, 0.18, 8, lambert('#451a03'), -9.55, 0.97, 5.15)); // Cafeteira
  group.add(box(0.68, 1.58, 0.68, lambert('#dbeafe'), -9.55, 0.79, 4.05)); // Frigobar
  group.add(cylinder(0.55, 0.55, 0.06, 12, lambert('#8b6b4a'), -6.8, 0.74, 5.2));
  group.add(cylinder(0.08, 0.18, 0.72, 8, frameMat, -6.8, 0.36, 5.2));

  // --- Térreo: Sala de Evidências (Leste) ---
  group.add(box(0.18, 1.05, 8.8, wallMat, 3.6, 0.52, -3.6));
  group.add(box(0.12, 1.1, 8.4, glassWallMat, 3.6, 1.6, -3.6, false));
  group.add(box(0.18, 0.45, 8.8, wallMat, 3.6, 2.38, -3.6));
  group.add(box(0.18, 2.6, 1.4, wallMat, 3.6, 1.3, 3.5));
  group.add(box(0.18, 0.45, 2.0, wallMat, 3.6, 2.38, 1.8));
  group.add(box(6.4, 2.6, 0.18, wallMat, 6.8, 1.3, 4.2));
  // Placa "EVIDÊNCIAS"
  group.add(box(0.08, 0.32, 1.5, lambert('#1e3a8a'), 3.48, 2.36, 1.8, false));

  // Estantes metálicas ao norte da Sala de Evidências
  for (let i = 0; i < 3; i++) {
    const sx = 5.4 + i * 1.45;
    group.add(box(1.25, 2.05, 0.56, lambert('#334155'), sx, 1.02, -7.45));
    for (const sy of [0.55, 1.15, 1.75]) {
      group.add(box(0.45, 0.3, 0.42, lambert('#b89a67'), sx - 0.28, sy, -7.42, false));
      group.add(box(0.42, 0.26, 0.38, lambert('#9ca3af'), sx + 0.28, sy - 0.02, -7.42, false));
    }
  }
  // Duas mesas longas sob os objetos do Prólogo
  buildEvidenceTable(group, 6.8, 0.6, 4.8, 1.1);
  buildEvidenceTable(group, 6.8, -3.6, 4.8, 1.1);

  // --- Escada Central (14 degraus, z: -2.2 -> -5.8, y: 0 -> 2.7) ---
  const steps = 14;
  const stepMat = lambert('#64748b');
  for (let i = 0; i < steps; i++) {
    const t = (i + 1) / steps;
    const h = t * PRECINCT_FLOOR_Y;
    const sz = -2.2 - ((i + 0.5) * 3.6) / steps;
    group.add(box(2.26, h, 3.6 / steps + 0.02, stepMat, 1.3, h / 2, sz));
  }
  // Corrimãos da escada
  for (const rx of [0.15, 2.45]) {
    const rail = box(0.06, 0.06, 4.55, frameMat, rx, PRECINCT_FLOOR_Y * 0.5 + 0.9, -4.0, false);
    rail.rotation.x = Math.atan2(PRECINCT_FLOOR_Y, 3.6);
    group.add(rail);
    group.add(box(0.07, 1.0, 0.07, frameMat, rx, 0.5, -2.2, false));
    group.add(box(0.07, 1.0, 0.07, frameMat, rx, PRECINCT_FLOOR_Y + 0.5, -5.8, false));
  }

  // --- Andar Superior: Lajes do Mezanino (topo em y = PRECINCT_FLOOR_Y) ---
  const slabT = 0.22;
  const slabY = PRECINCT_FLOOR_Y - slabT / 2;
  // Galeria norte
  group.add(box(20, slabT, 2.2, slabMat, 0, slabY, -6.9, false));
  // Ala oeste (Delegado + Interrogatório + corredor)
  group.add(box(5.8, slabT, 10.0, slabMat, -7.1, slabY, -0.8, false));
  // Ala leste (Sala do Investigador)
  group.add(box(6.8, slabT, 3.6, slabMat, 6.6, slabY, -4.0, false));

  // Guarda-corpos do mezanino
  buildRailing(group, -4.2, -5.85, 0.1, -5.85, PRECINCT_FLOOR_Y);
  buildRailing(group, 2.5, -5.85, 3.2, -5.85, PRECINCT_FLOOR_Y);
  buildRailing(group, -4.25, -5.8, -4.25, 4.15, PRECINCT_FLOOR_Y);
  buildRailing(group, -10.0, 4.15, -4.25, 4.15, PRECINCT_FLOOR_Y);
  buildRailing(group, 3.25, -5.8, 3.25, -2.25, PRECINCT_FLOOR_Y);
  buildRailing(group, 3.25, -2.25, 10.0, -2.25, PRECINCT_FLOOR_Y);

  // --- Andar Superior: Sala do Delegado (NW) ---
  group.add(box(4.2, 2.5, 0.18, wallMat, -7.9, PRECINCT_FLOOR_Y + 1.25, -0.9));
  group.add(box(1.6, 0.78, 0.85, darkWood, -8.0, PRECINCT_FLOOR_Y + 0.39, -3.5));
  buildMonitorAndDeskDetails(group, -8.0, PRECINCT_FLOOR_Y + 0.78, -3.5, 0);
  group.add(box(0.8, 0.75, 1.8, lambert('#5c3322'), -9.35, PRECINCT_FLOOR_Y + 0.37, -2.1)); // Sofá de couro
  group.add(box(2.4, 2.0, 0.45, darkWood, -8.2, PRECINCT_FLOOR_Y + 1.0, -5.45)); // Estante
  // Tapete azul
  const bossRug = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 2.8),
    lambert('#1e3a5f', { map: makePixelTexture('#1e3a5f', 'rug', 2, 1.5, 91) })
  );
  bossRug.rotation.x = -Math.PI / 2;
  bossRug.position.set(-7.9, PRECINCT_FLOOR_Y + 0.01, -3.5);
  group.add(bossRug);

  // --- Andar Superior: Sala de Interrogatório (SW) ---
  group.add(box(1.3, 0.74, 0.92, lambert('#64748b'), -7.9, PRECINCT_FLOOR_Y + 0.37, 1.65));
  for (const [cx, cz] of [[-7.9, 0.95], [-8.25, 2.35], [-7.55, 2.35]]) {
    group.add(box(0.42, 0.44, 0.42, lambert('#334155'), cx, PRECINCT_FLOOR_Y + 0.22, cz));
    group.add(box(0.42, 0.4, 0.06, lambert('#334155'), cx, PRECINCT_FLOOR_Y + 0.62, cz + (cz < 1.65 ? -0.18 : 0.18)));
  }
  // Espelho falso na parede oeste
  group.add(box(0.06, 1.1, 2.2, lambert('#0f172a'), -9.94, PRECINCT_FLOOR_Y + 1.45, 1.65, false));

  // --- Andar Superior: Sala do Investigador (Leste) ---
  const detRug = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 3.4),
    lambert('#283b32', { map: makePixelTexture('#283b32', 'rug', 2, 1.5, 95) })
  );
  detRug.rotation.x = -Math.PI / 2;
  detRug.position.set(6.6, PRECINCT_FLOOR_Y + 0.01, -4.6);
  group.add(detRug);
  buildCorkboard(group, 9.88, PRECINCT_FLOOR_Y + 1.55, -4.6, -Math.PI / 2, 2.2, 1.2);
  buildFilingCabinet(group, 9.45, PRECINCT_FLOOR_Y, -7.4, -Math.PI / 2);
  buildFilingCabinet(group, 9.45, PRECINCT_FLOOR_Y, -6.7, -Math.PI / 2);

  return group;
}
