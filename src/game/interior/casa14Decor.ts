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
 * Obstáculos de colisão dos móveis e divisórias decorativas da Casa 14.
 * Mantém vãos livres em todas as portas e acesso a todos os objetos interativos.
 */
export const CASA14_DECOR_OBSTACLES: AABB[] = [
  // Banheiro: box de chuveiro (parede de vidro oeste e sul) e vaso sanitário
  boxAt(6.2, -0.4, 0.06, 0.66),
  boxAt(6.83, 0.95, 0.63, 0.06),
  boxAt(5.3, 1.85, 0.25, 0.35),
  boxAt(6.05, 1.98, 0.14, 0.14),

  // Quarto: cama de casal, criados-mudos, guarda-roupa, cadeira do PC
  boxAt(6.2, -4.4, 1.0, 0.8),
  boxAt(7.05, -5.65, 0.25, 0.25),
  boxAt(7.05, -3.15, 0.25, 0.25),
  boxAt(5.6, -1.65, 1.0, 0.32),
  boxAt(3.2, -5.25, 0.28, 0.28),

  // Escritório: mesa executiva (encostada em obj_drawer), cadeira, estante de livros, poltrona
  boxAt(-0.7, -4.5, 0.85, 0.43),
  boxAt(-0.7, -5.25, 0.3, 0.3),
  boxAt(-3.12, -3.6, 0.24, 0.9),
  boxAt(1.15, -2.0, 0.38, 0.38),

  // Cozinha: geladeira, fogão, balcão com pia, mesinha com bancos
  boxAt(-7.05, -2.35, 0.36, 0.38),
  boxAt(-7.05, -1.05, 0.34, 0.34),
  boxAt(-7.05, 0.65, 0.35, 0.85),
  boxAt(-4.45, -1.8, 0.45, 0.45),

  // Área de Serviço: máquina de lavar e tanque
  boxAt(-4.3, -6.35, 0.34, 0.34),
  boxAt(-7.05, -4.8, 0.35, 0.45),

  // Sala de Estar: rack da TV, sofá, mesa de centro, poltrona, luminária de chão, vaso
  boxAt(-5.2, 2.48, 0.8, 0.25),
  boxAt(-5.2, 5.95, 1.1, 0.45),
  boxAt(-5.2, 4.45, 0.55, 0.32),
  boxAt(-6.8, 4.35, 0.42, 0.42),
  boxAt(-6.9, 6.25, 0.18, 0.18),
  boxAt(-3.3, 2.55, 0.22, 0.22),

  // Hall e Sala de Jantar: cabideiro, mesa de jantar, cadeiras, aparador, vaso
  boxAt(-2.2, 6.4, 0.22, 0.22),
  boxAt(5.0, 4.8, 0.9, 0.55),
  boxAt(4.55, 4.05, 0.22, 0.22),
  boxAt(5.45, 4.05, 0.22, 0.22),
  boxAt(4.55, 5.55, 0.22, 0.22),
  boxAt(5.45, 5.55, 0.22, 0.22),
  boxAt(7.1, 4.8, 0.26, 0.95),
  boxAt(6.9, 6.4, 0.22, 0.22),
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
    // Parede ao longo de X (z fixo)
    group.add(box(span, wallH - doorH, wallThick, plasterMat, mid, (wallH + doorH) / 2, wallCoord));
    group.add(box(span, jamb, frameDepth, woodMat, mid, doorH - jamb / 2, wallCoord));
    group.add(box(jamb, doorH, frameDepth, woodMat, gapMin + jamb / 2, doorH / 2, wallCoord));
    group.add(box(jamb, doorH, frameDepth, woodMat, gapMax - jamb / 2, doorH / 2, wallCoord));
  } else {
    // Parede ao longo de Z (x fixo)
    group.add(box(wallThick, wallH - doorH, span, plasterMat, wallCoord, (wallH + doorH) / 2, mid));
    group.add(box(frameDepth, jamb, span, woodMat, wallCoord, doorH - jamb / 2, mid));
    group.add(box(frameDepth, doorH, jamb, woodMat, wallCoord, doorH / 2, gapMin + jamb / 2));
    group.add(box(frameDepth, doorH, jamb, woodMat, wallCoord, doorH / 2, gapMax - jamb / 2));
  }
}

