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
  getCityBlockCoreCells,
  HORIZONTAL_ROADS,
  LAMP_SPECS,
  ROAD_HALF_WIDTH,
  SIDEWALK_HEIGHT,
  STREET_BUILDINGS,
  STREET_PROPS,
  STREET_WORLD_BOUNDS,
  VERTICAL_ROADS,
  type BuildingSpec,
} from '../scenes/sceneData';
import { buildOfficer } from './characters';
import { buildFacade } from './facades';
import { box, cylinder, groundPlane, lambert, wirePoints } from './meshKit';
import {
  buildCarModel,
  buildPlayerCar,
  DEFAULT_PLAYER_CAR_POSE,
  type ParkedVehicleRef,
  type PlayerCarPose,
  type PlayerCarRig,
} from './vehicles';

export { buildPlayerCar, DEFAULT_PLAYER_CAR_POSE, type ParkedVehicleRef, type PlayerCarPose, type PlayerCarRig };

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

const SW = SIDEWALK_HEIGHT;
/** Altura da cruzeta dos postes, onde passa a fiação. */
const WIRE_Y = SW + 5.6;

function buildGround(group: THREE.Group): void {
  const worldW = STREET_WORLD_BOUNDS.maxX - STREET_WORLD_BOUNDS.minX;
  const worldD = STREET_WORLD_BOUNDS.maxZ - STREET_WORLD_BOUNDS.minZ;
  const centerX = (STREET_WORLD_BOUNDS.minX + STREET_WORLD_BOUNDS.maxX) * 0.5;
  const centerZ = (STREET_WORLD_BOUNDS.minZ + STREET_WORLD_BOUNDS.maxZ) * 0.5;

  // Base escura além dos limites (some na neblina)
  group.add(groundPlane(worldW + 90, worldD + 90, lambert('#11151a'), centerX, -0.02, centerZ));

  // Asfalto fosco (Lambert): evita brilho especular direcional variando ao girar a câmera
  const asphaltH = lambert('#ffffff', {
    map: makePixelTexture('#2b3038', 'asphalt', worldW / 2, (ROAD_HALF_WIDTH * 2) / 2, 31),
  });
  const asphaltV = lambert('#ffffff', {
    map: makePixelTexture('#2b3038', 'asphalt', (ROAD_HALF_WIDTH * 2) / 2, worldD / 2, 32),
  });
  for (const rz of HORIZONTAL_ROADS) {
    group.add(groundPlane(worldW + 2, ROAD_HALF_WIDTH * 2, asphaltH, centerX, 0, rz));
  }
  for (const rx of VERTICAL_ROADS) {
    group.add(groundPlane(ROAD_HALF_WIDTH * 2, worldD, asphaltV, rx, 0.001, centerZ));
  }

  // Remendos de asfalto mais novo
  const patch = lambert('#23272e');
  for (const [px, pz, pw, pd] of [
    [-76, -1.2, 3.4, 1.5], [-56, 1.8, 2.8, 1.4], [-26, 1.5, 3, 1.4],
    [9, -1.2, 2.2, 1.8], [22, 2.4, 4, 1], [54, -1.6, 3.2, 1.4], [72, 1.2, 3.5, 1.6],
    [-42, -24, 1.8, 3.0], [42, 22, 1.8, 3.0], [-14, -44, 3.0, 1.6], [18, 44, 3.2, 1.5],
    [-64, -45.2, 3.2, 1.4], [24, -42.8, 2.8, 1.5], [-42, -68, 1.8, 3.0], [42, -62, 1.8, 3.0],
  ]) {
    group.add(groundPlane(pw, pd, patch, px, 0.003, pz));
  }

  // Poças sob postes e perto das viaturas
  const puddleMat = new THREE.MeshPhongMaterial({
    color: '#161b22',
    shininess: 40,
    specular: new THREE.Color('#2a323c'),
  });
  const rand = seededRandom(2010);
  const puddleSpots: [number, number][] = [
    [-68, 1.0], [-16.5, -1.0], [-2.0, 2.2], [14.0, -2.5], [27, 1.0],
    [58, 1.4], [76, -1.3], [-42, -18], [42, 16], [-18, -42], [22, 42],
    [-58, -43.5], [8, -45.5], [62, -43.2], [-10, -87.2],
  ];
  for (const [px, pz] of puddleSpots) {
    const puddle = groundPlane(1, 1, puddleMat, px, 0.004, pz);
    puddle.geometry.dispose();
    puddle.geometry = new THREE.CircleGeometry(1, 10);
    puddle.scale.set(1.2 + rand() * 1.2, 0.6 + rand() * 0.5, 1);
    group.add(puddle);
  }

  // Ilhas elevadas geradas dinamicamente para todos os quarteirões da grade
  const sidewalkMat = lambert('#ffffff', {
    map: makePixelTexture('#6a6e74', 'paving', 24, 20, 41),
  });
  const curb = lambert('#8b9098');
  for (let r = 0; r < HORIZONTAL_ROADS.length - 1; r++) {
    for (let c = 0; c < VERTICAL_ROADS.length - 1; c++) {
      const minX = VERTICAL_ROADS[c] + ROAD_HALF_WIDTH;
      const maxX = VERTICAL_ROADS[c + 1] - ROAD_HALF_WIDTH;
      const minZ = HORIZONTAL_ROADS[r] + ROAD_HALF_WIDTH;
      const maxZ = HORIZONTAL_ROADS[r + 1] - ROAD_HALF_WIDTH;
      const bw = maxX - minX;
      const bd = maxZ - minZ;
      const bx = (minX + maxX) * 0.5;
      const bz = (minZ + maxZ) * 0.5;
      group.add(box(bw, SW, bd, sidewalkMat, bx, SW / 2, bz, false));
      group.add(box(bw + 0.1, SW + 0.02, 0.2, curb, bx, (SW + 0.02) / 2, minZ + 0.1, false));
      group.add(box(bw + 0.1, SW + 0.02, 0.2, curb, bx, (SW + 0.02) / 2, maxZ - 0.1, false));
      group.add(box(0.2, SW + 0.02, bd, curb, minX + 0.1, (SW + 0.02) / 2, bz, false));
      group.add(box(0.2, SW + 0.02, bd, curb, maxX - 0.1, (SW + 0.02) / 2, bz, false));
    }
  }

  // Calçadas externas em volta da cidade
  group.add(box(worldW + 16, SW, 6, sidewalkMat, centerX, SW / 2, STREET_WORLD_BOUNDS.minZ - 1.62, false));
  group.add(box(worldW + 16, SW, 6, sidewalkMat, centerX, SW / 2, STREET_WORLD_BOUNDS.maxZ + 1.62, false));
  group.add(box(8, SW, worldD + 12, sidewalkMat, STREET_WORLD_BOUNDS.minX - 2.62, SW / 2, centerZ, false));
  group.add(box(8, SW, worldD + 12, sidewalkMat, STREET_WORLD_BOUNDS.maxX + 2.62, SW / 2, centerZ, false));

  // Faixas tracejadas amarelas (pulando os cruzamentos)
  const yellow = lambert('#c99a18');
  const nearVerticalRoad = (x: number) => VERTICAL_ROADS.some((rx) => Math.abs(x - rx) < ROAD_HALF_WIDTH + 1.8);
  const nearHorizontalRoad = (z: number) => HORIZONTAL_ROADS.some((rz) => Math.abs(z - rz) < ROAD_HALF_WIDTH + 1.8);

  for (const rz of HORIZONTAL_ROADS) {
    for (let x = STREET_WORLD_BOUNDS.minX + 8; x <= STREET_WORLD_BOUNDS.maxX - 8; x += 5.5) {
      if (!nearVerticalRoad(x)) group.add(groundPlane(2.4, 0.16, yellow, x, 0.006, rz));
    }
  }
  for (const rx of VERTICAL_ROADS) {
    for (let z = STREET_WORLD_BOUNDS.minZ + 8; z <= STREET_WORLD_BOUNDS.maxZ - 8; z += 5.5) {
      if (!nearHorizontalRoad(z)) group.add(groundPlane(0.16, 2.4, yellow, rx, 0.006, z));
    }
  }

  // Faixas de pedestres (Rua das Acácias e Av. das Torres)
  const zebra = lambert('#b9bec6');
  for (const rz of [0, -44]) {
    for (const zx of [-52, -1.5, 52]) {
      for (let z = -3.9; z <= 3.9; z += 0.9) {
        group.add(groundPlane(3.0, 0.45, zebra, zx, 0.006, rz + z));
      }
    }
  }

  // Bueiros na sarjeta da Rua das Acácias e Av. das Torres
  const drain = lambert('#0d1117');
  for (const rz of [0, -44]) {
    for (const gx of [-78, -60, -12, 3, -5, 24, 58, 78]) {
      group.add(groundPlane(0.9, 0.4, drain, gx, 0.007, rz - ROAD_HALF_WIDTH + 0.4));
      group.add(groundPlane(0.9, 0.4, drain, gx + 1, 0.007, rz + ROAD_HALF_WIDTH - 0.4));
    }
  }

  // Barreiras baixas nas bordas externas do mapa
  const barrierMat = lambert('#475569');
  const stripeMat = lambert('#ca8a04');
  for (const bz of [STREET_WORLD_BOUNDS.minZ - 0.2, STREET_WORLD_BOUNDS.maxZ + 0.2]) {
    group.add(box(worldW, 0.6, 0.4, barrierMat, centerX, 0.3, bz));
    group.add(box(worldW, 0.14, 0.44, stripeMat, centerX, 0.48, bz, false));
  }
  for (const bx of [STREET_WORLD_BOUNDS.minX - 0.2, STREET_WORLD_BOUNDS.maxX + 0.2]) {
    group.add(box(0.4, 0.6, worldD, barrierMat, bx, 0.3, centerZ));
    group.add(box(0.44, 0.14, worldD, stripeMat, bx, 0.48, centerZ, false));
  }
}

