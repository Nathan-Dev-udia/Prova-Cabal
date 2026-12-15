import * as THREE from 'three';
import {
  makeFlagTexture,
  makePixelTexture,
  makeSignTexture,
  makeTapeTexture,
  seededRandom,
} from '../render/pixelTextures';
import {
  CITY_BLOCK_CORES,
  HORIZONTAL_ROADS,
  LAMP_SPECS,
  ROAD_HALF_WIDTH,
  SIDEWALK_HEIGHT,
  STREET_BUILDINGS,
  STREET_PROPS,
  VERTICAL_ROADS,
  type BuildingSpec,
} from '../scenes/sceneData';
import { buildOfficer } from './characters';
import { buildFacade } from './facades';
import { box, cylinder, groundPlane, lambert, wirePoints } from './meshKit';

export interface ParkedVehicleRef {
  group: THREE.Group;
  baseX: number;
  baseZ: number;
  baseRotY: number;
  wobble: number;
  wobbleDirX: number;
  wobbleDirZ: number;
}

/** Partes da rua que mudam com o tempo (luzes, giroflex, janelas). */
export interface StreetBuild {
  group: THREE.Group;
  lampLights: THREE.PointLight[];
  lampPositions: THREE.Vector3[];
  lampBulbMaterial: THREE.MeshBasicMaterial;
  litWindowMaterials: THREE.MeshLambertMaterial[];
  /** Lote por lote, para esmaecer os que ficam entre a câmera e o jogador. */
  buildings: { spec: BuildingSpec; group: THREE.Group; materials: THREE.Material[] }[];
  sirens: { light: THREE.PointLight; material: THREE.MeshBasicMaterial; isRed: boolean }[];
  parkedVehicles: ParkedVehicleRef[];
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

export const DEFAULT_PLAYER_CAR_POSE: PlayerCarPose = { x: 4.5, z: 2.8, heading: 0 };

const SW = SIDEWALK_HEIGHT;
/** Altura da cruzeta dos postes, onde passa a fiação. */
const WIRE_Y = SW + 5.6;

function buildGround(group: THREE.Group): void {
  // Base escura além dos limites (some na neblina)
  group.add(groundPlane(280, 180, lambert('#11151a'), 0, -0.02, 0));

  // Asfalto molhado: Phong com brilho para refletir postes e giroflex
  const asphaltH = new THREE.MeshPhongMaterial({
    map: makePixelTexture('#2b3038', 'asphalt', 190 / 2, (ROAD_HALF_WIDTH * 2) / 2, 31),
    shininess: 45,
    specular: new THREE.Color('#4a5462'),
  });
  const asphaltV = new THREE.MeshPhongMaterial({
    map: makePixelTexture('#2b3038', 'asphalt', (ROAD_HALF_WIDTH * 2) / 2, 100 / 2, 32),
    shininess: 45,
    specular: new THREE.Color('#4a5462'),
  });
  for (const rz of HORIZONTAL_ROADS) {
    group.add(groundPlane(190, ROAD_HALF_WIDTH * 2, asphaltH, 0, 0, rz));
  }
  for (const rx of VERTICAL_ROADS) {
    group.add(groundPlane(ROAD_HALF_WIDTH * 2, 100, asphaltV, rx, 0.001, 0));
  }

  // Remendos de asfalto mais novo
  const patch = lambert('#23272e');
  for (const [px, pz, pw, pd] of [
    [-76, -1.2, 3.4, 1.5], [-56, 1.8, 2.8, 1.4], [-26, 1.5, 3, 1.4],
    [9, -1.2, 2.2, 1.8], [22, 2.4, 4, 1], [54, -1.6, 3.2, 1.4], [72, 1.2, 3.5, 1.6],
    [-42, -24, 1.8, 3.0], [42, 22, 1.8, 3.0], [-14, -44, 3.0, 1.6], [18, 44, 3.2, 1.5],
  ]) {
    group.add(groundPlane(pw, pd, patch, px, 0.003, pz));
  }

  // Poças sob postes e perto das viaturas
  const puddleMat = new THREE.MeshPhongMaterial({
    color: '#161b22',
    shininess: 90,
    specular: new THREE.Color('#5d6876'),
  });
  const rand = seededRandom(2010);
  const puddleSpots: [number, number][] = [
    [-68, 1.0], [-16.5, -1.0], [-2.0, 2.2], [14.0, -2.5], [27, 1.0],
    [58, 1.4], [76, -1.3], [-42, -18], [42, 16], [-18, -42], [22, 42],
  ];
  for (const [px, pz] of puddleSpots) {
    const puddle = groundPlane(1, 1, puddleMat, px, 0.004, pz);
    puddle.geometry.dispose();
    puddle.geometry = new THREE.CircleGeometry(1, 10);
    puddle.scale.set(1.2 + rand() * 1.2, 0.6 + rand() * 0.5, 1);
    group.add(puddle);
  }

  // Ilhas elevadas dos 6 quarteirões + calçadas externas do perímetro
  const sidewalkMat = lambert('#ffffff', {
    map: makePixelTexture('#6a6e74', 'paving', 24, 20, 41),
  });
  const curb = lambert('#8b9098');
  const blockSpecs = [
    { minX: -83.38, maxX: -46.62, minZ: -39.38, maxZ: -4.62 },
    { minX: -37.38, maxX: 37.38, minZ: -39.38, maxZ: -4.62 },
    { minX: 46.62, maxX: 83.38, minZ: -39.38, maxZ: -4.62 },
    { minX: -83.38, maxX: -46.62, minZ: 4.62, maxZ: 39.38 },
    { minX: -37.38, maxX: 37.38, minZ: 4.62, maxZ: 39.38 },
    { minX: 46.62, maxX: 83.38, minZ: 4.62, maxZ: 39.38 },
  ];
  for (const b of blockSpecs) {
    const bw = b.maxX - b.minX;
    const bd = b.maxZ - b.minZ;
    const bx = (b.minX + b.maxX) * 0.5;
    const bz = (b.minZ + b.maxZ) * 0.5;
    group.add(box(bw, SW, bd, sidewalkMat, bx, SW / 2, bz, false));
    group.add(box(bw + 0.1, SW + 0.02, 0.2, curb, bx, (SW + 0.02) / 2, b.minZ + 0.1, false));
    group.add(box(bw + 0.1, SW + 0.02, 0.2, curb, bx, (SW + 0.02) / 2, b.maxZ - 0.1, false));
    group.add(box(0.2, SW + 0.02, bd, curb, b.minX + 0.1, (SW + 0.02) / 2, bz, false));
    group.add(box(0.2, SW + 0.02, bd, curb, b.maxX - 0.1, (SW + 0.02) / 2, bz, false));
  }

  // Calçadas/muros externos em volta do bairro
  for (const side of [-1, 1]) {
    group.add(box(204, SW, 6, sidewalkMat, 0, SW / 2, side * 51.62, false));
    group.add(box(8, SW, 110, sidewalkMat, side * 96.62, SW / 2, 0, false));
  }

  // Faixas tracejadas amarelas (pulando os cruzamentos)
  const yellow = lambert('#c99a18');
  const nearVerticalRoad = (x: number) => VERTICAL_ROADS.some((rx) => Math.abs(x - rx) < ROAD_HALF_WIDTH + 1.8);
  const nearHorizontalRoad = (z: number) => HORIZONTAL_ROADS.some((rz) => Math.abs(z - rz) < ROAD_HALF_WIDTH + 1.8);

  for (const rz of HORIZONTAL_ROADS) {
    for (let x = -86; x <= 86; x += 5.5) {
      if (!nearVerticalRoad(x)) group.add(groundPlane(2.4, 0.16, yellow, x, 0.006, rz));
    }
  }
  for (const rx of VERTICAL_ROADS) {
    for (let z = -42; z <= 42; z += 5.5) {
      if (!nearHorizontalRoad(z)) group.add(groundPlane(0.16, 2.4, yellow, rx, 0.006, z));
    }
  }

  // Faixas de pedestres
  const zebra = lambert('#b9bec6');
  for (const zx of [-52, -1.5, 52]) {
    for (let z = -3.9; z <= 3.9; z += 0.9) {
      group.add(groundPlane(3.0, 0.45, zebra, zx, 0.006, z));
    }
  }

  // Bueiros na sarjeta da Rua das Acácias
  const drain = lambert('#0d1117');
  for (const gx of [-78, -60, -12, 3, -5, 24, 58, 78]) {
    group.add(groundPlane(0.9, 0.4, drain, gx, 0.007, -ROAD_HALF_WIDTH + 0.4));
    group.add(groundPlane(0.9, 0.4, drain, gx + 1, 0.007, ROAD_HALF_WIDTH - 0.4));
  }

  // Barreiras baixas nas bordas externas do mapa
  const barrierMat = lambert('#475569');
  const stripeMat = lambert('#ca8a04');
  for (const side of [-1, 1]) {
    group.add(box(188, 0.6, 0.4, barrierMat, 0, 0.3, side * 50.2));
    group.add(box(188, 0.14, 0.44, stripeMat, 0, 0.48, side * 50.2, false));
    group.add(box(0.4, 0.6, 100, barrierMat, side * 94.2, 0.3, 0));
    group.add(box(0.44, 0.14, 100, stripeMat, side * 94.2, 0.48, 0, false));
  }
}

/** Constrói os edifícios internos dos 6 quarteirões voltados para Av. Norte, Av. Sul e transversais. */
function buildCityBlockCores(group: THREE.Group, litWindowMat: THREE.MeshLambertMaterial): void {
  const rand = seededRandom(909);
  const wallPalette = ['#8f7e6c', '#7c8b99', '#a6947c', '#6e7b70', '#96766c', '#b3a792'];
  const roofMat = lambert('#6e3a28');
  const darkWin = lambert('#141b24');
  const yardWallMat = lambert('#5b554c');

  CITY_BLOCK_CORES.forEach((block, blockIdx) => {
    const bw = block.maxX - block.minX;
    const bd = block.maxZ - block.minZ;
    const cx = (block.minX + block.maxX) * 0.5;
    const cz = (block.minZ + block.maxZ) * 0.5;

    // Piso interno do quarteirão
    group.add(box(bw, 0.04, bd, yardWallMat, cx, SW + 0.02, cz, false));

    const cols = bw > 50 ? 5 : 3;
    const stepX = bw / cols;
    const rows = 2;
    const stepZ = bd / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Deixa alguns vãos como pátio arborizado para dar respiro ao quarteirão
        const bx = block.minX + stepX * (c + 0.5);
        const bz = block.minZ + stepZ * (r + 0.5);
        if ((blockIdx + r + c) % 7 === 3) {
          const treeCrown = new THREE.Mesh(
            new THREE.IcosahedronGeometry(1.4, 0),
            lambert('#294923', { flatShading: true })
          );
          treeCrown.position.set(bx, SW + 2.5, bz);
          treeCrown.castShadow = true;
          group.add(treeCrown);
          group.add(cylinder(0.18, 0.25, 2.2, 6, lambert('#4a3526'), bx, SW + 1.1, bz));
          continue;
        }

        const w = stepX - 1.0;
        const d = stepZ - 1.2;
        const h = 3.2 + Math.floor(rand() * 3) * 2.2;
        const wallColor = wallPalette[(blockIdx * 3 + r * 2 + c) % wallPalette.length];
        const wallMat = lambert(wallColor);
        group.add(box(w, h, d, wallMat, bx, SW + h / 2, bz));

        // Platibanda ou telhado simples
        if (h < 5) {
          group.add(box(w + 0.3, 0.55, d + 0.3, roofMat, bx, SW + h + 0.25, bz));
        } else {
          group.add(box(w + 0.16, 0.35, d + 0.16, lambert('#3f4650'), bx, SW + h + 0.17, bz));
        }

        // Janelas voltadas para a face externa do quarteirão
        const faceSign = r === 0 ? -1 : 1;
        const winZ = bz + faceSign * (d / 2 + 0.02);
        const floors = Math.max(1, Math.floor(h / 2.6));
        for (let f = 0; f < floors; f++) {
          for (const wx of [-w * 0.26, 0, w * 0.26]) {
            const pane = new THREE.Mesh(
              new THREE.PlaneGeometry(0.95, 0.9),
              rand() < 0.45 ? litWindowMat : darkWin
            );
            pane.position.set(bx + wx, SW + f * 2.5 + 1.5, winZ);
            if (faceSign < 0) pane.rotation.y = Math.PI;
            group.add(pane);
          }
        }
      }
    }
  });
}

