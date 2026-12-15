import * as THREE from 'three';
import type { CaseObject } from '../caseTypes';
import { seededRandom } from '../render/pixelTextures';

/**
 * Geometria provisória ("graybox") dos objetos do caso para a primeira pessoa.
 * Cada `kind` do JSON vira uma forma simples e reconhecível. Serão substituídas
 * por modelos .glb de kits; a posição e o footprint continuam vindo do JSON.
 */

export interface RoomBounds {
  halfW: number;
  halfD: number;
}

const WALL_SNAP_DISTANCE = 1.6;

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
  z = 0
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Plano horizontal rente ao chão (decalques: sangue, cacos, manchas). */
function floorDecal(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  x: number,
  y: number,
  z: number
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Objetos de parede (quadro, alarme) ficam encostados na parede externa mais próxima,
 * virados para dentro do cômodo. Retorna posição ajustada e rotação Y.
 */
function snapToWall(
  x: number,
  z: number,
  room: RoomBounds,
  inset: number
): { x: number; z: number; rotY: number } {
  const candidates = [
    { dist: Math.abs(z - -room.halfD), x, z: -room.halfD + inset, rotY: 0 },
    { dist: Math.abs(z - room.halfD), x, z: room.halfD - inset, rotY: Math.PI },
    { dist: Math.abs(x - -room.halfW), x: -room.halfW + inset, z, rotY: Math.PI / 2 },
    { dist: Math.abs(x - room.halfW), x: room.halfW - inset, z, rotY: -Math.PI / 2 },
  ];
  candidates.sort((a, b) => a.dist - b.dist);
  const best = candidates[0];
  if (best.dist > WALL_SNAP_DISTANCE) return { x, z, rotY: 0 };
  return { x: best.x, z: best.z, rotY: best.rotY };
}

function buildDesk(obj: CaseObject, group: THREE.Group): void {
  const { width: w, depth: d } = obj.size;
  const wood = lambert(obj.color);
  const topY = 0.76;
  group.add(box(w, 0.06, d, wood, 0, topY - 0.03, 0));
  const legMat = lambert(new THREE.Color(obj.color).multiplyScalar(0.7));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      group.add(box(0.07, topY - 0.06, 0.07, legMat, sx * (w / 2 - 0.1), (topY - 0.06) / 2, sz * (d / 2 - 0.1)));
    }
  }

  if (obj.kind === 'pc') {
    // Monitor CRT bege com tela azul de login, post-it, torre ATX, teclado, mouse e caneca
    const beige = lambert('#d6cfb8');
    const darkBezel = lambert('#475569');
    group.add(box(0.46, 0.4, 0.4, beige, -0.22, topY + 0.2, -0.14));
    group.add(box(0.4, 0.32, 0.02, darkBezel, -0.22, topY + 0.21, 0.065));
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.35, 0.27),
      new THREE.MeshBasicMaterial({ color: '#2f63c4' })
    );
    screen.position.set(-0.22, topY + 0.21, 0.078);
    group.add(screen);
    const postIt = new THREE.Mesh(
      new THREE.PlaneGeometry(0.08, 0.08),
      new THREE.MeshBasicMaterial({ color: '#facc15' })
    );
    postIt.position.set(-0.04, topY + 0.34, 0.077);
    group.add(postIt);
    // Teclado + mousepad + mouse
    group.add(box(0.44, 0.025, 0.16, beige, -0.22, topY + 0.013, 0.22));
    group.add(box(0.22, 0.008, 0.22, lambert('#1e3a5f'), 0.12, topY + 0.004, 0.22));
    group.add(box(0.06, 0.028, 0.1, beige, 0.12, topY + 0.018, 0.22));
    // Torre desktop ATX bege à direita
    group.add(box(0.22, 0.44, 0.46, beige, 0.56, topY + 0.22, -0.06));
    group.add(box(0.18, 0.04, 0.02, lambert('#94a3b8'), 0.56, topY + 0.36, 0.175));
    group.add(box(0.18, 0.03, 0.02, lambert('#64748b'), 0.56, topY + 0.29, 0.175));
    const powerLed = new THREE.Mesh(
      new THREE.PlaneGeometry(0.025, 0.025),
      new THREE.MeshBasicMaterial({ color: '#22c55e' })
    );
    powerLed.position.set(0.56, topY + 0.12, 0.176);
    group.add(powerLed);
    // Caneca / porta-canetas à esquerda
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 8), lambert('#991b1b'));
    mug.position.set(-0.66, topY + 0.05, 0.12);
    mug.castShadow = true;
    group.add(mug);
  }

  if (obj.kind === 'warrant_desk') {
    // Papéis do relatório e luminária de mesa
    const paper = lambert('#e7e2d2');
    group.add(box(0.3, 0.01, 0.4, paper, 0.2, topY + 0.005, 0.1));
    group.add(box(0.3, 0.01, 0.4, paper, 0.55, topY + 0.01, 0.0));
    const lampMat = lambert('#14532d');
    group.add(box(0.14, 0.03, 0.14, lampMat, -1.0, topY + 0.015, -0.3));
    group.add(box(0.03, 0.35, 0.03, lampMat, -1.0, topY + 0.19, -0.3));
    group.add(box(0.22, 0.1, 0.14, lampMat, -0.92, topY + 0.38, -0.25));
  }
}

