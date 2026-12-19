import * as THREE from 'three';
import {
  makeGraffitiTexture,
  makePixelTexture,
  makeSignTexture,
  makeStripeTexture,
  makeVerticalSignTexture,
} from '../render/pixelTextures';
import { lotFrontZ, SIDEWALK_HEIGHT, type BuildingSpec } from '../scenes/sceneData';
import { box, cylinder, facePlane, groundPlane, lambert, tint } from './meshKit';

/**
 * Fachadas por estilo. Cada lote é montado num espaço local:
 * origem no pé da fachada (centro), +z apontando para a rua, x ao longo da fachada.
 * O grupo é girado 180° para a fileira sul.
 */

export interface FacadeBuild {
  group: THREE.Group;
  litWindowMaterial: THREE.MeshLambertMaterial;
}

interface FacadeContext {
  spec: BuildingSpec;
  g: THREE.Group;
  rand: () => number;
  wall: THREE.MeshLambertMaterial;
  trim: THREE.MeshLambertMaterial;
  frame: THREE.MeshLambertMaterial;
  bars: THREE.MeshLambertMaterial;
  litPane: THREE.MeshLambertMaterial;
  darkPane: THREE.MeshLambertMaterial;
  /** Distância da fachada até a linha do muro/calçada. */
  yardDepth: number;
}

function seedOf(spec: BuildingSpec): number {
  return Math.round(Math.abs(spec.x * 13 + spec.z * 7)) + 1;
}

// ---------------------------------------------------------------------------
// Peças comuns
// ---------------------------------------------------------------------------

function addBody(ctx: FacadeContext): void {
  const { spec, g } = ctx;
  const { width: w, depth: d, height: h } = spec;
  g.add(box(w, h, d, ctx.wall, 0, h / 2, -d / 2));
  // Barrado (rodapé mais escuro, marca de umidade/respingo de chuva)
  g.add(box(w + 0.04, 0.7, 0.05, ctx.trim, 0, 0.35, 0.025, false));
}

function addWindow(
  ctx: FacadeContext,
  x: number,
  y: number,
  ww: number,
  wh: number,
  options: { barred?: boolean; lit?: boolean; sill?: boolean } = {}
): void {
  const { g } = ctx;
  const lit = options.lit ?? ctx.rand() < 0.5;
  g.add(box(ww + 0.16, wh + 0.16, 0.06, ctx.frame, x, y, 0.03, false));
  g.add(facePlane(ww, wh, lit ? ctx.litPane : ctx.darkPane, x, y, 0.065));
  // Caixilho em cruz
  g.add(box(0.04, wh, 0.03, ctx.frame, x, y, 0.08, false));
  if (options.sill !== false) {
    g.add(box(ww + 0.3, 0.06, 0.16, ctx.frame, x, y - wh / 2 - 0.1, 0.08, false));
  }
  if (options.barred) {
    const count = Math.max(3, Math.round(ww / 0.2));
    for (let i = 0; i <= count; i++) {
      g.add(box(0.03, wh + 0.1, 0.03, ctx.bars, x - ww / 2 + (i * ww) / count, y, 0.14, false));
    }
    for (const dy of [-wh * 0.35, wh * 0.35]) {
      g.add(box(ww + 0.1, 0.03, 0.03, ctx.bars, x, y + dy, 0.14, false));
    }
  }
}

function addDoor(ctx: FacadeContext, x: number, w: number, h: number, color: string, y0 = 0): void {
  const { g } = ctx;
  g.add(box(w + 0.18, h + 0.1, 0.06, ctx.frame, x, y0 + (h + 0.1) / 2, 0.03, false));
  g.add(box(w, h, 0.08, lambert(color), x, y0 + h / 2, 0.05, false));
  // Maçaneta
  g.add(box(0.06, 0.06, 0.05, lambert('#c9a227'), x + w * 0.38, y0 + h * 0.48, 0.11, false));
}

function addGlassDoor(ctx: FacadeContext, x: number, w: number, h: number): void {
  const { g } = ctx;
  g.add(box(w + 0.16, h + 0.08, 0.06, ctx.bars, x, (h + 0.08) / 2, 0.03, false));
  g.add(facePlane(w, h, ctx.litPane, x, h / 2, 0.065));
  g.add(box(0.05, h, 0.04, ctx.bars, x, h / 2, 0.08, false));
}