function addPottedPlant(group: THREE.Group, x: number, z: number, scale = 1): void {
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.12 * scale, 0.3 * scale, 8),
    lambert('#8c4a2b')
  );
  pot.position.set(x, 0.15 * scale, z);
  pot.castShadow = true;
  group.add(pot);

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.14 * scale, 0.04 * scale, 8),
    lambert('#2b1d12')
  );
  soil.position.set(x, 0.29 * scale, z);
  group.add(soil);

  const leafMat = lambert('#2f6e39');
  const leafDark = lambert('#1e4d26');
  group.add(box(0.04 * scale, 0.35 * scale, 0.04 * scale, lambert('#3f6212'), x, 0.45 * scale, z));
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24 * scale, 0), leafMat);
  crown.position.set(x, 0.68 * scale, z);
  crown.scale.set(1.1, 0.9, 1.1);
  crown.castShadow = true;
  group.add(crown);

  const sideLeaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16 * scale, 0), leafDark);
  sideLeaf.position.set(x + 0.14 * scale, 0.54 * scale, z - 0.1 * scale);
  sideLeaf.castShadow = true;
  group.add(sideLeaf);
}

function addFramedArt(
  group: THREE.Group,
  x: number,
  y: number,
  z: number,
  rotY: number,
  w: number,
  h: number,
  frameColor: string,
  canvasColor: string,
  accentColor: string
): void {
  const art = new THREE.Group();
  art.position.set(x, y, z);
  art.rotation.y = rotY;
  art.add(box(w, h, 0.03, lambert(frameColor), 0, 0, 0.015));
  art.add(box(w - 0.08, h - 0.08, 0.01, lambert(canvasColor), 0, 0, 0.031));
  art.add(box(w * 0.45, h * 0.35, 0.01, lambert(accentColor), -w * 0.12, h * 0.05, 0.036));
  group.add(art);
}

function addChair(group: THREE.Group, x: number, z: number, rotY: number, woodMat: THREE.Material, seatMat: THREE.Material): void {
  const c = new THREE.Group();
  c.position.set(x, 0, z);
  c.rotation.y = rotY;
  c.add(box(0.42, 0.04, 0.42, seatMat, 0, 0.45, 0));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      c.add(box(0.04, 0.43, 0.04, woodMat, sx * 0.17, 0.215, sz * 0.17));
    }
  }
  c.add(box(0.04, 0.46, 0.04, woodMat, -0.17, 0.68, -0.17));
  c.add(box(0.04, 0.46, 0.04, woodMat, 0.17, 0.68, -0.17));
  c.add(box(0.38, 0.2, 0.04, woodMat, 0, 0.8, -0.17));
  group.add(c);
}

function addSwivelChair(group: THREE.Group, x: number, z: number, rotY: number, leatherColor: string): void {
  const c = new THREE.Group();
  c.position.set(x, 0, z);
  c.rotation.y = rotY;
  const darkMetal = lambert('#1e293b');
  const leather = lambert(leatherColor);
  // Base estrela e pistão
  c.add(box(0.48, 0.04, 0.06, darkMetal, 0, 0.04, 0));
  c.add(box(0.06, 0.04, 0.48, darkMetal, 0, 0.04, 0));
  c.add(box(0.06, 0.36, 0.06, darkMetal, 0, 0.24, 0));
  // Assento, apoio de braços e encosto
  c.add(box(0.48, 0.08, 0.46, leather, 0, 0.45, 0));
  c.add(box(0.05, 0.22, 0.32, darkMetal, -0.25, 0.58, 0));
  c.add(box(0.05, 0.22, 0.32, darkMetal, 0.25, 0.58, 0));
  c.add(box(0.46, 0.5, 0.08, leather, 0, 0.74, -0.2));
  group.add(c);
}

