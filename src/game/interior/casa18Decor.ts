import * as THREE from 'three';
import { makePixelTexture } from '../render/pixelTextures';
import type { AABB } from '../types';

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

function boxAt(x: number, z: number, halfX: number, halfZ: number): AABB {
  return { minX: x - halfX, maxX: x + halfX, minZ: z - halfZ, maxZ: z + halfZ };
}

/**
 * Obstáculos de colisão dos móveis da Casa 18 (Sobrado da Família Valadão).
 * Mantém livres todos os vãos de porta e o acesso aos objetos interativos.
 */
export const CASA18_DECOR_OBSTACLES: AABB[] = [
  // Sala de Visitas (SO): sofá sul, poltrona oeste, estante oeste, aparador telefone
  boxAt(-4.8, 6.2, 1.15, 0.45),
  boxAt(-6.8, 4.5, 0.44, 0.44),
  boxAt(-7.62, 2.7, 0.28, 0.9),
  boxAt(-2.1, 6.45, 0.45, 0.28),

  // Sala de Jantar (SE): mesa de jantar, 6 cadeiras, cristaleira leste
  boxAt(4.6, 4.4, 1.15, 0.65),
  boxAt(3.9, 3.55, 0.22, 0.22),
  boxAt(4.6, 3.55, 0.22, 0.22),
  boxAt(5.3, 3.55, 0.22, 0.22),
  boxAt(3.9, 5.25, 0.22, 0.22),
  boxAt(4.6, 5.25, 0.22, 0.22),
  boxAt(5.3, 5.25, 0.22, 0.22),
  boxAt(7.6, 2.35, 0.3, 0.7),

  // Copa & Adega (Centro-Leste): adega na parede leste e prateleira norte
  boxAt(7.55, -0.35, 0.32, 1.15),
  boxAt(6.6, -1.75, 0.8, 0.28),

  // Cozinha Completa (NE): geladeira, fogão, bancada com pia, ilha central
  boxAt(2.8, -6.45, 0.42, 0.4),
  boxAt(4.1, -6.48, 0.45, 0.38),
  boxAt(6.4, -6.5, 1.45, 0.38),
  boxAt(5.0, -4.35, 0.95, 0.45),

  // Banheiro Social Completo (Centro-Oeste): box de vidro, vaso sanitário, gabinete com pia
  boxAt(-6.4, -0.85, 0.06, 1.25),
  boxAt(-7.15, 0.4, 0.72, 0.06),
  boxAt(-5.4, 1.0, 0.26, 0.36),
  boxAt(-7.52, -1.15, 0.36, 0.6),

  // Quarto de Nair (NO): cama de solteiro e guarda-roupa
  boxAt(-7.05, -5.65, 0.68, 1.05),
  boxAt(-7.5, -3.15, 0.34, 0.75),

  // Escritório de Anísio (Centro-Norte): cadeira giratória e estante leste
  boxAt(-0.3, -6.05, 0.3, 0.3),
  boxAt(1.75, -4.6, 0.3, 1.15),
];

function addDoorFrame(
  group: THREE.Group,
  axis: 'x' | 'z',
  wallCoord: number,
  gapMin: number,
  gapMax: number,
  wallThick: number,
  woodMat: THREE.Material,
  plasterMat: THREE.Material
): void {
  const doorH = 2.15;
  const wallH = 2.6;
  const span = gapMax - gapMin;
  const mid = (gapMin + gapMax) / 2;
  const frameDepth = wallThick + 0.04;
  const jamb = 0.06;

  if (axis === 'z') {
    group.add(box(span, wallH - doorH, wallThick, plasterMat, mid, (wallH + doorH) / 2, wallCoord));
    group.add(box(span, jamb, frameDepth, woodMat, mid, doorH - jamb / 2, wallCoord));
    group.add(box(jamb, doorH, frameDepth, woodMat, gapMin + jamb / 2, doorH / 2, wallCoord));
    group.add(box(jamb, doorH, frameDepth, woodMat, gapMax - jamb / 2, doorH / 2, wallCoord));
  } else {
    group.add(box(wallThick, wallH - doorH, span, plasterMat, wallCoord, (wallH + doorH) / 2, mid));
    group.add(box(frameDepth, jamb, span, woodMat, wallCoord, doorH - jamb / 2, mid));
    group.add(box(frameDepth, doorH, jamb, woodMat, wallCoord, doorH / 2, gapMin + jamb / 2));
    group.add(box(frameDepth, doorH, jamb, woodMat, wallCoord, doorH / 2, gapMax - jamb / 2));
  }
}

