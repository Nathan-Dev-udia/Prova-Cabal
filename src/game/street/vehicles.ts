import * as THREE from 'three';
import { box, lambert } from './meshKit';

/** Modelos de veículos inspirados na frota brasileira de 2010. */
export type CarModelId = 'uno' | 'gol' | 'civic' | 'corsa_sedan' | 'pickup' | 'ducato_van';

export type CarLivery = 'civilian' | 'police_sedan' | 'police_van';

export interface CarSpec {
  model: CarModelId;
  bodyColor: string;
  livery?: CarLivery;
}

export interface ParkedVehicleRef {
  group: THREE.Group;
  baseX: number;
  baseZ: number;
  baseRotY: number;
  wobble: number;
  wobbleDirX: number;
  wobbleDirZ: number;
}

export interface PlayerCarPose {
  x: number;
  z: number;
  heading: number;
}

export interface PlayerCarRig {
  root: THREE.Group;
  headlight: THREE.SpotLight;
  headlightMeshes: THREE.MeshBasicMaterial[];
  taillightMaterial: THREE.MeshBasicMaterial;
}

export interface BuiltCar {
  group: THREE.Group;
  headlightMaterials: THREE.MeshBasicMaterial[];
  taillightMaterial: THREE.MeshBasicMaterial;
}

export const DEFAULT_PLAYER_CAR_POSE: PlayerCarPose = { x: 4.5, z: 2.8, heading: 0 };

interface BodyProfile {
  length: number;
  width: number;
  wheelRadius: number;
  wheelWidth: number;
  wheelbaseRatio: number;
  /** Contorno lateral da carroceria inferior (sentido anti-horário, frente = +x). */
  lowerPoints: [number, number][];
  /** Contorno lateral da cabine/vidros (sentido anti-horário). */
  cabinPoints: [number, number][];
  /** Posição e inclinação dos vidros/teto e pilares. */
  roof: { xStart: number; xEnd: number; y: number; thickness?: number };
  pillars: { x: number; y: number; w: number; h: number; tiltZ: number }[];
  bumperStyle: 'black_wrap' | 'body_trim' | 'classic_strip';
  grille: { x: number; y: number; h: number; w: number; chromeBar?: boolean; lowerIntake?: boolean };
  headlight: { x: number; y: number; h: number; w: number; zOffset: number; rakeZ?: number };
  taillight: { x: number; y: number; h: number; w: number; zOffset: number; vertical?: boolean };
  mirrors: { x: number; y: number; tall?: boolean } | null;
  sideTrimY?: number;
  doorX?: { x: number; length: number; height: number; y: number };
}

