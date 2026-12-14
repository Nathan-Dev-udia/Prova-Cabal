import * as THREE from 'three';
import {
  makeFlagTexture,
  makePixelTexture,
  makeSignTexture,
  makeTapeTexture,
  seededRandom,
} from '../render/pixelTextures';
import {
  LAMP_SPECS,
  LOT_LINE,
  ROAD_HALF_WIDTH,
  SIDEWALK_HEIGHT,
  STREET_BUILDINGS,
  STREET_PROPS,
  type BuildingSpec,
} from '../scenes/sceneData';
import { buildOfficer } from './characters';
import { buildFacade } from './facades';
import { box, cylinder, groundPlane, lambert, wirePoints } from './meshKit';

/** Partes da rua que mudam com o tempo (luzes, giroflex, janelas). */
export interface StreetBuild {
  group: THREE.Group;
  lampLights: THREE.PointLight[];
  lampBulbMaterial: THREE.MeshBasicMaterial;
  litWindowMaterials: THREE.MeshLambertMaterial[];
  /** Lote por lote, para esmaecer os que ficam entre a câmera e o jogador. */
  buildings: { spec: BuildingSpec; group: THREE.Group; materials: THREE.Material[] }[];
  sirens: { light: THREE.PointLight; material: THREE.MeshBasicMaterial; isRed: boolean }[];
}

const SW = SIDEWALK_HEIGHT;
/** Altura da cruzeta dos postes, onde passa a fiação. */
const WIRE_Y = SW + 5.6;