function buildDrawer(obj: CaseObject, group: THREE.Group): void {
  const { width: w, depth: d } = obj.size;
  const h = Math.min(obj.size.height, 0.8);
  const body = lambert(obj.color);
  group.add(box(w, h, d, body, 0, h / 2, 0));
  // Gaveta superior entreaberta
  const front = lambert(new THREE.Color(obj.color).multiplyScalar(1.25));
  group.add(box(w * 0.86, h * 0.28, 0.3, front, 0, h * 0.78, d / 2 + 0.12));
  group.add(box(0.12, 0.03, 0.03, lambert('#9ca3af'), 0, h * 0.78, d / 2 + 0.28));
}

function buildSafe(obj: CaseObject, group: THREE.Group): void {
  const { width: w, height: h, depth: d } = obj.size;
  const metal = lambert(obj.color);
  group.add(box(w, h, d, metal, 0, h / 2, 0));
  // Interior escuro e vazio
  const inner = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.78, h * 0.72),
    new THREE.MeshBasicMaterial({ color: '#0b0d10' })
  );
  inner.position.set(0, h / 2, d / 2 + 0.002);
  group.add(inner);
  // Porta aberta girando na dobradiça esquerda
  const hinge = new THREE.Group();
  hinge.position.set(-w / 2, h / 2, d / 2);
  hinge.rotation.y = -Math.PI * 0.62;
  hinge.add(box(w * 0.92, h * 0.9, 0.08, metal, (w * 0.92) / 2, 0, 0.04));
  group.add(hinge);
}

function buildStatuette(obj: CaseObject, group: THREE.Group): void {
  const { width: w, depth: d } = obj.size;
  // Estante baixa com a estatueta de bronze em cima
  const shelfH = 1.05;
  const wood = lambert('#4a3020');
  group.add(box(w, shelfH, d, wood, 0, shelfH / 2, 0));
  const bronze = lambert(obj.color);
  group.add(box(0.2, 0.05, 0.2, bronze, 0, shelfH + 0.025, 0));
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.3, 6), bronze);
  body.position.set(0, shelfH + 0.2, 0);
  body.castShadow = true;
  group.add(body);
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), bronze);
  head.position.set(0, shelfH + 0.4, 0);
  head.castShadow = true;
  group.add(head);
  // Mancha avermelhada nos sulcos da base
  group.add(box(0.12, 0.012, 0.03, lambert('#4a1414'), 0.02, shelfH + 0.055, 0.09));
}