/** Silhuetas de casas atrás das duas fileiras, só para dar profundidade. */
function buildBackdrop(group: THREE.Group, litMat: THREE.MeshLambertMaterial): void {
  for (const side of [-1, 1]) buildBackdropRow(group, litMat, side, side < 0 ? 77 : 78);
}

function buildBackdropRow(group: THREE.Group, litMat: THREE.MeshLambertMaterial, side: number, seed: number): void {
  const rand = seededRandom(seed);
  const bodyMat = lambert('#2a2f38');
  const roofMat = lambert('#3a2622');
  const darkWin = lambert('#12161c');
  let x = -102;
  while (x < 102) {
    const w = 5 + rand() * 4;
    const h = 3 + rand() * (rand() < 0.25 ? 6 : 2.5);
    const z = side * (56 + rand() * 2);
    const cx = x + w / 2;
    group.add(box(w - 0.3, h, 6, bodyMat, cx, h / 2, z, false));
    if (h < 6) {
      const roof = box(w, 0.25, 4.2, roofMat, cx, h + 0.7, z + 1.2, false);
      roof.rotation.x = -0.45;
      group.add(roof);
      const back = box(w, 0.25, 4.2, roofMat, cx, h + 0.7, z - 1.2, false);
      back.rotation.x = 0.45;
      group.add(back);
    }
    const floors = Math.max(1, Math.floor(h / 2.8));
    for (let f = 0; f < floors; f++) {
      for (const wx of [-w * 0.25, w * 0.25]) {
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.7), rand() < 0.3 ? litMat : darkWin);
        pane.position.set(cx + wx, f * 2.8 + 1.6, z - side * 3.01);
        if (side > 0) pane.rotation.y = Math.PI;
        group.add(pane);
      }
    }
    x += w;
  }
}