function buildArchitecturalDetails(group: THREE.Group): void {
  const frameWood = lambert('#4a2e1a');
  const trimWood = lambert('#3f2616');
  const plaster = lambert('#a39a88');

  // Batentes das 5 portas internas (vãos livres de passagem)
  addDoorFrame(group, 'x', -3.5, 0.0, 1.4, 0.24, frameWood, plaster);
  addDoorFrame(group, 'z', -3.2, -6.0, -4.6, 0.24, frameWood, plaster);
  addDoorFrame(group, 'z', -1.2, -1.5, -0.1, 0.24, frameWood, plaster);
  addDoorFrame(group, 'z', -1.2, 2.22, 3.62, 0.24, frameWood, plaster);
  addDoorFrame(group, 'x', 3.9, 0.1, 1.4, 0.24, frameWood, plaster);

  // Moldura da porta de saída da casa + capacho de entrada
  group.add(box(0.07, 2.15, 0.1, frameWood, -0.535, 1.075, 6.95));
  group.add(box(0.07, 2.15, 0.1, frameWood, 0.535, 1.075, 6.95));
  group.add(box(1.14, 0.07, 0.1, frameWood, 0, 2.135, 6.95));
  group.add(box(0.9, 0.015, 0.55, lambert('#785233'), 0, 0.008, 6.45));

  // Rodapés nas paredes principais das áreas secas
  group.add(box(15.0, 0.11, 0.03, trimWood, 0, 0.055, 6.985));
  group.add(box(0.03, 0.11, 4.9, trimWood, -7.485, 0.055, 4.55));
  group.add(box(0.03, 0.11, 4.5, trimWood, 7.485, 0.055, 4.75));
  group.add(box(0.03, 0.11, 5.7, trimWood, 7.485, 0.055, -4.15));
}

