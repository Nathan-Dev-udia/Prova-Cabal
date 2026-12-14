import type { TimeOfDay } from '../../store/useGameStore';
import type { CaseManager, InteriorCallbacks } from '../CaseManager';
import type { CaseLocation, CaseObject } from '../caseTypes';
import type { AABB, Interactable } from '../types';
import {
  getDetectiveSprite,
  getOfficerSprite,
  type IsoFacingDir,
  type WalkFrame,
} from './isoCharacters';
import {
  IsoLightingLayer,
  type FlashlightCone,
  type IsoLightPoint,
} from './isoLighting';
import {
  ELEV_UNIT,
  TILE_H,
  TILE_W,
  drawIsoBox,
  drawIsoDiamond,
  drawIsoRectGround,
  worldToIso,
} from './isoMath';

export interface IsoSceneData {
  isInterior: boolean;
  sceneName: string;
  worldBounds: AABB;
  obstacles: AABB[];
  interactables: Interactable[];
  spawnPoint: { x: number; z: number };
  location?: CaseLocation;
  defaultZoom: number;
}

export interface PlayerRenderState {
  x: number;
  z: number;
  dir: IsoFacingDir;
  frame: WalkFrame;
  flashlightOn: boolean;
  flashlightAngleScreen: number;
}

interface BuildingSpec {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  wallTop: string;
  wallLeft: string;
  wallRight: string;
  doorSide: 'south' | 'north';
  isResidential: boolean;
  sign?: { text: string; bg: string; fg: string; border: string };
}

const STREET_BUILDINGS: BuildingSpec[] = [
  {
    x: -24,
    z: -11.5,
    width: 10,
    depth: 7,
    height: 3.4,
    wallTop: '#4b5563',
    wallLeft: '#334155',
    wallRight: '#1e293b',
    doorSide: 'south',
    isResidential: false,
    sign: { text: 'CAFÉ 24H', bg: '#1e1b2e', fg: '#fdba74', border: '#f97316' },
  },
  {
    x: -9,
    z: -11.5,
    width: 12,
    depth: 7,
    height: 3.3,
    wallTop: '#c2b29b',
    wallLeft: '#9c8a72',
    wallRight: '#786855',
    doorSide: 'south',
    isResidential: true,
    sign: { text: 'CASA 14', bg: '#26180c', fg: '#fde68a', border: '#f59e0b' },
  },
  {
    x: 7,
    z: -11.5,
    width: 11,
    depth: 7,
    height: 3.5,
    wallTop: '#475569',
    wallLeft: '#364152',
    wallRight: '#242d3b',
    doorSide: 'south',
    isResidential: false,
    sign: { text: 'GARAGEM', bg: '#0f172a', fg: '#7dd3fc', border: '#0284c7' },
  },
  {
    x: 23,
    z: -11.5,
    width: 12,
    depth: 7,
    height: 4.5,
    wallTop: '#52525b',
    wallLeft: '#3f3f46',
    wallRight: '#27272a',
    doorSide: 'south',
    isResidential: false,
    sign: { text: 'HOTEL', bg: '#28131d', fg: '#fda4af', border: '#e11d48' },
  },
  {
    x: -21,
    z: 11.5,
    width: 11,
    depth: 7,
    height: 3.6,
    wallTop: '#4b5563',
    wallLeft: '#374151',
    wallRight: '#1f2937',
    doorSide: 'north',
    isResidential: false,
    sign: { text: 'BAR NOIR', bg: '#161b26', fg: '#fde047', border: '#ca8a04' },
  },
  {
    x: -3,
    z: 11.5,
    width: 13,
    depth: 7,
    height: 3.8,
    wallTop: '#64748b',
    wallLeft: '#475569',
    wallRight: '#334155',
    doorSide: 'north',
    isResidential: false,
    sign: { text: '2ª DP', bg: '#0a192f', fg: '#7dd3fc', border: '#38bdf8' },
  },
  {
    x: 16,
    z: 11.5,
    width: 12,
    depth: 7,
    height: 4.0,
    wallTop: '#475569',
    wallLeft: '#334155',
    wallRight: '#1e293b',
    doorSide: 'north',
    isResidential: true,
    sign: { text: 'RES. 18', bg: '#1e293b', fg: '#e2e8f0', border: '#64748b' },
  },
];

const LAMP_SPECS: { x: number; z: number; armDir: number }[] = [
  { x: -18, z: -4.9, armDir: 1 },
  { x: 4, z: -4.9, armDir: 1 },
  { x: -14, z: 4.9, armDir: -1 },
  { x: 10, z: 4.9, armDir: -1 },
];

export function buildIsoStreetScene(
  caseManager: CaseManager,
  onEnterLocation: (locationId: string, returnPosition: { x: number; z: number }) => void,
  spawnOverride?: { x: number; z: number }
): IsoSceneData {
  const obstacles: AABB[] = [];
  const interactables: Interactable[] = [];
  const worldBounds: AABB = { minX: -36, maxX: 36, minZ: -16, maxZ: 16 };

  STREET_BUILDINGS.forEach((b, index) => {
    obstacles.push({
      minX: b.x - b.width / 2,
      maxX: b.x + b.width / 2,
      minZ: b.z - b.depth / 2,
      maxZ: b.z + b.depth / 2,
    });

    const linkedLocation = caseManager.getLocationByBuildingIndex(index);
    if (linkedLocation) {
      const triggerZ =
        b.doorSide === 'south' ? b.z + b.depth / 2 + 1.05 : b.z - b.depth / 2 - 1.05;
      const returnPos = {
        x: b.x,
        z: triggerZ + (b.doorSide === 'south' ? 0.5 : -0.5),
      };
      interactables.push({
        id: `enter_${linkedLocation.id}`,
        x: b.x,
        z: triggerZ,
        radius: 2.1,
        prompt: `[E] Entrar: ${linkedLocation.name}`,
        onInteract: () => onEnterLocation(linkedLocation.id, returnPos),
      });
    }
  });

  // Muro perimetral frontal da Casa 14 com portão aberto em x = -9
  obstacles.push({ minX: -15.5, maxX: -10.8, minZ: -6.2, maxZ: -5.8 });
  obstacles.push({ minX: -7.2, maxX: -2.5, minZ: -6.2, maxZ: -5.8 });

  // Postes de iluminação
  for (const lamp of LAMP_SPECS) {
    obstacles.push({
      minX: lamp.x - 0.22,
      maxX: lamp.x + 0.22,
      minZ: lamp.z - 0.22,
      maxZ: lamp.z + 0.22,
    });
  }

  // Viatura sedã (x = -14.5, z = -2.8) e Van da Polícia Civil (x = -21.2, z = -2.8)
  obstacles.push({ minX: -16.5, maxX: -12.5, minZ: -3.7, maxZ: -1.9 });
  obstacles.push({ minX: -23.4, maxX: -19.0, minZ: -3.8, maxZ: -1.8 });

  // Policiais 16-bit de guarda perto da Casa 14 (sem obstruir entrada x = -9)
  obstacles.push({ minX: -12.15, maxX: -11.45, minZ: -6.25, maxZ: -5.55 });
  obstacles.push({ minX: -6.65, maxX: -5.95, minZ: -7.05, maxZ: -6.35 });

  return {
    isInterior: false,
    sceneName: 'Rua Principal',
    worldBounds,
    obstacles,
    interactables,
    spawnPoint: spawnOverride ? { ...spawnOverride } : { x: 0, z: 2.5 },
    defaultZoom: 1.05,
  };
}