function addSign(
  ctx: FacadeContext,
  x: number,
  y: number,
  w: number,
  h: number,
  glowing = true,
  z = 0.1
): void {
  const { spec, g } = ctx;
  if (!spec.sign) return;
  const map = makeSignTexture(spec.sign.text, spec.sign.bg, spec.sign.fg, spec.sign.border);
  const material = glowing ? new THREE.MeshBasicMaterial({ map }) : lambert('#ffffff', { map });
  g.add(facePlane(w, h, material, x, y, z));
}

/** Telhado de duas águas com telha colonial e beiral; cumeeira ao longo de x. */
function addGableRoof(ctx: FacadeContext, roofH = 1.35): void {
  const { spec, g } = ctx;
  const { width: w, depth: d, height: h } = spec;
  const overhang = 0.45;
  const shape = new THREE.Shape();
  shape.moveTo(-d / 2 - overhang, -0.12);
  shape.lineTo(d / 2 + overhang, -0.12);
  shape.lineTo(0, roofH);
  shape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(shape, { depth: w + overhang * 2, bevelEnabled: false });
  roofGeo.translate(0, 0, -(w + overhang * 2) / 2);
  const roofMat = lambert('#ffffff', {
    map: makePixelTexture('#9c4a2a', 'roof', 1, 1, 51 + seedOf(spec)),
  });
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.rotation.y = Math.PI / 2;
  roof.position.set(0, h, -d / 2);
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);
  // Oitão (empena) visível nas laterais
  const gable = new THREE.Shape();
  gable.moveTo(-d / 2, 0);
  gable.lineTo(d / 2, 0);
  gable.lineTo(0, roofH - 0.1);
  gable.closePath();
  const gableGeo = new THREE.ShapeGeometry(gable);
  for (const side of [-1, 1]) {
    const mesh = new THREE.Mesh(gableGeo, ctx.wall);
    mesh.rotation.y = side * (Math.PI / 2);
    mesh.position.set(side * (w / 2 + 0.01), h, -d / 2);
    g.add(mesh);
  }
}

/** Caixa d'água azul de fibra sobre o telhado. */
function addWaterTank(ctx: FacadeContext, x: number): void {
  const { spec, g } = ctx;
  const tankMat = lambert('#3b7fc0');
  const z = -spec.depth * 0.72;
  g.add(cylinder(0.55, 0.48, 0.75, 8, tankMat, x, spec.height + 1.05, z));
  g.add(cylinder(0.6, 0.6, 0.08, 8, lambert('#2f6aa3'), x, spec.height + 1.45, z));
}

function addFlatTop(ctx: FacadeContext, parapetH = 0.35): void {
  const { spec, g } = ctx;
  const capMat = lambert(tint(spec.wallColor, 0.7));
  g.add(box(spec.width + 0.12, parapetH, spec.depth + 0.12, capMat, 0, spec.height + parapetH / 2, -spec.depth / 2));
}

function addGraffiti(ctx: FacadeContext, xs: number[], y = 1.0): void {
  for (const x of xs) {
    const mat = lambert('#ffffff', {
      map: makeGraffitiTexture(seedOf(ctx.spec) + Math.round(x * 10)),
      transparent: true,
      alphaTest: 0.5,
    });
    ctx.g.add(facePlane(2.2, 0.55, mat, x, y + ctx.rand() * 0.4, 0.075));
  }
}

/** Toldo inclinado com listras sobre uma faixa da fachada. */
function addAwning(ctx: FacadeContext, x: number, w: number, colorA: string, colorB: string, y = 2.75): void {
  const stripes = Math.max(4, Math.round(w / 0.5));
  const mat = lambert('#ffffff', { map: makeStripeTexture(colorA, colorB, stripes) });
  const awning = box(w, 0.04, 1.3, mat, x, y, 0.6, true);
  awning.rotation.x = 0.42;
  ctx.g.add(awning);
  // Babado frontal
  ctx.g.add(box(w, 0.26, 0.03, mat, x, y - 0.4, 1.2, false));
}

function addAcUnit(ctx: FacadeContext, x: number, y: number): void {
  ctx.g.add(box(0.7, 0.42, 0.45, lambert('#b8bcc2'), x, y, 0.22));
  ctx.g.add(box(0.5, 0.3, 0.02, lambert('#4b5563'), x, y, 0.455, false));
}

// ---------------------------------------------------------------------------
// Lote: quintal, muro, portão
// ---------------------------------------------------------------------------