function buildBathroom(group: THREE.Group): void {
  // Azulejos nas 4 paredes do banheiro (altura 2.1 m) + faixa decorativa azul
  const wallTileMat = lambert('#d6e2eb', {
    map: makePixelTexture('#d6e2eb', 'tiles', 6, 3, 31),
  });
  const bandMat = lambert('#3b6e8c');
  const tileH = 2.1;

  // Parede norte (z = -1.07), parede leste (x = 7.48), parede sul (z = 2.27)
  group.add(box(3.48, tileH, 0.02, wallTileMat, 5.75, tileH / 2, -1.07));
  group.add(box(3.48, 0.12, 0.025, bandMat, 5.75, 1.35, -1.068));

  group.add(box(0.02, tileH, 3.36, wallTileMat, 7.48, tileH / 2, 0.6));
  group.add(box(0.025, 0.12, 3.36, bandMat, 7.475, 1.35, 0.6));

  group.add(box(3.48, tileH, 0.02, wallTileMat, 5.75, tileH / 2, 2.27));
  group.add(box(3.48, 0.12, 0.025, bandMat, 5.75, 1.35, 2.268));

  // Parede oeste (x = 4.03) respeitando o vão da porta (z = 0.1..1.4)
  group.add(box(0.02, tileH, 1.18, wallTileMat, 4.03, tileH / 2, -0.49));
  group.add(box(0.025, 0.12, 1.18, bandMat, 4.035, 1.35, -0.49));
  group.add(box(0.02, tileH, 0.88, wallTileMat, 4.03, tileH / 2, 1.84));
  group.add(box(0.025, 0.12, 0.88, bandMat, 4.035, 1.35, 1.84));

  // Box do chuveiro (x: 6.2..7.48, z: -1.06..0.95)
  const ceramicWhite = lambert('#f1f5f9');
  const aluminum = lambert('#94a3b8');
  const glassMat = new THREE.MeshLambertMaterial({
    color: '#93c5fd',
    transparent: true,
    opacity: 0.35,
  });

  // Piso elevado do box, mureta branca e ralo metálico
  group.add(box(1.28, 0.03, 2.01, lambert('#bccad6'), 6.84, 0.015, -0.055));
  group.add(box(0.14, 0.01, 0.14, aluminum, 7.05, 0.035, -0.05));
  group.add(box(0.08, 0.1, 2.01, ceramicWhite, 6.2, 0.05, -0.055));
  group.add(box(1.28, 0.1, 0.08, ceramicWhite, 6.84, 0.05, 0.95));

  // Vidros temperados e perfis de alumínio (entrada do box fica em x = 6.2, z = 0.25..0.95)
  group.add(box(0.03, 1.85, 1.3, glassMat, 6.2, 1.0, -0.4));
  group.add(box(0.04, 1.88, 0.04, aluminum, 6.2, 1.0, -1.04));
  group.add(box(0.04, 1.88, 0.04, aluminum, 6.2, 1.0, 0.24));
  group.add(box(0.04, 0.04, 2.0, aluminum, 6.2, 1.94, -0.05));

  group.add(box(1.26, 1.85, 0.03, glassMat, 6.84, 1.0, 0.95));
  group.add(box(0.04, 1.88, 0.04, aluminum, 6.2, 1.0, 0.95));
  group.add(box(0.04, 1.88, 0.04, aluminum, 7.46, 1.0, 0.95));
  group.add(box(1.28, 0.04, 0.04, aluminum, 6.84, 1.94, 0.95));

  // Chuveiro elétrico branco na parede leste, registro e cantoneira com frascos
  group.add(box(0.24, 0.04, 0.04, ceramicWhite, 7.34, 2.08, -0.05));
  const showerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.1, 8), ceramicWhite);
  showerHead.position.set(7.22, 2.02, -0.05);
  group.add(showerHead);
  group.add(box(0.05, 0.12, 0.08, aluminum, 7.45, 1.15, -0.05));
  group.add(box(0.2, 0.03, 0.2, aluminum, 7.36, 1.18, -0.92));
  group.add(box(0.06, 0.16, 0.06, lambert('#0ea5e9'), 7.36, 1.28, -0.94));
  group.add(box(0.05, 0.14, 0.05, lambert('#f43f5e'), 7.35, 1.27, -0.84));

  // Vaso sanitário com caixa acoplada em (5.3, 1.85) virado para o norte (-z)
  const toilet = new THREE.Group();
  toilet.position.set(5.3, 0, 1.85);
  toilet.add(box(0.28, 0.34, 0.36, ceramicWhite, 0, 0.17, 0));
  toilet.add(box(0.38, 0.08, 0.44, ceramicWhite, 0, 0.36, -0.02));
  toilet.add(box(0.26, 0.02, 0.3, lambert('#1e293b'), 0, 0.402, -0.04));
  toilet.add(box(0.36, 0.03, 0.4, lambert('#e2e8f0'), 0, 0.42, -0.02));
  toilet.add(box(0.38, 0.44, 0.2, ceramicWhite, 0, 0.6, 0.2));
  toilet.add(box(0.05, 0.02, 0.05, aluminum, 0, 0.83, 0.2));
  group.add(toilet);

  // Papeleira na parede sul + lixinho do banheiro
  group.add(box(0.14, 0.04, 0.08, aluminum, 4.65, 0.65, 2.22));
  group.add(box(0.11, 0.1, 0.09, lambert('#f8fafc'), 4.65, 0.61, 2.2));
  const bathBin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.28, 8), aluminum);
  bathBin.position.set(6.05, 0.14, 1.98);
  bathBin.castShadow = true;
  group.add(bathBin);

  // Toalheiro na parede leste (fora do box) e tapetinhos de pano
  group.add(box(0.04, 0.04, 0.56, aluminum, 7.44, 1.22, 1.6));
  group.add(box(0.03, 0.55, 0.44, lambert('#2563eb'), 7.42, 0.94, 1.6));
  group.add(box(0.75, 0.015, 0.45, lambert('#3b82f6'), 5.0, 0.008, -0.05));
  group.add(box(0.55, 0.015, 0.75, lambert('#60a5fa'), 5.75, 0.008, 0.55));
}