export function buildIsoInteriorScene(
  location: CaseLocation,
  caseManager: CaseManager,
  onExitToStreet: () => void,
  callbacks: InteriorCallbacks
): IsoSceneData {
  const obstacles: AABB[] = [];
  const interactables: Interactable[] = [];
  const { width, depth } = location.roomSize;
  const halfW = width / 2;
  const halfD = depth / 2;

  for (const wall of location.interiorWalls ?? []) {
    obstacles.push({
      minX: wall.x - wall.width / 2,
      maxX: wall.x + wall.width / 2,
      minZ: wall.z - wall.depth / 2,
      maxZ: wall.z + wall.depth / 2,
    });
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
    defaultZoom: 1.15,
  };
}

interface DrawableItem {
  depth: number;
  draw: () => void;
}

export function renderIsoScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scene: IsoSceneData,
  player: PlayerRenderState,
  nearestInteractableId: string | null,
  camX: number,
  camY: number,
  zoom: number,
  timeSec: number,
  timeOfDay: TimeOfDay,
  lightingLayer: IsoLightingLayer
): void {
  ctx.imageSmoothingEnabled = false;

  // Fundo escuro atmosférico
  ctx.fillStyle =
    timeOfDay === 'day'
      ? '#334155'
      : timeOfDay === 'night'
        ? '#070b14'
        : '#0d1522';
  ctx.fillRect(0, 0, width, height);

  const originX = width / 2 - camX * zoom;
  const originY = height / 2 - camY * zoom;

  ctx.save();
  ctx.translate(originX, originY);
  ctx.scale(zoom, zoom);

  const lights: IsoLightPoint[] = [];

  if (!scene.isInterior) {
    renderStreetScene(
      ctx,
      scene,
      player,
      nearestInteractableId,
      timeSec,
      lights,
      originX,
      originY,
      zoom
    );
  } else {
    renderInteriorScene(
      ctx,
      scene,
      player,
      nearestInteractableId,
      timeSec,
      lights,
      originX,
      originY,
      zoom
    );
  }

  ctx.restore();

  // Cone da lanterna convertido para espaço de tela
  let flashlightCone: FlashlightCone | undefined;
  if (player.flashlightOn) {
    const pScreen = worldToIso(player.x, player.z, 0.85);
    flashlightCone = {
      x: originX + pScreen.x * zoom,
      y: originY + pScreen.y * zoom,
      angle: player.flashlightAngleScreen,
      length: 235 * zoom,
      spread: Math.PI / 3.4,
    };
  }

  lightingLayer.renderLighting(
    ctx,
    width,
    height,
    timeOfDay,
    scene.isInterior,
    lights,
    flashlightCone
  );

  if (!scene.isInterior) {
    lightingLayer.renderRain(ctx, width, height, timeSec, timeOfDay);
  }
}

function addScreenLight(
  lights: IsoLightPoint[],
  wx: number,
  wz: number,
  wy: number,
  radiusWorld: number,
  color: string,
  intensity: number,
  originX: number,
  originY: number,
  zoom: number
): void {
  const p = worldToIso(wx, wz, wy);
  lights.push({
    x: originX + p.x * zoom,
    y: originY + p.y * zoom,
    radius: radiusWorld * zoom,
    color,
    intensity,
  });
}