function addDiningChair(
  group: THREE.Group,
  x: number,
  z: number,
  rotY: number,
  woodMat: THREE.Material,
  fabricMat: THREE.Material
): void {
  const c = new THREE.Group();
  c.position.set(x, 0, z);
  c.rotation.y = rotY;
  c.add(box(0.42, 0.045, 0.42, fabricMat, 0, 0.45, 0));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      c.add(box(0.04, 0.43, 0.04, woodMat, sx * 0.17, 0.215, sz * 0.17));
    }
  }
  c.add(box(0.04, 0.48, 0.04, woodMat, -0.17, 0.69, -0.17));
  c.add(box(0.04, 0.48, 0.04, woodMat, 0.17, 0.69, -0.17));
  c.add(box(0.36, 0.24, 0.04, fabricMat, 0, 0.78, -0.17));
  group.add(c);
}

function addPottedPlant(group: THREE.Group, x: number, z: number, scale = 1): void {
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.12 * scale, 0.32 * scale, 8),
    lambert('#9a5b3c')
  );
  pot.position.set(x, 0.16 * scale, z);
  pot.castShadow = true;
  group.add(pot);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24 * scale, 0), lambert('#2d6a3e'));
  crown.position.set(x, 0.64 * scale, z);
  crown.castShadow = true;
  group.add(crown);
}

function buildDoorsAndTrim(group: THREE.Group): void {
  const frameWood = lambert('#442615');
  const trimWood = lambert('#3b2012');
  const plaster = lambert('#b8ae9c');

  // Batentes das 5 portas internas
  addDoorFrame(group, 'x', -4.2, -0.9, 0.3, 0.24, frameWood, plaster); // Banheiro
  addDoorFrame(group, 'z', -2.2, -4.15, -2.85, 0.24, frameWood, plaster); // Quarto de Nair
  addDoorFrame(group, 'z', -2.2, -1.0, 0.4, 0.24, frameWood, plaster); // Escritório
  addDoorFrame(group, 'x', 2.2, -1.0, 0.3, 0.24, frameWood, plaster); // Copa
  addDoorFrame(group, 'z', -2.2, 4.1, 5.5, 0.24, frameWood, plaster); // Cozinha <-> Copa
  addDoorFrame(group, 'z', 1.5, 4.1, 5.5, 0.24, frameWood, plaster); // Copa <-> Jantar

  // Porta principal de saída
  group.add(box(0.08, 2.15, 0.1, frameWood, -0.54, 1.075, 6.95));
  group.add(box(0.08, 2.15, 0.1, frameWood, 0.54, 1.075, 6.95));
  group.add(box(1.16, 0.08, 0.1, frameWood, 0, 2.135, 6.95));
  group.add(box(1.0, 0.015, 0.58, lambert('#6b4423'), 0, 0.008, 6.45));

  // Rodapés de mogno na área social
  group.add(box(15.9, 0.12, 0.03, trimWood, 0, 0.06, 6.985));
  group.add(box(0.03, 0.12, 5.4, trimWood, -7.985, 0.06, 4.25));
  group.add(box(0.03, 0.12, 5.4, trimWood, 7.985, 0.06, 4.25));
}

