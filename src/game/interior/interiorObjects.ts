import * as THREE from 'three';
import type { CaseObject } from '../caseTypes';
import { makeDocumentTexture, makePlaqueTexture, seededRandom } from '../render/pixelTextures';
import type { HoldSpec } from './Inspection';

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

/** Parte do objeto que sai do lugar e flutua na frente da câmera durante o exame. */
function holdable(spec: HoldSpec): THREE.Group {
  const item = new THREE.Group();
  item.userData.hold = spec;
  return item;
}

/** Folha deitada com o documento da pista na face de cima (leitor do lado +z). */
function paperSheet(obj: CaseObject, w: number, d: number, paper: string): THREE.Mesh {
  const blank = lambert(paper);
  const doc = obj.clue?.document;
  const face = doc ? new THREE.MeshLambertMaterial({ map: makeDocumentTexture(doc, w, d, paper) }) : blank;
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(w, 0.003, d), [blank, blank, face, blank, blank, blank]);
  sheet.receiveShadow = true;
  return sheet;
}

/** Deitado sobre um móvel, com a frente para +z: levanta a face de cima até quem olha. */
const LYING_FLAT: HoldSpec = { tiltX: Math.PI / 2 - 0.12, turnY: 0 };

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
    // Monitor CRT bege com tela azul de login, torre ATX, teclado, mouse e caneca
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

  // Pasta de fichas saindo da gaveta
  const folder = holdable(LYING_FLAT);
  folder.position.set(0, h * 0.92 + 0.012, d / 2 + 0.13);
  folder.add(box(0.36, 0.008, 0.27, lambert('#b39560'), 0, -0.006, 0));
  folder.add(box(0.1, 0.008, 0.03, lambert('#b39560'), -0.11, -0.006, -0.145));
  folder.add(paperSheet(obj, 0.34, 0.25, '#efe8d2'));
  group.add(folder);
}

function buildSafe(obj: CaseObject, group: THREE.Group): void {
  const { width: w, height: h, depth: d } = obj.size;
  const metal = lambert(obj.color);
  // Caixa oca: dá para ver o interior quando a câmera se aproxima
  const wall = 0.1;
  const inner = lambert('#1a1f27');
  group.add(box(w, wall, d, metal, 0, wall / 2, 0));
  group.add(box(w, wall, d, metal, 0, h - wall / 2, 0));
  for (const s of [-1, 1]) group.add(box(wall, h - wall * 2, d, metal, s * (w / 2 - wall / 2), h / 2, 0));
  group.add(box(w - wall * 2, h - wall * 2, 0.06, inner, 0, h / 2, -d / 2 + 0.03));
  const shelfY = h * 0.52;
  const innerW = w - wall * 2;
  const innerD = d - 0.1;
  group.add(box(innerW, 0.04, innerD, lambert('#4b5563'), 0, shelfY, 0));
  // Maço na prateleira de cima
  group.add(box(0.3, 0.07, 0.15, lambert('#6f8c60'), -0.1, shelfY + 0.055, 0.15));
  group.add(box(0.06, 0.074, 0.154, lambert('#e5dfc9'), -0.1, shelfY + 0.055, 0.15));
  // Poeira no fundo, com um retângulo limpo
  const dust = lambert('#6d6a64');
  const gap = { w: 0.46, d: 0.34, z: 0.14 };
  const floorY = wall + 0.003;
  const frontZ = innerD / 2;
  for (const s of [-1, 1]) {
    const sideW = (innerW - gap.w) / 2;
    group.add(box(sideW, 0.006, innerD, dust, s * (gap.w / 2 + sideW / 2), floorY, 0));
  }
  const backD = gap.z - gap.d / 2 + frontZ;
  const restD = frontZ - (gap.z + gap.d / 2);
  group.add(box(gap.w, 0.006, backD, dust, 0, floorY, -frontZ + backD / 2));
  group.add(box(gap.w, 0.006, restD, dust, 0, floorY, frontZ - restD / 2));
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
  group.add(box(w, shelfH, d, lambert('#4a3020'), 0, shelfH / 2, 0));
  // Poeira no tampo, com o contorno limpo que aparece ao levantar a peça
  const dust = lambert('#7d7263');
  const clean = 0.15;
  const sideW = (w - clean) / 2;
  const sideD = (d - clean) / 2;
  for (const s of [-1, 1]) {
    group.add(box(sideW, 0.003, d, dust, s * (clean / 2 + sideW / 2), shelfH + 0.0015, 0));
    group.add(box(clean, 0.003, sideD, dust, 0, shelfH + 0.0015, s * (clean / 2 + sideD / 2)));
  }

  const item = holdable({ tiltX: 0.18, turnY: -0.5 });
  item.position.y = shelfH;
  const bronze = lambert(obj.color);
  const bright = lambert(new THREE.Color(obj.color).multiplyScalar(1.45));
  item.add(box(0.125, 0.006, 0.125, lambert('#24382b'), 0, 0.003, 0));
  item.add(box(0.06, 0.002, 0.05, lambert('#14201a'), 0.02, -0.001, 0.015));
  item.add(box(0.13, 0.03, 0.13, bronze, 0, 0.021, 0));
  item.add(box(0.1, 0.02, 0.1, bright, 0, 0.046, 0));
  // Figura de pé com um braço erguido
  for (const s of [-1, 1]) item.add(box(0.026, 0.11, 0.03, bronze, s * 0.017, 0.111, 0));
  item.add(box(0.066, 0.1, 0.04, bronze, 0, 0.213, 0));
  item.add(box(0.084, 0.026, 0.044, bright, 0, 0.256, 0));
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.026, 0), bright);
  head.position.y = 0.298;
  head.castShadow = true;
  item.add(head);
  item.add(box(0.02, 0.1, 0.022, bronze, -0.05, 0.205, 0));
  item.add(box(0.02, 0.12, 0.022, bronze, 0.05, 0.315, 0));
  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.022, 0), bright);
  orb.position.set(0.05, 0.392, 0);
  orb.castShadow = true;
  item.add(orb);
  group.add(item);
}

function makeRouteMapTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext('2d')!;

  // Fundo estilo quadro branco / mapa tático
  ctx.fillStyle = '#ede7d5';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Quadras
  ctx.fillStyle = '#d3cbb4';
  const blocks = [
    [32, 30, 120, 90], [188, 30, 160, 90], [384, 30, 96, 90],
    [32, 156, 120, 92], [188, 156, 160, 92], [384, 156, 96, 92],
  ];
  for (const [bx, by, bw, bh] of blocks) {
    ctx.fillRect(bx, by, bw, bh);
  }

  // Ruas
  ctx.fillStyle = '#5c636e';
  ctx.fillRect(10, 124, 492, 28); // Av. das Torres
  ctx.fillRect(10, 252, 492, 28); // Rua das Acácias
  ctx.fillRect(156, 16, 28, 280);
  ctx.fillRect(352, 16, 28, 280);

  // Rota tracejada vermelha da van
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 6;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(255, 118); // Saída Banco Ag. 04
  ctx.lineTo(255, 138);
  ctx.lineTo(170, 138);
  ctx.lineTo(170, 266);
  ctx.lineTo(96, 266); // Local da batida
  ctx.stroke();
  ctx.setLineDash([]);

  // Marcador do Banco Ag. 04
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(216, 86, 78, 30);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('BANCO 04', 255, 106);

  // X da batida da van prata
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(82, 252);
  ctx.lineTo(110, 280);
  ctx.moveTo(110, 252);
  ctx.lineTo(82, 280);
  ctx.stroke();

  // Legendas
  ctx.fillStyle = '#1c1a13';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('PERCURSO DA VAN — GHT-3092', 20, 26);
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = '#b91c1c';
  ctx.fillText('X: BATIDA (08h51)', 26, 306);
  ctx.fillStyle = '#1e293b';
  ctx.fillText('AV. DAS TORRES → AV. CENTRAL O. → R. PINHEIROS', 175, 306);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function buildRouteMapBoard(group: THREE.Group): void {
  group.add(box(2.1, 1.4, 0.06, lambert('#3b2414'), 0, 1.55, 0.03));
  const mapPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.94, 1.26),
    new THREE.MeshLambertMaterial({ map: makeRouteMapTexture() })
  );
  mapPlane.position.set(0, 1.55, 0.065);
  group.add(mapPlane);
}