function buildPainting(obj: CaseObject, group: THREE.Group): void {
  // Placa comemorativa: moldura escura com placa dourada
  group.add(box(0.9, 0.65, 0.05, lambert('#3b2414'), 0, 1.6, 0.025));
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.45),
    lambert(obj.color || '#b08d3a')
  );
  plate.position.set(0, 1.6, 0.052);
  group.add(plate);
}

function buildAlarm(obj: CaseObject, group: THREE.Group): void {
  group.add(box(0.32, 0.42, 0.08, lambert(obj.color), 0, 1.45, 0.04));
  group.add(box(0.2, 0.12, 0.01, lambert('#111827'), 0, 1.52, 0.085));
  const led = new THREE.Mesh(
    new THREE.PlaneGeometry(0.03, 0.03),
    new THREE.MeshBasicMaterial({ color: '#22c55e' })
  );
  led.position.set(0.11, 1.62, 0.086);
  group.add(led);
}

function buildWindow(obj: CaseObject, group: THREE.Group): void {
  const w = obj.size.width;
  const sillY = 0.8;
  const topY = 2.3;
  const frame = lambert('#e5e0d2');
  const h = topY - sillY;
  group.add(box(w, 0.08, 0.2, frame, 0, sillY, 0));
  group.add(box(w, 0.08, 0.2, frame, 0, topY, 0));
  group.add(box(0.08, h, 0.2, frame, -w / 2, sillY + h / 2, 0));
  group.add(box(0.08, h, 0.2, frame, w / 2, sillY + h / 2, 0));
  group.add(box(0.06, h, 0.12, frame, 0, sillY + h / 2, 0));

  const rand = seededRandom(1408);
  const glassMat = new THREE.MeshLambertMaterial({
    color: '#bfd7ea',
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });

  // Pontas de vidro presas na moldura
  for (let i = 0; i < 8; i++) {
    const tri = new THREE.BufferGeometry();
    const bx = (rand() - 0.5) * (w - 0.3);
    const fromTop = rand() < 0.5;
    const by = fromTop ? topY - 0.04 : sillY + 0.04;
    const tip = fromTop ? -0.25 - rand() * 0.25 : 0.25 + rand() * 0.25;
    tri.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([bx - 0.1, by, 0, bx + 0.1, by, 0, bx + (rand() - 0.5) * 0.1, by + tip, 0], 3)
    );
    tri.computeVertexNormals();
    group.add(new THREE.Mesh(tri, glassMat));
  }

  // Cacos no chão: quase todos do lado de FORA (quintal), poucos dentro.
  // É a pista "janela quebrada de dentro para fora".
  const shardGeo = new THREE.CircleGeometry(0.05, 3);
  const shardMat = new THREE.MeshBasicMaterial({ color: '#d7e8f5' });
  for (let i = 0; i < 34; i++) {
    const sx = (rand() - 0.5) * (w + 0.8);
    // A parede externa ocupa 0,4 m atrás da linha da janela; os cacos começam depois dela.
    const sz = -0.5 - rand() * 1.8;
    const shard = floorDecal(shardGeo, shardMat, sx, 0.012, sz);
    shard.rotation.z = rand() * Math.PI * 2;
    shard.scale.setScalar(0.6 + rand() * 0.9);
    group.add(shard);
  }
  for (let i = 0; i < 3; i++) {
    const shard = floorDecal(shardGeo, shardMat, (rand() - 0.5) * w * 0.6, 0.012, 0.35 + rand() * 0.3);
    shard.scale.setScalar(0.5);
    group.add(shard);
  }
}

