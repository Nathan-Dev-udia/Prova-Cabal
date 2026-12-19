import type { CaseManager, InteriorCallbacks } from '../CaseManager';
import type { CaseLocation } from '../caseTypes';
import { CASA14_DECOR_OBSTACLES } from '../interior/casa14Decor';
import { CASA18_DECOR_OBSTACLES } from '../interior/casa18Decor';
import { PRECINCT_DECOR_OBSTACLES } from '../interior/precinctDecor';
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
  | 'banco' // institucional com colunas, porta de vidro e fachada imponente
  | 'galpao' // galpão industrial com porta larga de aço e janelas altas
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
  /** Eixo Z da rua frontal do lote (padrão: 0 — Rua das Acácias). */
  roadZ?: number;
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
  // --- Quarteirão Oeste (-82 a -48) ---
  // Fileira norte (z: -11.5)
  {
    x: -77.5, z: -11.5, width: 9, depth: 7, height: 3.6, wallColor: '#cfd8e3', trimColor: '#1e3a8a',
    doorSide: 'south', style: 'comercio',
    sign: { text: 'FARMÁCIA', bg: '#f8fafc', fg: '#b91c1c', border: '#1d4ed8' },
  },
  { x: -68, z: -11.5, width: 10, depth: 7, height: 5.6, wallColor: '#d4b499', trimColor: '#8a6950', doorSide: 'south', style: 'sobrado', frontWallGateHalf: 0.7 },
  {
    x: -58, z: -11.5, width: 10, depth: 7, height: 3.8, wallColor: '#c28b5a', trimColor: '#7a5230',
    doorSide: 'south', style: 'comercio', graffiti: true,
    sign: { text: 'MERCADO', bg: '#1e293b', fg: '#fde047', border: '#16a34a' },
  },
  { x: -50.5, z: -11.5, width: 5, depth: 7, height: 3.0, wallColor: '#c9c2b2', trimColor: '#7c7566', doorSide: 'south', style: 'casa', frontWallGateHalf: 0.6 },
  // Fileira sul (z: 11.5)
  {
    x: -77.5, z: 11.5, width: 9, depth: 7, height: 3.6, wallColor: '#7a4b43', trimColor: '#452722',
    doorSide: 'north', style: 'bar',
    sign: { text: 'LANCHES', bg: '#28131d', fg: '#fed7aa', border: '#ea580c' },
  },
  { x: -68, z: 11.5, width: 10, depth: 7, height: 5.6, wallColor: '#d9cfa8', trimColor: '#8f8562', doorSide: 'north', style: 'sobrado', frontWallGateHalf: 0.7 },
  {
    x: -57.5, z: 11.5, width: 11, depth: 7, height: 4.0, wallColor: '#6b7280', trimColor: '#374151',
    doorSide: 'north', style: 'oficina', graffiti: true,
    sign: { text: 'BORRACHARIA', bg: '#0f172a', fg: '#facc15', border: '#eab308' },
  },
  { x: -50, z: 11.5, width: 4, depth: 7, height: 3.0, wallColor: '#cf9e95', trimColor: '#855850', doorSide: 'north', style: 'casa', frontWallGateHalf: 0.6 },
  // --- Quarteirão Leste (+48 a +82) ---
  // Fileira norte (z: -11.5)
  {
    x: 52.5, z: -11.5, width: 9, depth: 7, height: 3.6, wallColor: '#c9b7a5', trimColor: '#7d3028',
    doorSide: 'south', style: 'comercio',
    sign: { text: 'AÇOUGUE', bg: '#450a0a', fg: '#fecaca', border: '#dc2626' },
  },
  { x: 62, z: -11.5, width: 10, depth: 7, height: 5.6, wallColor: '#a6bac9', trimColor: '#5c7080', doorSide: 'south', style: 'sobrado', frontWallGateHalf: 0.8 },
  {
    x: 73, z: -11.5, width: 12, depth: 7, height: 8.4, wallColor: '#7a7f8a', trimColor: '#434852',
    doorSide: 'south', style: 'hotel',
    sign: { text: 'EDIFÍCIO', bg: '#0f172a', fg: '#bae6fd', border: '#38bdf8' },
  },
  { x: 80.5, z: -11.5, width: 3, depth: 7, height: 0, wallColor: '#8a8070', trimColor: '#5c5448', doorSide: 'south', style: 'baldio', graffiti: true },
  // Fileira sul (z: 11.5)
  {
    x: 52, z: 11.5, width: 8, depth: 7, height: 3.6, wallColor: '#8aa5b8', trimColor: '#1d4ed8',
    doorSide: 'north', style: 'comercio',
    sign: { text: 'LOTÉRICA', bg: '#1e3a8a', fg: '#fde047', border: '#facc15' },
  },
  { x: 60.5, z: 11.5, width: 9, depth: 7, height: 3.0, wallColor: '#c8d1a8', trimColor: '#7a825c', doorSide: 'north', style: 'casa', frontWallGateHalf: 0.7 },
  {
    x: 69.5, z: 11.5, width: 9, depth: 7, height: 3.6, wallColor: '#5d4f4a', trimColor: '#362c28',
    doorSide: 'north', style: 'bar', graffiti: true,
    sign: { text: 'BOTECO', bg: '#1c1917', fg: '#fdba74', border: '#f97316' },
  },
  { x: 78, z: 11.5, width: 8, depth: 7, height: 5.6, wallColor: '#c7b89c', trimColor: '#7d7058', doorSide: 'north', style: 'sobrado', frontWallGateHalf: 0.7 },

  // --- Av. das Torres (roadZ: -44) — Bairro Industrial (x: -82..-48) ---
  {
    x: -74, z: -55.5, roadZ: -44, width: 16, depth: 7, height: 5.2, wallColor: '#69727d', trimColor: '#374151',
    doorSide: 'south', style: 'galpao',
    sign: { text: 'DIST. NORTE', bg: '#0f172a', fg: '#fde047', border: '#ca8a04' },
  },
  {
    x: -57, z: -55.5, roadZ: -44, width: 18, depth: 7, height: 5.0, wallColor: '#7a6358', trimColor: '#45352e',
    doorSide: 'south', style: 'galpao', graffiti: true,
    sign: { text: 'SERRALHERIA', bg: '#1c1917', fg: '#fdba74', border: '#ea580c' },
  },
  {
    x: -73, z: -32.5, roadZ: -44, width: 18, depth: 7, height: 5.4, wallColor: '#5c6670', trimColor: '#334155',
    doorSide: 'north', style: 'galpao', graffiti: true,
    sign: { text: 'DEPÓSITO', bg: '#111827', fg: '#cbd5e1', border: '#64748b' },
  },
  {
    x: -56, z: -32.5, roadZ: -44, width: 16, depth: 7, height: 4.2, wallColor: '#6f7780', trimColor: '#1e3a5f',
    doorSide: 'north', style: 'oficina',
    sign: { text: 'AUTO ELÉTRICA', bg: '#0f172a', fg: '#7dd3fc', border: '#0284c7' },
  },

  // --- Av. das Torres (roadZ: -44) — Centro Financeiro (x: -36..+36) ---
  {
    x: -28, z: -55.5, roadZ: -44, width: 16, depth: 7, height: 8.4, wallColor: '#7e8691', trimColor: '#434b56',
    doorSide: 'south', style: 'hotel',
    sign: { text: 'GALERIA CENTRAL', bg: '#0f172a', fg: '#bae6fd', border: '#38bdf8' },
  },
  {
    x: -11, z: -55.5, roadZ: -44, width: 18, depth: 7, height: 6.2, wallColor: '#c9c5b8', trimColor: '#1e3a5f',
    doorSide: 'south', style: 'banco',
    sign: { text: 'BANCO AG. 04', bg: '#0a192f', fg: '#fde68a', border: '#d97706' },
  },
  {
    x: 2, z: -55.5, roadZ: -44, width: 8, depth: 7, height: 3.6, wallColor: '#8d7a64', trimColor: '#524334',
    doorSide: 'south', style: 'comercio',
    sign: { text: 'BANCA S. BENTO', bg: '#1e293b', fg: '#fef08a', border: '#f59e0b' },
  },
  {
    x: 13, z: -55.5, roadZ: -44, width: 14, depth: 7, height: 4.0, wallColor: '#d4c9b8', trimColor: '#5c4b3c',
    doorSide: 'south', style: 'comercio',
    sign: { text: 'JOALHERIA', bg: '#1c1917', fg: '#fde68a', border: '#eab308' },
  },
  {
    x: 28, z: -55.5, roadZ: -44, width: 16, depth: 7, height: 5.6, wallColor: '#c4bfb2', trimColor: '#3f4b5c',
    doorSide: 'south', style: 'banco',
    sign: { text: 'CARTÓRIO', bg: '#1e293b', fg: '#e2e8f0', border: '#94a3b8' },
  },
  {
    x: -29, z: -32.5, roadZ: -44, width: 14, depth: 7, height: 3.8, wallColor: '#9c7858', trimColor: '#593d28',
    doorSide: 'north', style: 'comercio',
    sign: { text: 'LIVRARIA', bg: '#2c1810', fg: '#fde68a', border: '#d97706' },
  },
  {
    x: -14, z: -32.5, roadZ: -44, width: 16, depth: 7, height: 5.6, wallColor: '#b5b8c2', trimColor: '#475569',
    doorSide: 'north', style: 'sobrado', frontWallGateHalf: 0.9,
    sign: { text: 'ADVOCACIA', bg: '#0f172a', fg: '#e2e8f0', border: '#64748b' },
  },
  {
    x: 1, z: -32.5, roadZ: -44, width: 14, depth: 7, height: 3.8, wallColor: '#6b5346', trimColor: '#3b2b23',
    doorSide: 'north', style: 'bar',
    sign: { text: 'CAFÉ CENTRAL', bg: '#1e1b2e', fg: '#fdba74', border: '#f97316' },
  },
  {
    x: 16, z: -32.5, roadZ: -44, width: 16, depth: 7, height: 5.0, wallColor: '#d1c27a', trimColor: '#1e40af',
    doorSide: 'north', style: 'banco',
    sign: { text: 'CORREIOS', bg: '#1e3a8a', fg: '#fde047', border: '#facc15' },
  },
  {
    x: 30, z: -32.5, roadZ: -44, width: 12, depth: 7, height: 8.4, wallColor: '#64748b', trimColor: '#334155',
    doorSide: 'north', style: 'hotel',
    sign: { text: 'ED. TORRES', bg: '#0f172a', fg: '#bae6fd', border: '#38bdf8' },
  },

  // --- Av. das Torres (roadZ: -44) — Jardim São Lucas (x: +48..+82) ---
  {
    x: 58, z: -55.5, roadZ: -44, width: 20, depth: 7, height: 5.8, wallColor: '#dbe2e8', trimColor: '#b91c1c',
    doorSide: 'south', style: 'banco',
    sign: { text: 'PRONTO-SOCORRO', bg: '#7f1d1d', fg: '#f8fafc', border: '#ef4444' },
  },
  {
    x: 75, z: -55.5, roadZ: -44, width: 14, depth: 7, height: 5.6, wallColor: '#d2d9d4', trimColor: '#0f766e',
    doorSide: 'south', style: 'sobrado', frontWallGateHalf: 0.9,
    sign: { text: 'CLÍNICA', bg: '#134e4a', fg: '#ccfbf1', border: '#14b8a6' },
  },
  {
    x: 58, z: -32.5, roadZ: -44, width: 20, depth: 7, height: 6.4, wallColor: '#dfd3be', trimColor: '#7c5c3e',
    doorSide: 'north', style: 'banco',
    sign: { text: 'PARÓQUIA', bg: '#2e1d10', fg: '#fde68a', border: '#b45309' },
  },
  {
    x: 75, z: -32.5, roadZ: -44, width: 14, depth: 7, height: 3.8, wallColor: '#bcc7cf', trimColor: '#374151',
    doorSide: 'north', style: 'comercio',
    sign: { text: 'IMOBILIÁRIA', bg: '#0f172a', fg: '#93c5fd', border: '#2563eb' },
  },
];