function buildLivingAndHall(group: THREE.Group): void {
  const mahogany = lambert('#4a2816');
  const leather = lambert('#3b2218');
  const cushion = lambert('#523225');
  const brass = lambert('#c29b41');

  // Sofá de couro clássico encostado na parede sul
  group.add(box(2.25, 0.34, 0.85, leather, -4.8, 0.22, 6.2));
  group.add(box(2.25, 0.55, 0.22, leather, -4.8, 0.66, 6.51));
  group.add(box(0.22, 0.42, 0.85, leather, -5.81, 0.48, 6.2));
  group.add(box(0.22, 0.42, 0.85, leather, -3.79, 0.48, 6.2));
  group.add(box(1.8, 0.08, 0.62, cushion, -4.8, 0.41, 6.14));

  // Poltrona clássica a oeste
  group.add(box(0.84, 0.34, 0.82, leather, -6.8, 0.22, 4.5));
  group.add(box(0.2, 0.54, 0.82, leather, -7.12, 0.64, 4.5));
  group.add(box(0.84, 0.38, 0.18, leather, -6.8, 0.44, 4.84));
  group.add(box(0.84, 0.38, 0.18, leather, -6.8, 0.44, 4.16));

  // Câmera digital de Clara pousada sobre a mesinha interativa (-3.2, 4.5)
  group.add(box(0.11, 0.065, 0.04, lambert('#1e293b'), -3.2, 0.79, 4.5));
  group.add(box(0.04, 0.04, 0.025, lambert('#475569'), -3.2, 0.79, 4.475));
  // Taças de espumante do brinde na mesma mesa
  for (const gx of [-3.48, -3.38]) {
    const flute = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.015, 0.16, 6), lambert('#cbd5e1'));
    flute.position.set(gx, 0.84, 4.58);
    group.add(flute);
  }

  // Estante alta com relógio e livros da fazenda na parede oeste
  group.add(box(0.45, 2.0, 1.75, mahogany, -7.65, 1.0, 2.7));
  for (const sy of [0.5, 1.0, 1.5]) {
    group.add(box(0.4, 0.04, 1.65, lambert('#633922'), -7.62, sy, 2.7));
  }
  const bookColors = ['#7f1d1d', '#14532d', '#1e3a8a', '#78350f', '#334155'];
  for (let i = 0; i < 6; i++) {
    group.add(box(0.24, 0.26, 0.07, lambert(bookColors[i % bookColors.length]), -7.58, 1.15, 2.1 + i * 0.16));
  }

  // Mesinha com telefone fixo no hall
  group.add(box(0.85, 0.74, 0.5, mahogany, -2.1, 0.37, 6.45));
  group.add(box(0.22, 0.09, 0.2, lambert('#1f2937'), -2.1, 0.785, 6.45));
  group.add(box(0.2, 0.04, 0.06, lambert('#0f172a'), -2.1, 0.85, 6.45));

  // Quadro campestre na parede oeste e vaso na entrada
  const art = new THREE.Group();
  art.position.set(-7.97, 1.65, 4.9);
  art.rotation.y = Math.PI / 2;
  art.add(box(1.3, 0.88, 0.03, brass, 0, 0, 0.015));
  art.add(box(1.18, 0.76, 0.01, lambert('#4d6b53'), 0, 0, 0.032));
  art.add(box(0.7, 0.28, 0.01, lambert('#9a7b4f'), 0, -0.18, 0.038));
  group.add(art);
  addPottedPlant(group, -1.25, 6.5, 0.95);
}