function renderStreetScene(
  ctx: CanvasRenderingContext2D,
  scene: IsoSceneData,
  player: PlayerRenderState,
  nearestInteractableId: string | null,
  timeSec: number,
  lights: IsoLightPoint[],
  originX: number,
  originY: number,
  zoom: number
): void {
  // === LAYER 1: CHÃO (Asfalto, calçadas em lajotas, quintal Casa 14, poças sob luzes) ===
  drawIsoRectGround(ctx, 0, 0, 74, 34, '#1b2432', 0, 0, 0);

  // Calçadas norte e sul com textura de lajotas
  drawIsoRectGround(ctx, 0, -10.5, 74, 12, '#3d4a5e', 0, 0, 0.08, '#1e293b');
  drawIsoRectGround(ctx, 0, 10.5, 74, 12, '#3d4a5e', 0, 0, 0.08, '#1e293b');

  // Meio-fio sombreado norte e sul
  drawIsoBox(
    ctx,
    0,
    -4.62,
    74,
    0.26,
    0.1,
    { top: '#52627a', left: '#334155', right: '#243041', stroke: '#111827' },
    0,
    0
  );
  drawIsoBox(
    ctx,
    0,
    4.62,
    74,
    0.26,
    0.1,
    { top: '#52627a', left: '#334155', right: '#243041', stroke: '#111827' },
    0,
    0
  );

  // Lajotas sutis na calçada frontal
  for (let gx = -34; gx <= 34; gx += 2) {
    const shadeN = ((gx / 2) % 2 === 0) ? '#445268' : '#3a475c';
    drawIsoRectGround(ctx, gx, -5.5, 1.9, 1.8, shadeN, 0, 0, 0.09, '#2b3648');
    drawIsoRectGround(ctx, gx, 5.5, 1.9, 1.8, shadeN, 0, 0, 0.09, '#2b3648');
  }

  // Faixas amarelas centrais da rua
  for (let x = -32; x <= 32; x += 5.5) {
    drawIsoRectGround(ctx, x, 0, 2.4, 0.22, '#ca8a04', 0, 0, 0.01);
  }

  // Faixa de pedestre no centro
  for (let z = -3.6; z <= 3.6; z += 1.4) {
    drawIsoRectGround(ctx, -1.5, z, 0.6, 2.0, '#94a3b8', 0, 0, 0.015);
  }

  // Bueiros na sarjeta
  for (const gx of [-12, 3, -5]) {
    drawIsoRectGround(ctx, gx, -4.1, 0.9, 0.45, '#0f172a', 0, 0, 0.015, '#334155');
    drawIsoRectGround(ctx, gx + 1, 4.1, 0.9, 0.45, '#0f172a', 0, 0, 0.015, '#334155');
  }

  // Reflexos sutis de poça d'água APENAS sob postes e viatura
  for (const lamp of LAMP_SPECS) {
    const pSpot = worldToIso(lamp.x, lamp.z + lamp.armDir * 1.1, 0.02);
    ctx.save();
    ctx.fillStyle = 'rgba(255, 160, 80, 0.14)';
    ctx.beginPath();
    ctx.ellipse(pSpot.x, pSpot.y, 26, 12, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const redPhase = Math.floor(timeSec * 3.2) % 2 === 0;
  const carPuddle = worldToIso(-14.5, -1.5, 0.02);
  ctx.save();
  ctx.fillStyle = redPhase
    ? 'rgba(239, 68, 68, 0.18)'
    : 'rgba(59, 130, 246, 0.18)';
  ctx.beginPath();
  ctx.ellipse(carPuddle.x, carPuddle.y, 34, 15, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Quintal da Casa 14 (terra batida, matinho e cacos de vidro)
  drawIsoRectGround(ctx, -9, -7.0, 12.6, 2.4, '#47433a', 0, 0, 0.09);
  drawIsoRectGround(ctx, -12.6, -7.0, 4.2, 1.8, '#2d4030', 0, 0, 0.095);
  drawIsoRectGround(ctx, -5.0, -7.0, 3.8, 1.8, '#334736', 0, 0, 0.095);
  // Caminho até a porta
  drawIsoRectGround(ctx, -9, -6.9, 2.6, 2.5, '#595146', 0, 0, 0.1, '#332e27');

  // Cacos de vidro na frente da janela lateral direita da Casa 14 + marcadores 01, 02, 03
  const yardShards: [number, number][] = [
    [-5.3, -7.2],
    [-4.8, -7.4],
    [-4.4, -7.1],
    [-4.9, -6.9],
  ];
  for (const [sx, sz] of yardShards) {
    const sp = worldToIso(sx, sz, 0.11);
    drawIsoDiamond(ctx, sp.x, sp.y, 6, 3, '#bae6fd', '#38bdf8');
  }
  const markers: [number, number, string][] = [
    [-5.5, -7.6, '01'],
    [-4.6, -7.2, '02'],
    [-4.0, -6.7, '03'],
  ];
  for (const [mx, mz, num] of markers) {
    const mp = worldToIso(mx, mz, 0.12);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(mp.x - 5, mp.y - 6, 10, 7);
    ctx.strokeStyle = '#0b0e14';
    ctx.strokeRect(mp.x - 5, mp.y - 6, 10, 7);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(num, mp.x, mp.y - 0.5);
  }

  // Tapetes de entrada das portas interativas
  for (const item of scene.interactables) {
    const isNear = item.id === nearestInteractableId;
    const isPrecinct = item.id.includes('delegacia');
    drawIsoRectGround(
      ctx,
      item.x,
      item.z,
      1.8,
      1.2,
      isPrecinct ? '#2563eb' : '#d97706',
      0,
      0,
      0.1,
      isNear ? '#fef08a' : '#0f172a'
    );
  }

  // === LAYER 2: ELEMENTOS COM DEPTH SORTING (Y-sort por wx + wz) ===
  const drawables: DrawableItem[] = [];

  // Prédios da Rua
  STREET_BUILDINGS.forEach((b) => {
    const depth = b.x + b.z;
    drawables.push({
      depth,
      draw: () => {
        // Esmaece prédio do lado sul caso o jogador passe atrás/muito perto dele
        const fadesPlayer =
          b.doorSide === 'north' &&
          player.z < b.z - b.depth / 2 + 1.2 &&
          player.x > b.x - b.width / 2 - 2 &&
          player.x < b.x + b.width / 2 + 2 &&
          player.z > b.z - b.depth / 2 - 4.5;

        ctx.save();
        if (fadesPlayer) ctx.globalAlpha = 0.35;

        // Corpo do prédio
        drawIsoBox(
          ctx,
          b.x,
          b.z,
          b.width,
          b.depth,
          b.height,
          {
            top: b.wallTop,
            left: b.wallLeft,
            right: b.wallRight,
            stroke: '#0b0e14',
          },
          0,
          0,
          0.08
        );

        // Telhado inclinado com telhas cerâmicas nas residências ou platibanda nos prédios
        if (b.isResidential) {
          drawPitchedIsoRoof(ctx, b.x, b.z, b.width + 0.6, b.depth + 0.6, b.height + 0.08, 1.5);
        } else {
          drawIsoBox(
            ctx,
            b.x,
            b.z,
            b.width + 0.3,
            b.depth + 0.3,
            0.3,
            { top: '#334155', left: '#1e293b', right: '#0f172a', stroke: '#0b0e14' },
            0,
            0,
            b.height + 0.08
          );
          drawIsoBox(
            ctx,
            b.x - b.width * 0.2,
            b.z,
            1.4,
            1.2,
            0.55,
            { top: '#64748b', left: '#475569', right: '#334155', stroke: '#0b0e14' },
            0,
            0,
            b.height + 0.38
          );
        }

        // Porta e janelas da fachada sul (visíveis para a câmera)
        if (b.doorSide === 'south') {
          const isCasa14 = b.sign?.text === 'CASA 14';
          // Porta centralizada na face sul (+Z)
          const doorFace = worldToIso(b.x, b.z + b.depth / 2 + 0.02, 0.08);
          drawIsoWallOpening(ctx, doorFace.x, doorFace.y, 34, 48, '#5c2d16', '#f59e0b');

          // Alpendre / marquise na porta da Casa 14
          if (isCasa14) {
            drawIsoBox(
              ctx,
              b.x,
              b.z + b.depth / 2 + 0.65,
              3.0,
              1.3,
              0.22,
              { top: '#7c2d12', left: '#5c210d', right: '#451a03', stroke: '#0b0e14' },
              0,
              0,
              2.25
            );
          }

          // Janelas esquerda e direita
          const winLeft = worldToIso(b.x - b.width * 0.3, b.z + b.depth / 2 + 0.02, 1.0);
          const winRight = worldToIso(b.x + b.width * 0.3, b.z + b.depth / 2 + 0.02, 1.0);
          drawIsoWallOpening(ctx, winLeft.x, winLeft.y, 32, 22, '#93c5fd', '#1e293b');
          drawIsoWallOpening(
            ctx,
            winRight.x,
            winRight.y,
            34,
            24,
            isCasa14 ? '#0f172a' : '#fed7aa',
            '#1e293b',
            isCasa14
          );

          // Placa / letreiro
          if (b.sign) {
            const signP = worldToIso(b.x, b.z + b.depth / 2 + 0.15, b.height - 0.5);
            drawIsoSign(ctx, signP.x, signP.y, b.sign.text, b.sign.bg, b.sign.fg, b.sign.border);
          }
        } else if (b.sign) {
          // Prédios do lado sul: letreiro visível no topo da fachada norte/topo
          const signP = worldToIso(b.x, b.z - b.depth / 2 + 0.3, b.height + 0.35);
          drawIsoSign(ctx, signP.x, signP.y, b.sign.text, b.sign.bg, b.sign.fg, b.sign.border);
        }

        ctx.restore();
      },
    });
  });

  // Muro com grade e concertina na frente da Casa 14 (lado esquerdo e direito do portão)
  const wallLeftSegments = [-14.8, -13.1, -11.5];
  const wallRightSegments = [-6.5, -4.9, -3.2];
  for (const wx of [...wallLeftSegments, ...wallRightSegments]) {
    drawables.push({
      depth: wx + -6.0,
      draw: () => {
        // Mureta inferior de alvenaria
        drawIsoBox(
          ctx,
          wx,
          -6.0,
          1.6,
          0.3,
          0.62,
          { top: '#b8aa96', left: '#948673', right: '#736655', stroke: '#0b0e14' },
          0,
          0,
          0.08
        );
        // Pilar
        drawIsoBox(
          ctx,
          wx - 0.72,
          -6.0,
          0.32,
          0.36,
          1.3,
          { top: '#c7b8a3', left: '#9c8e7b', right: '#786b5a', stroke: '#0b0e14' },
          0,
          0,
          0.08
        );
        // Grade de ferro superior + arame farpado estilizado
        const pA = worldToIso(wx - 0.65, -6.0, 0.7);
        const pB = worldToIso(wx + 0.7, -6.0, 0.7);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.5;
        for (let t = 0; t <= 1; t += 0.25) {
          const bx = pA.x + (pB.x - pA.x) * t;
          const by = pA.y + (pB.y - pA.y) * t;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx, by - 14);
          ctx.stroke();
        }
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y - 15);
        ctx.lineTo(pB.x, pB.y - 15);
        ctx.stroke();
      },
    });
  }

  // Faixa amarela de isolamento policial na frente da calçada da Casa 14
  for (const seg of [
    [-14.6, -11.0],
    [-7.0, -3.4],
  ] as [number, number][]) {
    const midX = (seg[0] + seg[1]) / 2;
    drawables.push({
      depth: midX + -5.5,
      draw: () => {
        for (const px of seg) {
          drawIsoBox(
            ctx,
            px,
            -5.5,
            0.16,
            0.16,
            0.95,
            { top: '#334155', left: '#1e293b', right: '#0f172a', stroke: '#0b0e14' },
            0,
            0,
            0.08
          );
        }
        const a = worldToIso(seg[0], -5.5, 0.85);
        const b = worldToIso(seg[1], -5.5, 0.85);
        ctx.strokeStyle = '#0b0e14';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 4]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);
      },
    });
  }

  // Viatura Sedã da Polícia Civil (x = -14.5, z = -2.8)
  drawables.push({
    depth: -14.5 + -2.8,
    draw: () => drawPoliceSedan(ctx, -14.5, -2.8, redPhase),
  });

  // Van da Perícia / Polícia Civil (x = -21.2, z = -2.8)
  drawables.push({
    depth: -21.2 + -2.8,
    draw: () => drawPoliceVan(ctx, -21.2, -2.8, redPhase),
  });

  // Postes de iluminação na calçada
  for (const lamp of LAMP_SPECS) {
    drawables.push({
      depth: lamp.x + lamp.z,
      draw: () => drawStreetLamp(ctx, lamp.x, lamp.z, lamp.armDir),
    });
    addScreenLight(
      lights,
      lamp.x,
      lamp.z + lamp.armDir * 0.8,
      1.2,
      145,
      '#ff9f43',
      1.0,
      originX,
      originY,
      zoom
    );
  }

  // Luzes do giroflex da viatura e van + janelas das casas
  addScreenLight(
    lights,
    -14.5,
    -2.8,
    1.5,
    110,
    redPhase ? '#ef4444' : '#3b82f6',
    0.95,
    originX,
    originY,
    zoom
  );
  addScreenLight(
    lights,
    -21.2,
    -2.8,
    1.6,
    95,
    redPhase ? '#3b82f6' : '#ef4444',
    0.85,
    originX,
    originY,
    zoom
  );
  addScreenLight(lights, -9, -8.0, 1.2, 115, '#fdba74', 0.8, originX, originY, zoom);
  addScreenLight(lights, -3, 8.0, 1.2, 115, '#38bdf8', 0.8, originX, originY, zoom);

  // Policiais 16-bit na frente da Casa 14
  const officers: { x: number; z: number; variant: 'clipboard' | 'guard' }[] = [
    { x: -11.8, z: -5.9, variant: 'clipboard' },
    { x: -6.3, z: -6.7, variant: 'guard' },
  ];
  for (const off of officers) {
    drawables.push({
      depth: off.x + off.z,
      draw: () => {
        const sprite = getOfficerSprite(off.variant);
        const pos = worldToIso(off.x, off.z, 0.08);
        ctx.fillStyle = 'rgba(5, 8, 16, 0.42)';
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y, 12, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(sprite, Math.round(pos.x - 20), Math.round(pos.y - 52), 40, 55);
      },
    });
  }

  // Marcadores flutuantes dos pontos de entrada
  for (const item of scene.interactables) {
    drawables.push({
      depth: item.x + item.z + 0.05,
      draw: () => {
        const isNear = item.id === nearestInteractableId;
        const bob = Math.sin(timeSec * 4) * 3;
        const p = worldToIso(item.x, item.z, 1.85);
        drawIsoDiamond(
          ctx,
          p.x,
          p.y + bob,
          isNear ? 14 : 11,
          isNear ? 14 : 11,
          item.id.includes('delegacia') ? '#38bdf8' : '#facc15',
          '#0b0e14'
        );
      },
    });
  }

  // Detetive 16-bit (jogador)
  drawables.push({
    depth: player.x + player.z,
    draw: () => {
      const sprite = getDetectiveSprite(player.dir, player.frame, player.flashlightOn);
      const p = worldToIso(player.x, player.z, 0.08);
      ctx.fillStyle = 'rgba(5, 8, 16, 0.45)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 13, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(sprite, Math.round(p.x - 21), Math.round(p.y - 54), 42, 58);
    },
  });

  drawables.sort((a, b) => a.depth - b.depth);
  for (const d of drawables) {
    d.draw();
  }

  // === LAYER 3: FIOS AÉREOS SOBRE A RUA ===
  const wires: [number, number, number, number][] = [
    [-18, -4.9, 4, -4.9],
    [-14, 4.9, 10, 4.9],
    [-18, -4.9, -14, 4.9],
    [4, -4.9, 10, 4.9],
  ];
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.lineWidth = 1.25;
  for (const [x1, z1, x2, z2] of wires) {
    const a = worldToIso(x1, z1, 3.3);
    const b = worldToIso(x2, z2, 3.3);
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2 + 16;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(mx, my, b.x, b.y);
    ctx.stroke();
  }
}