/** Constrói Praça Central (park) e edifícios internos dos quarteirões urbanos/industriais. */
function buildCityBlockCores(group: THREE.Group, litWindowMat: THREE.MeshLambertMaterial): void {
  const rand = seededRandom(909);
  const wallPalette = ['#8f7e6c', '#7c8b99', '#a6947c', '#6e7b70', '#96766c', '#b3a792'];
  const industrialWallPalette = ['#4b5563', '#52525b', '#5c534c', '#3f4b57'];
  const roofMat = lambert('#6e3a28');
  const indRoofMat = lambert('#323842');
  const darkWin = lambert('#141b24');
  const yardWallMat = lambert('#5b554c');

  CITY_BLOCK_CORES.forEach((block) => {
    const bw = block.maxX - block.minX;
    const bd = block.maxZ - block.minZ;
    const cx = (block.minX + block.maxX) * 0.5;
    const cz = (block.minZ + block.maxZ) * 0.5;

    if (block.kind === 'park') {
      // Praça Central: gramado, caminhos em cruz, chafariz central, bancos e árvores
      const grassMat = lambert('#ffffff', {
        map: makePixelTexture('#2e4a2b', 'grass', bw / 3, bd / 3, 55),
      });
      const pathMat = lambert('#9ca3af');
      group.add(box(bw, 0.05, bd, grassMat, cx, SW + 0.025, cz, false));
      group.add(box(bw, 0.07, 3.2, pathMat, cx, SW + 0.035, cz, false));
      group.add(box(3.2, 0.07, bd, pathMat, cx, SW + 0.035, cz, false));
      group.add(cylinder(5.5, 5.5, 0.09, 12, pathMat, cx, SW + 0.045, cz));

      // Chafariz central
      const stoneMat = lambert('#cbd5e1');
      const waterMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
      group.add(cylinder(2.6, 2.8, 0.55, 12, stoneMat, cx, SW + 0.28, cz));
      group.add(cylinder(2.2, 2.2, 0.14, 12, waterMat, cx, SW + 0.52, cz));
      group.add(cylinder(0.42, 0.58, 1.35, 8, stoneMat, cx, SW + 1.0, cz));
      group.add(cylinder(0.95, 0.45, 0.28, 10, stoneMat, cx, SW + 1.65, cz));
      group.add(cylinder(0.8, 0.8, 0.08, 10, waterMat, cx, SW + 1.78, cz));

      // 4 bancos voltados para o chafariz
      const benchMat = lambert('#5c4033');
      for (const [bx, bz, rot] of [
        [-6.2, -3.5, Math.PI / 4],
        [6.2, -3.5, -Math.PI / 4],
        [-6.2, 3.5, -Math.PI / 4],
        [6.2, 3.5, Math.PI / 4],
      ]) {
        const seat = box(2.1, 0.45, 0.55, benchMat, cx + bx, SW + 0.22, cz + bz);
        seat.rotation.y = rot;
        group.add(seat);
      }

      // Árvores no perímetro da praça
      const trunkMat = lambert('#4a3526');
      const leafMats = [
        lambert('#294923', { flatShading: true }),
        lambert('#355e2c', { flatShading: true }),
      ];
      const treeSpots: [number, number][] = [
        [-29, -6.5], [-19, -7.2], [-10, -6.5], [10, -6.5], [19, -7.2], [29, -6.5],
        [-29, 6.5], [-19, 7.2], [-10, 6.5], [10, 6.5], [19, 7.2], [29, 6.5],
      ];
      treeSpots.forEach(([tx, tz], i) => {
        const crown = new THREE.Mesh(
          new THREE.IcosahedronGeometry(1.75 + (i % 2) * 0.35, 0),
          leafMats[i % 2]
        );
        crown.position.set(cx + tx, SW + 3.0, cz + tz);
        crown.castShadow = true;
        group.add(crown);
        group.add(cylinder(0.2, 0.28, 2.5, 6, trunkMat, cx + tx, SW + 1.25, cz + tz));
      });
      return;
    }

    // Piso interno do quarteirão
    group.add(box(bw, 0.04, bd, yardWallMat, cx, SW + 0.02, cz, false));
  });

  for (const cell of getCityBlockCoreCells()) {
    const { blockIdx, r, c, bx, bz, w, d, isTree } = cell;
    const isIndustrial = CITY_BLOCK_CORES[blockIdx]?.kind === 'industrial';
    if (isTree) {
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

    const h = isIndustrial ? 4.4 + Math.floor(rand() * 2) * 1.8 : 3.2 + Math.floor(rand() * 3) * 2.2;
    const palette = isIndustrial ? industrialWallPalette : wallPalette;
    const wallColor = palette[(blockIdx * 3 + r * 2 + c) % palette.length];
    const wallMat = lambert(wallColor);
    group.add(box(w, h, d, wallMat, bx, SW + h / 2, bz));

    // Platibanda ou telhado simples
    if (isIndustrial) {
      group.add(box(w + 0.2, 0.35, d + 0.2, indRoofMat, bx, SW + h + 0.17, bz));
    } else if (h < 5) {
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
          new THREE.PlaneGeometry(0.95, isIndustrial ? 0.55 : 0.9),
          rand() < 0.45 ? litWindowMat : darkWin
        );
        pane.position.set(bx + wx, SW + f * 2.5 + (isIndustrial ? h - 1.2 : 1.5), winZ);
        if (faceSign < 0) pane.rotation.y = Math.PI;
        group.add(pane);
      }
    }
  }
}