/** Fita de isolamento, cones e policiais na frente da Casa 14. */
function buildCrimeScene(group: THREE.Group): void {
  const postMat = lambert('#1f2937');
  for (const [a, b] of STREET_PROPS.tapeSegments) {
    const len = Math.abs(b - a);
    group.add(box(0.08, 0.95, 0.08, postMat, a, SW + 0.475, STREET_PROPS.tapeZ));
    group.add(box(0.08, 0.95, 0.08, postMat, b, SW + 0.475, STREET_PROPS.tapeZ));
    const tapeMat = new THREE.MeshBasicMaterial({ map: makeTapeTexture(len * 2), side: THREE.DoubleSide });
    const tape = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.08), tapeMat);
    tape.position.set((a + b) / 2, SW + 0.88, STREET_PROPS.tapeZ);
    group.add(tape);
  }

  const coneMat = lambert('#ea580c');
  const stripe = lambert('#f1f5f9');
  for (const cx of [-12.5, -5.5]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.5, 6), coneMat);
    cone.position.set(cx, SW + 0.25, -5.0);
    cone.castShadow = true;
    group.add(cone);
    group.add(box(0.3, 0.03, 0.3, coneMat, cx, SW + 0.015, -5.0, false));
    group.add(cylinder(0.1, 0.12, 0.07, 6, stripe, cx, SW + 0.3, -5.0));
  }

  for (const spot of STREET_PROPS.officers) {
    const officer = buildOfficer();
    officer.root.position.set(spot.x, SW, spot.z);
    officer.root.rotation.y = spot.facing;
    officer.leftArm.rotation.x = -0.25;
    group.add(officer.root);
  }
}