function buildSink(obj: CaseObject, group: THREE.Group): void {
  const ceramic = lambert(obj.color || '#e2e8f0');
  const cabinet = lambert('#d6d3cb');
  const doorLine = lambert('#9ca3af');
  const chrome = lambert('#cbd5e1');

  // Gabinete do banheiro com duas portinhas e puxadores cromados
  group.add(box(0.9, 0.76, 0.52, cabinet, 0, 0.38, 0));
  group.add(box(0.015, 0.68, 0.02, doorLine, 0, 0.39, 0.262));
  group.add(box(0.03, 0.1, 0.03, chrome, -0.08, 0.56, 0.275));
  group.add(box(0.03, 0.1, 0.03, chrome, 0.08, 0.56, 0.275));

  // Bancada de pedra/porcelana e cuba embutida
  group.add(box(0.96, 0.06, 0.56, ceramic, 0, 0.79, 0));
  group.add(box(0.56, 0.04, 0.38, lambert('#f1f5f9'), 0, 0.83, 0.02));
  group.add(box(0.46, 0.02, 0.3, lambert('#cbd5e1'), 0, 0.845, 0.02));

  // Torneira cromada (base, bica alta e dois registros)
  group.add(box(0.06, 0.18, 0.06, chrome, 0, 0.91, -0.18));
  group.add(box(0.05, 0.04, 0.14, chrome, 0, 0.99, -0.13));
  group.add(box(0.04, 0.05, 0.04, chrome, -0.11, 0.86, -0.18));
  group.add(box(0.04, 0.05, 0.04, chrome, 0.11, 0.86, -0.18));

  // Saboneteira líquida e copo de escovas na bancada
  group.add(box(0.07, 0.12, 0.07, lambert('#0284c7'), -0.34, 0.88, -0.14));
  group.add(box(0.03, 0.04, 0.03, chrome, -0.34, 0.95, -0.14));
  group.add(box(0.07, 0.1, 0.07, lambert('#e2e8f0'), 0.34, 0.87, -0.14));
  group.add(box(0.015, 0.09, 0.015, lambert('#dc2626'), 0.33, 0.94, -0.14));
  group.add(box(0.015, 0.09, 0.015, lambert('#2563eb'), 0.355, 0.94, -0.13));

  // Espelho emoldurado na parede acima da pia
  group.add(box(0.84, 0.7, 0.03, lambert('#64748b'), 0, 1.55, -0.27));
  const mirror = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.62),
    new THREE.MeshBasicMaterial({ color: '#b9cedc' })
  );
  mirror.position.set(0, 1.55, -0.252);
  group.add(mirror);

  // Ralo e resíduo escuro diluído ao redor do ralo + gota no piso
  group.add(floorDecal(new THREE.CircleGeometry(0.045, 8), lambert('#334155'), 0, 0.858, 0.02));
  group.add(floorDecal(new THREE.CircleGeometry(0.11, 8), lambert('#4a1916'), 0, 0.856, 0.02));
  group.add(floorDecal(new THREE.CircleGeometry(0.045, 6), lambert('#3a1a16'), 0.18, 0.012, 0.36));
}

function buildBodyMarker(_obj: CaseObject, group: THREE.Group): void {
  // Poça escura perto da cabeça
  group.add(
    floorDecal(new THREE.CircleGeometry(0.32, 10), lambert('#3d0b0e'), -0.55, 0.011, -0.05)
  );
  // Contorno de giz (linha 1px combina com o render em baixa resolução)
  const outline: [number, number][] = [
    [-0.8, 0], [-0.75, -0.15], [-0.6, -0.18], [-0.5, -0.12], [-0.4, -0.35], [-0.15, -0.55],
    [-0.05, -0.45], [-0.25, -0.22], [0.25, -0.2], [0.8, -0.32], [0.85, -0.2], [0.35, -0.05],
    [0.35, 0.05], [0.85, 0.22], [0.8, 0.34], [0.25, 0.2], [-0.25, 0.22], [-0.1, 0.5],
    [-0.2, 0.58], [-0.4, 0.35], [-0.5, 0.12], [-0.6, 0.18], [-0.75, 0.15],
  ];
  const points = outline.map(([x, z]) => new THREE.Vector3(x, 0.014, z));
  const line = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color: '#e8e4d8' })
  );
  group.add(line);
}

