import type { CaseManager, InteriorCallbacks } from '../CaseManager';
import type { CaseLocation } from '../caseTypes';
import type { AABB, Interactable } from '../types';

/**
 * Dados de jogo de uma cena (colisão, interativos, spawn), separados do desenho.
 * Os modos de render (rua vista de cima, interior em primeira pessoa) consomem isto.
 */
export interface SceneData {
  isInterior: boolean;
  sceneName: string;
  worldBounds: AABB;
  obstacles: AABB[];
  interactables: Interactable[];
  spawnPoint: { x: number; z: number };
  location?: CaseLocation;
}

export interface BuildingSign {
  text: string;
  bg: string;
  fg: string;
  border: string;
}

/** Estilo de fachada: cada um tem seu construtor em street/facades.ts. */
export type BuildingStyle =
  | 'casa' // térrea residencial: telha colonial, muro com portão, caixa d'água
  | 'sobrado' // residencial de dois andares com sacada
  | 'comercio' // porta de enrolar, toldo, platibanda com letreiro
  | 'oficina' // porta de enrolar aberta, carro e pneus
  | 'bar' // toldo, mesas de plástico na calçada
  | 'hotel' // três andares, letreiro vertical em neon
  | 'delegacia' // institucional: faixa azul, porta dupla, bandeira
  | 'baldio'; // terreno baldio: muro baixo, mato, placa "VENDE-SE"

export interface BuildingSpec {
  x: number;
  z: number;
  width: number;
  depth: number;
  /** Altura da caixa do prédio (sem telhado). */
  height: number;
  wallColor: string;
  /** Cor do barrado/detalhes (rodapé de umidade, faixas). */
  trimColor: string;
  doorSide: 'south' | 'north';
  style: BuildingStyle;
  sign?: BuildingSign;
  /** Muro frontal com portão (residências): meia-largura da abertura do portão. */
  frontWallGateHalf?: number;
  /** Pichação na fachada. */
  graffiti?: boolean;
  /** Concertina (arame farpado em espiral) sobre o muro. */
  concertina?: boolean;
}

/**
 * Rua das Acácias: fileira norte (portas para o sul) e fileira sul (portas para o norte).
 * Os 7 primeiros índices são referenciados pelo JSON do caso (streetBuildingIndex);
 * os demais preenchem os lotes vazios e são só cenário.
 */