function buildBedroom(group: THREE.Group): void {
  const darkWood = lambert('#5a3822');
  const creamWood = lambert('#8b5e3c');

  // Cama de casal encostada na parede leste em (6.2, -4.4)
  group.add(box(0.1, 1.05, 1.64, darkWood, 7.15, 0.525, -4.4));
  group.add(box(1.96, 0.26, 1.56, darkWood, 6.2, 0.18, -4.4));
  group.add(box(1.9, 0.2, 1.5, lambert('#e2e8f0'), 6.18, 0.41, -4.4));
  // Colcha azul-marinho com dobra do lençol e 2 travesseiros
  group.add(box(1.38, 0.22, 1.54, lambert('#1e3a5f'), 5.9, 0.42, -4.4));
  group.add(box(0.22, 0.22, 1.53, lambert('#cbd5e1'), 6.66, 0.425, -4.4));
  group.add(box(0.36, 0.12, 0.58, lambert('#f8fafc'), 6.9, 0.56, -4.02));
  group.add(box(0.36, 0.12, 0.58, lambert('#f8fafc'), 6.9, 0.56, -4.78));

  // Dois criados-mudos com abajur, despertador e livros
  for (const nz of [-5.65, -3.15]) {
    group.add(box(0.46, 0.54, 0.46, darkWood, 7.05, 0.27, nz));
    group.add(box(0.03, 0.02, 0.12, lambert('#cbd5e1'), 6.81, 0.4, nz));
  }
  group.add(box(0.12, 0.18, 0.12, lambert('#92400e'), 7.08, 0.63, -5.68));
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.16, 8), lambert('#fef3c7'));
  lampShade.position.set(7.08, 0.78, -5.68);
  group.add(lampShade);
  group.add(box(0.1, 0.08, 0.14, lambert('#111827'), 6.95, 0.58, -5.52));
  group.add(box(0.24, 0.04, 0.18, lambert('#7f1d1d'), 7.04, 0.56, -3.15));
  group.add(box(0.22, 0.04, 0.16, lambert('#1e3a8a'), 7.05, 0.6, -3.16));

  // Guarda-roupa na parede sul do quarto em (5.6, -1.65)
  group.add(box(2.0, 2.15, 0.6, creamWood, 5.6, 1.075, -1.65));
  for (const dx of [-0.5, 0, 0.5]) {
    group.add(box(0.015, 2.05, 0.02, darkWood, 5.6 + dx, 1.075, -1.955));
  }
  group.add(box(0.42, 1.5, 0.015, lambert('#b9cedc'), 5.6, 1.15, -1.96));
  for (const hx of [-0.75, -0.25, 0.25, 0.75]) {
    group.add(box(0.025, 0.14, 0.03, lambert('#cbd5e1'), 5.6 + hx, 1.05, -1.97));
  }

  // Cadeira giratória na frente da mesa do PC (obj_pc fica em 3.3, -6.2)
  addSwivelChair(group, 3.2, -5.25, Math.PI, '#334155');

  // Quadro na parede acima da cabeceira e janela decorativa com cortina ao norte
  addFramedArt(group, 7.46, 1.65, -4.4, -Math.PI / 2, 0.9, 0.6, '#3b2414', '#e5e0d2', '#475569');
  group.add(box(1.6, 1.2, 0.04, lambert('#e5e0d2'), 5.8, 1.55, -6.97));
  group.add(box(1.44, 1.04, 0.02, lambert('#1e293b'), 5.8, 1.55, -6.95));
  group.add(box(0.32, 1.45, 0.06, lambert('#7c6a53'), 4.95, 1.5, -6.92));
  group.add(box(0.32, 1.45, 0.06, lambert('#7c6a53'), 6.65, 1.5, -6.92));
}