/** Postes de concreto cônicos com cruzeta, luminária e pool fixo de 8 luzes para a GPU. */
function buildLamps(
  group: THREE.Group,
  bulbMat: THREE.MeshBasicMaterial
): { lampLights: THREE.PointLight[]; lampPositions: THREE.Vector3[] } {
  const concrete = lambert('#8d8a84');
  const metal = lambert('#3b4250');
  const lampPositions: THREE.Vector3[] = [];
  LAMP_SPECS.forEach((lamp, index) => {
    group.add(cylinder(0.09, 0.16, 6.0, 6, concrete, lamp.x, SW + 3.0, lamp.z));
    const dir = lamp.armDir;
    const armX = dir === 0 ? (lamp.x > 0 && lamp.x < 42 ? 1 : lamp.x < 0 && lamp.x > -42 ? -1 : lamp.x < 0 ? 1 : -1) : 0;
    // Cruzeta perpendicular à rua, segurando a fiação
    group.add(box(dir === 0 ? 1.0 : 0.12, 0.12, dir === 0 ? 0.12 : 1.0, concrete, lamp.x, WIRE_Y, lamp.z));
    // Braço curvo da luminária, apontando para a pista
    const arm = box(
      dir === 0 ? 1.3 : 0.07,
      0.07,
      dir === 0 ? 0.07 : 1.3,
      metal,
      lamp.x + armX * 0.6,
      SW + 4.45,
      lamp.z + dir * 0.6
    );
    if (dir !== 0) arm.rotation.x = -dir * 0.18;
    else arm.rotation.z = armX * 0.18;
    group.add(arm);
    group.add(
      box(
        dir === 0 ? 0.5 : 0.28,
        0.12,
        dir === 0 ? 0.28 : 0.5,
        lambert('#1f2530'),
        lamp.x + armX * 1.2,
        SW + 4.3,
        lamp.z + dir * 1.2
      )
    );
    const bulb = new THREE.Mesh(new THREE.PlaneGeometry(dir === 0 ? 0.34 : 0.2, dir === 0 ? 0.2 : 0.34), bulbMat);
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(lamp.x + armX * 1.2, SW + 4.23, lamp.z + dir * 1.2);
    group.add(bulb);

    if (index === 2) {
      // Transformador cinza pendurado perto da Casa 14
      group.add(cylinder(0.32, 0.32, 0.9, 8, lambert('#6b7280'), lamp.x, SW + 4.9, lamp.z - dir * 0.4));
      group.add(box(0.5, 0.06, 0.5, metal, lamp.x, SW + 5.37, lamp.z - dir * 0.4));
    }

    lampPositions.push(new THREE.Vector3(lamp.x + armX * 1.2, SW + 3.95, lamp.z + dir * 1.2));
  });

  const lampLights: THREE.PointLight[] = [];
  for (let i = 0; i < Math.min(8, lampPositions.length); i++) {
    const light = new THREE.PointLight('#ffbe6b', 0, 24, 1.1);
    light.position.copy(lampPositions[i]);
    group.add(light);
    lampLights.push(light);
  }
  return { lampLights, lampPositions };
}