function buildPainting(group: THREE.Group): void {
  // Placa comemorativa: moldura escura com placa dourada
  group.add(box(0.9, 0.65, 0.05, lambert('#3b2414'), 0, 1.6, 0.025));
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.45),
    new THREE.MeshLambertMaterial({
      map: makePlaqueTexture(['NOGUEIRA ARQUITETURA', 'ESTÚDIO DE PROJETOS', '5 anos de portas abertas', 'Outubro de 2006']),
    })
  );
  plate.position.set(0, 1.6, 0.052);
  group.add(plate);
}

function buildAlarm(group: THREE.Group): void {
  // O visor (0,34 x 0,24 m, centro em y = 1,52) recebe a tela de AlarmModal durante o exame
  group.add(box(0.44, 0.46, 0.08, lambert('#3a3e38'), 0, 1.46, 0.04));
  group.add(box(0.37, 0.27, 0.012, lambert('#151813'), 0, 1.52, 0.08));
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.24), new THREE.MeshBasicMaterial({ color: '#0c1f14' }));
  lcd.position.set(0, 1.52, 0.09);
  group.add(lcd);
  for (let i = 0; i < 4; i++) group.add(box(0.06, 0.035, 0.015, lambert('#575c54'), -0.12 + i * 0.08, 1.31, 0.085));
  const led = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.02), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
  led.position.set(0.18, 1.67, 0.087);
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

  // Ponta maior presa na moldura, com a gota
  const tip = new THREE.BufferGeometry();
  const right = w / 2 - 0.04;
  tip.setAttribute('position', new THREE.Float32BufferAttribute([right, 1.3, 0, right, 1.75, 0, right - 0.3, 1.42, 0], 3));
  tip.computeVertexNormals();
  group.add(new THREE.Mesh(tip, glassMat));
  const drop = lambert('#7f1d1d');
  group.add(box(0.03, 0.03, 0.012, drop, right - 0.2, 1.45, 0.004));
  group.add(box(0.012, 0.05, 0.012, drop, right - 0.195, 1.415, 0.004));

  // Cacos no chão: quase todos do lado de DENTRO (escritório), poucos fora.
  // É a pista "janela quebrada de fora para dentro".
  const shardGeo = new THREE.CircleGeometry(0.05, 3);
  const shardMat = new THREE.MeshBasicMaterial({ color: '#d7e8f5' });
  for (let i = 0; i < 34; i++) {
    const sx = (rand() - 0.5) * (w + 0.8);
    const sz = 0.35 + rand() * 1.5;
    const shard = floorDecal(shardGeo, shardMat, sx, 0.012, sz);
    shard.rotation.z = rand() * Math.PI * 2;
    shard.scale.setScalar(0.6 + rand() * 0.9);
    group.add(shard);
  }
  for (let i = 0; i < 3; i++) {
    const shard = floorDecal(shardGeo, shardMat, (rand() - 0.5) * w * 0.6, 0.012, -0.5 - rand() * 0.3);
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

  // Ralo
  group.add(floorDecal(new THREE.CircleGeometry(0.045, 8), lambert('#334155'), 0, 0.858, 0.02));
}