/** Grade de vias da cidade: 4 ruas horizontais e 4 avenidas transversais (9 quarteirões). */
export const HORIZONTAL_ROADS = [-88, -44, 0, 44] as const;
export const VERTICAL_ROADS = [-88, -42, 42, 88] as const;
export const STREET_WORLD_BOUNDS: AABB = { minX: -94, maxX: 94, minZ: -94, maxZ: 50 };

export const CITY_DISTRICTS = [
  { name: 'Bairro Industrial', x: -65, z: -44 },
  { name: 'Centro Financeiro', x: 0, z: -56 },
  { name: 'Jardim São Lucas', x: 65, z: -44 },
  { name: 'Vila das Acácias', x: 0, z: 12 },
] as const;

export function getDistrictAt(x: number, z: number): string {
  if (x < -42) return 'Bairro Industrial';
  if (x > 42) return 'Jardim São Lucas';
  if (z < -22) return 'Centro Financeiro';
  return 'Vila das Acácias';
}

export interface CityBlockCore {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  kind?: 'urban' | 'industrial' | 'park';
}

/** Núcleos internos dos 9 quarteirões (evitam cruzamentos e lotes frontais). */
export const CITY_BLOCK_CORES: CityBlockCore[] = [
  // Fileira 0 (Av. Perimetral N. a Av. das Torres)
  { minX: -82, maxX: -48, minZ: -82, maxZ: -60, kind: 'industrial' },
  { minX: -36, maxX: 36, minZ: -82, maxZ: -60, kind: 'park' },
  { minX: 48, maxX: 82, minZ: -82, maxZ: -60, kind: 'urban' },
  // Fileira 1 (entre lotes sul da Av. das Torres e lotes norte da Rua das Acácias)
  { minX: -82, maxX: -48, minZ: -28, maxZ: -16, kind: 'industrial' },
  { minX: -36, maxX: 36, minZ: -28, maxZ: -16, kind: 'urban' },
  { minX: 48, maxX: 82, minZ: -28, maxZ: -16, kind: 'urban' },
  // Fileira 2 (Rua das Acácias a Av. Sul)
  { minX: -82, maxX: -48, minZ: 15, maxZ: 38, kind: 'urban' },
  { minX: -36, maxX: 36, minZ: 15, maxZ: 38, kind: 'urban' },
  { minX: 48, maxX: 82, minZ: 15, maxZ: 38, kind: 'urban' },
];