function buildOffice(group: THREE.Group): void {
  const mahogany = lambert('#5c3a21');
  const legWood = lambert('#3f2616');

  // Mesa executiva no centro do escritório em (-0.7, -4.5), ao lado da gaveta (obj_drawer em -2.05, -4.5)
  group.add(box(1.7, 0.06, 0.86, mahogany, -0.7, 0.73, -4.5));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      group.add(box(0.07, 0.7, 0.07, legWood, -0.7 + sx * 0.76, 0.35, -4.5 + sz * 0.34));
    }
  }
  // Mata-borrão de couro, papéis, porta-canetas e luminária verde
  group.add(box(0.65, 0.01, 0.4, lambert('#1e293b'), -0.7, 0.765, -4.42));
  group.add(box(0.24, 0.015, 0.32, lambert('#f3eedf'), -0.68, 0.775, -4.42));
  group.add(box(0.22, 0.02, 0.3, lambert('#e7e2d2'), -1.18, 0.77, -4.52));
  group.add(box(0.12, 0.03, 0.12, lambert('#14532d'), -0.1, 0.775, -4.72));
  group.add(box(0.03, 0.32, 0.03, lambert('#14532d'), -0.1, 0.94, -4.72));
  group.add(box(0.2, 0.09, 0.14, lambert('#166534'), -0.16, 1.11, -4.68));

  // Cadeira de couro atrás da mesa
  addSwivelChair(group, -0.7, -5.25, 0, '#292524');

  // Estante alta de livros encostada na parede oeste do escritório
  group.add(box(0.46, 2.0, 1.8, mahogany, -3.12, 1.0, -3.6));
  const bookColors = ['#7f1d1d', '#1e3a8a', '#14532d', '#78350f', '#4c1d95', '#334155'];
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = 0.35 + shelf * 0.42;
    group.add(box(0.48, 0.03, 1.72, legWood, -3.11, sy, -3.6));
    for (let b = 0; b < 7; b++) {
      const bh = 0.24 + ((shelf + b) % 3) * 0.04;
      group.add(
        box(0.22, bh, 0.14, lambert(bookColors[(shelf * 3 + b) % bookColors.length]), -2.96, sy + bh / 2 + 0.015, -4.25 + b * 0.21)
      );
    }
  }

  // Poltrona de visitante
  const arm = lambert('#475569');
  group.add(box(0.72, 0.36, 0.72, arm, 1.15, 0.18, -2.0));
  group.add(box(0.68, 0.42, 0.16, arm, 1.15, 0.56, -1.72));
  group.add(box(0.14, 0.22, 0.68, arm, 0.85, 0.47, -2.0));
  group.add(box(0.14, 0.22, 0.68, arm, 1.45, 0.47, -2.0));
}