function buildDiningRoom(group: THREE.Group): void {
  const mahogany = lambert('#472413');
  const creamCloth = lambert('#ece5d3');
  const chairSeat = lambert('#7f1d1d');
  const glass = new THREE.MeshLambertMaterial({ color: '#c7dce8', transparent: true, opacity: 0.45 });

  // Mesa de jantar para 6 lugares com toalha creme e castiçal
  group.add(box(2.2, 0.07, 1.18, mahogany, 4.6, 0.75, 4.4));
  group.add(box(1.9, 0.03, 0.96, creamCloth, 4.6, 0.79, 4.4));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      group.add(box(0.08, 0.72, 0.08, mahogany, 4.6 + sx * 0.96, 0.36, 4.4 + sz * 0.46));
    }
  }
  // Arranjo central e taças
  group.add(box(0.24, 0.14, 0.24, lambert('#d4af37'), 4.6, 0.87, 4.4));
  group.add(box(0.32, 0.18, 0.32, lambert('#991b1b'), 4.6, 1.0, 4.4));
  for (const cx of [3.9, 4.6, 5.3]) {
    addDiningChair(group, cx, 3.55, 0, mahogany, chairSeat);
    addDiningChair(group, cx, 5.25, Math.PI, mahogany, chairSeat);
  }

  // Cristaleira na parede leste
  group.add(box(0.5, 1.95, 1.35, mahogany, 7.65, 0.975, 2.35));
  group.add(box(0.04, 1.1, 1.2, glass, 7.39, 1.32, 2.35));
  for (let i = 0; i < 4; i++) {
    group.add(box(0.18, 0.08, 0.18, lambert('#f1f5f9'), 7.6, 1.15, 1.95 + i * 0.26));
  }

  // Janela leste da sala de jantar com cortinas pesadas (atrás das quais está a xícara usada)
  group.add(box(0.08, 1.5, 1.7, lambert('#bae6fd'), 7.96, 1.48, 4.3));
  group.add(box(0.12, 0.06, 1.8, mahogany, 7.94, 0.74, 4.3));
  const curtainMat = lambert('#6e252e');
  group.add(box(0.12, 2.25, 0.55, curtainMat, 7.82, 1.2, 3.45));
  group.add(box(0.12, 2.25, 0.55, curtainMat, 7.82, 1.2, 5.15));

  // Xícara de café com açúcar pousada na mesinha/parapeito interativo (7.45, 4.3)
  group.add(box(0.16, 0.02, 0.16, lambert('#f8fafc'), 7.45, 0.77, 4.3));
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.075, 8), lambert('#f8fafc'));
  cup.position.set(7.45, 0.81, 4.3);
  group.add(cup);
  group.add(box(0.055, 0.01, 0.055, lambert('#3e2723'), 7.45, 0.84, 4.3));
}

