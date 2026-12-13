import * as THREE from 'three';
import type { AABB } from './types';

const PLAYER_HALF_EXTENT = 0.42;
const MOVE_SPEED = 7.5;
const ROTATION_SPEED = 14;

/** Controls the player mesh, flashlight, keyboard input, and axis-separated AABB collisions. */
export class Player {
  public readonly mesh: THREE.Group;
  private readonly flashlight: THREE.SpotLight;
  private readonly lightTarget: THREE.Object3D;
  private readonly pressedKeys = new Set<string>();
  private targetYaw = 0;

  constructor() {
    this.mesh = this.buildMesh();

    this.flashlight = new THREE.SpotLight(0xfff3d6, 0, 12, Math.PI / 4.2, 0.55, 1.4);
    this.flashlight.position.set(0, 1.25, 0.25);
    this.flashlight.castShadow = true;
    this.flashlight.shadow.mapSize.set(512, 512);
    this.flashlight.shadow.camera.near = 0.4;
    this.flashlight.shadow.camera.far = 12;
    this.flashlight.shadow.bias = -0.001;
    this.flashlight.shadow.normalBias = 0.02;

    this.lightTarget = new THREE.Object3D();
    this.lightTarget.position.set(0, 0.25, 4.2);
    this.flashlight.target = this.lightTarget;

    this.mesh.add(this.flashlight);
    this.mesh.add(this.lightTarget);

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  public setFlashlightEnabled(enabled: boolean): void {
    this.flashlight.intensity = enabled ? 7.5 : 0;
  }

  public clearInput(): void {
    this.pressedKeys.clear();
  }

  private buildMesh(): THREE.Group {
    const group = new THREE.Group();

    const coatMaterial = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.75,
    });
    const skinMaterial = new THREE.MeshStandardMaterial({
      color: 0xe2b89b,
      roughness: 0.7,
    });
    const hatMaterial = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.85,
    });

    // Torso / detective trench coat
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 1.05, 0.46),
      coatMaterial
    );
    torso.position.y = 0.68;
    torso.castShadow = true;
    torso.receiveShadow = true;
    group.add(torso);

    // Legs base
    const legs = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.35, 0.36),
      hatMaterial
    );
    legs.position.y = 0.175;
    legs.castShadow = true;
    group.add(legs);

    // Head
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.42, 0.42),
      skinMaterial
    );
    head.position.y = 1.44;
    head.castShadow = true;
    group.add(head);

    // Hat brim
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.05, 12),
      hatMaterial
    );
    brim.position.y = 1.66;
    brim.castShadow = true;
    group.add(brim);

    // Hat crown
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.25, 0.18, 12),
      hatMaterial
    );
    crown.position.y = 1.76;
    crown.castShadow = true;
    group.add(crown);

    // Small forward indicator (collar/badge accent) on +Z face
    const tie = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.32, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.5 })
    );
    tie.position.set(0, 0.92, 0.24);
    group.add(tie);

    return group;
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    this.pressedKeys.add(event.code);
  };

  private handleKeyUp = (event: KeyboardEvent): void => {
    this.pressedKeys.delete(event.code);
  };

  private handleBlur = (): void => {
    this.pressedKeys.clear();
  };

  /** Updates player position with axis-separated AABB collision and facing rotation. */
  public update(deltaTime: number, obstacles: AABB[], worldBounds: AABB): void {
    let moveX = 0;
    let moveZ = 0;

    if (this.pressedKeys.has('KeyA') || this.pressedKeys.has('ArrowLeft')) moveX -= 1;
    if (this.pressedKeys.has('KeyD') || this.pressedKeys.has('ArrowRight')) moveX += 1;
    if (this.pressedKeys.has('KeyW') || this.pressedKeys.has('ArrowUp')) moveZ -= 1;
    if (this.pressedKeys.has('KeyS') || this.pressedKeys.has('ArrowDown')) moveZ += 1;

    if (moveX === 0 && moveZ === 0) return;

    const length = Math.hypot(moveX, moveZ);
    const dirX = moveX / length;
    const dirZ = moveZ / length;

    const stepX = dirX * MOVE_SPEED * deltaTime;
    const stepZ = dirZ * MOVE_SPEED * deltaTime;

    // Move and resolve X first, then Z, to allow smooth sliding along walls
    const nextX = this.resolveAxis(
      this.mesh.position.x + stepX,
      this.mesh.position.z,
      stepX,
      'x',
      obstacles,
      worldBounds
    );
    this.mesh.position.x = nextX;

    const nextZ = this.resolveAxis(
      this.mesh.position.z + stepZ,
      this.mesh.position.x,
      stepZ,
      'z',
      obstacles,
      worldBounds
    );
    this.mesh.position.z = nextZ;

    // Smoothly rotate character toward movement direction (+Z is local forward)
    this.targetYaw = Math.atan2(dirX, dirZ);
    const angleDiff = Math.atan2(
      Math.sin(this.targetYaw - this.mesh.rotation.y),
      Math.cos(this.targetYaw - this.mesh.rotation.y)
    );
    this.mesh.rotation.y += angleDiff * Math.min(1, ROTATION_SPEED * deltaTime);
  }

  private resolveAxis(
    candidate: number,
    otherAxisPos: number,
    delta: number,
    axis: 'x' | 'z',
    obstacles: AABB[],
    worldBounds: AABB
  ): number {
    let pos = candidate;
    const minLimit = (axis === 'x' ? worldBounds.minX : worldBounds.minZ) + PLAYER_HALF_EXTENT;
    const maxLimit = (axis === 'x' ? worldBounds.maxX : worldBounds.maxZ) - PLAYER_HALF_EXTENT;
    pos = Math.max(minLimit, Math.min(maxLimit, pos));

    if (delta === 0) return pos;

    const otherMin = otherAxisPos - PLAYER_HALF_EXTENT;
    const otherMax = otherAxisPos + PLAYER_HALF_EXTENT;

    for (const box of obstacles) {
      const obsOtherMin = axis === 'x' ? box.minZ : box.minX;
      const obsOtherMax = axis === 'x' ? box.maxZ : box.maxX;
      if (otherMax <= obsOtherMin || otherMin >= obsOtherMax) continue;

      const obsMin = axis === 'x' ? box.minX : box.minZ;
      const obsMax = axis === 'x' ? box.maxX : box.maxZ;
      const selfMin = pos - PLAYER_HALF_EXTENT;
      const selfMax = pos + PLAYER_HALF_EXTENT;

      if (selfMax > obsMin && selfMin < obsMax) {
        pos = delta > 0 ? obsMin - PLAYER_HALF_EXTENT : obsMax + PLAYER_HALF_EXTENT;
      }
    }

    return pos;
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }
}
