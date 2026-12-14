import * as THREE from 'three';

/**
 * Bonecos low-poly com membros articulados para a caminhada.
 * Frente do personagem = +z. Altura total ~1,82 m (com chapéu ~1,95 m).
 */
export interface CharacterRig {
  root: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
}

function part(
  w: number,
  h: number,
  d: number,
  color: THREE.ColorRepresentation,
  x = 0,
  y = 0,
  z = 0
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

const HIP_Y = 0.88;
const LEG_LEN = 0.86;
const SHOULDER_Y = 1.44;
const ARM_LEN = 0.64;

/** Perna presa no quadril: coxa/canela numa peça só, sapato com bico para a frente. */
function leg(x: number, pants: string, shoe: string, bootTop?: string): THREE.Group {
  const pivot = new THREE.Group();
  pivot.position.set(x, HIP_Y, 0);
  pivot.add(part(0.17, LEG_LEN - 0.08, 0.19, pants, 0, -(LEG_LEN - 0.08) / 2, 0));
  if (bootTop) pivot.add(part(0.18, 0.24, 0.2, bootTop, 0, -LEG_LEN + 0.18, 0));
  pivot.add(part(0.17, 0.09, 0.3, shoe, 0, -LEG_LEN + 0.04, 0.05));
  return pivot;
}

/** Braço preso no ombro, com manga, punho e mão. */
function arm(x: number, sleeve: string, skin: string, cuff?: string, shortSleeve = false): THREE.Group {
  const pivot = new THREE.Group();
  pivot.position.set(x, SHOULDER_Y, 0);
  if (shortSleeve) {
    pivot.add(part(0.15, 0.24, 0.16, sleeve, 0, -0.1, 0));
    pivot.add(part(0.11, ARM_LEN - 0.24, 0.12, skin, 0, -0.22 - (ARM_LEN - 0.24) / 2, 0));
  } else {
    pivot.add(part(0.14, ARM_LEN - 0.06, 0.15, sleeve, 0, -(ARM_LEN - 0.06) / 2, 0));
    if (cuff) pivot.add(part(0.145, 0.05, 0.155, cuff, 0, -ARM_LEN + 0.07, 0));
  }
  pivot.add(part(0.1, 0.12, 0.11, skin, 0, -ARM_LEN - 0.02, 0.01));
  return pivot;
}

/** Cabeça com cabelo, orelhas, nariz e sombra dos olhos (lê bem em baixa resolução). */
function head(skin: string, hair: string): THREE.Group {
  const g = new THREE.Group();
  g.position.y = 1.66;
  g.add(part(0.09, 0.07, 0.09, skin, 0, -0.13, 0)); // pescoço
  g.add(part(0.23, 0.26, 0.23, skin, 0, 0.02, 0));
  g.add(part(0.24, 0.1, 0.24, hair, 0, 0.12, -0.01)); // topo
  g.add(part(0.24, 0.2, 0.06, hair, 0, 0.03, -0.1)); // nuca
  for (const side of [-1, 1]) g.add(part(0.03, 0.07, 0.05, skin, side * 0.125, 0.0, 0));
  g.add(part(0.05, 0.06, 0.04, new THREE.Color(skin).multiplyScalar(0.88), 0, -0.01, 0.125));
  g.add(part(0.16, 0.03, 0.01, '#2a1d17', 0, 0.05, 0.116));
  return g;
}

export function buildDetective(): CharacterRig {
  const coat = '#7a6448'; // sobretudo cáqui escuro
  const coatDark = '#5a4733';
  const skin = '#c9a589';
  const root = new THREE.Group();

  const leftLeg = leg(-0.1, '#2b2d33', '#17110d');
  const rightLeg = leg(0.1, '#2b2d33', '#17110d');
  root.add(leftLeg, rightLeg);

  // Saia do sobretudo (abaixo da cintura até o joelho), aberta na frente
  root.add(part(0.5, 0.5, 0.3, coat, 0, 0.73, -0.01));
  root.add(part(0.06, 0.5, 0.01, '#2b2d33', 0, 0.73, 0.145));

  // Tronco: peito mais largo que a cintura
  root.add(part(0.48, 0.3, 0.28, coat, 0, 1.12, 0));
  root.add(part(0.52, 0.3, 0.29, coat, 0, 1.36, 0));
  // Cinto amarrado
  root.add(part(0.5, 0.06, 0.3, coatDark, 0, 1.0, 0));
  root.add(part(0.08, 0.08, 0.04, '#3d2f20', 0.06, 1.0, 0.16));
  // Camisa clara, gravata e lapelas em V
  root.add(part(0.14, 0.26, 0.02, '#d9d4c7', 0, 1.36, 0.146));
  root.add(part(0.045, 0.24, 0.02, '#6b1d1d', 0, 1.34, 0.155));
  for (const side of [-1, 1]) {
    const lapel = part(0.08, 0.3, 0.025, coatDark, side * 0.1, 1.36, 0.152);
    lapel.rotation.z = side * 0.25;
    root.add(lapel);
  }
  // Gola levantada e ombreiras
  root.add(part(0.34, 0.1, 0.3, coatDark, 0, 1.53, -0.01));
  for (const side of [-1, 1]) root.add(part(0.1, 0.06, 0.3, coat, side * 0.25, 1.5, 0));

  const leftArm = arm(-0.33, coat, skin, coatDark);
  const rightArm = arm(0.33, coat, skin, coatDark);
  root.add(leftArm, rightArm);

  root.add(head(skin, '#2a211b'));
  // Chapéu fedora: aba larga, copa com vinco e fita
  root.add(part(0.44, 0.03, 0.42, '#24201b', 0, 1.82, 0.01));
  root.add(part(0.27, 0.13, 0.26, '#24201b', 0, 1.9, 0));
  root.add(part(0.275, 0.04, 0.265, '#0e0c0a', 0, 1.86, 0));
  root.add(part(0.06, 0.02, 0.2, '#1a1714', 0, 1.97, 0));

  return { root, leftLeg, rightLeg, leftArm, rightArm };
}

/** Policial militar de 2010: camisa cinza-azulada, colete preto, calça escura, coturno e boné. */
export function buildOfficer(): CharacterRig {
  const shirt = '#5f7080';
  const pants = '#232b38';
  const vest = '#15171b';
  const skin = '#a9805f';
  const root = new THREE.Group();

  const leftLeg = leg(-0.1, pants, '#0b0b0b', '#121212');
  const rightLeg = leg(0.1, pants, '#0b0b0b', '#121212');
  root.add(leftLeg, rightLeg);

  // Quadril e cinto de guarnição com coldre
  root.add(part(0.44, 0.18, 0.26, pants, 0, 0.92, 0));
  root.add(part(0.47, 0.07, 0.29, '#111111', 0, 1.0, 0));
  root.add(part(0.08, 0.2, 0.12, '#0a0a0a', 0.25, 0.9, 0.02));
  root.add(part(0.06, 0.06, 0.03, '#9ca3af', 0, 1.0, 0.15));

  // Tronco com camisa e colete
  root.add(part(0.48, 0.5, 0.27, shirt, 0, 1.28, 0));
  root.add(part(0.5, 0.42, 0.3, vest, 0, 1.25, 0));
  root.add(part(0.3, 0.06, 0.005, '#d1d5db', 0, 1.34, 0.152)); // faixa "POLÍCIA" no colete
  root.add(part(0.06, 0.06, 0.02, '#c9a227', -0.14, 1.42, 0.16)); // brasão
  // Gola e ombros
  root.add(part(0.3, 0.06, 0.26, shirt, 0, 1.53, 0));

  const leftArm = arm(-0.33, shirt, skin, undefined, true);
  const rightArm = arm(0.33, shirt, skin, undefined, true);
  root.add(leftArm, rightArm);
  // Rádio no ombro esquerdo
  leftArm.add(part(0.06, 0.12, 0.05, '#0a0a0a', 0.03, -0.06, 0.1));

  root.add(head(skin, '#14110f'));
  // Boné com aba
  root.add(part(0.25, 0.09, 0.25, '#1b2230', 0, 1.82, 0));
  root.add(part(0.22, 0.025, 0.14, '#1b2230', 0, 1.78, 0.17));
  root.add(part(0.05, 0.04, 0.01, '#c9a227', 0, 1.82, 0.13));

  return { root, leftLeg, rightLeg, leftArm, rightArm };
}

/** Pose de caminhada: `phase` avança com a distância; `amount` 0 = parado. */
export function animateWalk(rig: CharacterRig, phase: number, amount: number): void {
  const swing = Math.sin(phase) * 0.55 * amount;
  rig.leftLeg.rotation.x = swing;
  rig.rightLeg.rotation.x = -swing;
  rig.leftArm.rotation.x = -swing * 0.75;
  rig.rightArm.rotation.x = swing * 0.75;
}