function addYard(ctx: FacadeContext, grassy: boolean): void {
  const { spec, g, yardDepth } = ctx;
  const w = spec.width;
  if (yardDepth <= 0.05) return;
  if (grassy) {
    const grass = lambert('#ffffff', {
      map: makePixelTexture('#3d4c33', 'grass', w / 1.5, yardDepth / 1.5, 60 + seedOf(spec)),
    });
    g.add(groundPlane(w, yardDepth, grass, 0, 0.004, yardDepth / 2));
    // Caminho cimentado do portão até a porta
    const pathW = Math.min(1.6, (spec.frontWallGateHalf ?? 0.6) * 2);
    g.add(groundPlane(pathW, yardDepth, lambert('#77716a'), 0, 0.008, yardDepth / 2));
  } else {
    const concrete = lambert('#ffffff', {
      map: makePixelTexture('#5f6266', 'concrete', w / 2, yardDepth / 2, 80 + seedOf(spec)),
    });
    g.add(groundPlane(w, yardDepth, concrete, 0, 0.004, yardDepth / 2));
  }
}

/** Folha de portão de grade presa num pilar, girada para dentro. */
function gateLeaf(material: THREE.Material, length: number, side: number, openAngle: number): THREE.Group {
  const leaf = new THREE.Group();
  // Gira para dentro do quintal (-z local)
  leaf.rotation.y = -side * openAngle;
  const bars = Math.max(3, Math.round(length / 0.22));
  for (let i = 0; i <= bars; i++) {
    leaf.add(box(0.035, 1.45, 0.035, material, -side * (0.05 + (i * (length - 0.1)) / bars), 0.75, 0, false));
  }
  leaf.add(box(length, 0.05, 0.05, material, -side * (length / 2), 1.45, 0, false));
  leaf.add(box(length, 0.05, 0.05, material, -side * (length / 2), 0.12, 0, false));
  return leaf;
}

function addFrontWall(ctx: FacadeContext, height: number, gateHalf: number, withGate: boolean): void {
  const { spec, g, yardDepth } = ctx;
  const w = spec.width;
  const wallZ = yardDepth;
  const muro = lambert('#ffffff', {
    map: makePixelTexture('#9b8f7d', 'concrete', 2, 1, 70 + seedOf(spec)),
  });
  const cap = lambert('#7f7566');
  const segs: [number, number][] = [
    [-w / 2, -gateHalf],
    [gateHalf, w / 2],
  ];
  for (const [a, b] of segs) {
    const len = b - a;
    if (len <= 0.05) continue;
    g.add(box(len, height, 0.3, muro, (a + b) / 2, height / 2, wallZ));
    g.add(box(len + 0.04, 0.08, 0.36, cap, (a + b) / 2, height + 0.04, wallZ));
  }
  // Muros laterais só no quintal da frente; afastados 0,1 para não brigar com o vizinho
  for (const side of [-1, 1]) {
    g.add(box(0.2, height, yardDepth, muro, side * (w / 2 - 0.1), height / 2, yardDepth / 2));
  }

  if (!withGate) return;
  const pillar = lambert('#8a7f6e');
  const gateMat = lambert('#24282e');
  for (const side of [-1, 1]) {
    g.add(box(0.34, height + 0.3, 0.34, pillar, side * (gateHalf + 0.17), (height + 0.3) / 2, wallZ));
  }
  // Portões abertos para dentro do quintal
  const leafLen = gateHalf * 2 > 2 ? gateHalf - 0.05 : gateHalf * 2 - 0.1;
  const hinges: [number, number][] = gateHalf * 2 > 2 ? [[-gateHalf, -1], [gateHalf, 1]] : [[-gateHalf, -1]];
  for (const [hx, side] of hinges) {
    const leaf = gateLeaf(gateMat, leafLen, side, 1.25);
    leaf.position.set(hx, 0.02, wallZ - 0.05);
    g.add(leaf);
  }

  if (spec.concertina) {
    const wireMat = new THREE.LineBasicMaterial({ color: '#a8afb8' });
    for (const [a, b] of segs) {
      const points: THREE.Vector3[] = [];
      for (let t = 0; t <= (b - a) / 0.05; t++) {
        const px = a + t * 0.05;
        const angle = t * 0.9;
        points.push(new THREE.Vector3(px, height + 0.22 + Math.sin(angle) * 0.15, wallZ + Math.cos(angle) * 0.15));
      }
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), wireMat));
    }
  }
}

// ---------------------------------------------------------------------------
// Estilos
// ---------------------------------------------------------------------------