/** Roberto de bruços, cabeça para -x. */
function buildBody(obj: CaseObject, group: THREE.Group): void {
  const shirt = lambert(obj.color);
  const pants = lambert('#39404d');
  const skin = lambert('#c9a589');
  const hair = lambert('#8b8e94');
  const shoe = lambert('#4a3324');

  // Sangue sob a cabeça
  const blood = floorDecal(new THREE.CircleGeometry(0.3, 12), lambert('#3d0b0e'), -0.74, 0.011, 0.02);
  blood.scale.set(1, 0.8, 1);
  group.add(blood);

  // Cabeça (rosto virado para +z), pescoço, tronco e cinto
  group.add(box(0.23, 0.2, 0.22, hair, -0.72, 0.11, 0));
  group.add(box(0.14, 0.13, 0.03, skin, -0.71, 0.08, 0.115));
  group.add(box(0.1, 0.1, 0.12, skin, -0.57, 0.1, 0));
  group.add(box(0.5, 0.2, 0.44, shirt, -0.28, 0.11, 0));
  group.add(box(0.16, 0.18, 0.38, shirt, 0.03, 0.1, 0));
  group.add(box(0.05, 0.19, 0.39, lambert('#3b2a1c'), 0.12, 0.1, 0));

  // Pernas levemente abertas, com sapatos
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(0.14, 0, side * 0.1);
    leg.rotation.y = -side * 0.1;
    leg.add(box(0.78, 0.15, 0.17, pants, 0.39, 0.085, 0));
    leg.add(box(0.14, 0.12, 0.12, shoe, 0.84, 0.07, 0));
    group.add(leg);
  }

  // Braço esticado à frente da cabeça, com o relógio de ouro
  const reach = new THREE.Group();
  reach.position.set(-0.44, 0, -0.27);
  reach.add(box(0.16, 0.12, 0.2, shirt, 0, 0.07, 0));
  reach.add(box(0.38, 0.1, 0.12, shirt, -0.26, 0.06, -0.04));
  reach.add(box(0.05, 0.11, 0.13, lambert('#d9a520'), -0.47, 0.06, -0.04));
  reach.add(box(0.14, 0.07, 0.1, skin, -0.56, 0.045, -0.04));
  group.add(reach);

  // Outro braço ao longo do corpo
  group.add(box(0.46, 0.11, 0.12, shirt, -0.22, 0.06, 0.29));
  group.add(box(0.13, 0.07, 0.1, skin, 0.07, 0.045, 0.29));
}

/** Telefone com secretária eletrônica sobre o aparador, virado para a mesa (-x). */
function buildAnsweringMachine(obj: CaseObject, group: THREE.Group): void {
  const item = holdable({ tiltX: 1.05, turnY: Math.PI / 2 });
  item.position.y = 0.86;
  item.add(box(0.24, 0.06, 0.34, lambert(obj.color), 0, 0.03, 0));
  // Fone no gancho
  item.add(box(0.21, 0.03, 0.06, lambert('#0b1220'), 0, 0.085, -0.11));
  for (const s of [-1, 1]) item.add(box(0.06, 0.05, 0.075, lambert('#131c2d'), s * 0.08, 0.08, -0.11));
  // Visor, teclado e luz de recado
  const lcd = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.006, 0.17), new THREE.MeshBasicMaterial({ color: '#3f7a52' }));
  lcd.position.set(0.07, 0.063, 0.05);
  item.add(lcd);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      item.add(box(0.018, 0.01, 0.026, lambert('#94a3b8'), 0.02 - row * 0.028, 0.065, -0.015 + col * 0.036));
    }
  }
  item.add(box(0.03, 0.01, 0.03, lambert('#64748b'), -0.03, 0.065, 0.13));
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.02), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
  led.position.set(0.015, 0.066, 0.13);
  item.add(led);
  // Etiqueta embaixo
  item.add(box(0.1, 0.002, 0.14, lambert('#d6d3cb'), 0, -0.001, 0.03));
  group.add(item);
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

  // Conteúdo aparecendo na boca do saco
  const contents = holdable(LYING_FLAT);
  contents.position.set(0, 1.03, 0);
  contents.add(box(0.3, 0.03, 0.22, lambert('#b9c3cf'), 0, 0, 0));
  contents.add(box(0.28, 0.02, 0.2, lambert('#d5dce4'), 0.01, 0.02, 0.005));
  contents.add(box(0.07, 0.002, 0.05, lambert('#c08a8a'), -0.09, 0.031, -0.06));
  contents.add(box(0.05, 0.002, 0.04, lambert('#b07474'), 0.1, 0.031, 0.07));
  contents.add(box(0.1, 0.003, 0.08, lambert('#b07474'), 0.04, -0.016, 0.02));
  const doc = obj.clue?.document;
  if (doc) {
    // Papel rasgado em quatro: cada pedaço mostra o seu quarto do texto
    const size = { w: 0.2, d: 0.13 };
    const face = new THREE.MeshLambertMaterial({ map: makeDocumentTexture(doc, size.w, size.d) });
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const geometry = new THREE.PlaneGeometry(size.w / 2, size.d / 2);
        const uv = geometry.attributes.uv;
        for (let i = 0; i < uv.count; i++) {
          uv.setXY(i, uv.getX(i) / 2 + (sx > 0 ? 0.5 : 0), uv.getY(i) / 2 + (sz < 0 ? 0.5 : 0));
        }
        const piece = new THREE.Mesh(geometry, face);
        piece.rotation.set(-Math.PI / 2, 0, sx * sz * 0.07);
        piece.position.set(sx * (size.w / 4 + 0.006), 0.036, sz * (size.d / 4 + 0.006));
        contents.add(piece);
      }
    }
  }
  group.add(contents);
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
  const note = holdable(LYING_FLAT);
  note.position.set(0.12, 0.745, 0.04);
  note.add(paperSheet(obj, 0.27, 0.2, '#f3eedf'));
  group.add(note);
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