export interface CityBlockCell {
  blockIdx: number;
  r: number;
  c: number;
  bx: number;
  bz: number;
  w: number;
  d: number;
  isTree: boolean;
}

/** Células de prédios e pátios arborizados nos quarteirões (compartilhadas entre desenho e colisão). */
export function getCityBlockCoreCells(): CityBlockCell[] {
  const cells: CityBlockCell[] = [];
  CITY_BLOCK_CORES.forEach((block, blockIdx) => {
    if (block.kind === 'park') return;
    const bw = block.maxX - block.minX;
    const bd = block.maxZ - block.minZ;
    const cols = bw > 50 ? 5 : 3;
    const stepX = bw / cols;
    const rows = bd >= 18 ? 2 : 1;
    const stepZ = bd / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        cells.push({
          blockIdx,
          r,
          c,
          bx: block.minX + stepX * (c + 0.5),
          bz: block.minZ + stepZ * (r + 0.5),
          w: stepX - 1.0,
          d: stepZ - 1.2,
          isTree: (blockIdx + r + c) % 7 === 3,
        });
      }
    }
  });
  return cells;
}

/** Postes de concreto distribuídos pela Rua das Acácias, Av. Norte, Av. Sul e transversais. */
export const LAMP_SPECS: { x: number; z: number; armDir: number }[] = [
  // Rua das Acácias (lado norte e sul, longe dos cruzamentos ±42 e ±88)
  { x: -75, z: -4.9, armDir: 1 },
  { x: -55, z: -4.9, armDir: 1 },
  { x: -24, z: -4.9, armDir: 1 },
  { x: -2, z: -4.9, armDir: 1 },
  { x: 15, z: -4.9, armDir: 1 },
  { x: 28.5, z: -4.9, armDir: 1 },
  { x: 56, z: -4.9, armDir: 1 },
  { x: 76, z: -4.9, armDir: 1 },
  { x: -65, z: 4.9, armDir: -1 },
  { x: -33, z: 4.9, armDir: -1 },
  { x: -15.5, z: 4.9, armDir: -1 },
  { x: 4.5, z: 4.9, armDir: -1 },
  { x: 21.5, z: 4.9, armDir: -1 },
  { x: 64, z: 4.9, armDir: -1 },
  // Av. das Torres (z = -44), Av. Perimetral N. (z = -88) e Av. Sul (z = +44)
  { x: -72, z: -48.9, armDir: 1 },
  { x: -56, z: -48.9, armDir: 1 },
  { x: -24, z: -48.9, armDir: 1 },
  { x: -4, z: -48.9, armDir: 1 },
  { x: 18, z: -48.9, armDir: 1 },
  { x: 56, z: -48.9, armDir: 1 },
  { x: 74, z: -48.9, armDir: 1 },
  { x: -65, z: -39.1, armDir: -1 },
  { x: -20, z: -39.1, armDir: -1 },
  { x: 20, z: -39.1, armDir: -1 },
  { x: 65, z: -39.1, armDir: -1 },
  { x: -65, z: -83.1, armDir: -1 },
  { x: -20, z: -83.1, armDir: -1 },
  { x: 20, z: -83.1, armDir: -1 },
  { x: 65, z: -83.1, armDir: -1 },
  { x: -65, z: 39.1, armDir: 1 },
  { x: -20, z: 39.1, armDir: 1 },
  { x: 20, z: 39.1, armDir: 1 },
  { x: 65, z: 39.1, armDir: 1 },
  // Transversais (Av. Central Oeste/Leste)
  { x: -46.9, z: -66, armDir: 0 },
  { x: 37.1, z: -66, armDir: 0 },
  { x: -46.9, z: -24, armDir: 0 },
  { x: -37.1, z: 24, armDir: 0 },
  { x: 37.1, z: -24, armDir: 0 },
  { x: 46.9, z: 24, armDir: 0 },
];

