import * as THREE from 'three';

/** Padrões de textura em pixel gerados em código (sem arquivos de imagem). */
export type PixelPattern =
  | 'planks'
  | 'tiles'
  | 'plaster'
  | 'rug'
  | 'grass'
  | 'concrete'
  | 'roof'
  | 'asphalt'
  | 'paving'
  | 'rollup';

const TEX_SIZE = 32;

/** Gerador pseudoaleatório determinístico: a mesma textura sai igual a cada execução. */
export function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shade(rgb: [number, number, number], factor: number): string {
  const [r, g, b] = rgb.map((c) => Math.max(0, Math.min(255, Math.round(c * factor))));
  return `rgb(${r},${g},${b})`;
}

/**
 * Cria uma textura 32x32 com filtro nearest (pixel nítido), repetida no mundo.
 * `repeatX/repeatY` em quantas vezes a textura se repete na superfície.
 */
export function makePixelTexture(
  baseHex: string,
  pattern: PixelPattern,
  repeatX = 1,
  repeatY = 1,
  seed = 7
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = TEX_SIZE;
  canvas.height = TEX_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable for pixel texture');

  const base = hexToRgb(baseHex);
  const rand = seededRandom(seed);

  // Ruído base por pixel
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      ctx.fillStyle = shade(base, 0.9 + rand() * 0.2);
      ctx.fillRect(x, y, 1, 1);
    }
  }

  if (pattern === 'planks') {
    // Tábuas horizontais com juntas escuras e veios
    for (let y = 0; y < TEX_SIZE; y += 8) {
      ctx.fillStyle = shade(base, 0.62);
      ctx.fillRect(0, y, TEX_SIZE, 1);
      const offset = (y / 8) % 2 === 0 ? 10 : 24;
      ctx.fillRect(offset, y, 1, 8);
      ctx.fillStyle = shade(base, 1.12);
      ctx.fillRect(0, y + 1, TEX_SIZE, 1);
    }
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = shade(base, 0.8);
      ctx.fillRect(Math.floor(rand() * TEX_SIZE), Math.floor(rand() * TEX_SIZE), 3, 1);
    }
  } else if (pattern === 'tiles') {
    // Azulejo/ladrilho: grade 8x8 com rejunte claro
    for (let i = 0; i < TEX_SIZE; i += 8) {
      ctx.fillStyle = shade(base, 1.35);
      ctx.fillRect(i, 0, 1, TEX_SIZE);
      ctx.fillRect(0, i, TEX_SIZE, 1);
    }
  } else if (pattern === 'rug') {
    // Tapete persa simplificado: bordas e losangos
    ctx.fillStyle = shade(base, 0.6);
    ctx.fillRect(0, 0, TEX_SIZE, 2);
    ctx.fillRect(0, TEX_SIZE - 2, TEX_SIZE, 2);
    ctx.fillStyle = shade(base, 1.5);
    for (let i = 4; i < TEX_SIZE; i += 8) {
      ctx.fillRect(i, 8, 2, 2);
      ctx.fillRect(i + 2, 10, 2, 2);
      ctx.fillRect(i, 22, 2, 2);
      ctx.fillRect(i + 2, 20, 2, 2);
    }
  } else if (pattern === 'roof') {
    // Telha colonial: fileiras com sombra embaixo e brilho em cima de cada telha
    for (let y = 0; y < TEX_SIZE; y += 6) {
      ctx.fillStyle = shade(base, 0.55);
      ctx.fillRect(0, y + 5, TEX_SIZE, 1);
      ctx.fillStyle = shade(base, 1.2);
      ctx.fillRect(0, y, TEX_SIZE, 1);
      const offset = (y / 6) % 2 === 0 ? 0 : 4;
      ctx.fillStyle = shade(base, 0.75);
      for (let x = offset; x < TEX_SIZE; x += 8) ctx.fillRect(x, y, 1, 5);
    }
  } else if (pattern === 'asphalt') {
    // Asfalto: grão escuro e claro esparso
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = shade(base, rand() < 0.5 ? 0.7 : 1.35);
      ctx.fillRect(Math.floor(rand() * TEX_SIZE), Math.floor(rand() * TEX_SIZE), 1, 1);
    }
  } else if (pattern === 'paving') {
    // Lajotas de calçada 16x16 com junta escura
    for (let i = 0; i < TEX_SIZE; i += 16) {
      ctx.fillStyle = shade(base, 0.65);
      ctx.fillRect(i, 0, 1, TEX_SIZE);
      ctx.fillRect(0, i, TEX_SIZE, 1);
    }
  } else if (pattern === 'rollup') {
    // Porta de enrolar: frisos horizontais metálicos
    for (let y = 0; y < TEX_SIZE; y += 3) {
      ctx.fillStyle = shade(base, 0.6);
      ctx.fillRect(0, y, TEX_SIZE, 1);
      ctx.fillStyle = shade(base, 1.25);
      ctx.fillRect(0, y + 1, TEX_SIZE, 1);
    }
  } else if (pattern === 'grass') {
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = shade(base, rand() < 0.5 ? 0.7 : 1.3);
      ctx.fillRect(Math.floor(rand() * TEX_SIZE), Math.floor(rand() * TEX_SIZE), 1, 2);
    }
  } else if (pattern === 'plaster' || pattern === 'concrete') {
    // Reboco: manchas suaves e pequenas trincas
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = shade(base, 0.85);
      ctx.fillRect(Math.floor(rand() * TEX_SIZE), Math.floor(rand() * TEX_SIZE), 4, 3);
    }
    if (pattern === 'concrete') {
      ctx.fillStyle = shade(base, 0.7);
      ctx.fillRect(0, 15, TEX_SIZE, 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Letreiro em pixel: fundo, borda e texto, com filtro nearest. */
export function makeSignTexture(
  text: string,
  bg: string,
  fg: string,
  border: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 24;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable for sign texture');

  ctx.fillStyle = border;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = bg;
  ctx.fillRect(2, 2, canvas.width - 4, canvas.height - 4);
  ctx.fillStyle = fg;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Faixa zebrada preta e amarela (fita de isolamento). */
export function makeTapeTexture(repeatX: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 4;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable for tape texture');
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 4; y++) {
      ctx.fillStyle = (x + y) % 8 < 4 ? '#facc15' : '#111111';
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function nearestTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Listras verticais (toldo de comércio). */
export function makeStripeTexture(a: string, b: string, stripes = 8): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = stripes * 4;
  canvas.height = 8;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable for stripe texture');
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? a : b;
    ctx.fillRect(i * 4, 0, 4, 8);
  }
  // Borda inferior recortada do toldo
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 7, canvas.width, 1);
  return nearestTexture(canvas);
}

/** Pichação: rabiscos escuros em fundo transparente (decalque na parede). */
export function makeGraffitiTexture(seed: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable for graffiti texture');
  const rand = seededRandom(seed);
  const colors = ['#111111', '#1f2937', '#7f1d1d', '#1e3a8a'];
  ctx.lineWidth = 1;
  for (let tag = 0; tag < 3; tag++) {
    ctx.strokeStyle = colors[Math.floor(rand() * colors.length)];
    let x = 4 + tag * 20 + rand() * 4;
    let y = 4 + rand() * 8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 0; i < 9; i++) {
      x += 1 + rand() * 2.5;
      y = 3 + rand() * 10;
      ctx.lineTo(Math.round(x), Math.round(y));
    }
    ctx.stroke();
  }
  return nearestTexture(canvas);
}