function buildCasa(ctx: FacadeContext): void {
  const { spec, g } = ctx;
  const w = spec.width;
  addBody(ctx);
  addGableRoof(ctx);
  addWaterTank(ctx, w * 0.22);

  // Porta de madeira no centro (o marcador de entrada fica em x = 0)
  addDoor(ctx, 0, 0.95, 2.1, '#5c3a20');
  // Marquise de concreto sobre a porta
  g.add(box(1.8, 0.1, 0.8, lambert('#6b6259'), 0, 2.45, 0.4));

  const winW = Math.min(1.5, w * 0.2);
  const winX = Math.min(w / 2 - winW / 2 - 0.45, Math.max(1.35, w * 0.28));
  for (const sx of [-1, 1]) addWindow(ctx, sx * winX, 1.55, winW, 1.05, { barred: true });
  if (w >= 10) {
    for (const sx of [-1, 1]) addWindow(ctx, sx * (w / 2 - 1.1), 1.55, 0.9, 0.9, { barred: true });
  }

  // Plaquinha do número acima da marquise
  if (spec.sign) addSign(ctx, 0, 2.65, 0.75, 0.2, false, 0.06);
  else g.add(box(0.32, 0.2, 0.03, lambert('#d8d2c2'), 0, 2.65, 0.05, false));

  // Câmera bullet de CFTV sob o beiral frontal direito (Casa 14)
  if (spec.concertina) {
    const camGroup = new THREE.Group();
    camGroup.position.set(w * 0.24, spec.height - 0.16, 0.24);
    camGroup.rotation.y = 0.22;
    camGroup.rotation.x = 0.35;
    camGroup.add(box(0.08, 0.08, 0.2, lambert('#e2e8f0'), 0, 0, 0, false));
    camGroup.add(box(0.07, 0.07, 0.03, lambert('#0f172a'), 0, 0, 0.11, false));
    camGroup.add(box(0.015, 0.015, 0.01, new THREE.MeshBasicMaterial({ color: '#ef4444' }), 0.02, 0.02, 0.128, false));
    g.add(camGroup);
  }

  addYard(ctx, true);
  addFrontWall(ctx, 1.6, spec.frontWallGateHalf ?? 0.6, true);
}

function buildSobrado(ctx: FacadeContext): void {
  const { spec, g } = ctx;
  const w = spec.width;
  const floorY = spec.height / 2;
  addBody(ctx);
  addGableRoof(ctx, 1.2);
  addWaterTank(ctx, -w * 0.25);
  // Faixa entre os pavimentos
  g.add(box(w + 0.06, 0.18, 0.08, ctx.trim, 0, floorY, 0.04, false));

  addDoor(ctx, 0, 0.95, 2.1, '#4a3322');
  const winW = Math.min(1.4, w * 0.22);
  const winX = Math.min(w / 2 - winW / 2 - 0.35, Math.max(1.3, w * 0.28));
  for (const sx of [-1, 1]) addWindow(ctx, sx * winX, 1.5, winW, 1.0, { barred: true });

  // Pavimento superior: sacada com guarda-corpo e porta de vidro
  const balconyW = Math.min(w - 0.6, 3.2);
  g.add(box(balconyW, 0.12, 0.9, lambert('#8a8178'), 0, floorY + 0.06, 0.45));
  const rail = lambert('#2b2f36');
  g.add(box(balconyW, 0.05, 0.05, rail, 0, floorY + 1.05, 0.88, false));
  for (let i = 0; i <= Math.round(balconyW / 0.18); i++) {
    g.add(box(0.03, 0.95, 0.03, rail, -balconyW / 2 + i * 0.18, floorY + 0.58, 0.88, false));
  }
  for (const side of [-1, 1]) {
    g.add(box(0.05, 0.05, 0.9, rail, side * (balconyW / 2), floorY + 1.05, 0.45, false));
  }
  addWindow(ctx, 0, floorY + 1.15, 1.0, 1.9, { sill: false });
  if (w >= 6) {
    for (const sx of [-1, 1]) addWindow(ctx, sx * winX, floorY + 1.4, winW, 1.0);
  }

  if (spec.sign) addSign(ctx, 0, 2.45, 0.7, 0.2, false, 0.06);
  addYard(ctx, true);
  addFrontWall(ctx, 1.6, spec.frontWallGateHalf ?? 0.6, true);
}