function buildPantryAndKitchen(group: THREE.Group): void {
  const tileWall = lambert('#e2e8f0', { map: makePixelTexture('#e2e8f0', 'tiles', 6, 3, 22) });
  const darkWood = lambert('#4a2d1b');
  const granite = lambert('#374151');
  const cream = lambert('#ede7d5');
  const steel = lambert('#94a3b8');

  // --- Copa & Adega ---
  // Rack da adega na parede leste com garrafas horizontais
  group.add(box(0.45, 1.9, 2.2, darkWood, 7.72, 0.95, -0.35));
  const bottleMat = lambert('#14532d');
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.26, 6), bottleMat);
      bottle.rotation.z = Math.PI / 2;
      bottle.position.set(7.65, 0.45 + r * 0.45, -1.0 + c * 0.42);
      group.add(bottle);
    }
  }
  // Prateleira norte da copa com bule e xícaras
  group.add(box(1.5, 0.86, 0.48, darkWood, 6.6, 0.43, -1.75));
  group.add(box(0.22, 0.2, 0.22, steel, 6.4, 0.96, -1.75));

  // Bandeja do café + frasco de adoçante sobre o aparador interativo da copa (3.1, 1.05)
  group.add(box(0.42, 0.02, 0.28, steel, 3.1, 0.75, 1.05));
  const sweetener = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.11, 8), lambert('#f8fafc'));
  sweetener.position.set(3.15, 0.81, 1.05);
  group.add(sweetener);
  group.add(box(0.05, 0.02, 0.05, lambert('#dc2626'), 3.15, 0.87, 1.05));

  // --- Cozinha Completa ---
  // Azulejos na parede norte e leste da cozinha
  group.add(box(5.7, 2.1, 0.02, tileWall, 5.1, 1.05, -6.98));
  group.add(box(0.02, 2.1, 4.7, tileWall, 7.98, 1.05, -4.6));

  // Geladeira creme clássica
  group.add(box(0.78, 1.88, 0.72, cream, 2.8, 0.94, -6.45));
  group.add(box(0.76, 0.025, 0.03, steel, 2.8, 1.32, -6.08));
  group.add(box(0.04, 0.28, 0.04, steel, 3.06, 1.6, -6.07));
  group.add(box(0.04, 0.38, 0.04, steel, 3.06, 0.95, -6.07));

  // Fogão de 6 bocas com panela de sopa e coifa
  group.add(box(0.86, 0.86, 0.68, lambert('#cbd5e1'), 4.1, 0.43, -6.48));
  group.add(box(0.76, 0.42, 0.03, lambert('#1e293b'), 4.1, 0.36, -6.13));
  group.add(box(0.92, 0.18, 0.6, steel, 4.1, 2.15, -6.5));
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.16, 10), steel);
  pot.position.set(4.0, 0.94, -6.45);
  group.add(pot);

  // Bancada de granito com pia dupla, torneira e armários superiores
  group.add(box(2.8, 0.86, 0.66, lambert('#cbd5e1'), 6.4, 0.43, -6.5));
  group.add(box(2.86, 0.05, 0.7, granite, 6.4, 0.88, -6.5));
  group.add(box(0.85, 0.04, 0.44, steel, 6.2, 0.91, -6.48));
  group.add(box(0.04, 0.24, 0.04, steel, 6.2, 1.03, -6.72));
  group.add(box(2.7, 0.68, 0.36, cream, 6.4, 2.02, -6.78));

  // Ilha central de preparo com tábua e facas
  group.add(box(1.85, 0.84, 0.82, cream, 5.0, 0.42, -4.35));
  group.add(box(1.92, 0.05, 0.88, granite, 5.0, 0.86, -4.35));
  group.add(box(0.4, 0.03, 0.28, lambert('#a16207'), 4.65, 0.9, -4.35));
}

function buildBathroomAndBedroom(group: THREE.Group): void {
  const tileMat = lambert('#dbe6ef', { map: makePixelTexture('#dbe6ef', 'tiles', 5, 3, 41) });
  const ceramic = lambert('#f1f5f9');
  const glass = new THREE.MeshLambertMaterial({ color: '#bae6fd', transparent: true, opacity: 0.36 });
  const chrome = lambert('#cbd5e1');

  // --- Banheiro Social Completo ---
  group.add(box(3.75, 2.1, 0.02, tileMat, -6.1, 1.05, -2.07));
  group.add(box(0.02, 2.1, 3.45, tileMat, -7.98, 1.05, -0.35));
  group.add(box(3.75, 2.1, 0.02, tileMat, -6.1, 1.05, 1.37));

  // Box de vidro no canto norte-leste do banheiro
  group.add(box(0.03, 2.0, 2.4, glass, -6.4, 1.0, -0.85));
  group.add(box(1.4, 2.0, 0.03, glass, -7.15, 1.0, 0.4));
  group.add(box(0.06, 0.06, 0.26, chrome, -7.75, 2.05, -0.85));

  // Vaso sanitário e descarga
  group.add(box(0.4, 0.38, 0.56, ceramic, -5.4, 0.19, 1.0));
  group.add(box(0.38, 0.42, 0.18, ceramic, -5.4, 0.58, 1.24));

  // Gabinete com pia de mármore, espelho e toalheiro
  group.add(box(0.62, 0.78, 1.15, lambert('#6e482c'), -7.52, 0.39, -1.15));
  group.add(box(0.66, 0.05, 1.2, ceramic, -7.52, 0.8, -1.15));
  group.add(box(0.03, 0.85, 0.9, lambert('#94a3b8'), -7.94, 1.5, -1.15));
  group.add(box(0.04, 0.36, 0.42, lambert('#bfdbfe'), -7.92, 1.05, 0.95));

  // --- Quarto de Nair ---
  const pine = lambert('#78492a');
  const quilt = lambert('#3b6e8c');
  // Cama de solteiro encostada na parede oeste/norte
  group.add(box(1.28, 0.32, 2.0, pine, -7.05, 0.22, -5.65));
  group.add(box(1.18, 0.18, 1.88, lambert('#f8fafc'), -7.05, 0.42, -5.65));
  group.add(box(1.2, 0.14, 1.35, quilt, -7.05, 0.46, -5.36));
  group.add(box(0.65, 0.1, 0.38, lambert('#e2e8f0'), -7.05, 0.54, -6.34));
  group.add(box(1.28, 0.52, 0.08, pine, -7.05, 0.62, -6.68));

  // Guarda-roupa de madeira
  group.add(box(0.64, 1.98, 1.45, pine, -7.5, 0.99, -3.15));
  group.add(box(0.02, 1.88, 0.02, lambert('#3e2313'), -7.17, 0.99, -3.15));

  // Caixinha de remédio (digitálico) sobre o criado-mudo interativo (-5.75, -6.35)
  group.add(box(0.14, 0.04, 0.1, lambert('#fef2f2'), -5.75, 0.78, -6.35));
  group.add(box(0.04, 0.042, 0.102, lambert('#dc2626'), -5.79, 0.78, -6.35));
}