/** Bandeira simplificada (verde, losango amarelo, círculo azul). */
export function makeFlagTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 20;
  canvas.height = 14;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable for flag texture');
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 0, 20, 14);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(10, 1);
  ctx.lineTo(19, 7);
  ctx.lineTo(10, 13);
  ctx.lineTo(1, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1e3a8a';
  ctx.beginPath();
  ctx.arc(10, 7, 3.2, 0, Math.PI * 2);
  ctx.fill();
  return nearestTexture(canvas);
}

/** Letreiro vertical (letras empilhadas), como o neon de hotel. */
export function makeVerticalSignTexture(text: string, bg: string, fg: string, border: string): THREE.CanvasTexture {
  const letters = [...text];
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = letters.length * 14 + 4;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable for vertical sign texture');
  ctx.fillStyle = border;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = bg;
  ctx.fillRect(2, 2, canvas.width - 4, canvas.height - 4);
  ctx.fillStyle = fg;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  letters.forEach((letter, i) => ctx.fillText(letter, 8, 9 + i * 14));
  return nearestTexture(canvas);
}

/** Papel com o texto do documento, legível quando o objeto está na mão. */
export function makeDocumentTexture(
  doc: { heading: string; lines: string[] },
  width: number,
  height: number,
  paper = '#efe8d2'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = Math.round((768 * height) / width);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const margin = 52;
  const maxWidth = canvas.width - margin * 2;
  // Diminui a letra até o texto caber na folha
  for (let size = 46; size >= 18; size -= 2) {
    ctx.font = `bold ${size}px monospace`;
    const rows: string[] = [];
    for (const line of doc.lines) {
      let row = '';
      for (const word of line.split(' ')) {
        const next = row ? `${row} ${word}` : word;
        if (row && ctx.measureText(next).width > maxWidth) {
          rows.push(row);
          row = word;
        } else {
          row = next;
        }
      }
      rows.push(row, '');
    }
    const rowHeight = size * 1.25;
    const top = margin + size * 2.6;
    if (top + rows.length * rowHeight > canvas.height - margin / 2 && size > 18) continue;

    ctx.fillStyle = '#1d2a4a';
    ctx.fillText(doc.heading, margin, margin + size);
    ctx.fillRect(margin, margin + size * 1.35, maxWidth, 3);
    rows.forEach((row, i) => ctx.fillText(row, margin, top + i * rowHeight));
    break;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Placa de latão gravada, com o texto centralizado. */
export function makePlaqueTexture(lines: string[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 494;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c29b41';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#6b4f16';
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);
  ctx.fillStyle = '#2b2009';
  ctx.textAlign = 'center';
  ctx.font = 'bold 50px monospace';
  const step = (canvas.height - 100) / lines.length;
  lines.forEach((line, i) => ctx.fillText(line, canvas.width / 2, 50 + step * (i + 0.62), canvas.width - 90));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