const PROFILES: Record<CarModelId, BodyProfile> = {
  // Fiat Uno Mille 2010: caixote alto, capô curto inclinado, traseira quase vertical, para-choque preto envolvente
  uno: {
    length: 3.65,
    width: 1.6,
    wheelRadius: 0.29,
    wheelWidth: 0.19,
    wheelbaseRatio: 0.64,
    lowerPoints: [
      [-1.78, 0.22],
      [1.76, 0.22],
      [1.82, 0.56],
      [1.74, 0.72],
      [0.98, 0.88],
      [-1.66, 0.88],
      [-1.82, 0.62],
    ],
    cabinPoints: [
      [-1.64, 0.85],
      [0.96, 0.85],
      [0.44, 1.43],
      [-1.44, 1.43],
    ],
    roof: { xStart: -1.46, xEnd: 0.46, y: 1.44 },
    pillars: [
      { x: 0.7, y: 1.14, w: 0.09, h: 0.76, tiltZ: 0.73 },
      { x: -0.34, y: 1.14, w: 0.1, h: 0.58, tiltZ: 0 },
      { x: -1.53, y: 1.14, w: 0.14, h: 0.61, tiltZ: -0.33 },
    ],
    bumperStyle: 'black_wrap',
    grille: { x: 1.8, y: 0.62, h: 0.15, w: 0.74 },
    headlight: { x: 1.8, y: 0.64, h: 0.18, w: 0.26, zOffset: 0.56 },
    taillight: { x: -1.8, y: 0.66, h: 0.34, w: 0.17, zOffset: 0.65, vertical: true },
    mirrors: { x: 0.72, y: 0.92 },
    sideTrimY: 0.48,
  },

  // VW Gol G4/G5 2010: frente em cunha mais baixa, coluna C inclinada, para-choque na cor do carro
  gol: {
    length: 3.8,
    width: 1.68,
    wheelRadius: 0.31,
    wheelWidth: 0.2,
    wheelbaseRatio: 0.64,
    lowerPoints: [
      [-1.84, 0.21],
      [1.82, 0.21],
      [1.9, 0.52],
      [1.76, 0.7],
      [0.92, 0.88],
      [-1.7, 0.92],
      [-1.89, 0.64],
    ],
    cabinPoints: [
      [-1.62, 0.87],
      [0.9, 0.85],
      [0.24, 1.4],
      [-1.16, 1.4],
    ],
    roof: { xStart: -1.18, xEnd: 0.26, y: 1.41 },
    pillars: [
      { x: 0.57, y: 1.13, w: 0.09, h: 0.84, tiltZ: 0.87 },
      { x: -0.34, y: 1.13, w: 0.1, h: 0.55, tiltZ: 0 },
      { x: -1.39, y: 1.14, w: 0.15, h: 0.7, tiltZ: -0.71 },
    ],
    bumperStyle: 'body_trim',
    grille: { x: 1.85, y: 0.63, h: 0.12, w: 0.68, chromeBar: true, lowerIntake: true },
    headlight: { x: 1.84, y: 0.64, h: 0.15, w: 0.3, zOffset: 0.57 },
    taillight: { x: -1.87, y: 0.74, h: 0.17, w: 0.32, zOffset: 0.59 },
    mirrors: { x: 0.65, y: 0.92 },
    sideTrimY: 0.5,
  },

  // Honda New Civic 2010: frente baixa e longa, para-brisa bem inclinado (cab-forward), traseira curta alta
  civic: {
    length: 4.3,
    width: 1.76,
    wheelRadius: 0.33,
    wheelWidth: 0.22,
    wheelbaseRatio: 0.63,
    lowerPoints: [
      [-2.08, 0.19],
      [2.05, 0.19],
      [2.15, 0.45],
      [2.02, 0.63],
      [1.08, 0.84],
      [-1.34, 0.88],
      [-2.04, 0.9],
      [-2.14, 0.64],
    ],
    cabinPoints: [
      [-1.42, 0.84],
      [1.08, 0.81],
      [0.2, 1.36],
      [-0.84, 1.36],
    ],
    roof: { xStart: -0.86, xEnd: 0.22, y: 1.37 },
    pillars: [
      { x: 0.64, y: 1.09, w: 0.09, h: 1.02, tiltZ: 1.01 },
      { x: -0.26, y: 1.1, w: 0.09, h: 0.54, tiltZ: 0 },
      { x: -1.14, y: 1.11, w: 0.13, h: 0.76, tiltZ: -0.84 },
    ],
    bumperStyle: 'body_trim',
    grille: { x: 2.1, y: 0.56, h: 0.1, w: 0.72, chromeBar: true, lowerIntake: true },
    headlight: { x: 2.09, y: 0.57, h: 0.12, w: 0.36, zOffset: 0.58, rakeZ: 0.12 },
    taillight: { x: -2.12, y: 0.76, h: 0.14, w: 0.38, zOffset: 0.58 },
    mirrors: { x: 0.74, y: 0.88 },
  },

  // Chevrolet Corsa Classic / Sedã Popular 2010 (também base da viatura Polícia Civil)
  corsa_sedan: {
    length: 4.2,
    width: 1.7,
    wheelRadius: 0.31,
    wheelWidth: 0.2,
    wheelbaseRatio: 0.62,
    lowerPoints: [
      [-2.04, 0.21],
      [2.02, 0.21],
      [2.1, 0.5],
      [1.96, 0.68],
      [0.98, 0.86],
      [-1.3, 0.86],
      [-2.02, 0.84],
      [-2.1, 0.58],
    ],
    cabinPoints: [
      [-1.34, 0.83],
      [0.96, 0.83],
      [0.38, 1.39],
      [-0.86, 1.39],
    ],
    roof: { xStart: -0.88, xEnd: 0.4, y: 1.4 },
    pillars: [
      { x: 0.67, y: 1.11, w: 0.09, h: 0.79, tiltZ: 0.8 },
      { x: -0.22, y: 1.11, w: 0.1, h: 0.56, tiltZ: 0 },
      { x: -1.1, y: 1.11, w: 0.13, h: 0.72, tiltZ: -0.71 },
    ],
    bumperStyle: 'classic_strip',
    grille: { x: 2.04, y: 0.6, h: 0.13, w: 0.68, chromeBar: true, lowerIntake: true },
    headlight: { x: 2.03, y: 0.61, h: 0.16, w: 0.3, zOffset: 0.56 },
    taillight: { x: -2.08, y: 0.7, h: 0.18, w: 0.3, zOffset: 0.58 },
    mirrors: { x: 0.7, y: 0.9 },
    sideTrimY: 0.48,
    doorX: { x: -0.1, length: 1.78, height: 0.42, y: 0.64 },
  },

  // Picape compacta 2010 (Fiat Strada / VW Saveiro): cabine simples + caçamba aberta com santo-antônio
  pickup: {
    length: 4.2,
    width: 1.72,
    wheelRadius: 0.32,
    wheelWidth: 0.21,
    wheelbaseRatio: 0.63,
    lowerPoints: [
      [-2.04, 0.22],
      [2.02, 0.22],
      [2.1, 0.54],
      [1.96, 0.72],
      [0.98, 0.89],
      [-2.04, 0.91],
      [-2.1, 0.6],
    ],
    cabinPoints: [
      [-0.22, 0.86],
      [0.96, 0.86],
      [0.42, 1.44],
      [-0.2, 1.44],
    ],
    roof: { xStart: -0.22, xEnd: 0.44, y: 1.45 },
    pillars: [
      { x: 0.69, y: 1.15, w: 0.09, h: 0.78, tiltZ: 0.75 },
      { x: -0.18, y: 1.15, w: 0.12, h: 0.58, tiltZ: 0 },
    ],
    bumperStyle: 'black_wrap',
    grille: { x: 2.04, y: 0.63, h: 0.14, w: 0.72, lowerIntake: true },
    headlight: { x: 2.03, y: 0.64, h: 0.16, w: 0.3, zOffset: 0.57 },
    taillight: { x: -2.08, y: 0.68, h: 0.3, w: 0.16, zOffset: 0.68, vertical: true },
    mirrors: { x: 0.72, y: 0.93 },
    sideTrimY: 0.5,
  },

  // Furgão 2010 (Fiat Ducato / Renault Master): frente curta inclinada, teto alto e faixa lateral
  ducato_van: {
    length: 4.62,
    width: 1.98,
    wheelRadius: 0.36,
    wheelWidth: 0.24,
    wheelbaseRatio: 0.63,
    lowerPoints: [
      [-2.24, 0.24],
      [2.2, 0.24],
      [2.3, 0.62],
      [2.22, 0.88],
      [1.68, 1.06],
      [-2.24, 1.08],
      [-2.31, 0.66],
    ],
    cabinPoints: [
      [-2.22, 1.05],
      [1.66, 1.04],
      [1.1, 1.88],
      [-2.18, 1.88],
    ],
    roof: { xStart: -2.2, xEnd: 1.12, y: 1.9, thickness: 0.08 },
    pillars: [
      { x: 1.38, y: 1.46, w: 0.1, h: 1.0, tiltZ: 0.59 },
      { x: 0.55, y: 1.46, w: 0.12, h: 0.82, tiltZ: 0 },
    ],
    bumperStyle: 'black_wrap',
    grille: { x: 2.26, y: 0.72, h: 0.22, w: 0.88, lowerIntake: true },
    headlight: { x: 2.25, y: 0.74, h: 0.2, w: 0.32, zOffset: 0.72 },
    taillight: { x: -2.29, y: 0.82, h: 0.38, w: 0.18, zOffset: 0.8, vertical: true },
    mirrors: { x: 1.42, y: 1.24, tall: true },
  },
};