function buildKitchenAndService(group: THREE.Group): void {
  const white = lambert('#f1f5f9');
  const metal = lambert('#94a3b8');
  const dark = lambert('#1e293b');
  const cabinetWood = lambert('#9a7b56');

  // Geladeira em (-7.05, -2.35)
  group.add(box(0.7, 1.75, 0.74, white, -7.05, 0.875, -2.35));
  group.add(box(0.02, 0.03, 0.72, metal, -6.69, 1.24, -2.35));
  group.add(box(0.03, 0.28, 0.03, metal, -6.68, 1.48, -2.12));
  group.add(box(0.03, 0.34, 0.03, metal, -6.68, 0.96, -2.12));

  // Fogão 4 bocas em (-7.05, -1.05)
  group.add(box(0.66, 0.86, 0.66, white, -7.05, 0.43, -1.05));
  group.add(box(0.62, 0.02, 0.62, metal, -7.05, 0.87, -1.05));
  for (const bx of [-7.18, -6.92]) {
    for (const bz of [-1.2, -0.9]) {
      group.add(box(0.16, 0.025, 0.16, dark, bx, 0.89, bz));
    }
  }
  group.add(box(0.03, 0.42, 0.52, dark, -6.71, 0.4, -1.05));

  // Balcão da cozinha com pia inox, micro-ondas e armário aéreo
  group.add(box(0.68, 0.86, 1.66, cabinetWood, -7.05, 0.43, 0.65));
  group.add(box(0.7, 0.05, 1.7, lambert('#334155'), -7.05, 0.885, 0.65));
  group.add(box(0.45, 0.02, 0.55, metal, -7.02, 0.915, 0.3));
  group.add(box(0.06, 0.18, 0.06, metal, -7.28, 0.99, 0.3));
  group.add(box(0.36, 0.26, 0.5, white, -7.08, 1.04, 1.15));
  group.add(box(0.02, 0.2, 0.34, dark, -6.89, 1.04, 1.08));
  group.add(box(0.38, 0.65, 1.6, cabinetWood, -7.2, 1.95, 0.65));

  // Mesinha da cozinha com 2 banquinhos em (-4.45, -1.8)
  group.add(box(0.86, 0.05, 0.86, lambert('#d6d3cb'), -4.45, 0.74, -1.8));
  group.add(box(0.08, 0.72, 0.08, metal, -4.45, 0.36, -1.8));
  group.add(box(0.46, 0.03, 0.46, metal, -4.45, 0.015, -1.8));
  for (const sz of [-2.45, -1.15]) {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.46, 8), lambert('#78350f'));
    stool.position.set(-4.45, 0.23, sz);
    stool.castShadow = true;
    group.add(stool);
  }

  // Área de Serviço: máquina de lavar, tanque, prateleira e vassoura
  group.add(box(0.66, 0.92, 0.66, white, -4.3, 0.46, -6.35));
  group.add(box(0.48, 0.03, 0.46, lambert('#38bdf8'), -4.3, 0.935, -6.35));
  group.add(box(0.64, 0.84, 0.84, lambert('#cbd5e1'), -7.05, 0.42, -4.8));
  group.add(box(0.48, 0.04, 0.68, lambert('#94a3b8'), -7.0, 0.85, -4.8));
  group.add(box(0.28, 0.04, 1.0, cabinetWood, -7.28, 1.48, -4.8));
  group.add(box(0.1, 0.22, 0.1, lambert('#2563eb'), -7.28, 1.61, -4.55));
  group.add(box(0.1, 0.2, 0.1, lambert('#eab308'), -7.28, 1.6, -4.85));
  // Vassoura encostada no canto
  group.add(box(0.03, 1.25, 0.03, lambert('#a16207'), -5.2, 0.68, -6.82));
  group.add(box(0.24, 0.1, 0.08, lambert('#b45309'), -5.2, 0.05, -6.82));
}

