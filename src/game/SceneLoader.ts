import * as THREE from 'three';
import type { CaseManager } from './CaseManager';
import type { CaseClue, CaseLocation } from './caseTypes';
import type { AABB, Interactable } from './types';

interface BuildingSpec {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  color: number;
  doorSide: 'south' | 'north';
}

export interface LoadedScene {
  group: THREE.Group;
  obstacles: AABB[];
  worldBounds: AABB;
  interactables: Interactable[];
  occluders: THREE.Mesh[];
  spawnPoint: THREE.Vector3;
  cameraOffset: THREE.Vector3;
  sceneName: string;
}

const STREET_BUILDINGS: BuildingSpec[] = [
  { x: -24, z: -11.5, width: 10, depth: 7, height: 5.5, color: 0x475569, doorSide: 'south' },
  { x: -9, z: -11.5, width: 12, depth: 7, height: 7.0, color: 0x57534e, doorSide: 'south' },
  { x: 7, z: -11.5, width: 11, depth: 7, height: 6.0, color: 0x3f4e63, doorSide: 'south' },
  { x: 23, z: -11.5, width: 12, depth: 7, height: 8.2, color: 0x52525b, doorSide: 'south' },
  { x: -21, z: 11.5, width: 11, depth: 7, height: 6.4, color: 0x4b5563, doorSide: 'north' },
  { x: -3, z: 11.5, width: 13, depth: 7, height: 5.2, color: 0x6b5b53, doorSide: 'north' },
  { x: 16, z: 11.5, width: 12, depth: 7, height: 7.4, color: 0x3b4d5e, doorSide: 'north' },
];