/** Rack da Sala de Estar com TV LCD 2010 e gravador DVR stand-alone (entrada AV1). */
function buildCctvStation(obj: CaseObject, group: THREE.Group): void {
  const { width: w, depth: d } = obj.size;
  const wood = lambert(obj.color);
  const darkWood = lambert(new THREE.Color(obj.color).multiplyScalar(0.75));
  const rackH = 0.56;

  // Rack de madeira encostado na parede da cozinha, voltado para o sofá (+z)
  group.add(box(w, rackH, d, wood, 0, rackH / 2, 0));
  group.add(box(w - 0.1, 0.16, d - 0.04, darkWood, 0, 0.22, 0.01));

  // Gravador DVR Stand-Alone à esquerda sobre o rack
  group.add(box(0.44, 0.08, 0.28, lambert('#1e293b'), -0.5, rackH + 0.04, 0.02));
  group.add(box(0.03, 0.016, 0.01, new THREE.MeshBasicMaterial({ color: '#ef4444' }), -0.65, rackH + 0.04, 0.162));
  group.add(box(0.07, 0.018, 0.01, new THREE.MeshBasicMaterial({ color: '#38bdf8' }), -0.38, rackH + 0.04, 0.162));

  // TV LCD 2010 (16:9) à direita sobre o rack (centro da tela em x = 0.1, y = 0.90)
  group.add(box(0.28, 0.04, 0.22, lambert('#1f2937'), 0.1, rackH + 0.02, -0.05));
  group.add(box(0.1, 0.12, 0.06, lambert('#1f2937'), 0.1, rackH + 0.08, -0.05));
  group.add(box(0.96, 0.58, 0.1, lambert('#111827'), 0.1, 0.9, -0.03));
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.48),
    new THREE.MeshBasicMaterial({ color: '#14261d' })
  );
  screen.position.set(0.1, 0.9, 0.022);
  group.add(screen);
  // Grade sutil na tela indicando canal de câmeras AV1
  const gridLine = new THREE.MeshBasicMaterial({ color: '#34d399' });
  group.add(box(0.01, 0.46, 0.005, gridLine, 0.1, 0.9, 0.024));
  group.add(box(0.84, 0.01, 0.005, gridLine, 0.1, 0.9, 0.024));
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
      if (obj.id === 'obj_mapa_percurso') {
        buildRouteMapBoard(group);
      } else {
        buildPainting(group);
      }
      const snap = snapToWall(x, z, room, 0.01);
      ({ x, z, rotY } = snap);
      break;
    }
    case 'alarm': {
      buildAlarm(group);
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
    case 'body':
      buildBody(obj, group);
      break;
    case 'answering_machine':
      buildAnsweringMachine(obj, group);
      break;
    case 'trash':
      buildTrash(obj, group);
      break;
    case 'mailbox':
      buildNoteTable(obj, group);
      break;
    case 'cctv':
      buildCctvStation(obj, group);
      if (z > 5.5) rotY = Math.PI;
      break;
    case 'cabinet':
      buildCabinet(obj, group);
      break;
    default: {
      const { width: w, height: h, depth: d } = obj.size;
      group.add(box(w, h, d, lambert(obj.color), 0, h / 2, 0));
    }
  }

  group.position.set(x, obj.position.y ?? 0, z);
  group.rotation.y = rotY;
  return group;
}