function makeExtrudedProfile(points: [number, number][], depth: number, material: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Decalque em pixel com o texto "POLÍCIA" ou "PERÍCIA" em fundo limpo. */
function makePoliceTextTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable for police decal');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 64, 16);
  ctx.fillStyle = fg;
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 32, 9);

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addWheels(car: THREE.Group, profile: BodyProfile): void {
  const { length, width, wheelRadius: r, wheelWidth: ww, wheelbaseRatio } = profile;
  const tireMat = lambert('#0d0f12');
  const rimMat = lambert('#9ca3af');
  const hubMat = lambert('#374151');
  const wellMat = lambert('#090a0d');

  const tireGeo = new THREE.CylinderGeometry(r, r, ww, 8);
  const rimGeo = new THREE.CylinderGeometry(r * 0.58, r * 0.58, ww + 0.014, 8);
  const hubGeo = new THREE.CylinderGeometry(r * 0.2, r * 0.2, ww + 0.024, 6);

  const axleX = (length * wheelbaseRatio) / 2;
  const trackZ = width / 2 - ww * 0.25;

  for (const wx of [-axleX, axleX]) {
    // Caixa de roda escura para dar contraste à roda na lateral
    car.add(box(r * 2.25, r * 1.15, width - 0.06, wellMat, wx, r + 0.04, 0, false));
    for (const side of [-1, 1]) {
      const wz = side * trackZ;
      for (const [geo, mat] of [
        [tireGeo, tireMat],
        [rimGeo, rimMat],
        [hubGeo, hubMat],
      ] as [THREE.BufferGeometry, THREE.Material][]) {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.x = Math.PI / 2;
        mesh.position.set(wx, r, wz);
        mesh.castShadow = geo === tireGeo;
        car.add(mesh);
      }
    }
  }
}