export const STREET_BUILDINGS: BuildingSpec[] = [
  {
    x: -24, z: -11.5, width: 10, depth: 7, height: 3.6, wallColor: '#7a6a55', trimColor: '#4a3f33',
    doorSide: 'south', style: 'comercio', graffiti: true,
    sign: { text: 'CAFÉ 24H', bg: '#1e1b2e', fg: '#fdba74', border: '#f97316' },
  },
  {
    x: -9, z: -11.5, width: 12, depth: 7, height: 3.0, wallColor: '#d2c09c', trimColor: '#8c7a5c',
    doorSide: 'south', style: 'casa', frontWallGateHalf: 1.8, concertina: true,
    sign: { text: 'CASA 14', bg: '#26180c', fg: '#fde68a', border: '#f59e0b' },
  },
  {
    x: 7, z: -11.5, width: 11, depth: 7, height: 4.2, wallColor: '#6f7780', trimColor: '#3c434b',
    doorSide: 'south', style: 'oficina', graffiti: true,
    sign: { text: 'OFICINA', bg: '#0f172a', fg: '#7dd3fc', border: '#0284c7' },
  },
  {
    x: 23, z: -11.5, width: 12, depth: 7, height: 8.4, wallColor: '#8f5f5a', trimColor: '#4c2f2c',
    doorSide: 'south', style: 'hotel',
    sign: { text: 'HOTEL', bg: '#28131d', fg: '#fda4af', border: '#e11d48' },
  },
  {
    x: -21, z: 11.5, width: 11, depth: 7, height: 3.6, wallColor: '#4f6270', trimColor: '#2a353d',
    doorSide: 'north', style: 'bar', graffiti: true,
    sign: { text: 'BAR NOIR', bg: '#161b26', fg: '#fde047', border: '#ca8a04' },
  },
  {
    x: -3, z: 11.5, width: 13, depth: 7, height: 4.0, wallColor: '#b9bec5', trimColor: '#1d4f91',
    doorSide: 'north', style: 'delegacia',
    sign: { text: '2ª DP', bg: '#0a192f', fg: '#7dd3fc', border: '#38bdf8' },
  },
  {
    x: 16, z: 11.5, width: 12, depth: 7, height: 5.6, wallColor: '#b5c2a0', trimColor: '#6d7a5c',
    doorSide: 'north', style: 'sobrado', frontWallGateHalf: 0.8,
    sign: { text: 'Nº 18', bg: '#1e293b', fg: '#e2e8f0', border: '#64748b' },
  },
  // --- Lotes de cenário (preenchem os vazios entre os prédios do caso) ---
  { x: -32.5, z: -11.5, width: 7, depth: 7, height: 3.0, wallColor: '#e0b7a0', trimColor: '#9a6f5a', doorSide: 'south', style: 'casa', frontWallGateHalf: 0.7 },
  { x: -17, z: -11.5, width: 4, depth: 7, height: 0, wallColor: '#8a8070', trimColor: '#5c5448', doorSide: 'south', style: 'baldio', graffiti: true },
  { x: -0.75, z: -11.5, width: 4.5, depth: 7, height: 5.6, wallColor: '#9fb6c9', trimColor: '#5f7385', doorSide: 'south', style: 'sobrado', frontWallGateHalf: 0.6 },
  { x: 14.75, z: -11.5, width: 4.5, depth: 7, height: 3.0, wallColor: '#e8d58f', trimColor: '#a38f4f', doorSide: 'south', style: 'casa', frontWallGateHalf: 0.6 },
  { x: 32.5, z: -11.5, width: 7, depth: 7, height: 3.0, wallColor: '#c7a3c4', trimColor: '#7f5d7c', doorSide: 'south', style: 'casa', frontWallGateHalf: 0.7 },
  { x: -31.25, z: 11.5, width: 9.5, depth: 7, height: 5.6, wallColor: '#d9c7a1', trimColor: '#8e7b58', doorSide: 'north', style: 'sobrado', frontWallGateHalf: 0.7 },
  {
    x: -12.5, z: 11.5, width: 6, depth: 7, height: 3.6, wallColor: '#c98f5b', trimColor: '#7a5434',
    doorSide: 'north', style: 'comercio',
    sign: { text: 'PADARIA', bg: '#3b1d0b', fg: '#fde68a', border: '#b45309' },
  },
  { x: 6.75, z: 11.5, width: 6.5, depth: 7, height: 0, wallColor: '#8a8070', trimColor: '#5c5448', doorSide: 'north', style: 'baldio', graffiti: true },
  { x: 29, z: 11.5, width: 14, depth: 7, height: 3.0, wallColor: '#a9c1d1', trimColor: '#5f7a8c', doorSide: 'north', style: 'casa', frontWallGateHalf: 0.8 },
];

/** Postes de concreto: braço da luminária aponta para a rua (+1 = +z, -1 = -z). */
export const LAMP_SPECS: { x: number; z: number; armDir: number }[] = [
  { x: -18, z: -4.9, armDir: 1 },
  { x: 4, z: -4.9, armDir: 1 },
  { x: -14, z: 4.9, armDir: -1 },
  { x: 10, z: 4.9, armDir: -1 },
];

/** Meia-largura da pista; calçada até |z| = 6 (linha dos muros); lotes além disso. */
export const ROAD_HALF_WIDTH = 4.62;
export const SIDEWALK_HEIGHT = 0.15;
export const LOT_LINE = 6;
/** Folga entre o prédio e a divisa do lote (0: os lotes de cenário preenchem os vãos exatos). */
export const LOT_MARGIN = 0;