interface CarColors {
  body: string;
  /** Portas brancas da viatura da Polícia Civil. */
  doorBand?: string;
}

/** Carro low-poly ao longo do eixo x. Hatch é mais curto e com traseira reta. */
function buildCar(kind: 'sedan' | 'hatch' | 'van', colors: CarColors): THREE.Group {
  const car = new THREE.Group();
  const isVan = kind === 'van';
  const length = isVan ? 4.6 : kind === 'hatch' ? 3.7 : 4.2;
  const width = isVan ? 2.0 : 1.75;
  const bodyMat = lambert(colors.body);
  const glass = lambert('#1d2633');

  const bodyH = isVan ? 1.5 : 0.6;
  car.add(box(length, bodyH, width, bodyMat, 0, 0.32 + bodyH / 2, 0));
  if (isVan) {
    car.add(box(length + 0.02, 0.22, width + 0.02, lambert('#1e293b'), 0, 1.05, 0));
    car.add(box(1.1, 0.7, width - 0.1, glass, length / 2 - 0.4, 1.5, 0));
  } else {
    if (colors.doorBand) car.add(box(1.9, 0.36, width + 0.02, lambert(colors.doorBand), 0, 0.62, 0));
    const cabinL = kind === 'hatch' ? 2.0 : 2.1;
    const cabinX = kind === 'hatch' ? -0.35 : -0.2;
    car.add(box(cabinL, 0.5, width - 0.18, glass, cabinX, 1.17, 0));
    car.add(box(cabinL - 0.1, 0.07, width - 0.22, bodyMat, cabinX, 1.45, 0));
    // Colunas na cor da carroceria
    for (const px of [cabinX - cabinL / 2 + 0.06, cabinX + cabinL / 2 - 0.06]) {
      car.add(box(0.1, 0.5, width - 0.16, bodyMat, px, 1.17, 0, false));
    }
  }

  // Para-choques e rodas
  const bumper = lambert('#1b1d21');
  car.add(box(0.12, 0.2, width, bumper, length / 2 + 0.04, 0.42, 0, false));
  car.add(box(0.12, 0.2, width, bumper, -length / 2 - 0.04, 0.42, 0, false));
  const wheelMat = lambert('#0b0c0e');
  const hubMat = lambert('#9ca3af');
  const wheelGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.22, 8);
  for (const wx of [-length * 0.32, length * 0.32]) {
    for (const wz of [-width / 2, width / 2]) {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.33, wz);
      car.add(wheel);
      car.add(box(0.2, 0.2, 0.02, hubMat, wx, 0.33, wz + Math.sign(wz) * 0.115, false));
    }
  }

  // Faróis, lanternas e placas cinzas (padrão de 2010)
  const headMat = new THREE.MeshBasicMaterial({ color: '#fff4cf' });
  const tailMat = new THREE.MeshBasicMaterial({ color: '#7f1d1d' });
  for (const wz of [-width * 0.33, width * 0.33]) {
    car.add(box(0.04, 0.14, 0.3, headMat, length / 2 + 0.01, 0.66, wz, false));
    car.add(box(0.04, 0.14, 0.26, tailMat, -length / 2 - 0.01, 0.7, wz, false));
  }
  const plateMat = lambert('#9ca3af');
  car.add(box(0.03, 0.14, 0.4, plateMat, length / 2 + 0.11, 0.42, 0, false));
  car.add(box(0.03, 0.14, 0.4, plateMat, -length / 2 - 0.11, 0.42, 0, false));
  car.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) child.castShadow = true;
  });
  return car;
}