function buildComercio(ctx: FacadeContext): void {
  const { spec, g } = ctx;
  const { width: w, height: h } = spec;
  addBody(ctx);
  addFlatTop(ctx, 0.25);
  // Platibanda alta na frente, com o letreiro
  g.add(box(w + 0.1, 1.0, 0.3, lambert(tint(spec.wallColor, 0.8)), 0, h + 0.5, -0.15));
  addSign(ctx, 0, h + 0.5, Math.min(w - 0.6, 3.4), 0.8, true, 0.02);

  // Porta de vidro no centro; à esquerda porta de enrolar fechada, à direita vitrine acesa
  const half = w / 2;
  const regionW = half - 0.3 - 0.75;
  const regionX = 0.75 + regionW / 2;
  const rollW = Math.min(3.2, regionW);
  const rollMat = lambert('#ffffff', { map: makePixelTexture('#7d848c', 'rollup', 1, 2, 90) });
  g.add(box(rollW, 2.6, 0.06, rollMat, -regionX, 1.3, 0.03, false));
  g.add(box(rollW + 0.1, 0.25, 0.2, lambert('#5b6168'), -regionX, 2.72, 0.1));
  addGraffiti(ctx, spec.graffiti ? [-regionX] : [], 0.9);

  addGlassDoor(ctx, 0, 1.1, 2.3);
  const vitW = Math.min(2.6, regionW - 0.2);
  addWindow(ctx, regionX, 1.45, vitW, 1.6, { lit: true, sill: false });
  const border = spec.sign?.border ?? '#9a3412';
  addAwning(ctx, (half - 0.3 - 0.75) / 2, half - 0.3 + 0.75, border, '#e7e2d6');
  addYard(ctx, false);
}

function buildBar(ctx: FacadeContext): void {
  const { spec, g } = ctx;
  const { width: w, height: h } = spec;
  addBody(ctx);
  addFlatTop(ctx, 0.3);
  addSign(ctx, 0, h - 0.35, Math.min(w - 1, 3.2), 0.7, true);

  addGlassDoor(ctx, 0, 1.3, 2.3);
  for (const sx of [-1, 1]) addWindow(ctx, sx * (w * 0.3), 1.5, 2.0, 1.2, { lit: true, barred: sx > 0 });
  addAwning(ctx, 0, w - 1.0, '#7c2d12', '#e9d8a6', 2.7);
  // Placa de cerveja ao lado da porta
  g.add(box(0.5, 0.7, 0.04, lambert('#b91c1c'), 1.2, 1.6, 0.06, false));
  g.add(box(0.36, 0.12, 0.02, lambert('#facc15'), 1.2, 1.75, 0.09, false));
  if (spec.graffiti) addGraffiti(ctx, [-w * 0.3 - 1.2], 0.3);
  addYard(ctx, false);
}

function buildOficina(ctx: FacadeContext): void {
  const { spec, g } = ctx;
  const w = spec.width;
  addBody(ctx);
  addFlatTop(ctx, 0.3);

  // Portão de enrolar aberto: vão escuro e o rolo recolhido em cima
  const openW = w * 0.6;
  const openH = 3.1;
  g.add(facePlane(openW, openH, new THREE.MeshBasicMaterial({ color: '#07090c' }), 0, openH / 2, 0.02));
  g.add(box(openW + 0.3, 0.4, 0.35, lambert('#ffffff', {
    map: makePixelTexture('#6b7280', 'rollup', 2, 1, 91),
  }), 0, openH + 0.2, 0.17));
  // Lâmpada fluorescente lá dentro e um capô de carro aparecendo
  g.add(facePlane(1.4, 0.06, new THREE.MeshBasicMaterial({ color: '#e6f2ff' }), 0, openH - 0.35, 0.03));
  g.add(facePlane(2.4, 0.5, lambert('#7a2e1c'), -0.6, 0.6, 0.03));
  g.add(facePlane(0.5, 0.5, lambert('#0b0c0e'), -1.5, 0.3, 0.035));

  addSign(ctx, 0, openH + 0.75, Math.min(3.4, w - 1), 0.7, true);
  // Porta lateral (esquerda) e janela pequena (direita, atrás dos pneus)
  addDoor(ctx, -(w / 2 - 1.1), 0.9, 2.1, '#374151');
  addWindow(ctx, w / 2 - 1.0, 1.7, 0.9, 0.7, { barred: true });
  if (spec.graffiti) addGraffiti(ctx, [w / 2 - 1.3], 0.15);

  // Mancha de óleo na calçada
  const oil = groundPlane(1, 1, new THREE.MeshPhongMaterial({ color: '#0e1014', shininess: 90 }), 0.8, 0.006, 0.9);
  oil.geometry.dispose();
  oil.geometry = new THREE.CircleGeometry(0.8, 9);
  oil.scale.set(1.5, 0.7, 1);
  g.add(oil);
  // Faixa amarela e preta na borda do vão
  for (const side of [-1, 1]) {
    g.add(box(0.12, openH, 0.06, lambert('#ca8a04'), side * (openW / 2 + 0.06), openH / 2, 0.04, false));
  }
  addYard(ctx, false);
}