function buildGround(group: THREE.Group): void {
  // Base escura além dos limites (some na neblina)
  group.add(groundPlane(140, 70, lambert('#11151a'), 0, -0.02, 0));

  // Asfalto molhado: Phong com brilho para refletir postes e giroflex
  const asphalt = new THREE.MeshPhongMaterial({
    map: makePixelTexture('#2b3038', 'asphalt', 74 / 2, (ROAD_HALF_WIDTH * 2) / 2, 31),
    shininess: 45,
    specular: new THREE.Color('#4a5462'),
  });
  group.add(groundPlane(80, ROAD_HALF_WIDTH * 2, asphalt, 0, 0, 0));

  // Remendos de asfalto mais novo
  const patch = lambert('#23272e');
  for (const [px, pz, pw, pd] of [[-26, 1.5, 3, 1.4], [9, -1.2, 2.2, 1.8], [22, 2.4, 4, 1]]) {
    group.add(groundPlane(pw, pd, patch, px, 0.003, pz));
  }

  // Poças sob os postes e perto das viaturas
  const puddleMat = new THREE.MeshPhongMaterial({
    color: '#161b22',
    shininess: 90,
    specular: new THREE.Color('#5d6876'),
  });
  const rand = seededRandom(2010);
  const puddleSpots: [number, number][] = [
    ...LAMP_SPECS.map((l) => [l.x + 0.6, l.z + l.armDir * 1.6] as [number, number]),
    [-16.5, -1.0],
    [-2.0, 2.2],
    [14.0, -2.5],
    [27, 1.0],
  ];
  for (const [px, pz] of puddleSpots) {
    const puddle = groundPlane(1, 1, puddleMat, px, 0.004, pz);
    puddle.geometry.dispose();
    puddle.geometry = new THREE.CircleGeometry(1, 10);
    puddle.scale.set(1.2 + rand() * 1.2, 0.6 + rand() * 0.5, 1);
    group.add(puddle);
  }

  // Calçadas elevadas: lajota até a linha dos muros, base neutra sob os lotes
  const sidewalkDepth = LOT_LINE - ROAD_HALF_WIDTH;
  const paving = lambert('#ffffff', {
    map: makePixelTexture('#6a6e74', 'paving', 80 / 1.5, sidewalkDepth / 1.5, 41),
  });
  const lotBase = lambert('#3a3c3f');
  const curb = lambert('#8b9098');
  for (const side of [-1, 1]) {
    group.add(box(80, SW, sidewalkDepth, paving, 0, SW / 2, side * (ROAD_HALF_WIDTH + sidewalkDepth / 2), false));
    group.add(box(80, SW, 10, lotBase, 0, SW / 2 - 0.001, side * (LOT_LINE + 5), false));
    group.add(box(80, SW + 0.02, 0.2, curb, 0, (SW + 0.02) / 2, side * (ROAD_HALF_WIDTH + 0.1), false));
  }

  // Faixa central amarela tracejada, faixa de pedestres e bordas brancas
  const yellow = lambert('#c99a18');
  for (let x = -34; x <= 34; x += 5.5) {
    group.add(groundPlane(2.4, 0.16, yellow, x, 0.006, 0));
  }
  const zebra = lambert('#b9bec6');
  for (let z = -3.9; z <= 3.9; z += 0.9) {
    group.add(groundPlane(3.0, 0.45, zebra, -1.5, 0.006, z));
  }

  // Bueiros na sarjeta
  const drain = lambert('#0d1117');
  for (const gx of [-12, 3, -5, 24]) {
    group.add(groundPlane(0.9, 0.4, drain, gx, 0.007, -ROAD_HALF_WIDTH + 0.4));
    group.add(groundPlane(0.9, 0.4, drain, gx + 1, 0.007, ROAD_HALF_WIDTH - 0.4));
  }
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
  let x = -44;
  while (x < 44) {
    const w = 5 + rand() * 4;
    const h = 3 + rand() * (rand() < 0.25 ? 6 : 2.5);
    const z = side * (19 + rand() * 2);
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

/** Postes de concreto cônicos com cruzeta, luminária e (um deles) transformador. */
function buildLamps(group: THREE.Group, bulbMat: THREE.MeshBasicMaterial): THREE.PointLight[] {
  const concrete = lambert('#8d8a84');
  const metal = lambert('#3b4250');
  const lights: THREE.PointLight[] = [];
  LAMP_SPECS.forEach((lamp, index) => {
    group.add(cylinder(0.09, 0.16, 6.0, 6, concrete, lamp.x, SW + 3.0, lamp.z));
    // Cruzeta perpendicular à rua, segurando a fiação
    group.add(box(0.12, 0.12, 1.0, concrete, lamp.x, WIRE_Y, lamp.z));
    // Braço curvo da luminária, apontando para a pista
    const arm = box(0.07, 0.07, 1.3, metal, lamp.x, SW + 4.45, lamp.z + lamp.armDir * 0.6);
    arm.rotation.x = -lamp.armDir * 0.18;
    group.add(arm);
    group.add(box(0.28, 0.12, 0.5, lambert('#1f2530'), lamp.x, SW + 4.3, lamp.z + lamp.armDir * 1.2));
    const bulb = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.34), bulbMat);
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(lamp.x, SW + 4.23, lamp.z + lamp.armDir * 1.2);
    group.add(bulb);

    if (index === 0) {
      // Transformador cinza pendurado no primeiro poste
      group.add(cylinder(0.32, 0.32, 0.9, 8, lambert('#6b7280'), lamp.x, SW + 4.9, lamp.z - lamp.armDir * 0.4));
      group.add(box(0.5, 0.06, 0.5, metal, lamp.x, SW + 5.37, lamp.z - lamp.armDir * 0.4));
    }

    const light = new THREE.PointLight('#ffad4d', 0, 15, 1.3);
    light.position.set(lamp.x, SW + 3.95, lamp.z + lamp.armDir * 1.2);
    group.add(light);
    lights.push(light);
  });
  return lights;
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

/** Viatura com giroflex vermelho/azul. */
function buildPoliceVehicle(
  group: THREE.Group,
  x: number,
  z: number,
  kind: 'sedan' | 'van',
  sirens: StreetBuild['sirens']
): void {
  const isVan = kind === 'van';
  const car = isVan
    ? buildCar('van', { body: '#cfd5db' })
    : buildCar('sedan', { body: '#14171c', doorBand: '#e5e7eb' });
  car.position.set(x, 0, z);

  const barY = isVan ? 1.92 : 1.56;
  const barX = isVan ? 1.6 : -0.2;
  const redMat = new THREE.MeshBasicMaterial({ color: '#ff2a2a' });
  const blueMat = new THREE.MeshBasicMaterial({ color: '#2a6bff' });
  car.add(box(0.35, 0.12, 0.5, redMat, barX, barY, -0.28, false));
  car.add(box(0.35, 0.12, 0.5, blueMat, barX, barY, 0.28, false));
  group.add(car);

  const redLight = new THREE.PointLight('#ff2020', 0, 11, 1.2);
  redLight.position.set(x + barX, barY + 0.3, z - 0.4);
  const blueLight = new THREE.PointLight('#2a5bff', 0, 11, 1.2);
  blueLight.position.set(x + barX, barY + 0.3, z + 0.4);
  group.add(redLight, blueLight);
  sirens.push({ light: redLight, material: redMat, isRed: true });
  sirens.push({ light: blueLight, material: blueMat, isRed: false });
}

function buildParkedCars(group: THREE.Group): void {
  for (const spec of STREET_PROPS.parkedCars) {
    const car = buildCar(spec.kind, { body: spec.color });
    car.position.set(spec.x, 0, spec.z);
    // Mão de direção: estacionado no sentido do tráfego de cada lado
    car.rotation.y = spec.z < 0 ? Math.PI : 0;
    group.add(car);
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

  // Fiação ao longo das calçadas, presa nas pontas da cruzeta
  for (const side of [-1, 1]) {
    const poles = LAMP_SPECS.filter((l) => Math.sign(l.z) === side).map((l) => l.x).sort((a, b) => a - b);
    const xs = [-38, ...poles, 38];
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
  addWire(new THREE.Vector3(-18, WIRE_Y, -4.9), new THREE.Vector3(-14, WIRE_Y, 4.9), 0.8);
  addWire(new THREE.Vector3(4, WIRE_Y, -4.9), new THREE.Vector3(10, WIRE_Y, 4.9), 0.8);
  // Ramais do poste até as fachadas
  addWire(new THREE.Vector3(-18, WIRE_Y - 0.1, -4.9), new THREE.Vector3(-9, SW + 3.2, -8), 0.3);
  addWire(new THREE.Vector3(4, WIRE_Y - 0.1, -4.9), new THREE.Vector3(14.75, SW + 3.2, -8), 0.4);
  addWire(new THREE.Vector3(-14, WIRE_Y - 0.1, 4.9), new THREE.Vector3(-21, SW + 3.8, 8), 0.4);
  addWire(new THREE.Vector3(10, WIRE_Y - 0.1, 4.9), new THREE.Vector3(16, SW + 5.0, 8), 0.3);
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
  buildBackdrop(group, backdropLit);

  buildCrimeScene(group);

  const lampBulbMaterial = new THREE.MeshBasicMaterial({ color: '#ffd28a' });
  const lampLights = buildLamps(group, lampBulbMaterial);

  const sirens: StreetBuild['sirens'] = [];
  buildPoliceVehicle(group, STREET_PROPS.policeSedan.x, STREET_PROPS.policeSedan.z, 'sedan', sirens);
  buildPoliceVehicle(group, STREET_PROPS.policeVan.x, STREET_PROPS.policeVan.z, 'van', sirens);
  buildParkedCars(group);
  buildTrees(group);
  buildStreetFurniture(group);
  buildPayphone(group);
  buildWires(group);

  return { group, lampLights, lampBulbMaterial, litWindowMaterials, buildings, sirens };
}
