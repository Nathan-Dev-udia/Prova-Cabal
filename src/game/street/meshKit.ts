import * as THREE from 'three';

/** Pequenos construtores de malha compartilhados pela rua, fachadas e props. */

export function lambert(
  color: THREE.ColorRepresentation,
  extra: THREE.MeshLambertMaterialParameters = {}
): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({ color, ...extra });
}

export function box(
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
  x: number,
  y: number,
  z: number,
  castShadow = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

/** Plano deitado no chão (y para cima). */
export function groundPlane(
  w: number,
  d: number,
  material: THREE.Material,
  x: number,
  y: number,
  z: number
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  return mesh;
}

/** Plano em pé voltado para +z (frente da fachada no espaço local). */
export function facePlane(
  w: number,
  h: number,
  material: THREE.Material,
  x: number,
  y: number,
  z: number
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  mesh.position.set(x, y, z);
  return mesh;
}

export function cylinder(
  rTop: number,
  rBottom: number,
  h: number,
  segments: number,
  material: THREE.Material,
  x: number,
  y: number,
  z: number
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, segments), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Linha de fio com barriga (catenária simplificada) entre dois pontos. */
export function wirePoints(a: THREE.Vector3, b: THREE.Vector3, sag: number, segments = 12): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = a.clone().lerp(b, t);
    p.y -= Math.sin(t * Math.PI) * sag;
    points.push(p);
  }
  return points;
}

/** Escurece/clareia uma cor (fator multiplicativo). */
export function tint(hex: string, factor: number): THREE.Color {
  return new THREE.Color(hex).multiplyScalar(factor);
}