/** Meia-largura da pista; calçada até |z| = 6 (linha dos muros); lotes além disso. */
export const ROAD_HALF_WIDTH = 4.62;
export const SIDEWALK_HEIGHT = 0.15;
export const LOT_LINE = 6;
/** Folga entre o prédio e a divisa do lote (0: os lotes de cenário preenchem os vãos exatos). */
export const LOT_MARGIN = 0;

/** Retorna verdadeiro quando o ponto está sobre o asfalto de qualquer rua da grade. */
export function isOnRoad(x: number, z: number): boolean {
  for (const rz of HORIZONTAL_ROADS) {
    if (Math.abs(z - rz) <= ROAD_HALF_WIDTH) return true;
  }
  for (const rx of VERTICAL_ROADS) {
    if (Math.abs(x - rx) <= ROAD_HALF_WIDTH) return true;
  }
  return false;
}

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
    { x: -79, z: -5.3 }, { x: -59, z: -5.3 },
    { x: -27, z: -5.3 }, { x: 0.5, z: -5.3 }, { x: 18.5, z: -5.3 },
    { x: 52, z: -5.3 }, { x: 72, z: -5.3 },
    { x: -78, z: 5.3 }, { x: -56, z: 5.3 },
    { x: -24.5, z: 5.3 }, { x: -6.5, z: 5.3 }, { x: 13, z: 5.3 }, { x: 26, z: 5.3 },
    { x: 54, z: 5.3 }, { x: 75, z: 5.3 },
    // Av. das Torres
    { x: -26, z: -49.3 }, { x: 8, z: -49.3 }, { x: 28, z: -49.3 },
    { x: 52, z: -49.3 }, { x: 72, z: -49.3 },
    { x: -16, z: -38.7 }, { x: 14, z: -38.7 }, { x: 62, z: -38.7 },
  ],
  /** Carros civis estacionados junto ao meio-fio (longe dos cruzamentos). */
  parkedCars: [
    { x: -72, z: -3.5, color: '#8f96a0', kind: 'sedan' as const, model: 'civic' as const },
    { x: -53, z: 3.5, color: '#d4d1c9', kind: 'hatch' as const, model: 'uno' as const },
    { x: -29, z: 3.5, color: '#1e3a5f', kind: 'sedan' as const, model: 'corsa_sedan' as const },
    { x: 6, z: -3.5, color: '#8c2323', kind: 'hatch' as const, model: 'gol' as const },
    { x: 19, z: 3.5, color: '#c8c5bc', kind: 'hatch' as const, model: 'uno' as const },
    { x: 28, z: -3.5, color: '#3b4f34', kind: 'sedan' as const, model: 'pickup' as const },
    { x: 58, z: -3.5, color: '#475569', kind: 'sedan' as const, model: 'civic' as const },
    { x: 70, z: 3.5, color: '#6b4c35', kind: 'hatch' as const, model: 'gol' as const },
    { x: -18, z: -40.5, color: '#2b323d', kind: 'sedan' as const, model: 'corsa_sedan' as const },
    { x: 14, z: 40.5, color: '#9c8a62', kind: 'hatch' as const, model: 'uno' as const },
    { x: -62, z: 40.5, color: '#274432', kind: 'sedan' as const, model: 'pickup' as const },
    { x: 64, z: -40.5, color: '#7f1d1d', kind: 'hatch' as const, model: 'gol' as const },
    // Av. das Torres & Av. Perimetral N.
    { x: -68, z: -47.5, color: '#d1d5db', kind: 'sedan' as const, model: 'pickup' as const },
    { x: -9, z: -47.5, color: '#1e293b', kind: 'sedan' as const, model: 'civic' as const },
    { x: 20, z: -47.5, color: '#9ca3af', kind: 'hatch' as const, model: 'gol' as const },
    { x: 54, z: -47.5, color: '#f1f5f9', kind: 'sedan' as const, model: 'corsa_sedan' as const },
    { x: -14, z: -84.5, color: '#374151', kind: 'hatch' as const, model: 'uno' as const },
    { x: 22, z: -84.5, color: '#78350f', kind: 'sedan' as const, model: 'civic' as const },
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
  const roadZ = b.roadZ ?? 0;
  return roadZ + (b.doorSide === 'south' ? -LOT_LINE : LOT_LINE);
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
  const worldBounds: AABB = STREET_WORLD_BOUNDS;

  for (const cell of getCityBlockCoreCells()) {
    if (cell.isTree) {
      obstacles.push(boxAround(cell.bx, cell.bz, 0.28, 0.28));
    } else {
      obstacles.push(boxAround(cell.bx, cell.bz, cell.w / 2 - 0.08, cell.d / 2 - 0.08));
    }
  }

  STREET_BUILDINGS.forEach((b, index) => {
    if (b.style !== 'baldio') {
      obstacles.push(boxAround(b.x, b.z, Math.max(0.5, b.width / 2 - 0.08), Math.max(0.5, b.depth / 2 - 0.08)));
    }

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
    obstacles.push(boxAround(car.x, car.z, car.kind === 'hatch' ? 1.78 : 2.02, car.kind === 'hatch' ? 0.78 : 0.82));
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
  const activeCaseId = caseManager.getCaseData().id;
  if (activeCaseId === 'case_01') {
    obstacles.push(boxAround(STREET_PROPS.policeSedan.x, STREET_PROPS.policeSedan.z, 2.02, 0.82));
    obstacles.push(boxAround(STREET_PROPS.policeVan.x, STREET_PROPS.policeVan.z, 2.25, 0.96));
    for (const officer of STREET_PROPS.officers) {
      obstacles.push(boxAround(officer.x, officer.z, 0.35, 0.35));
    }
  } else if (activeCaseId === 'case_prologo') {
    obstacles.push(boxAround(-8.5, 3.5, 2.02, 0.82));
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
  if (location.id === 'casa_14') {
    obstacles.push(...CASA14_DECOR_OBSTACLES);
  } else if (location.id === 'casa_18') {
    obstacles.push(...CASA18_DECOR_OBSTACLES);
  } else if (location.id === 'delegacia_2dp' && location.roomSize.width >= 18) {
    obstacles.push(...PRECINCT_DECOR_OBSTACLES);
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