/** Constrói o sedã descaracterizado dirigível do detetive (frente local = +x). */
export function buildPlayerCar(): PlayerCarRig {
  const root = buildCar('sedan', { body: '#2b3442' });

  const headlight = new THREE.SpotLight('#fff4d2', 0, 24, Math.PI / 4.2, 0.55, 1.1);
  headlight.position.set(2.0, 0.72, 0);
  headlight.castShadow = false;
  const target = new THREE.Object3D();
  target.position.set(10, 0, 0);
  root.add(headlight, target);
  headlight.target = target;

  const headlightMeshes: THREE.MeshBasicMaterial[] = [];
  for (const sz of [-0.58, 0.58]) {
    const mat = new THREE.MeshBasicMaterial({ color: '#9ca3af' });
    headlightMeshes.push(mat);
    root.add(box(0.05, 0.14, 0.28, mat, 2.12, 0.66, sz, false));
  }

  const taillightMaterial = new THREE.MeshBasicMaterial({ color: '#5c1414' });
  for (const sz of [-0.58, 0.58]) {
    root.add(box(0.05, 0.14, 0.26, taillightMaterial, -2.12, 0.7, sz, false));
  }

  return { root, headlight, headlightMeshes, taillightMaterial };
}

/** Viatura com giroflex vermelho/azul. */
function buildPoliceVehicle(
  group: THREE.Group,
  x: number,
  z: number,
  kind: 'sedan' | 'van',
  sirens: StreetBuild['sirens'],
  parkedVehicles: ParkedVehicleRef[]
): void {
  const isVan = kind === 'van';
  const car = isVan
    ? buildCar('van', { body: '#cfd5db' })
    : buildCar('sedan', { body: '#14171c', doorBand: '#e5e7eb' });
  car.position.set(x, 0, z);
  car.rotation.order = 'YXZ';

  const barY = isVan ? 1.92 : 1.56;
  const barX = isVan ? 1.6 : -0.2;
  const redMat = new THREE.MeshBasicMaterial({ color: '#ff2a2a' });
  const blueMat = new THREE.MeshBasicMaterial({ color: '#2a6bff' });
  car.add(box(0.35, 0.12, 0.5, redMat, barX, barY, -0.28, false));
  car.add(box(0.35, 0.12, 0.5, blueMat, barX, barY, 0.28, false));
  group.add(car);

  parkedVehicles.push({
    group: car,
    baseX: x,
    baseZ: z,
    baseRotY: 0,
    wobble: 0,
    wobbleDirX: 0,
    wobbleDirZ: 0,
  });

  const redLight = new THREE.PointLight('#ff2020', 0, 11, 1.2);
  redLight.position.set(x + barX, barY + 0.3, z - 0.4);
  const blueLight = new THREE.PointLight('#2a5bff', 0, 11, 1.2);
  blueLight.position.set(x + barX, barY + 0.3, z + 0.4);
  group.add(redLight, blueLight);
  sirens.push({ light: redLight, material: redMat, isRed: true });
  sirens.push({ light: blueLight, material: blueMat, isRed: false });
}

function buildParkedCars(group: THREE.Group, parkedVehicles: ParkedVehicleRef[]): void {
  for (const spec of STREET_PROPS.parkedCars) {
    const car = buildCar(spec.kind, { body: spec.color });
    car.position.set(spec.x, 0, spec.z);
    // Mão de direção: estacionado no sentido do tráfego de cada lado
    const rotY = spec.z < 0 && Math.abs(spec.z) < 20 ? Math.PI : spec.z < -20 ? Math.PI : 0;
    car.rotation.order = 'YXZ';
    car.rotation.y = rotY;
    group.add(car);
    parkedVehicles.push({
      group: car,
      baseX: spec.x,
      baseZ: spec.z,
      baseRotY: rotY,
      wobble: 0,
      wobbleDirX: 0,
      wobbleDirZ: 0,
    });
  }
}

/** Árvores low-poly com canteiro de terra na calçada. */
function buildTrees(group: THREE.Group): void {
  const rand = seededRandom(5);
  const trunk = lambert('#4a3526');
  const dirt = lambert('#2b241d');
  const leaves = [
    lambert('#24401f', { flatShading: true }),
    lambert('#2d4d24', { flatShading: true }),
    lambert('#1d3519', { flatShading: true }),
  ];
  for (const tree of STREET_PROPS.trees) {
    group.add(groundPlane(0.9, 0.9, dirt, tree.x, SW + 0.004, tree.z));
    const height = 2.2 + rand() * 0.6;
    const t = cylinder(0.09, 0.14, height, 6, trunk, tree.x, SW + height / 2, tree.z);
    t.rotation.z = (rand() - 0.5) * 0.12;
    group.add(t);
    for (let i = 0; i < 3; i++) {
      const r = 0.75 + rand() * 0.45;
      const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), leaves[i % 3]);
      blob.position.set(
        tree.x + (rand() - 0.5) * 0.9,
        SW + height + 0.2 + rand() * 0.6,
        tree.z + (rand() - 0.5) * 0.7
      );
      blob.scale.y = 0.75;
      blob.castShadow = true;
      group.add(blob);
    }
  }
}