function buildHotel(ctx: FacadeContext): void {
  const { spec, g } = ctx;
  const { width: w, height: h } = spec;
  const floors = 3;
  const floorH = h / floors;
  addBody(ctx);
  addFlatTop(ctx, 0.45);
  // Cornija e faixas entre andares
  for (let f = 1; f < floors; f++) {
    g.add(box(w + 0.08, 0.16, 0.1, ctx.trim, 0, f * floorH, 0.05, false));
  }

  // Térreo: entrada com marquise e porta de vidro dupla
  addGlassDoor(ctx, 0, 1.8, 2.4);
  g.add(box(3.4, 0.14, 1.6, lambert('#2b1b1f'), 0, 2.65, 0.8));
  addSign(ctx, 0, 3.05, 2.4, 0.5, true, 0.12);
  for (const sx of [-1, 1]) addWindow(ctx, sx * (w * 0.3), 1.5, 1.8, 1.1, { barred: true });

  // Andares de quartos
  const perFloor = Math.max(3, Math.floor(w / 2.2));
  for (let f = 1; f < floors; f++) {
    for (let i = 0; i < perFloor; i++) {
      const x = -w / 2 + (w / perFloor) * (i + 0.5);
      addWindow(ctx, x, f * floorH + 1.45, 1.0, 1.15);
      if (ctx.rand() < 0.35) addAcUnit(ctx, x + 0.2, f * floorH + 0.55);
    }
  }

  // Letreiro vertical em neon, perpendicular à fachada
  if (spec.sign) {
    const neonMap = makeVerticalSignTexture(spec.sign.text, spec.sign.bg, spec.sign.fg, spec.sign.border);
    const neon = new THREE.Mesh(
      new THREE.PlaneGeometry(0.6, 3.0),
      new THREE.MeshBasicMaterial({ map: neonMap, side: THREE.DoubleSide })
    );
    neon.rotation.y = Math.PI / 2;
    neon.position.set(w / 2 - 0.3, floorH + 2.4, 0.45);
    g.add(neon);
    g.add(box(0.06, 0.06, 0.5, ctx.bars, w / 2 - 0.3, floorH + 3.85, 0.25, false));
    g.add(box(0.06, 0.06, 0.5, ctx.bars, w / 2 - 0.3, floorH + 0.95, 0.25, false));
  }
  addYard(ctx, false);
}

function buildDelegacia(ctx: FacadeContext): void {
  const { spec, g } = ctx;
  const { width: w, height: h } = spec;
  addBody(ctx);
  addFlatTop(ctx, 0.4);
  // Faixa institucional azul
  g.add(box(w + 0.06, 0.4, 0.08, ctx.trim, 0, 2.95, 0.04, false));
  g.add(box(w + 0.06, 0.08, 0.09, lambert('#e5e7eb'), 0, 2.7, 0.045, false));

  // Porta dupla de vidro com degraus
  addGlassDoor(ctx, 0, 2.0, 2.4);
  const stepMat = lambert('#9ca3af');
  g.add(box(3.0, 0.08, 0.9, stepMat, 0, 0.04, 0.45));
  g.add(box(2.6, 0.08, 0.45, stepMat, 0, 0.12, 0.22));
  g.add(box(3.0, 0.12, 1.3, lambert('#475569'), 0, 2.62, 0.65));

  // "POLÍCIA CIVIL" sobre a porta e a placa "2ª DP" ao lado
  const civilMap = makeSignTexture('POLÍCIA CIVIL', '#0a192f', '#f8fafc', '#1d4f91');
  g.add(facePlane(3.6, 0.6, new THREE.MeshBasicMaterial({ map: civilMap }), 0, h - 0.45, 0.1));
  addSign(ctx, -2.2, 2.0, 1.0, 0.32, true, 0.08);

  // Luminárias azuis de parede, ao lado da porta
  const blue = new THREE.MeshBasicMaterial({ color: '#60a5fa' });
  for (const side of [-1, 1]) g.add(box(0.18, 0.28, 0.14, blue, side * 1.4, 2.2, 0.1, false));

  for (const sx of [-1, 1]) {
    addWindow(ctx, sx * (w * 0.27), 1.5, 1.4, 1.0, { barred: true });
    addWindow(ctx, sx * (w * 0.43), 1.5, 1.0, 1.0, { barred: true });
  }
  addYard(ctx, false);
}

