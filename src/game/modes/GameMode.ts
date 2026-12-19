import * as THREE from 'three';
import type { EquippedTool, TimeOfDay } from '../../store/useGameStore';
import type { Interactable } from '../types';

export interface ModeFrame {
  deltaTime: number;
  elapsedSec: number;
  keys: ReadonlySet<string>;
  /** Falso com modal aberto, em transição ou (na 1ª pessoa) sem o mouse capturado. */
  canAct: boolean;
  flashlightOn: boolean;
  equippedTool: EquippedTool;
  timeOfDay: TimeOfDay;
}

/**
 * Um modo de jogo é uma forma de ver e percorrer uma cena: a rua vista de cima
 * ou o interior em primeira pessoa. O Engine orquestra input, transições e HUD.
 */
export interface GameMode {
  /** Se precisa capturar o mouse (pointer lock) para jogar. */
  readonly usesPointerLock: boolean;
  /** Avança um frame: movimento, animação e render. */
  step(frame: ModeFrame): void;
  /** Interativo em foco no último frame (sob a mira ou ao alcance). */
  getFocusedInteractable(): Interactable | null;
  /** Atualiza a proporção da câmera após mudança de tamanho/resolução. */
  onResize(aspect: number): void;
  /** Movimento do mouse capturado (1ª pessoa). */
  look?(movementX: number, movementY: number): void;
  /** Roda do mouse (zoom da câmera de cima). */
  onWheel?(deltaY: number): void;
  dispose(): void;
}

/** Libera geometrias, materiais e texturas de uma árvore de objetos. */
export function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
    const materials = Array.isArray(material) ? material : material ? [material] : [];
    for (const mat of materials) {
      const map = (mat as THREE.MeshLambertMaterial).map;
      if (map) map.dispose();
      mat.dispose();
    }
    const light = child as THREE.Light;
    if (light.isLight && light.shadow?.map) light.shadow.map.dispose();
  });
}