/** Builds and disposes 3D street and interior scenes cleanly on transitions. */
export class SceneLoader {
  public static disposeLevelGroup(group: THREE.Group): void {
    group.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) {
          for (const mat of child.material) {
            mat.dispose();
          }
        } else {
          child.material.dispose();
        }
      }
    });
  }

  public static buildStreetScene(
    caseManager: CaseManager,
    onEnterLocation: (locationId: string, returnPosition: THREE.Vector3) => void,
    spawnOverride?: THREE.Vector3
  ): LoadedScene {
    const group = new THREE.Group();
    const obstacles: AABB[] = [];
    const interactables: Interactable[] = [];
    const occluders: THREE.Mesh[] = [];
    const worldBounds: AABB = { minX: -36, maxX: 36, minZ: -16, maxZ: 16 };

    // Asphalt road along X-axis
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(76, 36),
      new THREE.MeshStandardMaterial({ color: 0x2a313d, roughness: 0.92 })
    );
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    group.add(road);

    // Dashed center lane stripes
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.8,
    });
    const stripeGeo = new THREE.PlaneGeometry(2.6, 0.22);
    for (let x = -32; x <= 32; x += 5.5) {
      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(x, 0.01, 0);
      group.add(stripe);
    }

    // North and South sidewalks
    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.88,
    });
    const sidewalkGeo = new THREE.BoxGeometry(74, 0.16, 12);

    const northSidewalk = new THREE.Mesh(sidewalkGeo, sidewalkMat);
    northSidewalk.position.set(0, 0.08, -10.5);
    northSidewalk.receiveShadow = true;
    group.add(northSidewalk);

    const southSidewalk = new THREE.Mesh(sidewalkGeo, sidewalkMat);
    southSidewalk.position.set(0, 0.08, 10.5);
    southSidewalk.receiveShadow = true;
    group.add(southSidewalk);

    const regularDoorMat = new THREE.MeshStandardMaterial({
      color: 0x78350f,
      roughness: 0.7,
    });
    const activeDoorMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x92400e,
      emissiveIntensity: 0.45,
      roughness: 0.55,
    });

    STREET_BUILDINGS.forEach((b, index) => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(b.width, b.height, b.depth),
        new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.85 })
      );
      mesh.position.set(b.x, b.height / 2 + 0.16, b.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      occluders.push(mesh);

      const linkedLocation = caseManager.getLocationByBuildingIndex(index);
      const doorZ =
        b.doorSide === 'south' ? b.z + b.depth / 2 + 0.05 : b.z - b.depth / 2 - 0.05;

      const door = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 2.4, 0.16),
        linkedLocation ? activeDoorMat : regularDoorMat
      );
      door.position.set(b.x, 1.36, doorZ);
      door.receiveShadow = true;
      group.add(door);

      if (linkedLocation) {
        const triggerZ =
          b.doorSide === 'south' ? b.z + b.depth / 2 + 1.05 : b.z - b.depth / 2 - 1.05;

        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(1.9, 2.65, 0.08),
          new THREE.MeshStandardMaterial({
            color: 0xfacc15,
            emissive: 0xca8a04,
            emissiveIntensity: 0.4,
            roughness: 0.4,
          })
        );
        frame.position.set(b.x, 1.44, doorZ + (b.doorSide === 'south' ? -0.02 : 0.02));
        frame.receiveShadow = true;
        group.add(frame);

        const mat = new THREE.Mesh(
          new THREE.BoxGeometry(1.8, 0.04, 1.2),
          new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            roughness: 0.8,
          })
        );
        mat.position.set(b.x, 0.18, triggerZ);
        mat.receiveShadow = true;
        group.add(mat);

        const returnPos = new THREE.Vector3(b.x, 0, triggerZ + (b.doorSide === 'south' ? 0.5 : -0.5));
        interactables.push({
          id: `enter_${linkedLocation.id}`,
          x: b.x,
          z: triggerZ,
          radius: 2.1,
          prompt: `[E] Entrar: ${linkedLocation.name}`,
          onInteract: () => onEnterLocation(linkedLocation.id, returnPos),
        });
      }

      obstacles.push({
        minX: b.x - b.width / 2,
        maxX: b.x + b.width / 2,
        minZ: b.z - b.depth / 2,
        maxZ: b.z + b.depth / 2,
      });
    });

    return {
      group,
      obstacles,
      worldBounds,
      interactables,
      occluders,
      spawnPoint: spawnOverride ? spawnOverride.clone() : new THREE.Vector3(0, 0, 2.5),
      cameraOffset: new THREE.Vector3(0, 26, 18),
      sceneName: 'Rua Principal',
    };
  }

  public static buildInteriorScene(
    location: CaseLocation,
    caseManager: CaseManager,
    onExitToStreet: () => void,
    onInspectClue: (clue: CaseClue) => void,
    onInspectEmpty: (label: string) => void
  ): LoadedScene {
    const group = new THREE.Group();
    const obstacles: AABB[] = [];
    const interactables: Interactable[] = [];

    const { width, depth } = location.roomSize;
    const halfW = width / 2;
    const halfD = depth / 2;
    const wallThickness = 0.4;
    const wallHeight = 3.2;

    // Warm interior wood floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(width, depth),
      new THREE.MeshStandardMaterial({ color: 0x3b2f27, roughness: 0.86 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    // Subtle center rug
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(width * 0.46, depth * 0.42),
      new THREE.MeshStandardMaterial({ color: 0x5b2333, roughness: 0.95 })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.01, -0.3);
    rug.receiveShadow = true;
    group.add(rug);

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.88,
    });

    // North wall
    const northWall = new THREE.Mesh(
      new THREE.BoxGeometry(width + wallThickness * 2, wallHeight, wallThickness),
      wallMat
    );
    northWall.position.set(0, wallHeight / 2, -halfD - wallThickness / 2);
    northWall.castShadow = true;
    northWall.receiveShadow = true;
    group.add(northWall);

    // West wall
    const westWall = new THREE.Mesh(
      new THREE.BoxGeometry(wallThickness, wallHeight, depth),
      wallMat
    );
    westWall.position.set(-halfW - wallThickness / 2, wallHeight / 2, 0);
    westWall.castShadow = true;
    westWall.receiveShadow = true;
    group.add(westWall);

    // East wall
    const eastWall = new THREE.Mesh(
      new THREE.BoxGeometry(wallThickness, wallHeight, depth),
      wallMat
    );
    eastWall.position.set(halfW + wallThickness / 2, wallHeight / 2, 0);
    eastWall.castShadow = true;
    eastWall.receiveShadow = true;
    group.add(eastWall);

    // Low south wall so top-down angled camera is never occluded
    const southWallHeight = 0.35;
    const southWall = new THREE.Mesh(
      new THREE.BoxGeometry(width + wallThickness * 2, southWallHeight, wallThickness),
      wallMat
    );
    southWall.position.set(0, southWallHeight / 2, halfD + wallThickness / 2);
    southWall.receiveShadow = true;
    group.add(southWall);

    // Exit door mat
    const exitMat = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.05, 1.0),
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        emissive: 0x78350f,
        emissiveIntensity: 0.35,
        roughness: 0.75,
      })
    );
    exitMat.position.set(location.exitDoor.x, 0.025, location.exitDoor.z);
    exitMat.receiveShadow = true;
    group.add(exitMat);

    interactables.push({
      id: `exit_${location.id}`,
      x: location.exitDoor.x,
      z: location.exitDoor.z,
      radius: 1.8,
      prompt: '[E] Sair para a Rua',
      onInteract: onExitToStreet,
    });

    caseManager.spawnInteriorObjects(
      location,
      group,
      obstacles,
      interactables,
      onInspectClue,
      onInspectEmpty
    );

    const worldBounds: AABB = {
      minX: -halfW + 0.25,
      maxX: halfW - 0.25,
      minZ: -halfD + 0.25,
      maxZ: halfD - 0.25,
    };

    return {
      group,
      obstacles,
      worldBounds,
      interactables,
      occluders: [],
      spawnPoint: new THREE.Vector3(location.spawnPoint.x, 0, location.spawnPoint.z),
      cameraOffset: new THREE.Vector3(0, 16, 11),
      sceneName: location.name,
    };
  }
}