function buildBaldio(ctx: FacadeContext): void {
  const { spec, g, yardDepth } = ctx;
  const w = spec.width;
  const lotDepth = spec.depth + yardDepth;
  const grass = lambert('#ffffff', {
    map: makePixelTexture('#46502f', 'grass', w / 1.5, lotDepth / 1.5, 33 + seedOf(spec)),
  });
  g.add(groundPlane(w, lotDepth, grass, 0, 0.004, yardDepth - lotDepth / 2));

  // Muro dos fundos e muro baixo da frente com uma brecha
  const muro = lambert('#ffffff', { map: makePixelTexture('#8a8070', 'concrete', w / 2, 1, 75) });
  g.add(box(w, 2.2, 0.25, muro, 0, 1.1, -spec.depth));
  addFrontWall(ctx, 1.1, 0.4, false);
  if (spec.graffiti) {
    const mat = lambert('#ffffff', {
      map: makeGraffitiTexture(seedOf(spec) + 7),
      transparent: true,
      alphaTest: 0.5,
    });
    const tag = facePlane(Math.min(2.2, w / 2 - 0.9), 0.5, mat, -w / 4, 0.6, yardDepth + 0.16);
    g.add(tag);
  }

  // Mato alto, entulho e um pneu velho
  const bushMats = [lambert('#2f4a25', { flatShading: true }), lambert('#3c5a2a', { flatShading: true })];
  for (let i = 0; i < Math.round(w * 1.6); i++) {
    const r = 0.3 + ctx.rand() * 0.45;
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), bushMats[i % 2]);
    bush.position.set((ctx.rand() - 0.5) * (w - 0.8), r * 0.6, yardDepth - 0.4 - ctx.rand() * (lotDepth - 0.8));
    bush.scale.y = 0.8 + ctx.rand() * 0.6;
    bush.castShadow = true;
    g.add(bush);
  }
  const rubble = lambert('#8f8578');
  for (let i = 0; i < 5; i++) {
    const s = 0.2 + ctx.rand() * 0.3;
    const piece = box(s, s * 0.6, s * 0.8, rubble, (ctx.rand() - 0.5) * (w - 1), s * 0.3, -1 - ctx.rand() * 4);
    piece.rotation.y = ctx.rand() * 3;
    g.add(piece);
  }

  // Placa "VENDE-SE" em duas estacas
  const plate = makeSignTexture('VENDE-SE', '#f8fafc', '#b91c1c', '#7f1d1d');
  g.add(facePlane(1.6, 0.45, lambert('#ffffff', { map: plate }), 0, 1.9, 0.6));
  for (const side of [-1, 1]) g.add(box(0.07, 2.0, 0.07, lambert('#5b4636'), side * 0.7, 1.0, 0.56));
}

function buildBanco(ctx: FacadeContext): void {
  const { spec, g } = ctx;
  const { width: w, height: h } = spec;
  addBody(ctx);
  addFlatTop(ctx, 0.55);

  // Faixa superior e cornija institucional
  g.add(box(w + 0.14, 0.5, 0.18, ctx.trim, 0, h - 0.35, 0.08, false));
  g.add(box(w + 0.24, 0.16, 0.24, ctx.frame, 0, h + 0.06, 0.08, false));

  // Degraus e entrada envidraçada
  const stepMat = lambert('#9ca3af');
  g.add(box(Math.min(5.2, w * 0.36), 0.12, 0.9, stepMat, 0, 0.06, 0.45));
  g.add(box(Math.min(4.6, w * 0.32), 0.12, 0.45, stepMat, 0, 0.18, 0.22));
  addGlassDoor(ctx, 0, 2.2, 2.6);

  // Colunas frontais
  const colMat = lambert('#d2ccc0');
  const colCount = w >= 16 ? 4 : 2;
  const colPositions =
    colCount === 4
      ? [-w * 0.34, -w * 0.13, w * 0.13, w * 0.34]
      : [-w * 0.22, w * 0.22];
  for (const cx of colPositions) {
    g.add(box(0.46, h - 0.65, 0.46, colMat, cx, (h - 0.65) / 2, 0.24));
    g.add(box(0.62, 0.2, 0.62, colMat, cx, 0.1, 0.24));
    g.add(box(0.6, 0.2, 0.6, colMat, cx, h - 0.65, 0.24));
  }

  // Janelas superiores e laterais
  if (h >= 5.2) {
    for (const sx of [-1, 1]) {
      addWindow(ctx, sx * (w * 0.28), h * 0.68, 1.5, 1.15);
      addWindow(ctx, sx * (w * 0.43), h * 0.68, 1.0, 1.15);
      addWindow(ctx, sx * (w * 0.43), 1.75, 1.0, 1.25);
    }
  }

  if (spec.sign) {
    addSign(ctx, 0, h - 0.36, Math.min(w * 0.56, 5.4), 0.65, true, 0.2);
  }
  addYard(ctx, false);
}