function buildLivingAndDining(group: THREE.Group): void {
  const darkWood = lambert('#4a2e19');
  const sofaMat = lambert('#4b5563');
  const cushionMat = lambert('#64748b');

  // --- Sala de Estar (oeste, z: 2.2..6.8) ---
  // Rack e TV CRT/LCD de 2010 + aparelho de DVD encostados na parede da cozinha
  group.add(box(1.56, 0.56, 0.46, darkWood, -5.2, 0.28, 2.48));
  group.add(box(0.42, 0.07, 0.26, lambert('#1e293b'), -5.65, 0.595, 2.48));
  group.add(box(0.96, 0.58, 0.12, lambert('#111827'), -5.1, 0.9, 2.42));
  group.add(box(0.86, 0.48, 0.02, lambert('#1e293b'), -5.1, 0.9, 2.49));
  group.add(box(0.28, 0.05, 0.22, darkWood, -5.1, 0.585, 2.42));

  // Sofá de 3 lugares em (-5.2, 5.95) virado para a TV (-z)
  group.add(box(2.16, 0.38, 0.86, sofaMat, -5.2, 0.19, 5.95));
  group.add(box(2.16, 0.46, 0.2, sofaMat, -5.2, 0.61, 6.28));
  group.add(box(0.2, 0.24, 0.84, sofaMat, -6.18, 0.5, 5.95));
  group.add(box(0.2, 0.24, 0.84, sofaMat, -4.22, 0.5, 5.95));
  for (const cx of [-5.8, -5.2, -4.6]) {
    group.add(box(0.54, 0.08, 0.62, cushionMat, cx, 0.42, 5.88));
  }

  // Mesinha de centro com revista e controle remoto
  group.add(box(1.06, 0.05, 0.6, darkWood, -5.2, 0.4, 4.45));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      group.add(box(0.05, 0.37, 0.05, darkWood, -5.2 + sx * 0.46, 0.185, 4.45 + sz * 0.23));
    }
  }
  group.add(box(0.26, 0.015, 0.2, lambert('#dc2626'), -5.32, 0.43, 4.45));
  group.add(box(0.06, 0.02, 0.18, lambert('#1e293b'), -4.95, 0.435, 4.48));

  // Poltrona lateral e luminária de piso
  group.add(box(0.8, 0.38, 0.8, sofaMat, -6.8, 0.19, 4.35));
  group.add(box(0.2, 0.44, 0.8, sofaMat, -7.1, 0.6, 4.35));
  group.add(box(0.8, 0.22, 0.16, sofaMat, -6.8, 0.49, 4.03));
  group.add(box(0.8, 0.22, 0.16, sofaMat, -6.8, 0.49, 4.67));

  group.add(box(0.24, 0.04, 0.24, lambert('#334155'), -6.9, 0.02, 6.25));
  group.add(box(0.04, 1.48, 0.04, lambert('#64748b'), -6.9, 0.76, 6.25));
  const floorShade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.26, 8), lambert('#f5e8c8'));
  floorShade.position.set(-6.9, 1.56, 6.25);
  group.add(floorShade);

  addPottedPlant(group, -3.3, 2.55, 1.0);
  addFramedArt(group, -7.46, 1.65, 4.35, Math.PI / 2, 1.0, 0.7, '#3b2414', '#e2d9c8', '#8c4a2b');

  // --- Hall de Entrada ---
  // Cabideiro de pé à esquerda da porta e vaso/quadro no corredor central
  group.add(box(0.32, 0.04, 0.32, darkWood, -2.2, 0.02, 6.4));
  group.add(box(0.05, 1.68, 0.05, darkWood, -2.2, 0.86, 6.4));
  group.add(box(0.28, 0.04, 0.04, darkWood, -2.2, 1.62, 6.4));
  group.add(box(0.04, 0.04, 0.28, darkWood, -2.2, 1.62, 6.4));
  addPottedPlant(group, -2.5, -0.85, 0.8);
  addFramedArt(group, 1.0, 1.62, -1.06, 0, 0.85, 0.6, '#4a2e1a', '#e5dec9', '#1e3a5f');

  // --- Sala de Jantar (leste, x: 3.5..7.4, z: 2.8..6.8) ---
  group.add(box(1.76, 0.06, 1.06, darkWood, 5.0, 0.74, 4.8));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      group.add(box(0.07, 0.71, 0.07, darkWood, 5.0 + sx * 0.78, 0.355, 4.8 + sz * 0.44));
    }
  }
  // Fruteira no centro da mesa de jantar
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.1, 0.08, 8), lambert('#d97706'));
  bowl.position.set(5.0, 0.81, 4.8);
  group.add(bowl);

  const seatMat = lambert('#b4a790');
  addChair(group, 4.55, 4.05, 0, darkWood, seatMat);
  addChair(group, 5.45, 4.05, 0, darkWood, seatMat);
  addChair(group, 4.55, 5.55, Math.PI, darkWood, seatMat);
  addChair(group, 5.45, 5.55, Math.PI, darkWood, seatMat);

  // Aparador (buffet) na parede leste com quadro acima e planta no canto
  group.add(box(0.5, 0.86, 1.85, darkWood, 7.1, 0.43, 4.8));
  group.add(box(0.18, 0.24, 0.18, lambert('#cbd5e1'), 7.1, 0.98, 4.4));
  addFramedArt(group, 7.46, 1.65, 4.8, -Math.PI / 2, 1.1, 0.72, '#4a2e1a', '#eae2ce', '#14532d');
  addPottedPlant(group, 6.9, 6.4, 1.1);
}

/** Constrói todo o mobiliário e acabamento arquitetônico interno da Casa 14. */
export function buildCasa14Decor(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'casa_14_decor';

  buildArchitecturalDetails(group);
  buildBathroom(group);
  buildBedroom(group);
  buildOffice(group);
  buildKitchenAndService(group);
  buildLivingAndDining(group);

  return group;
}