/** Silhuetas de casas atrás das fileiras norte e sul, só para dar profundidade. */
function buildBackdrop(group: THREE.Group, litMat: THREE.MeshLambertMaterial): void {
  buildBackdropRow(group, litMat, STREET_WORLD_BOUNDS.minZ - 6, -1, 77);
  buildBackdropRow(group, litMat, STREET_WORLD_BOUNDS.maxZ + 6, 1, 78);
}

function buildBackdropRow(
  group: THREE.Group,
  litMat: THREE.MeshLambertMaterial,
  baseZ: number,
  side: number,
  seed: number
): void {
  const rand = seededRandom(seed);
  const bodyMat = lambert('#2a2f38');
  const roofMat = lambert('#3a2622');
  const darkWin = lambert('#12161c');
  let x = -102;
  while (x < 102) {
    const w = 5 + rand() * 4;
    const h = 3 + rand() * (rand() < 0.25 ? 6 : 2.5);
    const z = baseZ + side * (rand() * 2);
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
  for (let i = 0; i < Math.min(10, lampPositions.length); i++) {
    const light = new THREE.PointLight('#ffbe6b', 0, 14, 2.0);
    light.position.copy(lampPositions[i]);
    group.add(light);
    lampLights.push(light);
  }
  return { lampLights, lampPositions };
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
  const { group: car } = isVan
    ? buildCarModel({ model: 'ducato_van', bodyColor: '#cfd5db', livery: 'police_van' })
    : buildCarModel({ model: 'corsa_sedan', bodyColor: '#14171c', livery: 'police_sedan' });
  car.position.set(x, 0, z);
  car.rotation.order = 'YXZ';

  const barY = isVan ? 2.0 : 1.52;
  const barX = isVan ? 0.85 : -0.24;
  const redMat = new THREE.MeshBasicMaterial({ color: '#ff2a2a' });
  const blueMat = new THREE.MeshBasicMaterial({ color: '#2a6bff' });
  // Suporte central do giroflex
  car.add(box(0.32, 0.06, 0.24, lambert('#1e293b'), barX, barY - 0.03, 0, false));
  car.add(box(0.34, 0.11, 0.42, redMat, barX, barY + 0.02, -0.32, false));
  car.add(box(0.34, 0.11, 0.42, blueMat, barX, barY + 0.02, 0.32, false));
  car.add(box(0.32, 0.11, 0.22, lambert('#e5e7eb'), barX, barY + 0.02, 0, false));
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
  redLight.position.set(x + barX, barY + 0.32, z - 0.4);
  const blueLight = new THREE.PointLight('#2a5bff', 0, 11, 1.2);
  blueLight.position.set(x + barX, barY + 0.32, z + 0.4);
  group.add(redLight, blueLight);
  sirens.push({ light: redLight, material: redMat, isRed: true });
  sirens.push({ light: blueLight, material: blueMat, isRed: false });
}

function buildParkedCars(group: THREE.Group, parkedVehicles: ParkedVehicleRef[]): void {
  for (const spec of STREET_PROPS.parkedCars) {
    const { group: car } = buildCarModel({ model: spec.model, bodyColor: spec.color });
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

/** Monta toda a cidade (estática + luzes animáveis) ajustando viaturas/cena de crime ao caso ativo. */
export function buildStreet(activeCaseId = 'case_prologo'): StreetBuild {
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

  const lampBulbMaterial = new THREE.MeshBasicMaterial({ color: '#ffd28a' });
  const { lampLights, lampPositions } = buildLamps(group, lampBulbMaterial);

  const sirens: StreetBuild['sirens'] = [];
  const parkedVehicles: ParkedVehicleRef[] = [];
  if (activeCaseId === 'case_01') {
    buildCrimeScene(group);
    buildPoliceVehicle(group, STREET_PROPS.policeSedan.x, STREET_PROPS.policeSedan.z, 'sedan', sirens, parkedVehicles);
    buildPoliceVehicle(group, STREET_PROPS.policeVan.x, STREET_PROPS.policeVan.z, 'van', sirens, parkedVehicles);
  } else if (activeCaseId === 'case_prologo') {
    buildPoliceVehicle(group, -8.5, 3.5, 'sedan', sirens, parkedVehicles);
  }
  buildParkedCars(group, parkedVehicles);
  buildTrees(group);
  buildStreetFurniture(group);
  buildPayphone(group);
  buildWires(group);

  return { group, lampLights, lampPositions, lampBulbMaterial, litWindowMaterials, buildings, sirens, parkedVehicles };
}