function buildGalpao(ctx: FacadeContext): void {
  const { spec, g } = ctx;
  const { width: w, depth: d, height: h } = spec;
  addBody(ctx);

  // Telhado metálico inclinado simples
  const roofMat = lambert('#3f4652');
  const slope = box(w + 0.3, 0.22, d / 2 + 0.4, roofMat, 0, h + 0.55, -d / 4, false);
  slope.rotation.x = 0.22;
  g.add(slope);
  const slopeBack = box(w + 0.3, 0.22, d / 2 + 0.4, roofMat, 0, h + 0.55, (-d * 3) / 4, false);
  slopeBack.rotation.x = -0.22;
  g.add(slopeBack);

  // Porta larga de aço para caminhão/furgão
  const bayW = Math.min(5.2, w * 0.38);
  const bayH = Math.min(3.5, h - 1.1);
  const shutterMat = lambert('#475569');
  g.add(box(bayW + 0.28, bayH + 0.16, 0.08, ctx.bars, 0, (bayH + 0.16) / 2, 0.04, false));
  g.add(box(bayW, bayH, 0.06, shutterMat, 0, bayH / 2, 0.06, false));
  for (let sy = 0.45; sy < bayH; sy += 0.45) {
    g.add(box(bayW - 0.1, 0.04, 0.03, ctx.bars, 0, sy, 0.1, false));
  }

  // Janelas altas (clerestório) e porta lateral de pedestre
  for (const sx of [-1, 1]) {
    addWindow(ctx, sx * (w * 0.32), h - 1.0, 2.2, 0.68, { sill: false });
  }
  addDoor(ctx, -w * 0.36, 0.95, 2.1, '#334155');

  if (spec.sign) {
    addSign(ctx, 0, bayH + 0.72, Math.min(w * 0.52, 5.2), 0.68, true, 0.14);
  }
  addYard(ctx, false);
}

const BUILDERS: Record<BuildingSpec['style'], (ctx: FacadeContext) => void> = {
  casa: buildCasa,
  sobrado: buildSobrado,
  comercio: buildComercio,
  bar: buildBar,
  oficina: buildOficina,
  hotel: buildHotel,
  delegacia: buildDelegacia,
  banco: buildBanco,
  galpao: buildGalpao,
  baldio: buildBaldio,
};

/** Monta o lote inteiro (prédio, quintal, muro). Materiais são próprios do lote, para esmaecer. */
export function buildFacade(spec: BuildingSpec, rand: () => number): FacadeBuild {
  const g = new THREE.Group();
  const facadeZ = spec.z + (spec.doorSide === 'south' ? 1 : -1) * (spec.depth / 2);
  g.position.set(spec.x, SIDEWALK_HEIGHT, facadeZ);
  g.rotation.y = spec.doorSide === 'south' ? 0 : Math.PI;

  const litWindowMaterial = lambert('#2a2418', { emissive: new THREE.Color('#ffbf66'), emissiveIntensity: 0 });
  const ctx: FacadeContext = {
    spec,
    g,
    rand,
    wall: lambert('#ffffff', {
      map: makePixelTexture(spec.wallColor, 'plaster', spec.width / 3, Math.max(1, spec.height) / 3, seedOf(spec)),
    }),
    trim: lambert('#ffffff', { map: makePixelTexture(spec.trimColor, 'plaster', spec.width / 3, 0.4, seedOf(spec) + 3) }),
    frame: lambert('#d8d2c2'),
    bars: lambert('#1c1f24'),
    litPane: litWindowMaterial,
    darkPane: lambert('#18222f'),
    yardDepth: Math.abs(facadeZ - lotFrontZ(spec)),
  };
  BUILDERS[spec.style](ctx);
  return { group: g, litWindowMaterial };
}