function buildOffice(group: THREE.Group): void {
  const mahogany = lambert('#472413');
  const leather = lambert('#1f2937');
  const darkMetal = lambert('#1e293b');

  // Cadeira giratória de couro atrás da escrivaninha interativa (-0.3, -5.2)
  const chair = new THREE.Group();
  chair.position.set(-0.3, 0, -6.05);
  chair.add(box(0.48, 0.04, 0.48, darkMetal, 0, 0.04, 0));
  chair.add(box(0.06, 0.36, 0.06, darkMetal, 0, 0.24, 0));
  chair.add(box(0.5, 0.08, 0.46, leather, 0, 0.46, 0));
  chair.add(box(0.48, 0.52, 0.08, leather, 0, 0.76, -0.2));
  group.add(chair);

  // Agenda aberta sobre a escrivaninha (-0.3, -5.2)
  group.add(box(0.32, 0.02, 0.24, lambert('#7f1d1d'), -0.3, 0.77, -5.12));
  group.add(box(0.28, 0.024, 0.21, lambert('#f5f0e1'), -0.3, 0.775, -5.12));

  // Estante de arquivos da Fazenda Santa Inês na parede leste
  group.add(box(0.5, 2.0, 2.2, mahogany, 1.82, 1.0, -4.6));
  const folderColors = ['#ca8a04', '#166534', '#991b1b', '#1e40af'];
  for (let i = 0; i < 8; i++) {
    group.add(box(0.28, 0.3, 0.08, lambert(folderColors[i % folderColors.length]), 1.78, 1.25, -5.3 + i * 0.2));
  }

  // Mapa/quadro da Fazenda Santa Inês na parede norte
  const mapArt = new THREE.Group();
  mapArt.position.set(-0.3, 1.62, -6.96);
  mapArt.add(box(1.4, 0.9, 0.03, mahogany, 0, 0, 0.015));
  mapArt.add(box(1.26, 0.76, 0.01, lambert('#d6cba8'), 0, 0, 0.032));
  mapArt.add(box(0.6, 0.35, 0.01, lambert('#4d7c0f'), -0.15, 0.04, 0.038));
  group.add(mapArt);
}

/** Constrói móveis, banheiro, cozinha, quarto e detalhes de personalidade da Casa 18. */
export function buildCasa18Decor(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'casa18_decor';
  buildDoorsAndTrim(group);
  buildLivingAndHall(group);
  buildDiningRoom(group);
  buildPantryAndKitchen(group);
  buildBathroomAndBedroom(group);
  buildOffice(group);
  return group;
}