function addBumpersAndPlates(car: THREE.Group, profile: BodyProfile, bodyColor: string): void {
  const { length, width, bumperStyle } = profile;
  const blackPlastic = lambert('#1a1d22');
  const bumperMat = bumperStyle === 'black_wrap' ? blackPlastic : lambert(bodyColor);

  const frontX = length / 2;
  const rearX = -length / 2;

  // Para-choques dianteiro e traseiro
  car.add(box(0.14, 0.2, width + 0.03, bumperMat, frontX - 0.01, 0.34, 0, false));
  car.add(box(0.14, 0.22, width + 0.03, bumperMat, rearX + 0.01, 0.35, 0, false));

  if (bumperStyle === 'classic_strip') {
    car.add(box(0.05, 0.06, width + 0.05, blackPlastic, frontX + 0.04, 0.39, 0, false));
    car.add(box(0.05, 0.06, width + 0.05, blackPlastic, rearX - 0.04, 0.4, 0, false));
  }

  if (profile.sideTrimY) {
    car.add(box(length * 0.68, 0.05, width + 0.025, blackPlastic, -0.05, profile.sideTrimY, 0, false));
  }

  // Placas cinzas padrão Brasil 2010 (pré-Mercosul)
  const plateMat = lambert('#9ca3af');
  const plateBorder = lambert('#334155');
  for (const [px, dir] of [
    [frontX + 0.065, 1],
    [rearX - 0.065, -1],
  ] as [number, number][]) {
    car.add(box(0.02, 0.14, 0.4, plateBorder, px, 0.35, 0, false));
    car.add(box(0.02, 0.11, 0.36, plateMat, px + dir * 0.005, 0.35, 0, false));
  }
}

function addPickupBed(car: THREE.Group, width: number): void {
  const bedMat = lambert('#14171c');
  const rackMat = lambert('#111317');
  // Caçamba rebaixada visualmente na metade traseira
  car.add(box(1.56, 0.08, width - 0.26, bedMat, -1.18, 0.9, 0, false));
  // Bordas pretas protetoras da caçamba
  for (const side of [-1, 1]) {
    car.add(box(1.66, 0.05, 0.1, rackMat, -1.18, 0.93, side * (width / 2 - 0.06), false));
  }
  car.add(box(0.08, 0.05, width - 0.04, rackMat, -2.0, 0.93, 0, false));
  // Santo-antônio atrás da cabine
  for (const side of [-1, 1]) {
    car.add(box(0.07, 0.56, 0.07, rackMat, -0.32, 1.18, side * (width / 2 - 0.16)));
  }
  car.add(box(0.07, 0.07, width - 0.26, rackMat, -0.32, 1.44, 0));
}