/** Cena de crime na frente da Casa 14, mobiliário urbano e carros parados. */
export const STREET_PROPS = {
  policeSedan: { x: -14.5, z: -2.8 },
  policeVan: { x: -21.2, z: -2.8 },
  officers: [
    { x: -10.2, z: -5.1, facing: 0.3 },
    { x: -6.3, z: -6.9, facing: -0.4 },
  ],
  tapeZ: -5.5,
  tapeSegments: [
    [-14.6, -11.0],
    [-7.0, -3.4],
  ] as [number, number][],
  payphone: { x: 12.5, z: -5.5 },
  trees: [
    { x: -27, z: -5.3 }, { x: 0.5, z: -5.3 }, { x: 18.5, z: -5.3 },
    { x: -24.5, z: 5.3 }, { x: -6.5, z: 5.3 }, { x: 13, z: 5.3 }, { x: 26, z: 5.3 },
  ],
  /** Carros civis estacionados junto ao meio-fio (cor da carroceria). */
  parkedCars: [
    { x: 6, z: -3.5, color: '#9b1c1c', kind: 'hatch' as const },
    { x: 19, z: 3.5, color: '#d6d3cb', kind: 'hatch' as const },
    { x: -29, z: 3.5, color: '#1e3a8a', kind: 'sedan' as const },
    { x: 28, z: -3.5, color: '#3f6212', kind: 'sedan' as const },
  ],
  streetSign: { x: -3.6, z: -5.5, text: 'R. DAS ACÁCIAS' },
  trashBin: { x: -17.5, z: 5.4 },
  /** Mastro da bandeira na frente da delegacia. */
  flagpole: { x: -8.4, z: 7.2 },
  /** Pilha de pneus na porta da oficina. */
  tireStacks: [
    { x: 11.6, z: -7.4 },
    { x: 10.8, z: -7.5 },
  ],
  barTables: [
    { x: -23.5, z: 6.9 },
    { x: -18.5, z: 6.9 },
  ],
};

/** Divisa do lote de um prédio (em x). */
export function lotBounds(b: BuildingSpec): { minX: number; maxX: number } {
  return { minX: b.x - b.width / 2 - LOT_MARGIN, maxX: b.x + b.width / 2 + LOT_MARGIN };
}

/** Linha do muro frontal (z) do lado do prédio. */
export function lotFrontZ(b: BuildingSpec): number {
  return b.doorSide === 'south' ? -LOT_LINE : LOT_LINE;
}

/** Segmentos do muro frontal com a abertura do portão no centro do lote. */
export function frontWallSegments(b: BuildingSpec): { minX: number; maxX: number }[] {
  const lot = lotBounds(b);
  if (b.style === 'baldio') {
    return [
      { minX: lot.minX, maxX: b.x - 0.4 },
      { minX: b.x + 0.4, maxX: lot.maxX },
    ];
  }
  if (b.frontWallGateHalf === undefined) return [];
  return [
    { minX: lot.minX, maxX: b.x - b.frontWallGateHalf },
    { minX: b.x + b.frontWallGateHalf, maxX: lot.maxX },
  ];
}

function boxAround(x: number, z: number, halfX: number, halfZ: number): AABB {
  return { minX: x - halfX, maxX: x + halfX, minZ: z - halfZ, maxZ: z + halfZ };
}