function renderInteriorScene(
  ctx: CanvasRenderingContext2D,
  scene: IsoSceneData,
  player: PlayerRenderState,
  nearestInteractableId: string | null,
  timeSec: number,
  lights: IsoLightPoint[],
  originX: number,
  originY: number,
  zoom: number
): void {
  const loc = scene.location;
  if (!loc) return;

  const { width, depth } = loc.roomSize;
  const halfW = width / 2;
  const halfD = depth / 2;
  const isPrecinct = loc.locationKind === 'precinct';
  const hasBrokenWindow = loc.objects.some((o) => o.kind === 'window');

  // === LAYER 1: PISOS E TAPETES ===
  if (hasBrokenWindow) {
    // Quintal externo atrás da parede norte
    drawIsoRectGround(ctx, 0, -halfD - 1.6, width + 2, 3.2, '#223326', 0, 0, -0.02, '#142018');
  }

  // Piso base (madeira na Casa 14, ladrilho na 2ª DP)
  drawIsoRectGround(
    ctx,
    0,
    0,
    width,
    depth,
    isPrecinct ? '#374151' : '#583b28',
    0,
    0,
    0,
    '#0b0e14'
  );

  // Grade sutil de tábuas / ladrilhos
  ctx.save();
  ctx.strokeStyle = isPrecinct ? 'rgba(15, 23, 42, 0.4)' : 'rgba(30, 18, 10, 0.35)';
  ctx.lineWidth = 1;
  for (let z = -halfD; z <= halfD; z += isPrecinct ? 1.5 : 0.85) {
    const a = worldToIso(-halfW, z, 0);
    const b = worldToIso(halfW, z, 0);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  if (isPrecinct) {
    for (let x = -halfW; x <= halfW; x += 1.5) {
      const a = worldToIso(x, -halfD, 0);
      const b = worldToIso(x, halfD, 0);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  ctx.restore();

  if (loc.id === 'casa_14') {
    // Área de Serviço (noroeste) e Lavabo (nordeste)
    drawIsoRectGround(ctx, -7.3, -3.2, 5.3, 9.5, '#3b4656', 0, 0, 0.01, '#1e293b');
    drawIsoRectGround(ctx, 7.2, -3.2, 5.5, 9.5, '#4c596b', 0, 0, 0.01, '#1e293b');
    // Tapete do escritório
    drawIsoRectGround(ctx, -0.2, -2.6, 6.0, 4.6, '#5b2333', 0, 0, 0.02, '#3d1520');
  } else if (isPrecinct) {
    drawIsoRectGround(ctx, 0, -2.5, 6.4, 4.4, '#1e3a5f', 0, 0, 0.02, '#0f2540');
  }

  // Tapete da porta de saída
  const exitNear = `exit_${loc.id}` === nearestInteractableId;
  drawIsoRectGround(
    ctx,
    loc.exitDoor.x,
    loc.exitDoor.z,
    2.0,
    1.0,
    '#d97706',
    0,
    0,
    0.03,
    exitNear ? '#fef08a' : '#78350f'
  );

  // === LAYER 2: PAREDES, DIVISÓRIAS, MÓVEIS E DETETIVE ===
  const drawables: DrawableItem[] = [];
  const wallT = 0.4;
  const wallH = 2.4;
  const wallCols = isPrecinct
    ? { top: '#64748b', left: '#475569', right: '#334155', stroke: '#0b0e14' }
    : { top: '#576475', left: '#414c5c', right: '#2c3542', stroke: '#0b0e14' };

  // Parede Oeste (cheia) e Norte (cheia ou dividida ao redor da janela quebrada)
  drawables.push({
    depth: -halfW - wallT / 2,
    draw: () => drawIsoBox(ctx, -halfW - wallT / 2, 0, wallT, depth, wallH, wallCols, 0, 0),
  });

  if (hasBrokenWindow) {
    drawables.push({
      depth: -5.75 - halfD,
      draw: () =>
        drawIsoBox(ctx, -5.75, -halfD - wallT / 2, 9.3, wallT, wallH, wallCols, 0, 0),
    });
    drawables.push({
      depth: 5.95 - halfD,
      draw: () =>
        drawIsoBox(ctx, 5.95, -halfD - wallT / 2, 8.9, wallT, wallH, wallCols, 0, 0),
    });
    drawables.push({
      depth: 0.2 - halfD,
      draw: () =>
        drawIsoBox(ctx, 0.2, -halfD - wallT / 2, 2.6, wallT, 0.8, wallCols, 0, 0),
    });
  } else {
    drawables.push({
      depth: -halfD,
      draw: () =>
        drawIsoBox(ctx, 0, -halfD - wallT / 2, width + wallT * 2, wallT, wallH, wallCols, 0, 0),
    });
  }

  // Paredes Sul e Leste em cutaway baixo para nunca esconder o cenário
  drawables.push({
    depth: halfD + 2,
    draw: () =>
      drawIsoBox(ctx, 0, halfD + wallT / 2, width + wallT * 2, wallT, 0.35, wallCols, 0, 0),
  });
  drawables.push({
    depth: halfW + 2,
    draw: () => drawIsoBox(ctx, halfW + wallT / 2, 0, wallT, depth, 0.35, wallCols, 0, 0),
  });

  // Divisórias internas
  for (const wall of loc.interiorWalls ?? []) {
    const h = Math.min(wall.height ?? 2.1, 2.1);
    drawables.push({
      depth: wall.x + wall.z,
      draw: () => {
        const fades =
          player.z < wall.z &&
          Math.abs(player.x - wall.x) < wall.width / 2 + 1.2 &&
          wall.z - player.z < 2.2;
        ctx.save();
        if (fades) ctx.globalAlpha = 0.4;
        drawIsoBox(
          ctx,
          wall.x,
          wall.z,
          wall.width,
          wall.depth,
          h,
          { top: '#64748b', left: '#475569', right: '#334155', stroke: '#0b0e14' },
          0,
          0
        );
        ctx.restore();
      },
    });
  }

  // Objetos e pistas do caso
  for (const obj of loc.objects) {
    const interactId = `obj_${obj.id}`;
    const isNear = nearestInteractableId === interactId;
    const isInteractive =
      Boolean(obj.clue) ||
      obj.interactionType === 'alarm' ||
      obj.interactionType === 'pc' ||
      obj.interactionType === 'warrant';

    drawables.push({
      depth: obj.position.x + obj.position.z,
      draw: () => drawIsoCaseObject(ctx, obj, isInteractive, isNear, timeSec),
    });
  }

  // Marcador de saída
  drawables.push({
    depth: loc.exitDoor.x + loc.exitDoor.z + 0.05,
    draw: () => {
      const p = worldToIso(loc.exitDoor.x, loc.exitDoor.z, 1.3);
      const bob = Math.sin(timeSec * 4) * 2.5;
      drawIsoDiamond(ctx, p.x, p.y + bob, exitNear ? 13 : 10, exitNear ? 13 : 10, '#facc15', '#0b0e14');
    },
  });

  // Detetive 16-bit
  drawables.push({
    depth: player.x + player.z,
    draw: () => {
      const sprite = getDetectiveSprite(player.dir, player.frame, player.flashlightOn);
      const p = worldToIso(player.x, player.z, 0);
      ctx.fillStyle = 'rgba(5, 8, 16, 0.45)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 13, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(sprite, Math.round(p.x - 21), Math.round(p.y - 54), 42, 58);
    },
  });

  drawables.sort((a, b) => a.depth - b.depth);
  for (const d of drawables) {
    d.draw();
  }

  // Luzes internas de teto
  const roomLights: { x: number; z: number; color: string; radius: number; intensity: number }[] =
    isPrecinct
      ? [
          { x: 0, z: -2.5, color: '#bae6fd', radius: 220, intensity: 1.0 },
          { x: 0, z: 3.4, color: '#fde68a', radius: 190, intensity: 0.9 },
        ]
      : [
          { x: 0, z: 4.4, color: '#fde68a', radius: 190, intensity: 0.9 },
          { x: -0.2, z: -3.0, color: '#ffdfa8', radius: 220, intensity: 1.0 },
          { x: 7.2, z: -3.2, color: '#dbeafe', radius: 160, intensity: 0.85 },
          { x: -7.3, z: -3.2, color: '#e2e8f0', radius: 160, intensity: 0.85 },
        ];

  for (const rl of roomLights) {
    addScreenLight(lights, rl.x, rl.z, 1.4, rl.radius, rl.color, rl.intensity, originX, originY, zoom);
  }
}

function drawPitchedIsoRoof(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wz: number,
  width: number,
  depth: number,
  baseY: number,
  ridgeHeight: number
): void {
  const hw = width / 2;
  const hd = depth / 2;
  const n = worldToIso(wx - hw, wz - hd, baseY);
  const e = worldToIso(wx + hw, wz - hd, baseY);
  const s = worldToIso(wx + hw, wz + hd, baseY);
  const w = worldToIso(wx - hw, wz + hd, baseY);

  const ridgeL = worldToIso(wx - hw * 0.45, wz, baseY + ridgeHeight);
  const ridgeR = worldToIso(wx + hw * 0.45, wz, baseY + ridgeHeight);

  // Água sul (frente esquerda: W -> S -> ridge)
  ctx.beginPath();
  ctx.moveTo(w.x, w.y);
  ctx.lineTo(s.x, s.y);
  ctx.lineTo(ridgeR.x, ridgeR.y);
  ctx.lineTo(ridgeL.x, ridgeL.y);
  ctx.closePath();
  ctx.fillStyle = '#823828';
  ctx.fill();
  ctx.strokeStyle = '#0b0e14';
  ctx.stroke();

  // Empena leste (S -> E -> ridgeR)
  ctx.beginPath();
  ctx.moveTo(s.x, s.y);
  ctx.lineTo(e.x, e.y);
  ctx.lineTo(ridgeR.x, ridgeR.y);
  ctx.closePath();
  ctx.fillStyle = '#5c251a';
  ctx.fill();
  ctx.stroke();

  // Água norte (N -> E -> ridge)
  ctx.beginPath();
  ctx.moveTo(n.x, n.y);
  ctx.lineTo(e.x, e.y);
  ctx.lineTo(ridgeR.x, ridgeR.y);
  ctx.lineTo(ridgeL.x, ridgeL.y);
  ctx.closePath();
  ctx.fillStyle = '#9b4431';
  ctx.fill();
  ctx.stroke();

  // Empena oeste (W -> N -> ridgeL)
  ctx.beginPath();
  ctx.moveTo(w.x, w.y);
  ctx.lineTo(n.x, n.y);
  ctx.lineTo(ridgeL.x, ridgeL.y);
  ctx.closePath();
  ctx.fillStyle = '#6f2e20';
  ctx.fill();
  ctx.stroke();

  // Fileiras horizontais de telhas na água sul para o visual hi-bit
  ctx.strokeStyle = 'rgba(42, 14, 9, 0.65)';
  ctx.lineWidth = 1;
  for (const t of [0.25, 0.5, 0.75]) {
    const ax = w.x + (ridgeL.x - w.x) * t;
    const ay = w.y + (ridgeL.y - w.y) * t;
    const bx = s.x + (ridgeR.x - s.x) * t;
    const by = s.y + (ridgeR.y - s.y) * t;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }
}

function drawIsoWallOpening(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  fill: string,
  frame: string,
  broken = false
): void {
  // Alinhamento em inclinação 2:1 ao longo da face sul (+X/-Z para +X/+Z -> inclinação da face SW-SE)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy - h - w * 0.25);
  ctx.lineTo(cx + w / 2, cy - h + w * 0.25);
  ctx.lineTo(cx + w / 2, cy + w * 0.25);
  ctx.lineTo(cx - w / 2, cy - w * 0.25);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = frame;
  ctx.lineWidth = 2;
  ctx.stroke();

  if (broken) {
    // Dentes de vidro quebrado na moldura
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.moveTo(cx - w / 2 + 2, cy - h - 2);
    ctx.lineTo(cx - w / 4, cy - h + 7);
    ctx.lineTo(cx - w / 2 + 8, cy - h + 3);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx + w / 2 - 2, cy + 1);
    ctx.lineTo(cx + w / 6, cy - 6);
    ctx.lineTo(cx + w / 2 - 7, cy - 5);
    ctx.fill();
  }
  ctx.restore();
}

function drawIsoSign(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  bg: string,
  fg: string,
  border: string
): void {
  ctx.save();
  ctx.font = 'bold 10px "Courier New", monospace';
  const padX = 7;
  const tw = Math.max(44, ctx.measureText(text).width + padX * 2);
  const th = 16;
  ctx.fillStyle = bg;
  ctx.fillRect(x - tw / 2, y - th / 2, tw, th);
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - tw / 2, y - th / 2, tw, th);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

function drawStreetLamp(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wz: number,
  armDir: number
): void {
  const base = worldToIso(wx, wz, 0.08);
  const top = worldToIso(wx, wz, 3.3);
  const tip = worldToIso(wx, wz + armDir * 0.85, 3.25);

  ctx.save();
  // Poste metálico escuro
  ctx.strokeStyle = '#0b0e14';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(base.x, base.y);
  ctx.lineTo(top.x, top.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();

  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(base.x, base.y);
  ctx.lineTo(top.x, top.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();

  // Luminária e lâmpada quente
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(tip.x - 5, tip.y - 3, 10, 5);
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(tip.x - 3, tip.y + 1, 6, 3);
  ctx.restore();
}

function drawPoliceSedan(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wz: number,
  redPhase: boolean
): void {
  // Sombra
  drawIsoRectGround(ctx, wx, wz, 4.1, 1.95, 'rgba(5, 8, 16, 0.48)', 0, 0, 0.01);

  // Rodas
  for (const [ox, oz] of [
    [-1.2, 0.85],
    [1.2, 0.85],
    [-1.2, -0.85],
    [1.2, -0.85],
  ] as [number, number][]) {
    drawIsoBox(
      ctx,
      wx + ox,
      wz + oz,
      0.55,
      0.22,
      0.32,
      { top: '#111827', left: '#090d16', right: '#05070b', stroke: '#0b0e14' },
      0,
      0,
      0.02
    );
  }

  // Carroceria preta + portas brancas Polícia Civil
  drawIsoBox(
    ctx,
    wx,
    wz,
    3.9,
    1.75,
    0.58,
    { top: '#1e293b', left: '#111827', right: '#090d16', stroke: '#0b0e14' },
    0,
    0,
    0.2
  );
  drawIsoBox(
    ctx,
    wx + 0.05,
    wz,
    1.55,
    1.78,
    0.54,
    { top: '#f1f5f9', left: '#e2e8f0', right: '#cbd5e1', stroke: '#0b0e14' },
    0,
    0,
    0.22
  );

  // Cabine branca
  drawIsoBox(
    ctx,
    wx - 0.15,
    wz,
    1.95,
    1.5,
    0.48,
    { top: '#f8fafc', left: '#cbd5e1', right: '#94a3b8', stroke: '#0b0e14' },
    0,
    0,
    0.78
  );

  // Para-brisa azulado
  drawIsoBox(
    ctx,
    wx + 0.72,
    wz,
    0.25,
    1.36,
    0.34,
    { top: '#38bdf8', left: '#1d4ed8', right: '#1e3a8a' },
    0,
    0,
    0.8
  );

  // Giroflex vermelho & azul no teto
  drawIsoBox(
    ctx,
    wx - 0.15,
    wz - 0.25,
    0.26,
    0.42,
    0.14,
    {
      top: redPhase ? '#f87171' : '#7f1d1d',
      left: redPhase ? '#ef4444' : '#450a0a',
      right: '#7f1d1d',
      stroke: '#0b0e14',
    },
    0,
    0,
    1.26
  );
  drawIsoBox(
    ctx,
    wx - 0.15,
    wz + 0.25,
    0.26,
    0.42,
    0.14,
    {
      top: !redPhase ? '#60a5fa' : '#1e3a8a',
      left: !redPhase ? '#3b82f6' : '#172554',
      right: '#1e3a8a',
      stroke: '#0b0e14',
    },
    0,
    0,
    1.26
  );

  // Faróis (+X)
  for (const lz of [-0.55, 0.55]) {
    const hl = worldToIso(wx + 1.96, wz + lz, 0.48);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(hl.x - 3, hl.y - 2, 6, 4);
  }
}

function drawPoliceVan(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wz: number,
  redPhase: boolean
): void {
  drawIsoRectGround(ctx, wx, wz, 4.3, 2.05, 'rgba(5, 8, 16, 0.48)', 0, 0, 0.01);

  drawIsoBox(
    ctx,
    wx,
    wz,
    4.1,
    1.85,
    1.15,
    { top: '#e2e8f0', left: '#cbd5e1', right: '#94a3b8', stroke: '#0b0e14' },
    0,
    0,
    0.22
  );
  // Faixa inferior azul escura Polícia Civil
  drawIsoBox(
    ctx,
    wx,
    wz,
    4.12,
    1.87,
    0.42,
    { top: '#1e293b', left: '#172554', right: '#0f172a', stroke: '#0b0e14' },
    0,
    0,
    0.22
  );
  // Para-brisa
  drawIsoBox(
    ctx,
    wx + 1.92,
    wz,
    0.2,
    1.55,
    0.45,
    { top: '#38bdf8', left: '#1d4ed8', right: '#1e3a8a' },
    0,
    0,
    0.8
  );
  // Giroflex alternado
  drawIsoBox(
    ctx,
    wx + 0.9,
    wz - 0.25,
    0.25,
    0.4,
    0.14,
    {
      top: !redPhase ? '#f87171' : '#7f1d1d',
      left: !redPhase ? '#ef4444' : '#450a0a',
      right: '#7f1d1d',
      stroke: '#0b0e14',
    },
    0,
    0,
    1.37
  );
  drawIsoBox(
    ctx,
    wx + 0.9,
    wz + 0.25,
    0.25,
    0.4,
    0.14,
    {
      top: redPhase ? '#60a5fa' : '#1e3a8a',
      left: redPhase ? '#3b82f6' : '#172554',
      right: '#1e3a8a',
      stroke: '#0b0e14',
    },
    0,
    0,
    1.37
  );
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

function drawIsoCaseObject(
  ctx: CanvasRenderingContext2D,
  obj: CaseObject,
  isInteractive: boolean,
  isNear: boolean,
  timeSec: number
): void {
  const { x: wx, z: wz } = obj.position;
  const { width: w, height: h, depth: d } = obj.size;

  if (isNear) {
    const gp = worldToIso(wx, wz, 0.03);
    drawIsoDiamond(ctx, gp.x, gp.y, w * 46, d * 24, 'rgba(250, 204, 21, 0.22)', '#facc15');
  }

  if (obj.kind === 'body_marker') {
    // Silhueta no chão com fita branca + cartão amarelo de evidência
    drawIsoRectGround(ctx, wx, wz, 0.55, 1.05, '#f8fafc', 0, 0, 0.02, '#0b0e14');
    drawIsoRectGround(ctx, wx, wz - 0.65, 0.35, 0.35, '#f8fafc', 0, 0, 0.02, '#0b0e14');
    drawIsoBox(
      ctx,
      wx + w * 0.45,
      wz + 0.35,
      0.2,
      0.16,
      0.18,
      { top: '#facc15', left: '#eab308', right: '#ca8a04', stroke: '#0b0e14' },
      0,
      0,
      0.02
    );
  } else if (obj.kind === 'window') {
    // Moldura da janela quebrada na parede norte + cacos externos no quintal
    drawIsoBox(
      ctx,
      wx,
      wz,
      w,
      d,
      0.12,
      { top: '#334155', left: '#1e293b', right: '#0f172a', stroke: '#0b0e14' },
      0,
      0,
      0.78
    );
    drawIsoBox(
      ctx,
      wx - w / 2 + 0.08,
      wz,
      0.14,
      d,
      1.1,
      { top: '#334155', left: '#1e293b', right: '#0f172a', stroke: '#0b0e14' },
      0,
      0,
      0.9
    );
    drawIsoBox(
      ctx,
      wx + w / 2 - 0.08,
      wz,
      0.14,
      d,
      1.1,
      { top: '#334155', left: '#1e293b', right: '#0f172a', stroke: '#0b0e14' },
      0,
      0,
      0.9
    );
    for (const [ox, oz] of [
      [-0.5, -1.2],
      [0.0, -1.55],
      [0.45, -1.15],
      [0.15, -1.8],
    ] as [number, number][]) {
      const sp = worldToIso(wx + ox, wz + oz, 0.02);
      drawIsoDiamond(ctx, sp.x, sp.y, 7, 3.5, '#bae6fd', '#38bdf8');
    }
  } else {
    drawIsoBox(
      ctx,
      wx,
      wz,
      w,
      d,
      h,
      {
        top: shadeHex(obj.color, 1.15),
        left: obj.color,
        right: shadeHex(obj.color, 0.72),
        stroke: isNear ? '#fef08a' : '#0b0e14',
      },
      0,
      0
    );

    if (obj.kind === 'pc') {
      // Monitor aceso + teclado
      drawIsoBox(
        ctx,
        wx,
        wz - 0.2,
        0.75,
        0.12,
        0.48,
        { top: '#334155', left: '#1e293b', right: '#0f172a', stroke: '#0b0e14' },
        0,
        0,
        h
      );
      const scr = worldToIso(wx, wz - 0.12, h + 0.24);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(scr.x - 9, scr.y - 6, 18, 11);
      drawIsoBox(
        ctx,
        wx,
        wz + 0.22,
        0.55,
        0.22,
        0.05,
        { top: '#94a3b8', left: '#64748b', right: '#475569', stroke: '#0b0e14' },
        0,
        0,
        h
      );
    } else if (obj.kind === 'warrant_desk') {
      drawIsoBox(
        ctx,
        wx - 0.55,
        wz - 0.22,
        0.65,
        0.1,
        0.45,
        { top: '#1e293b', left: '#0f172a', right: '#090d16', stroke: '#0b0e14' },
        0,
        0,
        h
      );
      drawIsoBox(
        ctx,
        wx + 0.35,
        wz + 0.12,
        0.6,
        0.42,
        0.06,
        { top: '#fef3c7', left: '#fde68a', right: '#eab308', stroke: '#0b0e14' },
        0,
        0,
        h
      );
      drawIsoBox(
        ctx,
        wx + 1.0,
        wz - 0.2,
        0.26,
        0.26,
        0.35,
        { top: '#22c55e', left: '#166534', right: '#14532d', stroke: '#0b0e14' },
        0,
        0,
        h
      );
    } else if (obj.kind === 'statuette') {
      drawIsoBox(
        ctx,
        wx,
        wz,
        0.32,
        0.32,
        0.55,
        { top: '#f59e0b', left: '#d97706', right: '#92400e', stroke: '#0b0e14' },
        0,
        0,
        h
      );
      drawIsoRectGround(ctx, wx + 0.1, wz + 0.1, 0.35, 0.35, '#7f1d1d', 0, 0, h + 0.01);
    } else if (obj.kind === 'sink') {
      drawIsoBox(
        ctx,
        wx,
        wz,
        0.58,
        0.5,
        0.12,
        { top: '#f1f5f9', left: '#e2e8f0', right: '#cbd5e1', stroke: '#0b0e14' },
        0,
        0,
        h
      );
      drawIsoRectGround(ctx, wx, wz, 0.28, 0.24, '#7f1d1d', 0, 0, h + 0.13);
    } else if (obj.kind === 'safe') {
      const dial = worldToIso(wx, wz + d / 2 + 0.02, h * 0.55);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(dial.x - 3, dial.y - 3, 6, 6);
    } else if (obj.kind === 'alarm') {
      const led = worldToIso(wx, wz - d / 2 - 0.02, h * 0.72);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(led.x - 4, led.y - 3, 8, 6);
    } else if (obj.kind === 'papers' || obj.kind === 'mailbox' || obj.kind === 'desk' || obj.kind === 'table') {
      drawIsoBox(
        ctx,
        wx - 0.15,
        wz + 0.05,
        0.4,
        0.3,
        0.04,
        { top: '#fef3c7', left: '#fde68a', right: '#eab308', stroke: '#0b0e14' },
        0,
        0,
        h
      );
    } else if (obj.kind === 'trash') {
      drawIsoBox(
        ctx,
        wx,
        wz,
        0.55,
        0.55,
        0.25,
        { top: '#1e293b', left: '#0f172a', right: '#090d16', stroke: '#0b0e14' },
        0,
        0,
        h
      );
    }
  }

  if (isInteractive) {
    const pinY = obj.kind === 'body_marker' ? 1.15 : obj.kind === 'window' ? 2.15 : h + 0.85;
    const p = worldToIso(wx, wz, pinY);
    const bob = Math.sin(timeSec * 4.5 + wx) * 2.5;
    drawIsoDiamond(
      ctx,
      p.x,
      p.y + bob,
      isNear ? 13 : 10,
      isNear ? 13 : 10,
      obj.kind === 'warrant_desk' ? '#38bdf8' : '#facc15',
      '#0b0e14'
    );
  }

  void TILE_W;
  void TILE_H;
  void ELEV_UNIT;
}