function addVanDetails(
  car: THREE.Group,
  profile: BodyProfile,
  livery: CarLivery,
  bodyMat: THREE.Material
): void {
  const { width } = profile;
  const darkPanel = lambert('#1b222c');
  const glass = lambert('#17202b');

  if (livery === 'police_van') {
    // Faixa policial azul-escura ao longo da van
    car.add(box(3.45, 0.24, width + 0.02, darkPanel, -0.46, 1.06, 0, false));
  }
  // Painéis fechados do baú traseiro cobrindo o volume de vidro atrás da coluna B
  const cabinWallMat = livery === 'police_van' ? lambert('#cfd5db') : bodyMat;
  car.add(box(2.58, 0.72, width - 0.13, cabinWallMat, -0.82, 1.46, 0));
  // Vinco da porta lateral corrediça
  car.add(box(0.02, 0.85, width - 0.11, lambert('#374151'), 0.42, 1.38, 0, false));
  // Portas duplas traseiras com pequenos vidros
  for (const side of [-1, 1]) {
    car.add(box(0.03, 0.44, 0.58, glass, -2.2, 1.5, side * 0.42, false));
  }
  car.add(box(0.03, 1.25, 0.03, lambert('#1f2937'), -2.22, 1.25, 0, false));
}

function addPoliceLivery(car: THREE.Group, profile: BodyProfile, livery: CarLivery): void {
  const { width } = profile;
  const whiteMat = lambert('#e5e7eb');

  if (livery === 'police_sedan') {
    if (profile.doorX) {
      car.add(box(profile.doorX.length, profile.doorX.height, width + 0.02, whiteMat, profile.doorX.x, profile.doorX.y, 0, false));
    }
    // Teto branco característico das viaturas da Polícia Civil (como na referência)
    car.add(
      box(
        profile.roof.xEnd - profile.roof.xStart,
        0.04,
        width - 0.18,
        whiteMat,
        (profile.roof.xStart + profile.roof.xEnd) / 2,
        profile.roof.y + 0.04,
        0,
        false
      )
    );
    const doorTex = makePoliceTextTexture('POLÍCIA', '#e5e7eb', '#111827');
    const doorDecal = lambert('#ffffff', { map: doorTex });
    for (const side of [-1, 1]) {
      const decal = box(0.95, 0.24, 0.015, doorDecal, -0.05, 0.66, side * (width / 2 + 0.015), false);
      car.add(decal);
    }
    const hoodTex = makePoliceTextTexture('POLÍCIA', '#14171c', '#f3f4f6');
    const hoodGroup = new THREE.Group();
    hoodGroup.position.set(1.47, 0.778, 0);
    hoodGroup.rotation.z = -0.182;
    const hoodDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.24), lambert('#ffffff', { map: hoodTex }));
    hoodDecal.rotation.x = -Math.PI / 2;
    hoodDecal.rotation.z = Math.PI / 2;
    hoodGroup.add(hoodDecal);
    car.add(hoodGroup);
  } else if (livery === 'police_van') {
    const sideTex = makePoliceTextTexture('POLÍCIA', '#1b222c', '#f8fafc');
    const sideDecal = lambert('#ffffff', { map: sideTex });
    for (const side of [-1, 1]) {
      car.add(box(1.15, 0.22, 0.015, sideDecal, -0.35, 1.06, side * (width / 2 + 0.015), false));
    }
  }
}