function buildStreetFurniture(group: THREE.Group): void {
  // Placa azul com o nome da rua
  const { streetSign } = STREET_PROPS;
  const pole = lambert('#4b5563');
  group.add(cylinder(0.04, 0.04, 2.7, 6, pole, streetSign.x, SW + 1.35, streetSign.z));
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 0.32),
    lambert('#ffffff', { map: makeSignTexture(streetSign.text, '#1d4ed8', '#f8fafc', '#f8fafc'), side: THREE.DoubleSide })
  );
  plate.position.set(streetSign.x + 0.6, SW + 2.55, streetSign.z);
  group.add(plate);

  // Lixeira laranja de calçada
  const { trashBin } = STREET_PROPS;
  group.add(cylinder(0.035, 0.035, 0.9, 5, pole, trashBin.x, SW + 0.45, trashBin.z));
  group.add(cylinder(0.24, 0.2, 0.5, 8, lambert('#ea7a17'), trashBin.x, SW + 0.95, trashBin.z));

  // Mesas e cadeiras de plástico na frente do bar
  const red = lambert('#b91c1c');
  const crate = lambert('#ca8a04');
  for (const t of STREET_PROPS.barTables) {
    group.add(box(0.75, 0.04, 0.75, red, t.x, SW + 0.72, t.z));
    for (const [lx, lz] of [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]]) {
      group.add(box(0.05, 0.7, 0.05, red, t.x + lx, SW + 0.35, t.z + lz, false));
    }
    for (const [cx, cz] of [[-0.75, 0], [0.75, 0]]) {
      group.add(box(0.42, 0.05, 0.42, red, t.x + cx, SW + 0.44, t.z + cz));
      group.add(box(0.05, 0.42, 0.42, red, t.x + cx + Math.sign(cx) * 0.2, SW + 0.68, t.z + cz, false));
      for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) {
        group.add(box(0.04, 0.44, 0.04, red, t.x + cx + lx, SW + 0.22, t.z + cz + lz, false));
      }
    }
    // Garrafas sobre a mesa
    group.add(cylinder(0.035, 0.035, 0.24, 5, lambert('#3f2a14'), t.x - 0.1, SW + 0.86, t.z));
    group.add(cylinder(0.035, 0.035, 0.24, 5, lambert('#3f2a14'), t.x + 0.12, SW + 0.86, t.z + 0.1));
  }
  const firstTable = STREET_PROPS.barTables[0];
  group.add(box(0.45, 0.3, 0.32, crate, firstTable.x + 1.6, SW + 0.15, firstTable.z + 0.5));

  // Mastro com a bandeira na frente da delegacia
  const { flagpole } = STREET_PROPS;
  group.add(cylinder(0.04, 0.05, 6.0, 6, lambert('#d1d5db'), flagpole.x, SW + 3.0, flagpole.z));
  group.add(box(0.5, 0.3, 0.5, lambert('#9ca3af'), flagpole.x, SW + 0.15, flagpole.z));
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.98, 4, 1),
    lambert('#ffffff', { map: makeFlagTexture(), side: THREE.DoubleSide })
  );
  // Ondulação leve no tecido
  const positions = flag.geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    positions.setZ(i, Math.sin((positions.getX(i) + 0.7) * 3.5) * 0.08);
  }
  flag.position.set(flagpole.x + 0.72, SW + 5.4, flagpole.z);
  group.add(flag);

  // Pilhas de pneus na porta da oficina
  const tireMat = lambert('#111214');
  for (const stack of STREET_PROPS.tireStacks) {
    const count = 3 + Math.round(Math.abs(stack.x) % 2);
    for (let i = 0; i < count; i++) {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.11, 5, 10), tireMat);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(stack.x + (i % 2) * 0.03, SW + 0.11 + i * 0.21, stack.z);
      tire.castShadow = true;
      group.add(tire);
    }
  }
}

function buildPayphone(group: THREE.Group): void {
  const { x, z } = STREET_PROPS.payphone;
  group.add(box(0.12, 1.9, 0.12, lambert('#4b5563'), x, SW + 0.95, z));
  // "Orelhão": concha de fibra laranja
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6),
    lambert('#d9822b', { side: THREE.DoubleSide })
  );
  shell.scale.set(1, 1.15, 1);
  shell.position.set(x, SW + 1.55, z + 0.05);
  shell.rotation.x = -0.2;
  shell.castShadow = true;
  group.add(shell);
  group.add(box(0.25, 0.4, 0.15, lambert('#1f2937'), x, SW + 1.35, z + 0.15));
}