export function buildStreetSceneData(
  caseManager: CaseManager,
  onEnterLocation: (locationId: string, returnPosition: { x: number; z: number }) => void,
  spawnOverride?: { x: number; z: number }
): SceneData {
  const obstacles: AABB[] = [];
  const interactables: Interactable[] = [];
  const worldBounds: AABB = { minX: -36, maxX: 36, minZ: -16, maxZ: 16 };

  STREET_BUILDINGS.forEach((b, index) => {
    if (b.style !== 'baldio') obstacles.push(boxAround(b.x, b.z, b.width / 2, b.depth / 2));

    const linkedLocation = caseManager.getLocationByBuildingIndex(index);
    if (!linkedLocation) return;

    const triggerZ = b.doorSide === 'south' ? b.z + b.depth / 2 + 1.05 : b.z - b.depth / 2 - 1.05;
    const returnPos = { x: b.x, z: triggerZ + (b.doorSide === 'south' ? 0.5 : -0.5) };
    interactables.push({
      id: `enter_${linkedLocation.id}`,
      x: b.x,
      z: triggerZ,
      radius: 2.1,
      prompt: `[E] Entrar: ${linkedLocation.name}`,
      onInteract: () => onEnterLocation(linkedLocation.id, returnPos),
    });
  });

  // Muros frontais (com portão) e laterais dos lotes residenciais
  for (const b of STREET_BUILDINGS) {
    const wallZ = lotFrontZ(b);
    const segments = frontWallSegments(b);
    for (const seg of segments) {
      obstacles.push({ minX: seg.minX, maxX: seg.maxX, minZ: wallZ - 0.15, maxZ: wallZ + 0.15 });
    }
    if (segments.length > 0) {
      const lot = lotBounds(b);
      // Muros laterais só no quintal da frente (da calçada até a fachada)
      const facadeZ = b.z + (b.doorSide === 'south' ? 1 : -1) * (b.depth / 2);
      const minZ = Math.min(wallZ, facadeZ);
      const maxZ = Math.max(wallZ, facadeZ);
      obstacles.push({ minX: lot.minX - 0.1, maxX: lot.minX + 0.1, minZ, maxZ });
      obstacles.push({ minX: lot.maxX - 0.1, maxX: lot.maxX + 0.1, minZ, maxZ });
    }
  }
  for (const tree of STREET_PROPS.trees) {
    obstacles.push(boxAround(tree.x, tree.z, 0.3, 0.3));
  }
  for (const car of STREET_PROPS.parkedCars) {
    obstacles.push(boxAround(car.x, car.z, 2.0, 0.9));
  }
  for (const table of STREET_PROPS.barTables) {
    obstacles.push(boxAround(table.x, table.z, 0.9, 0.6));
  }
  obstacles.push(boxAround(STREET_PROPS.streetSign.x, STREET_PROPS.streetSign.z, 0.12, 0.12));
  obstacles.push(boxAround(STREET_PROPS.flagpole.x, STREET_PROPS.flagpole.z, 0.15, 0.15));
  for (const tires of STREET_PROPS.tireStacks) {
    obstacles.push(boxAround(tires.x, tires.z, 0.4, 0.4));
  }
  obstacles.push(boxAround(STREET_PROPS.trashBin.x, STREET_PROPS.trashBin.z, 0.25, 0.25));
  for (const lamp of LAMP_SPECS) {
    obstacles.push(boxAround(lamp.x, lamp.z, 0.22, 0.22));
  }
  obstacles.push(boxAround(STREET_PROPS.policeSedan.x, STREET_PROPS.policeSedan.z, 2.1, 0.95));
  obstacles.push(boxAround(STREET_PROPS.policeVan.x, STREET_PROPS.policeVan.z, 2.3, 1.05));
  for (const officer of STREET_PROPS.officers) {
    obstacles.push(boxAround(officer.x, officer.z, 0.35, 0.35));
  }
  obstacles.push(boxAround(STREET_PROPS.payphone.x, STREET_PROPS.payphone.z, 0.4, 0.4));

  return {
    isInterior: false,
    sceneName: 'Rua das Acácias',
    worldBounds,
    obstacles,
    interactables,
    spawnPoint: spawnOverride ? { ...spawnOverride } : { x: 0, z: 2.5 },
  };
}

export function buildInteriorSceneData(
  location: CaseLocation,
  caseManager: CaseManager,
  onExitToStreet: () => void,
  callbacks: InteriorCallbacks
): SceneData {
  const obstacles: AABB[] = [];
  const interactables: Interactable[] = [];
  const halfW = location.roomSize.width / 2;
  const halfD = location.roomSize.depth / 2;

  for (const wall of location.interiorWalls ?? []) {
    obstacles.push(boxAround(wall.x, wall.z, wall.width / 2, wall.depth / 2));
  }

  interactables.push({
    id: `exit_${location.id}`,
    x: location.exitDoor.x,
    z: location.exitDoor.z,
    radius: 1.85,
    prompt: '[E] Sair para a Rua',
    onInteract: onExitToStreet,
  });

  caseManager.registerInteriorObjects(location, obstacles, interactables, callbacks);

  return {
    isInterior: true,
    sceneName: location.name,
    worldBounds: {
      minX: -halfW + 0.25,
      maxX: halfW - 0.25,
      minZ: -halfD + 0.25,
      maxZ: halfD - 0.25,
    },
    obstacles,
    interactables,
    spawnPoint: { x: location.spawnPoint.x, z: location.spawnPoint.z },
    location,
  };
}