/** Constrói qualquer veículo 2010 no eixo +X (frente = +X, base dos pneus = y 0). */
export function buildCarModel(spec: CarSpec): BuiltCar {
  const profile = PROFILES[spec.model];
  const livery = spec.livery ?? 'civilian';
  const car = new THREE.Group();

  const bodyMat = lambert(spec.bodyColor);
  const glassMat = lambert('#17212e');
  const darkTrim = lambert('#15181e');

  // Carroceria inferior e cabine (greenhouse)
  car.add(makeExtrudedProfile(profile.lowerPoints, profile.width, bodyMat));

  if (spec.model !== 'ducato_van') {
    car.add(makeExtrudedProfile(profile.cabinPoints, profile.width - 0.16, glassMat));
  } else {
    // Na van, o volume superior da cabine fica na frente; o baú fechado sobrepõe atrás
    car.add(makeExtrudedProfile(profile.cabinPoints, profile.width - 0.16, glassMat));
    addVanDetails(car, profile, livery, bodyMat);
  }

  // Teto e colunas na cor da carroceria
  const roofW = profile.roof.xEnd - profile.roof.xStart;
  const roofX = (profile.roof.xStart + profile.roof.xEnd) / 2;
  const roofThick = profile.roof.thickness ?? 0.055;
  car.add(box(roofW, roofThick, profile.width - 0.14, bodyMat, roofX, profile.roof.y, 0));

  for (const pillar of profile.pillars) {
    for (const side of [-1, 1]) {
      const p = box(pillar.w, pillar.h, 0.06, bodyMat, pillar.x, pillar.y, side * ((profile.width - 0.15) / 2), false);
      p.rotation.z = pillar.tiltZ;
      car.add(p);
    }
  }

  if (spec.model === 'pickup') {
    addPickupBed(car, profile.width);
  }

  addBumpersAndPlates(car, profile, spec.bodyColor);
  addWheels(car, profile);

  // Retrovisores laterais
  if (profile.mirrors) {
    const mirrorMat = spec.model === 'civic' ? bodyMat : darkTrim;
    const mh = profile.mirrors.tall ? 0.22 : 0.09;
    const md = profile.mirrors.tall ? 0.1 : 0.14;
    for (const side of [-1, 1]) {
      car.add(box(0.08, mh, md, mirrorMat, profile.mirrors.x, profile.mirrors.y, side * (profile.width / 2 + 0.05), false));
    }
  }

  // Grade frontal e entrada de ar inferior
  const { grille } = profile;
  car.add(box(0.04, grille.h, grille.w, darkTrim, grille.x, grille.y, 0, false));
  if (grille.chromeBar) {
    car.add(box(0.05, 0.03, grille.w * 0.92, lambert('#cbd5e1'), grille.x + 0.01, grille.y, 0, false));
  }
  if (grille.lowerIntake) {
    car.add(box(0.04, grille.h * 0.75, grille.w * 1.15, darkTrim, grille.x + 0.02, 0.36, 0, false));
  }

  // Faróis e lanternas (retornam os materiais para o carro do jogador acender/frear)
  const headlightMaterials: THREE.MeshBasicMaterial[] = [];
  const { headlight: hl, taillight: tl } = profile;
  for (const side of [-1, 1]) {
    const hlMat = new THREE.MeshBasicMaterial({ color: '#fff4cf' });
    headlightMaterials.push(hlMat);
    const hlMesh = box(0.05, hl.h, hl.w, hlMat, hl.x, hl.y, side * hl.zOffset, false);
    if (hl.rakeZ) hlMesh.rotation.y = -side * hl.rakeZ;
    car.add(hlMesh);
  }

  const taillightMaterial = new THREE.MeshBasicMaterial({ color: '#7f1d1d' });
  for (const side of [-1, 1]) {
    car.add(box(0.05, tl.h, tl.w, taillightMaterial, tl.x, tl.y, side * tl.zOffset, false));
  }

  if (livery !== 'civilian') {
    addPoliceLivery(car, profile, livery);
  }

  car.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) child.castShadow = true;
  });

  return { group: car, headlightMaterials, taillightMaterial };
}

/** Constrói o sedã descaracterizado dirigível do detetive (Honda New Civic 2010). */
export function buildPlayerCar(): PlayerCarRig {
  const { group: root, headlightMaterials, taillightMaterial } = buildCarModel({
    model: 'civic',
    bodyColor: '#27303d',
  });

  // Inicializa luzes apagadas (updateCarLights controla quando dirige)
  for (const mat of headlightMaterials) mat.color.set('#9ca3af');
  taillightMaterial.color.set('#5c1414');

  const headlight = new THREE.SpotLight('#fff4d2', 0, 24, Math.PI / 4.2, 0.55, 1.1);
  headlight.position.set(2.05, 0.62, 0);
  headlight.castShadow = false;
  const target = new THREE.Object3D();
  target.position.set(10, 0, 0);
  root.add(headlight, target);
  headlight.target = target;

  return {
    root,
    headlight,
    headlightMeshes: headlightMaterials,
    taillightMaterial,
  };
}