function buildWires(group: THREE.Group): void {
  const wireMat = new THREE.LineBasicMaterial({ color: '#0a0c10' });
  const addWire = (a: THREE.Vector3, b: THREE.Vector3, sag: number) => {
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePoints(a, b, sag)), wireMat));
  };

  // Fiação ao longo das calçadas da Rua das Acácias
  for (const side of [-1, 1]) {
    const poles = LAMP_SPECS.filter((l) => l.z === side * 4.9).map((l) => l.x).sort((a, b) => a - b);
    const xs = [-84, ...poles, 84];
    for (let i = 0; i < xs.length - 1; i++) {
      for (const dz of [-0.45, 0, 0.45]) {
        addWire(
          new THREE.Vector3(xs[i], WIRE_Y + 0.06, side * 4.9 + dz),
          new THREE.Vector3(xs[i + 1], WIRE_Y + 0.06, side * 4.9 + dz),
          0.7
        );
      }
    }
  }

  // Cruzando a rua entre postes
  addWire(new THREE.Vector3(-24, WIRE_Y, -4.9), new THREE.Vector3(-15.5, WIRE_Y, 4.9), 0.8);
  addWire(new THREE.Vector3(-2, WIRE_Y, -4.9), new THREE.Vector3(4.5, WIRE_Y, 4.9), 0.8);
  addWire(new THREE.Vector3(15, WIRE_Y, -4.9), new THREE.Vector3(21.5, WIRE_Y, 4.9), 0.8);
  // Ramais do poste até as fachadas
  addWire(new THREE.Vector3(-24, WIRE_Y - 0.1, -4.9), new THREE.Vector3(-9, SW + 3.2, -8), 0.3);
  addWire(new THREE.Vector3(-2, WIRE_Y - 0.1, -4.9), new THREE.Vector3(-0.75, SW + 4.8, -8), 0.3);
  addWire(new THREE.Vector3(15, WIRE_Y - 0.1, -4.9), new THREE.Vector3(14.75, SW + 3.2, -8), 0.4);
  addWire(new THREE.Vector3(-15.5, WIRE_Y - 0.1, 4.9), new THREE.Vector3(-21, SW + 3.8, 8), 0.4);
  addWire(new THREE.Vector3(4.5, WIRE_Y - 0.1, 4.9), new THREE.Vector3(-3, SW + 3.6, 8), 0.3);
  addWire(new THREE.Vector3(21.5, WIRE_Y - 0.1, 4.9), new THREE.Vector3(16, SW + 5.0, 8), 0.3);
}

/** Monta toda a Rua das Acácias (estática + luzes animáveis). */
export function buildStreet(): StreetBuild {
  const group = new THREE.Group();
  const rand = seededRandom(14);

  buildGround(group);

  const litWindowMaterials: THREE.MeshLambertMaterial[] = [];
  const buildings: StreetBuild['buildings'] = [];
  for (const spec of STREET_BUILDINGS) {
    // Materiais próprios por lote: o esmaecimento de um não afeta os outros
    const facade = buildFacade(spec, rand);
    litWindowMaterials.push(facade.litWindowMaterial);
    group.add(facade.group);

    const materials = new Set<THREE.Material>();
    facade.group.traverse((child) => {
      const mat = (child as THREE.Mesh).material;
      if (Array.isArray(mat)) mat.forEach((m) => materials.add(m));
      else if (mat) materials.add(mat);
    });
    buildings.push({ spec, group: facade.group, materials: [...materials] });
  }

  const backdropLit = lambert('#2a2418', { emissive: new THREE.Color('#ffbf66'), emissiveIntensity: 0 });
  litWindowMaterials.push(backdropLit);
  buildCityBlockCores(group, backdropLit);
  buildBackdrop(group, backdropLit);

  buildCrimeScene(group);

  const lampBulbMaterial = new THREE.MeshBasicMaterial({ color: '#ffd28a' });
  const { lampLights, lampPositions } = buildLamps(group, lampBulbMaterial);

  const sirens: StreetBuild['sirens'] = [];
  const parkedVehicles: ParkedVehicleRef[] = [];
  buildPoliceVehicle(group, STREET_PROPS.policeSedan.x, STREET_PROPS.policeSedan.z, 'sedan', sirens, parkedVehicles);
  buildPoliceVehicle(group, STREET_PROPS.policeVan.x, STREET_PROPS.policeVan.z, 'van', sirens, parkedVehicles);
  buildParkedCars(group, parkedVehicles);
  buildTrees(group);
  buildStreetFurniture(group);
  buildPayphone(group);
  buildWires(group);

  return { group, lampLights, lampPositions, lampBulbMaterial, litWindowMaterials, buildings, sirens, parkedVehicles };
}
