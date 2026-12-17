import { useEffect, useMemo, useRef, useState } from 'react';
import type { CctvCamera, CctvEvent } from '../game/caseTypes';
import { useGameStore } from '../store/useGameStore';

type PlaybackSpeed = 1 | 4 | 16;

const SPEEDS: PlaybackSpeed[] = [1, 4, 16];
/** Velocidade base 1x em minutos de vídeo por segundo real. */
const BASE_MIN_PER_SEC = 0.05;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function formatClock(minFloat: number): string {
  const totalSec = Math.max(0, Math.floor(minFloat * 60));
  const h = Math.floor(totalSec / 3600) % 24;
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatShortClock(minVal: number): string {
  const mTotal = Math.round(minVal);
  const h = Math.floor(mTotal / 60) % 24;
  const m = mTotal % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// ---------------------------------------------------------------------------
// Projeção 3D Pinhole para câmeras de CFTV (estética pixelada 320x180)
// ---------------------------------------------------------------------------

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Pt2 {
  x: number;
  y: number;
  depth: number;
}

interface Cam3D {
  pos: Vec3;
  fwd: Vec3;
  right: Vec3;
  up: Vec3;
  focal: number;
  cx: number;
  cy: number;
}

function norm3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function makeCam(pos: Vec3, target: Vec3, w: number, h: number, fovDeg: number): Cam3D {
  const fwd = norm3({ x: target.x - pos.x, y: target.y - pos.y, z: target.z - pos.z });
  const right = norm3(cross3(fwd, { x: 0, y: 1, z: 0 }));
  const up = norm3(cross3(right, fwd));
  const focal = (h * 0.5) / Math.tan((fovDeg * Math.PI) / 360);
  return { pos, fwd, right, up, focal, cx: w * 0.5, cy: h * 0.5 };
}

function projectPt(cam: Cam3D, p: Vec3): Pt2 | null {
  const dx = p.x - cam.pos.x;
  const dy = p.y - cam.pos.y;
  const dz = p.z - cam.pos.z;
  const depth = dx * cam.fwd.x + dy * cam.fwd.y + dz * cam.fwd.z;
  if (depth < 0.25) return null;
  const rx = dx * cam.right.x + dy * cam.right.y + dz * cam.right.z;
  const ry = dx * cam.up.x + dy * cam.up.y + dz * cam.up.z;
  return {
    x: cam.cx + (rx / depth) * cam.focal,
    y: cam.cy - (ry / depth) * cam.focal,
    depth,
  };
}

function fillPoly3D(
  ctx: CanvasRenderingContext2D,
  cam: Cam3D,
  pts: Vec3[],
  fill: string,
  stroke?: string,
  lineWidth = 1
): void {
  const projected: Pt2[] = [];
  for (const p of pts) {
    const pr = projectPt(cam, p);
    if (!pr) return;
    projected.push(pr);
  }
  ctx.beginPath();
  ctx.moveTo(projected[0].x, projected[0].y);
  for (let i = 1; i < projected.length; i++) {
    ctx.lineTo(projected[i].x, projected[i].y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawLine3D(
  ctx: CanvasRenderingContext2D,
  cam: Cam3D,
  a: Vec3,
  b: Vec3,
  color: string,
  width = 1
): void {
  const pa = projectPt(cam, a);
  const pb = projectPt(cam, b);
  if (!pa || !pb) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(pa.x, pa.y);
  ctx.lineTo(pb.x, pb.y);
  ctx.stroke();
}

/** Desenha uma caixa 3D simples escolhendo faces visíveis pela câmera. */
function drawBox3D(
  ctx: CanvasRenderingContext2D,
  cam: Cam3D,
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  colors: { top: string; front: string; side: string },
  stroke?: string
): void {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const hd = d * 0.5;

  // Face lateral (X) voltada para a câmera
  const sx = cam.pos.x >= cx ? cx + hw : cx - hw;
  fillPoly3D(
    ctx,
    cam,
    [
      { x: sx, y: cy - hh, z: cz - hd },
      { x: sx, y: cy - hh, z: cz + hd },
      { x: sx, y: cy + hh, z: cz + hd },
      { x: sx, y: cy + hh, z: cz - hd },
    ],
    colors.side,
    stroke
  );

  // Face frontal/traseira (Z) voltada para a câmera
  const sz = cam.pos.z >= cz ? cz + hd : cz - hd;
  fillPoly3D(
    ctx,
    cam,
    [
      { x: cx - hw, y: cy - hh, z: sz },
      { x: cx + hw, y: cy - hh, z: sz },
      { x: cx + hw, y: cy + hh, z: sz },
      { x: cx - hw, y: cy + hh, z: sz },
    ],
    colors.front,
    stroke
  );

  // Topo (se câmera estiver acima)
  if (cam.pos.y >= cy + hh) {
    fillPoly3D(
      ctx,
      cam,
      [
        { x: cx - hw, y: cy + hh, z: cz - hd },
        { x: cx + hw, y: cy + hh, z: cz - hd },
        { x: cx + hw, y: cy + hh, z: cz + hd },
        { x: cx - hw, y: cy + hh, z: cz + hd },
      ],
      colors.top,
      stroke
    );
  }
}

type PersonTone = 'dark' | 'mid' | 'light';

const PERSON_PALETTE: Record<PersonTone, { body: string; pants: string; skin: string; hair: string }> = {
  dark: { body: '#2f3b34', pants: '#19211c', skin: '#4f5d55', hair: '#151c18' },
  mid: { body: '#3f4f46', pants: '#202a24', skin: '#596960', hair: '#1a231e' },
  light: { body: '#4f6157', pants: '#26322b', skin: '#627369', hair: '#1f2923' },
};

function drawPersonShape(
  ctx: CanvasRenderingContext2D,
  walkPhase: number,
  pal: { body: string; pants: string; skin: string; hair: string },
  options?: { coat?: boolean; holdingFolder?: boolean; holdingArm?: boolean },
  ghostOnly = false
): void {
  const stride = Math.sin(walkPhase) * 4.2;
  const bob = Math.abs(Math.cos(walkPhase)) * 1.1;
  const armSwing = -stride * 0.75;

  const bodyFill = ghostOnly ? 'rgba(134, 165, 148, 0.35)' : pal.body;
  const pantsFill = ghostOnly ? 'rgba(134, 165, 148, 0.28)' : pal.pants;
  const skinFill = ghostOnly ? 'rgba(134, 165, 148, 0.35)' : pal.skin;

  ctx.save();
  ctx.translate(0, -bob);

  // Braço de trás
  ctx.fillStyle = bodyFill;
  ctx.beginPath();
  ctx.moveTo(-5.5, -35);
  ctx.lineTo(-8.2, -33.5);
  ctx.lineTo(-8.5 - armSwing * 0.55, -21);
  ctx.lineTo(-5.8 - armSwing * 0.55, -20.5);
  ctx.closePath();
  ctx.fill();

  // Pernas sólidas (calça)
  ctx.fillStyle = pantsFill;
  // Perna esquerda
  ctx.beginPath();
  ctx.moveTo(-5.2, -18);
  ctx.lineTo(-0.4, -18);
  ctx.lineTo(-1.0 - stride, 0);
  ctx.lineTo(-4.6 - stride, 0);
  ctx.closePath();
  ctx.fill();
  // Perna direita
  ctx.beginPath();
  ctx.moveTo(0.4, -18);
  ctx.lineTo(5.2, -18);
  ctx.lineTo(4.6 + stride, 0);
  ctx.lineTo(1.0 + stride, 0);
  ctx.closePath();
  ctx.fill();

  // Tronco com ombros largos ou sobretudo comprido
  ctx.fillStyle = bodyFill;
  ctx.beginPath();
  ctx.moveTo(-6.8, -36.5);
  ctx.lineTo(6.8, -36.5);
  if (options?.coat) {
    ctx.lineTo(7.4, -13);
    ctx.lineTo(-7.4, -13);
  } else {
    ctx.lineTo(5.6, -18);
    ctx.lineTo(-5.6, -18);
  }
  ctx.closePath();
  ctx.fill();

  // Braço da frente
  if (options?.holdingArm) {
    // Braço recolhido junto ao corpo
    ctx.beginPath();
    ctx.moveTo(5.2, -35);
    ctx.lineTo(7.8, -33);
    ctx.lineTo(4.5, -24);
    ctx.lineTo(2.0, -25.5);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(5.5, -35);
    ctx.lineTo(8.2, -33.5);
    ctx.lineTo(8.5 + armSwing * 0.55, -21);
    ctx.lineTo(5.8 + armSwing * 0.55, -20.5);
    ctx.closePath();
    ctx.fill();
  }

  if (options?.holdingFolder && !ghostOnly) {
    ctx.fillStyle = '#718478';
    ctx.fillRect(3.2, -26.5, 5.2, 6.8);
  }

  // Pescoço e cabeça oval sem traços faciais nítidos
  ctx.fillStyle = skinFill;
  ctx.fillRect(-1.8, -38.5, 3.6, 2.5);
  ctx.beginPath();
  ctx.ellipse(0, -42.5, 3.6, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!ghostOnly) {
    // Cabelo escuro no topo da cabeça
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.ellipse(0, -44.4, 3.8, 2.6, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // Leve brilho IR nos ombros e topo da cabeça para separar do fundo noturno
    ctx.strokeStyle = 'rgba(134, 165, 148, 0.32)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-6.8, -36.5);
    ctx.lineTo(6.8, -36.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -42.5, 4.0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  ctx.restore();
}

function drawPerson3D(
  ctx: CanvasRenderingContext2D,
  cam: Cam3D,
  x: number,
  y: number,
  z: number,
  walkPhase: number,
  tone: PersonTone,
  options?: { coat?: boolean; holdingFolder?: boolean; holdingArm?: boolean }
): void {
  const foot = projectPt(cam, { x, y, z });
  const head = projectPt(cam, { x, y: y + 1.72, z });
  if (!foot || !head) return;

  const h = Math.max(8, foot.y - head.y);
  const scale = h / 46;
  const pal = PERSON_PALETTE[tone];

  ctx.save();
  ctx.translate(foot.x, foot.y);
  ctx.scale(scale, scale);

  // Sombra no chão
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 8.5, 2.9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Arrasto analógico discreto de câmera noturna (ghosting)
  ctx.globalAlpha = 0.18;
  ctx.save();
  ctx.translate(-1.2, 0);
  drawPersonShape(ctx, walkPhase, pal, options, true);
  ctx.restore();

  // Silhueta principal levemente integrada ao ruído da gravação
  ctx.globalAlpha = 0.86;
  drawPersonShape(ctx, walkPhase, pal, options, false);

  ctx.restore();
}

/** Carro em perspectiva 3D andando ao longo de X (dir: -1 vai para esquerda/-X, +1 para +X). */
function drawCar3D(
  ctx: CanvasRenderingContext2D,
  cam: Cam3D,
  x: number,
  z: number,
  type: 'sedan' | 'hatch',
  dir: -1 | 1,
  headlightsOn: boolean
): void {
  const len = type === 'sedan' ? 4.2 : 3.65;
  const wid = type === 'sedan' ? 1.72 : 1.6;
  const bodyColors =
    type === 'sedan'
      ? { top: '#4b5a52', front: '#2c3832', side: '#3a4840' }
      : { top: '#6d7b74', front: '#434f49', side: '#58665f' };

  // Cone de farol projetado no asfalto
  if (headlightsOn) {
    const fx = x + dir * (len * 0.5);
    const farX = fx + dir * 7.5;
    const f0 = projectPt(cam, { x: fx, y: 0.05, z: z - 0.65 });
    const f1 = projectPt(cam, { x: fx, y: 0.05, z: z + 0.65 });
    const b0 = projectPt(cam, { x: farX, y: 0.05, z: z - 1.9 });
    const b1 = projectPt(cam, { x: farX, y: 0.05, z: z + 1.9 });
    if (f0 && f1 && b0 && b1) {
      const grad = ctx.createLinearGradient(f0.x, f0.y, b0.x, b0.y);
      grad.addColorStop(0, 'rgba(220, 252, 231, 0.35)');
      grad.addColorStop(1, 'rgba(220, 252, 231, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(f0.x, f0.y);
      ctx.lineTo(b0.x, b0.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.lineTo(f1.x, f1.y);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Sombra sob o carro
  fillPoly3D(
    ctx,
    cam,
    [
      { x: x - len * 0.52, y: 0.01, z: z - wid * 0.54 },
      { x: x + len * 0.52, y: 0.01, z: z - wid * 0.54 },
      { x: x + len * 0.52, y: 0.01, z: z + wid * 0.54 },
      { x: x - len * 0.52, y: 0.01, z: z + wid * 0.54 },
    ],
    'rgba(0,0,0,0.55)'
  );

  // Carroceria inferior
  drawBox3D(ctx, cam, x, 0.56, z, len, 0.56, wid, bodyColors, '#18211c');

  // Cabine superior
  const cabLen = type === 'sedan' ? 2.05 : 2.15;
  const cabOff = dir * (type === 'sedan' ? -0.18 : -0.35);
  drawBox3D(
    ctx,
    cam,
    x + cabOff,
    1.12,
    z,
    cabLen,
    0.52,
    wid - 0.18,
    { top: bodyColors.top, front: '#101815', side: '#15201b' },
    '#2a3630'
  );

  // Rodas visíveis do lado voltado à câmera (-z para CAM 01)
  const wz = cam.pos.z < z ? z - wid * 0.5 : z + wid * 0.5;
  for (const wx of [x - len * 0.31, x + len * 0.31]) {
    const wp = projectPt(cam, { x: wx, y: 0.3, z: wz });
    if (wp) {
      const wr = Math.max(2, (0.3 / wp.depth) * cam.focal);
      ctx.fillStyle = '#090d0b';
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, wr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, wr * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Faróis e lanternas (só desenha o par completo quando a face está voltada para a câmera)
  const headX = x + dir * (len * 0.5 + 0.02);
  const tailX = x - dir * (len * 0.5 + 0.02);
  const frontFacing = (cam.pos.x - headX) * dir > 0;
  const rearFacing = (cam.pos.x - tailX) * -dir > 0;
  const nearSideZ = cam.pos.z < z ? -wid * 0.44 : wid * 0.44;

  const headZList = frontFacing ? [-0.54, 0.54] : [nearSideZ];
  for (const lz of headZList) {
    const hp = projectPt(cam, { x: headX, y: 0.62, z: z + lz });
    if (hp && headlightsOn) {
      ctx.fillStyle = '#ecfdf5';
      ctx.fillRect(hp.x - 2, hp.y - 1.5, 4, 3);
    }
  }

  const tailZList = rearFacing ? [-0.54, 0.54] : [nearSideZ];
  for (const lz of tailZList) {
    const tp = projectPt(cam, { x: tailX, y: 0.66, z: z + lz });
    if (tp) {
      ctx.fillStyle = headlightsOn ? '#ef4444' : '#7f1d1d';
      ctx.fillRect(tp.x - 1.5, tp.y - 1.5, 3, 3);
    }
  }
}

function drawPlateZoom(ctx: CanvasRenderingContext2D, w: number, plate: string, note?: string) {
  ctx.save();
  const boxW = 104;
  const boxH = note ? 34 : 24;
  const bx = w - boxW - 8;
  const by = 24;
  ctx.fillStyle = 'rgba(6, 11, 9, 0.88)';
  ctx.fillRect(bx, by, boxW, boxH);
  ctx.strokeStyle = '#6ee7b7';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx, by, boxW, boxH);
  ctx.fillStyle = '#6ee7b7';
  ctx.font = 'bold 6px monospace';
  ctx.fillText('ANPR / PLACA', bx + 5, by + 8);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 10px monospace';
  ctx.fillText(plate, bx + 5, by + 20);
  if (note) {
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 6px monospace';
    ctx.fillText(note, bx + 5, by + 30);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Cena 3D em perspectiva: CAM 01 (Frente da Casa 14 e Rua das Acácias)
// ---------------------------------------------------------------------------

function makeStreetCam(w: number, h: number): Cam3D {
  // Câmera bullet instalada sob o beiral frontal direito da Casa 14 (x=-5.8, z=-7.8)
  // olhando em diagonal pelo quintal, portão, muro com concertina, calçada, rua e faixa
  return makeCam({ x: -5.8, y: 3.15, z: -7.8 }, { x: -10.2, y: 0.45, z: 1.8 }, w, h, 62);
}

function drawStreetBackdrop3D(ctx: CanvasRenderingContext2D, cam: Cam3D, w: number, h: number) {
  // Céu noturno
  ctx.fillStyle = '#070c09';
  ctx.fillRect(0, 0, w, h);

  // Fachadas da calçada oposta (2ª DP e comércio em z = +8..+11)
  drawBox3D(ctx, cam, -3.0, 2.1, 10.5, 11.0, 4.2, 5.0, { top: '#111915', front: '#16211b', side: '#121a15' });
  drawBox3D(ctx, cam, -13.0, 1.9, 10.5, 6.5, 3.8, 5.0, { top: '#111915', front: '#1b2620', side: '#131c17' });
  drawBox3D(ctx, cam, -21.0, 1.9, 10.5, 8.0, 3.8, 5.0, { top: '#111915', front: '#141d18', side: '#101713' });

  // Calçada oposta (z = 4.62..8)
  fillPoly3D(
    ctx,
    cam,
    [
      { x: -28, y: 0.15, z: 4.62 },
      { x: 4, y: 0.15, z: 4.62 },
      { x: 4, y: 0.15, z: 8.2 },
      { x: -28, y: 0.15, z: 8.2 },
    ],
    '#1b231e'
  );

  // Asfalto da Rua das Acácias (z = -4.62..4.62)
  fillPoly3D(
    ctx,
    cam,
    [
      { x: -28, y: 0, z: -4.62 },
      { x: 4, y: 0, z: -4.62 },
      { x: 4, y: 0, z: 4.62 },
      { x: -28, y: 0, z: 4.62 },
    ],
    '#121714'
  );

  // Faixas amarelas tracejadas (monocromático IR esverdeado no DVR)
  for (let x = -25; x <= 2; x += 5.0) {
    fillPoly3D(
      ctx,
      cam,
      [
        { x: x - 1.1, y: 0.01, z: -0.1 },
        { x: x + 1.1, y: 0.01, z: -0.1 },
        { x: x + 1.1, y: 0.01, z: 0.1 },
        { x: x - 1.1, y: 0.01, z: 0.1 },
      ],
      '#394940'
    );
  }

  // Faixa de pedestres à esquerda da imagem (leste, x = -1.5, como na ref da rua)
  for (let z = -3.8; z <= 3.8; z += 1.0) {
    fillPoly3D(
      ctx,
      cam,
      [
        { x: -2.9, y: 0.01, z: z - 0.22 },
        { x: -0.2, y: 0.01, z: z - 0.22 },
        { x: -0.2, y: 0.01, z: z + 0.22 },
        { x: -2.9, y: 0.01, z: z + 0.22 },
      ],
      '#3d4e44'
    );
  }

  // Calçada da Casa 14 (z = -6..-4.62, y = 0.15)
  fillPoly3D(
    ctx,
    cam,
    [
      { x: -26, y: 0.15, z: -6.0 },
      { x: 4, y: 0.15, z: -6.0 },
      { x: 4, y: 0.15, z: -4.62 },
      { x: -26, y: 0.15, z: -4.62 },
    ],
    '#232d27'
  );
  // Meio-fio
  fillPoly3D(
    ctx,
    cam,
    [
      { x: -26, y: 0, z: -4.62 },
      { x: 4, y: 0, z: -4.62 },
      { x: 4, y: 0.15, z: -4.62 },
      { x: -26, y: 0.15, z: -4.62 },
    ],
    '#34433a'
  );

  // Quintal da Casa 14 (z = -8..-6)
  fillPoly3D(
    ctx,
    cam,
    [
      { x: -16, y: 0.15, z: -8.0 },
      { x: -3, y: 0.15, z: -8.0 },
      { x: -3, y: 0.15, z: -6.0 },
      { x: -16, y: 0.15, z: -6.0 },
    ],
    '#162119'
  );

  // Poste da calçada em (-2, -4.9) com cone de luz no chão
  const lampGround = projectPt(cam, { x: -2.0, y: 0.05, z: -3.7 });
  if (lampGround) {
    const grad = ctx.createRadialGradient(lampGround.x, lampGround.y, 4, lampGround.x, lampGround.y, 85);
    grad.addColorStop(0, 'rgba(187, 247, 208, 0.24)');
    grad.addColorStop(1, 'rgba(187, 247, 208, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
  drawLine3D(ctx, cam, { x: -2.0, y: 0.15, z: -4.9 }, { x: -2.0, y: 5.6, z: -4.9 }, '#475569', 2);
  drawLine3D(ctx, cam, { x: -2.0, y: 4.5, z: -4.9 }, { x: -2.0, y: 4.4, z: -3.7 }, '#334155', 1.5);
  // Fiação aérea cruzando a rua
  drawLine3D(ctx, cam, { x: -2.0, y: 5.5, z: -4.9 }, { x: -24.0, y: 5.5, z: -4.9 }, '#1e2923', 1);
}

/** Muro frontal da Casa 14 com portão aberto/fechado e concertina em perspectiva. */
function drawFrontWall3D(ctx: CanvasRenderingContext2D, cam: Cam3D) {
  // Segmento leste do muro (x = -7.2 .. -3.0, z = -6.0)
  drawBox3D(ctx, cam, -5.1, 0.95, -6.0, 4.2, 1.6, 0.28, { top: '#313d36', front: '#242e28', side: '#1c241f' }, '#121814');
  // Segmento oeste do muro (x = -15.0 .. -10.8, z = -6.0)
  drawBox3D(ctx, cam, -12.9, 0.95, -6.0, 4.2, 1.6, 0.28, { top: '#313d36', front: '#242e28', side: '#1c241f' }, '#121814');

  // Pilares do portão
  drawBox3D(ctx, cam, -7.05, 1.1, -6.0, 0.34, 1.9, 0.34, { top: '#3a4840', front: '#29352e', side: '#1e2722' });
  drawBox3D(ctx, cam, -10.95, 1.1, -6.0, 0.34, 1.9, 0.34, { top: '#3a4840', front: '#29352e', side: '#1e2722' });

  // Concertina sobre os dois muros (mais suave perto da câmera para não distorcer)
  for (const [a, b] of [
    [-14.8, -11.0],
    [-7.0, -5.2],
  ]) {
    let prev: Pt2 | null = null;
    ctx.strokeStyle = 'rgba(187, 247, 208, 0.42)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let x = a; x <= b; x += 0.16) {
      const ang = x * 7;
      const pt = projectPt(cam, { x, y: 1.88 + Math.sin(ang) * 0.09, z: -6.0 + Math.cos(ang) * 0.09 });
      if (!pt) continue;
      if (!prev) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
      prev = pt;
    }
    ctx.stroke();
  }

  // Portão de grade entreaberto (folhas abertas para dentro do quintal)
  for (const [hx, side] of [
    [-10.8, 1],
    [-7.2, -1],
  ] as [number, number][]) {
    for (let i = 0; i <= 4; i++) {
      const dz = -0.1 - i * 0.32;
      const gx = hx + side * i * 0.05;
      drawLine3D(ctx, cam, { x: gx, y: 0.2, z: -6.0 + dz }, { x: gx, y: 1.45, z: -6.0 + dz }, '#334139', 1.2);
    }
    drawLine3D(ctx, cam, { x: hx, y: 1.45, z: -6.05 }, { x: hx + side * 0.2, y: 1.45, z: -7.4 }, '#334139', 1.5);
  }
}

// ---------------------------------------------------------------------------
// Cena 3D em perspectiva: CAM 02 (Fundos / Quintal da Casa 14)
// ---------------------------------------------------------------------------

function makeBackCam(w: number, h: number): Cam3D {
  return makeCam({ x: -4.6, y: 3.15, z: -5.4 }, { x: 1.2, y: 0.95, z: 1.1 }, w, h, 60);
}

function drawBackBackdrop3D(
  ctx: CanvasRenderingContext2D,
  cam: Cam3D,
  w: number,
  h: number,
  brokenWindow: boolean,
  gateOpenT: number
) {
  ctx.fillStyle = '#070b09';
  ctx.fillRect(0, 0, w, h);

  // Chão do quintal dos fundos (grama/calçada)
  fillPoly3D(
    ctx,
    cam,
    [
      { x: -6.5, y: 0, z: -6.0 },
      { x: 6.5, y: 0, z: -6.0 },
      { x: 6.5, y: 0, z: 3.0 },
      { x: -6.5, y: 0, z: 3.0 },
    ],
    '#121c15'
  );
  // Calçadinha cimentada junto à parede da casa
  fillPoly3D(
    ctx,
    cam,
    [
      { x: -0.2, y: 0.02, z: 0.4 },
      { x: 5.5, y: 0.02, z: 0.4 },
      { x: 5.5, y: 0.02, z: 1.8 },
      { x: -0.2, y: 0.02, z: 1.8 },
    ],
    '#1d2621'
  );

  // Parede dos fundos da casa (escritório à direita)
  drawBox3D(ctx, cam, 3.0, 1.5, 2.3, 5.6, 3.0, 1.0, { top: '#18211b', front: '#202b24', side: '#19221d' });

  // Janela do escritório na parede em z = 1.8 (x = 1.4 .. 3.4, y = 1.0 .. 2.05)
  fillPoly3D(
    ctx,
    cam,
    [
      { x: 1.4, y: 1.0, z: 1.79 },
      { x: 3.4, y: 1.0, z: 1.79 },
      { x: 3.4, y: 2.05, z: 1.79 },
      { x: 1.4, y: 2.05, z: 1.79 },
    ],
    brokenWindow ? '#090e0b' : '#263930',
    '#64748b',
    1.5
  );
  if (brokenWindow) {
    drawLine3D(ctx, cam, { x: 1.4, y: 1.0, z: 1.78 }, { x: 1.85, y: 1.42, z: 1.78 }, '#cbd5e1', 1);
    drawLine3D(ctx, cam, { x: 3.4, y: 2.05, z: 1.78 }, { x: 2.95, y: 1.65, z: 1.78 }, '#cbd5e1', 1);
  } else {
    drawLine3D(ctx, cam, { x: 2.4, y: 1.0, z: 1.78 }, { x: 2.4, y: 2.05, z: 1.78 }, '#475569', 1.2);
  }

  // Muro dos fundos à esquerda (x = -5.5 .. -0.2, z = 1.2) com vão do portão em [-3.2 .. -1.4]
  drawBox3D(ctx, cam, -4.4, 1.05, 1.2, 2.2, 2.1, 0.28, { top: '#242f28', front: '#18201b', side: '#141b17' });
  drawBox3D(ctx, cam, -0.7, 1.05, 1.2, 1.4, 2.1, 0.28, { top: '#242f28', front: '#18201b', side: '#141b17' });

  // Portão dos fundos (gira abrindo para dentro do quintal conforme gateOpenT)
  const angle = gateOpenT * 1.35;
  const leafLen = 1.75;
  const endX = -3.2 + Math.cos(angle) * leafLen;
  const endZ = 1.2 - Math.sin(angle) * leafLen;
  fillPoly3D(
    ctx,
    cam,
    [
      { x: -3.2, y: 0.05, z: 1.2 },
      { x: endX, y: 0.05, z: endZ },
      { x: endX, y: 1.95, z: endZ },
      { x: -3.2, y: 1.95, z: 1.2 },
    ],
    '#25332b',
    '#475569',
    1.2
  );

  // Luz de sensor perto da janela
  const sensorLight = projectPt(cam, { x: 2.4, y: 0.2, z: 1.2 });
  if (sensorLight) {
    const grad = ctx.createRadialGradient(sensorLight.x, sensorLight.y, 4, sensorLight.x, sensorLight.y, 90);
    grad.addColorStop(0, 'rgba(167, 243, 208, 0.16)');
    grad.addColorStop(1, 'rgba(167, 243, 208, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawDvrFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  camera: CctvCamera,
  currentMin: number,
  dateLabel: string,
  activeEvent: CctvEvent | null,
  isPlaying: boolean,
  speed: PlaybackSpeed
) {
  const brokenWindow = camera.id === 'cam_back' && currentMin >= 22 * 60 + 14.3;

  if (camera.id === 'cam_street') {
    const cam = makeStreetCam(w, h);
    drawStreetBackdrop3D(ctx, cam, w, h);

    const t = activeEvent ? clamp((currentMin - activeEvent.startMin) / activeEvent.durationMin, 0, 1) : 0;

    // Entidades na rua (atrás do muro z > -6) antes do muro para oclusão natural
    if (activeEvent) {
      switch (activeEvent.scene) {
        case 'lucas_arrive': {
          if (t < 0.7) {
            const k = t / 0.7;
            drawPerson3D(ctx, cam, -2.5 - k * 6.5, 0.15, -5.3, t * 14, 'mid');
          } else {
            const k = (t - 0.7) / 0.3;
            drawPerson3D(ctx, cam, -9.0, 0.15, -5.3 - k * 1.4, t * 14, 'mid');
          }
          break;
        }
        case 'sedan_arrive': {
          const cx = t < 0.45 ? 1.5 - (t / 0.45) * 11.5 : -10.0;
          drawCar3D(ctx, cam, cx, -2.7, 'sedan', -1, t < 0.55);
          if (t >= 0.5) {
            const walkT = (t - 0.5) / 0.5;
            const pz = -3.6 - walkT * 2.3;
            if (pz > -6.0) drawPerson3D(ctx, cam, -9.2, 0.15, pz, walkT * 8, 'mid');
          }
          if (activeEvent.plate) drawPlateZoom(ctx, w, activeEvent.plate);
          break;
        }
        case 'sedan_leave': {
          if (t < 0.4) {
            const walkT = t / 0.4;
            drawCar3D(ctx, cam, -10.0, -2.7, 'sedan', -1, false);
            const pz = -5.9 + walkT * 2.3;
            if (pz > -6.0) drawPerson3D(ctx, cam, -9.2, 0.15, pz, walkT * 8, 'mid');
          } else {
            const driveT = (t - 0.4) / 0.6;
            drawCar3D(ctx, cam, -10.0 - driveT * 15.0, -2.7, 'sedan', -1, true);
          }
          if (activeEvent.plate) drawPlateZoom(ctx, w, activeEvent.plate);
          break;
        }
        case 'hatch_arrive': {
          const cx = t < 0.4 ? -23.0 + (t / 0.4) * 8.5 : -14.5;
          drawCar3D(ctx, cam, cx, 2.5, 'hatch', 1, false);
          if (t >= 0.45) {
            const walkT = (t - 0.45) / 0.55;
            drawPerson3D(ctx, cam, -14.8 - walkT * 2.2, 0.05, 1.5 - walkT * 6.8, walkT * 10, 'dark', {
              coat: true,
            });
          }
          if (activeEvent.plate) drawPlateZoom(ctx, w, activeEvent.plate, 'FARÓIS APAGADOS');
          break;
        }
      }
    }

    // Muro com concertina e portão ficam na frente da rua
    drawFrontWall3D(ctx, cam);

    // Eventos que acontecem já no quintal/calçada após o portão
    if (activeEvent) {
      switch (activeEvent.scene) {
        case 'lucas_arrive': {
          if (t >= 0.7) {
            const k = (t - 0.7) / 0.3;
            drawPerson3D(ctx, cam, -9.0, 0.15, -6.0 - k * 1.4, t * 14, 'mid');
          }
          break;
        }
        case 'lucas_leave': {
          if (t < 0.28) {
            const k = t / 0.28;
            drawPerson3D(ctx, cam, -9.0, 0.15, -7.2 + k * 1.9, t * 16, 'mid');
          } else {
            const k = (t - 0.28) / 0.72;
            drawPerson3D(ctx, cam, -9.0 + k * 7.2, 0.15, -5.3, t * 16, 'mid');
          }
          break;
        }
        case 'sedan_arrive': {
          if (t >= 0.85) {
            const k = (t - 0.85) / 0.15;
            drawPerson3D(ctx, cam, -9.2, 0.15, -6.0 - k * 1.2, t * 8, 'mid');
          }
          break;
        }
        case 'clara_flee': {
          if (t < 0.25) {
            const k = t / 0.25;
            drawPerson3D(ctx, cam, -9.0, 0.15, -7.2 + k * 1.9, t * 20, 'light', {
              holdingFolder: true,
              holdingArm: true,
            });
          } else {
            const k = (t - 0.25) / 0.75;
            drawPerson3D(ctx, cam, -9.0 - k * 9.5, 0.15, -5.3, t * 20, 'light', {
              holdingFolder: true,
              holdingArm: true,
            });
          }
          break;
        }
      }
    }
  } else {
    const cam = makeBackCam(w, h);
    const t = activeEvent ? clamp((currentMin - activeEvent.startMin) / activeEvent.durationMin, 0, 1) : 0;
    const gateOpenT = activeEvent?.scene === 'back_gate' ? clamp((t - 0.15) / 0.4, 0, 1) : 0;
    drawBackBackdrop3D(ctx, cam, w, h, brokenWindow, gateOpenT);

    if (activeEvent) {
      if (activeEvent.scene === 'back_gate') {
        const px = -2.3 + t * 2.6;
        const pz = 1.4 - t * 1.8;
        drawPerson3D(ctx, cam, px, 0, pz, t * 10, 'dark', { coat: true });
      } else if (activeEvent.scene === 'back_window') {
        const px = 0.2 + clamp(t / 0.5, 0, 1) * 2.2;
        const pz = -0.3 + clamp(t / 0.5, 0, 1) * 1.9;
        const py = t < 0.65 ? 0 : ((t - 0.65) / 0.35) * 1.05;
        drawPerson3D(ctx, cam, px, py, pz, t * 8, 'dark', { coat: true });
        if (t >= 0.45 && t <= 0.75) {
          for (let i = 0; i < 8; i++) {
            const sp = projectPt(cam, {
              x: 1.8 + ((i * 0.23) % 1.2),
              y: Math.max(0.05, 1.45 - (t - 0.45) * 3.8 + (i % 3) * 0.18),
              z: 1.65 - (t - 0.45) * 1.1,
            });
            if (sp) {
              ctx.fillStyle = 'rgba(226, 232, 240, 0.75)';
              ctx.fillRect(sp.x, sp.y, 2, 2);
            }
          }
        }
      }
    }
  }

  // Vinheta sutil de lente grande-angular de CFTV
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.35, w * 0.5, h * 0.5, w * 0.72);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Linha de ruído analógico
  ctx.fillStyle = 'rgba(134, 239, 172, 0.04)';
  const bandY = (currentMin * 140) % h;
  ctx.fillRect(0, bandY, w, 10);

  // Barra superior de telemetria DVR (escala 320x180)
  ctx.fillStyle = 'rgba(4, 8, 6, 0.76)';
  ctx.fillRect(0, 0, w, 18);
  ctx.fillStyle = '#86efac';
  ctx.font = 'bold 7.5px monospace';
  ctx.fillText(`${camera.label} — ${camera.locationLabel}`, 7, 12);
  ctx.fillStyle = '#fde047';
  ctx.fillText(`${dateLabel} ${formatClock(currentMin)}`, w - 114, 12);

  // Barra inferior
  ctx.fillStyle = 'rgba(4, 8, 6, 0.76)';
  ctx.fillRect(0, h - 14, w, 14);
  ctx.fillStyle = isPlaying ? '#4ade80' : '#94a3b8';
  ctx.font = 'bold 6.5px monospace';
  ctx.fillText(isPlaying ? `▶ PLAY (${speed}x)` : '❚❚ PAUSA', 7, h - 5);
  ctx.fillStyle = '#6ee7b7';
  ctx.fillText('DVR STAND-ALONE • AV1', w - 102, h - 5);
}

export function CctvModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const closeModal = useGameStore((s) => s.closeModal);
  const timeline = useGameStore((s) => s.timeline);
  const addTimelineEvents = useGameStore((s) => s.addTimelineEvents);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraId, setCameraId] = useState<string>('');
  const [currentMin, setCurrentMin] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(4);

  const config = activeModal?.type === 'cctv' ? activeModal.config : null;

  useEffect(() => {
    if (!config) return;
    const firstCamId = config.cameras[0]?.id ?? '';
    const firstEvent = config.events
      .filter((ev) => ev.cameraId === firstCamId)
      .sort((a, b) => a.startMin - b.startMin)[0];
    setCameraId(firstCamId);
    setCurrentMin(firstEvent ? firstEvent.startMin + 0.02 : config.startMin);
    setIsPlaying(false);
    setSpeed(4);
  }, [config]);

  const cameraEvents = useMemo(() => {
    if (!config) return [];
    return config.events
      .filter((ev) => ev.cameraId === cameraId)
      .sort((a, b) => a.startMin - b.startMin);
  }, [config, cameraId]);

  const activeCamera = useMemo(() => {
    if (!config) return null;
    return config.cameras.find((c) => c.id === cameraId) ?? config.cameras[0] ?? null;
  }, [config, cameraId]);

  const activeEvent = useMemo(() => {
    return (
      cameraEvents.find(
        (ev) => currentMin >= ev.startMin && currentMin <= ev.startMin + ev.durationMin
      ) ?? null
    );
  }, [cameraEvents, currentMin]);

  const loggedTimelineIds = useMemo(
    () => new Set(timeline.map((item) => item.id)),
    [timeline]
  );

  // Avança o relógio do DVR durante a reprodução
  useEffect(() => {
    if (!config || !isPlaying) return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setCurrentMin((prev) => {
        const next = prev + dt * BASE_MIN_PER_SEC * speed;
        if (next >= config.endMin) {
          setIsPlaying(false);
          return config.endMin;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [config, isPlaying, speed]);

  // Desenha o quadro atual no canvas 3D em perspectiva pixelada (320x180)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !config || !activeCamera) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawDvrFrame(
      ctx,
      canvas.width,
      canvas.height,
      activeCamera,
      currentMin,
      config.dateLabel,
      activeEvent,
      isPlaying,
      speed
    );
  }, [config, activeCamera, currentMin, activeEvent, isPlaying, speed]);

  if (activeModal?.type !== 'cctv' || !config || !activeCamera) return null;

  const span = Math.max(1, config.endMin - config.startMin);
  const isEventLogged = activeEvent ? loggedTimelineIds.has(activeEvent.timelineEvent.id) : false;

  const selectCamera = (nextId: string) => {
    setCameraId(nextId);
    const firstEv = config.events
      .filter((ev) => ev.cameraId === nextId)
      .sort((a, b) => a.startMin - b.startMin)[0];
    setCurrentMin(firstEv ? firstEv.startMin + 0.02 : config.startMin);
    setIsPlaying(false);
  };

  const playClip = (ev: CctvEvent) => {
    setCurrentMin(ev.startMin + 0.02);
    setIsPlaying(true);
  };

  return (
    <div
      className="pp-screen-on"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 35,
        background: 'rgba(6, 10, 8, 0.58)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        pointerEvents: 'auto',
        animationDelay: '0.65s',
      }}
      onClick={closeModal}
    >
      <div
        style={{
          width: 'min(92vw, 680px)',
          backgroundColor: '#111815',
          border: '3px solid #3c4a42',
          boxShadow: '0 22px 50px rgba(0,0,0,0.85)',
          padding: 12,
          color: '#d1fae5',
          fontFamily: 'monospace',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Abas das câmeras com contagem de detecções */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {config.cameras.map((cam) => {
              const active = cam.id === activeCamera.id;
              const count = config.events.filter((ev) => ev.cameraId === cam.id).length;
              return (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => selectCamera(cam.id)}
                  className="pp-bevel-btn"
                  style={{
                    padding: '6px 10px',
                    fontSize: 11.5,
                    fontWeight: 700,
                    backgroundColor: active ? '#1f4a32' : '#262e29',
                    color: active ? '#bbf7d0' : '#cbd5e1',
                  }}
                >
                  {cam.label} • {cam.locationLabel} ({count})
                </button>
              );
            })}
          </div>
          <span style={{ fontSize: 11, color: '#6ee7b7', fontWeight: 700 }}>
            {formatShortClock(config.startMin)} — {formatShortClock(config.endMin)}
          </span>
        </div>

        {/* Corpo em duas colunas: vídeo menor à esquerda + lista de clipes à direita */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'stretch' }}>
          <div style={{ flex: '1 1 380px', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {/* Tela da TV (AV1 - DVR Stand-Alone) */}
            <div style={{ position: 'relative', border: '2px solid #2b3831', backgroundColor: '#050806' }}>
              <canvas
                ref={canvasRef}
                width={320}
                height={180}
                style={{ width: '100%', height: 'auto', display: 'block', imageRendering: 'pixelated' }}
              />
              <div
                className="pp-scanlines"
                style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
              />
            </div>

            {/* Barra de progresso limpa com marcadores */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <div style={{ position: 'relative', height: 10 }}>
                {cameraEvents.map((ev) => {
                  const pct = ((ev.startMin - config.startMin) / span) * 100;
                  const logged = loggedTimelineIds.has(ev.timelineEvent.id);
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      title={`Ir para ${formatShortClock(ev.startMin)}`}
                      onClick={() => playClip(ev)}
                      style={{
                        position: 'absolute',
                        left: `${pct}%`,
                        transform: 'translateX(-50%)',
                        width: 7,
                        height: 9,
                        padding: 0,
                        border: '1px solid #0f172a',
                        backgroundColor: logged ? '#4ade80' : '#f59e0b',
                        cursor: 'pointer',
                      }}
                    />
                  );
                })}
              </div>
              <input
                type="range"
                aria-label="Linha do tempo do vídeo"
                min={config.startMin}
                max={config.endMin}
                step={0.05}
                value={currentMin}
                onChange={(e) => setCurrentMin(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#4ade80', cursor: 'pointer' }}
              />
            </div>

            {/* Controles enxutos */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="pp-bevel-btn"
                style={{
                  padding: '6px 14px',
                  fontSize: 11.5,
                  fontWeight: 700,
                  backgroundColor: isPlaying ? '#5c3b1e' : '#1e462a',
                }}
              >
                {isPlaying ? '❚❚ Pausar' : '▶ Reproduzir'}
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ fontSize: 10.5, color: '#94a3b8' }}>VEL:</span>
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpeed(s)}
                    className="pp-bevel-btn"
                    style={{
                      padding: '5px 8px',
                      fontSize: 11,
                      fontWeight: 700,
                      backgroundColor: speed === s ? '#2c4c34' : '#313732',
                    }}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Lista clicável de movimentos detectados */}
          <div
            style={{
              flex: '0 1 210px',
              minWidth: 185,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              backgroundColor: '#0b120e',
              border: '1px solid #2b3831',
              padding: 8,
            }}
          >
            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#6ee7b7', letterSpacing: '0.04em' }}>
              MOVIMENTOS DETECTADOS
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {cameraEvents.map((ev, idx) => {
                const isCurrent = activeEvent?.id === ev.id;
                const logged = loggedTimelineIds.has(ev.timelineEvent.id);
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => playClip(ev)}
                    className="pp-bevel-btn"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '7px 9px',
                      fontSize: 11.5,
                      fontWeight: 700,
                      textAlign: 'left',
                      backgroundColor: isCurrent ? '#1f4a32' : '#1b241e',
                      borderColor: isCurrent ? '#4ade80' : '#151813',
                      color: isCurrent ? '#ecfdf5' : '#cbd5e1',
                    }}
                  >
                    <span>
                      MOV {String(idx + 1).padStart(2, '0')} • {formatShortClock(ev.startMin)}
                    </span>
                    <span style={{ color: logged ? '#4ade80' : '#f59e0b', fontSize: 11 }}>
                      {logged ? '✓' : '●'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Rodapé de ação */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            padding: '8px 10px',
            backgroundColor: '#0a120e',
            border: '1px solid #2b3831',
            minHeight: 40,
          }}
        >
          <span style={{ fontSize: 11.5, color: activeEvent ? '#e2e8f0' : '#64748b' }}>
            {activeEvent
              ? `[${formatShortClock(activeEvent.startMin)}] ${activeEvent.caption}`
              : 'Selecione um movimento ao lado ou arraste a barra para assistir.'}
          </span>
          {activeEvent && (
            <button
              type="button"
              disabled={isEventLogged}
              onClick={() => addTimelineEvents([activeEvent.timelineEvent])}
              className="pp-bevel-btn"
              style={{
                padding: '6px 12px',
                fontSize: 11.5,
                fontWeight: 700,
                flexShrink: 0,
                backgroundColor: isEventLogged ? '#1e3a29' : '#2563eb',
                color: '#f8fafc',
                opacity: isEventLogged ? 0.85 : 1,
              }}
            >
              {isEventLogged ? '✓ Já registrado' : '+ Anotar na Linha do Tempo'}
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={closeModal}
        className="pp-bevel-btn"
        style={{ marginTop: 12, padding: '9px 18px', fontSize: 12.5, fontWeight: 700 }}
      >
        AFASTAR [E / ESC]
      </button>
    </div>
  );
}