function buildTrash(obj: CaseObject, group: THREE.Group): void {
  const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.75, 8), lambert(obj.color));
  bin.position.y = 0.375;
  bin.castShadow = true;
  bin.receiveShadow = true;
  group.add(bin);
  const bag = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), lambert('#0d0f12'));
  bag.position.y = 0.82;
  bag.scale.set(1, 0.7, 1);
  bag.castShadow = true;
  group.add(bag);
}

function buildNoteTable(obj: CaseObject, group: THREE.Group): void {
  // Mesinha da entrada com o recado da vizinha, pratinho de chaves e abajur pequeno
  const wood = lambert(obj.color);
  group.add(box(0.8, 0.04, 0.5, wood, 0, 0.72, 0));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      group.add(box(0.04, 0.7, 0.04, wood, sx * 0.35, 0.35, sz * 0.2));
    }
  }
  group.add(box(0.15, 0.005, 0.2, lambert('#f3eedf'), 0.1, 0.745, 0.04));
  // Pratinho cerâmico com chave
  group.add(box(0.14, 0.02, 0.12, lambert('#cbd5e1'), -0.14, 0.75, 0.06));
  group.add(box(0.06, 0.01, 0.025, lambert('#d97706'), -0.14, 0.765, 0.06));
  // Pequeno abajur decorativo
  group.add(box(0.1, 0.03, 0.1, lambert('#78350f'), -0.26, 0.755, -0.12));
  group.add(box(0.03, 0.14, 0.03, lambert('#92400e'), -0.26, 0.84, -0.12));
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.14, 8), lambert('#efe6cf'));
  shade.position.set(-0.26, 0.96, -0.12);
  shade.castShadow = true;
  group.add(shade);
}

function buildCabinet(obj: CaseObject, group: THREE.Group): void {
  const { width: w, height: h, depth: d } = obj.size;
  const mat = lambert(obj.color);
  group.add(box(w, h, d, mat, 0, h / 2, 0));
  const line = lambert(new THREE.Color(obj.color).multiplyScalar(0.6));
  for (let i = 1; i < 4; i++) {
    group.add(box(w * 0.9, 0.02, 0.01, line, 0, (h / 4) * i, d / 2 + 0.005));
  }
}

/** Monta o grupo 3D de um objeto do caso, já posicionado no cômodo. */
export function buildCaseObjectMesh(obj: CaseObject, room: RoomBounds): THREE.Group {
  const group = new THREE.Group();
  group.name = obj.id;
  let x = obj.position.x;
  let z = obj.position.z;
  let rotY = 0;

  switch (obj.kind) {
    case 'desk':
    case 'table':
    case 'pc':
    case 'warrant_desk':
      buildDesk(obj, group);
      break;
    case 'drawer':
      buildDrawer(obj, group);
      break;
    case 'safe':
      buildSafe(obj, group);
      break;
    case 'statuette':
      buildStatuette(obj, group);
      break;
    case 'painting': {
      buildPainting(obj, group);
      const snap = snapToWall(x, z, room, 0.01);
      ({ x, z, rotY } = snap);
      break;
    }
    case 'alarm': {
      buildAlarm(obj, group);
      const snap = snapToWall(x, z, room, 0.01);
      ({ x, z, rotY } = snap);
      break;
    }
    case 'window':
      buildWindow(obj, group);
      z = -room.halfD;
      break;
    case 'sink':
      buildSink(obj, group);
      break;
    case 'body_marker':
      buildBodyMarker(obj, group);
      break;
    case 'trash':
      buildTrash(obj, group);
      break;
    case 'mailbox':
      buildNoteTable(obj, group);
      break;
    case 'cabinet':
      buildCabinet(obj, group);
      break;
    default: {
      const { width: w, height: h, depth: d } = obj.size;
      group.add(box(w, h, d, lambert(obj.color), 0, h / 2, 0));
    }
  }

  group.position.set(x, 0, z);
  group.rotation.y = rotY;
  return group;
}
