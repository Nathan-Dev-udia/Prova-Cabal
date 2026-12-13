import * as THREE from 'three';
import { CaseManager, type InteriorCallbacks } from './CaseManager';
import type { CaseLocation } from './caseTypes';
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
  isInterior: boolean;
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

    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(76, 36),
      new THREE.MeshStandardMaterial({ color: 0x2a313d, roughness: 0.92 })
    );
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    group.add(road);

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
    const crimeSceneDoorMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x92400e,
      emissiveIntensity: 0.45,
      roughness: 0.55,
    });
    const precinctDoorMat = new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      emissive: 0x1e40af,
      emissiveIntensity: 0.5,
      roughness: 0.45,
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
      const isPrecinct = linkedLocation?.locationKind === 'precinct';
      const doorZ =
        b.doorSide === 'south' ? b.z + b.depth / 2 + 0.05 : b.z - b.depth / 2 - 0.05;

      const door = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 2.4, 0.16),
        linkedLocation
          ? isPrecinct
            ? precinctDoorMat
            : crimeSceneDoorMat
          : regularDoorMat
      );
      door.position.set(b.x, 1.36, doorZ);
      door.receiveShadow = true;
      group.add(door);

      // Street-facing facade windows
      const facadeZ =
        b.doorSide === 'south' ? b.z + b.depth / 2 + 0.04 : b.z - b.depth / 2 - 0.04;
      const winMat = new THREE.MeshStandardMaterial({
        color: linkedLocation ? 0x93c5fd : 0x1e293b,
        emissive: linkedLocation ? 0x1d4ed8 : 0x0f172a,
        emissiveIntensity: linkedLocation ? 0.35 : 0.15,
        roughness: 0.25,
      });
      const winOffsets = [-b.width * 0.3, b.width * 0.3];
      for (const wx of winOffsets) {
        const winMesh = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.2, 0.1), winMat);
        winMesh.position.set(b.x + wx, 2.2, facadeZ);
        winMesh.receiveShadow = true;
        group.add(winMesh);
      }

      if (linkedLocation) {
        const triggerZ =
          b.doorSide === 'south' ? b.z + b.depth / 2 + 1.05 : b.z - b.depth / 2 - 1.05;

        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(1.9, 2.65, 0.08),
          new THREE.MeshStandardMaterial({
            color: isPrecinct ? 0x38bdf8 : 0xfacc15,
            emissive: isPrecinct ? 0x0284c7 : 0xca8a04,
            emissiveIntensity: 0.45,
            roughness: 0.4,
          })
        );
        frame.position.set(b.x, 1.44, doorZ + (b.doorSide === 'south' ? -0.02 : 0.02));
        frame.receiveShadow = true;
        group.add(frame);

        const mat = new THREE.Mesh(
          new THREE.BoxGeometry(1.8, 0.04, 1.2),
          new THREE.MeshStandardMaterial({
            color: isPrecinct ? 0x2563eb : 0xf59e0b,
            roughness: 0.8,
          })
        );
        mat.position.set(b.x, 0.18, triggerZ);
        mat.receiveShadow = true;
        group.add(mat);

        const returnPos = new THREE.Vector3(
          b.x,
          0,
          triggerZ + (b.doorSide === 'south' ? 0.5 : -0.5)
        );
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
      isInterior: false,
    };
  }

  public static buildInteriorScene(
    location: CaseLocation,
    caseManager: CaseManager,
    onExitToStreet: () => void,
    callbacks: InteriorCallbacks
  ): LoadedScene {
    const group = new THREE.Group();
    const obstacles: AABB[] = [];
    const interactables: Interactable[] = [];

    const { width, depth } = location.roomSize;
    const halfW = width / 2;
    const halfD = depth / 2;
    const wallThickness = 0.4;
    const wallHeight = 2.6;
    const hasBrokenWindow = location.objects.some((obj) => obj.kind === 'window');
    const isPrecinct = location.locationKind === 'precinct';

    if (hasBrokenWindow) {
      // Backyard strip outside the north wall so broken window glass shards sit on grass
      const backyard = new THREE.Mesh(
        new THREE.PlaneGeometry(width + 2, 3.2),
        new THREE.MeshStandardMaterial({ color: 0x1e2f23, roughness: 0.95 })
      );
      backyard.rotation.x = -Math.PI / 2;
      backyard.position.set(0, -0.01, -halfD - 1.6);
      backyard.receiveShadow = true;
      group.add(backyard);
    }

    // Interior floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(width, depth),
      new THREE.MeshStandardMaterial({
        color: isPrecinct ? 0x334155 : 0x3b2f27,
        roughness: isPrecinct ? 0.78 : 0.86,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    if (location.id === 'casa_14') {
      // Área de Serviço floor (north-west)
      const serviceFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(5.3, 9.5),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 })
      );
      serviceFloor.rotation.x = -Math.PI / 2;
      serviceFloor.position.set(-7.3, 0.01, -3.2);
      serviceFloor.receiveShadow = true;
      group.add(serviceFloor);

      // Lavabo tile zone (north-east)
      const tileFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(5.5, 9.5),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72 })
      );
      tileFloor.rotation.x = -Math.PI / 2;
      tileFloor.position.set(7.2, 0.01, -3.2);
      tileFloor.receiveShadow = true;
      group.add(tileFloor);

      // Office rug
      const rug = new THREE.Mesh(
        new THREE.PlaneGeometry(6.0, 4.6),
        new THREE.MeshStandardMaterial({ color: 0x5b2333, roughness: 0.95 })
      );
      rug.rotation.x = -Math.PI / 2;
      rug.position.set(-0.2, 0.01, -2.6);
      rug.receiveShadow = true;
      group.add(rug);
    } else if (isPrecinct) {
      // Navy detective office rug
      const officeRug = new THREE.Mesh(
        new THREE.PlaneGeometry(6.4, 4.4),
        new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.92 })
      );
      officeRug.rotation.x = -Math.PI / 2;
      officeRug.position.set(0, 0.01, -2.5);
      officeRug.receiveShadow = true;
      group.add(officeRug);
    }

    const wallMat = new THREE.MeshStandardMaterial({
      color: isPrecinct ? 0x64748b : 0x475569,
      roughness: 0.88,
    });

    if (hasBrokenWindow) {
      // Split north wall around broken window at x = 0.2, width = 2.6
      const northLeftWall = new THREE.Mesh(
        new THREE.BoxGeometry(9.3, wallHeight, wallThickness),
        wallMat
      );
      northLeftWall.position.set(-5.75, wallHeight / 2, -halfD - wallThickness / 2);
      northLeftWall.castShadow = true;
      northLeftWall.receiveShadow = true;
      group.add(northLeftWall);

      const northRightWall = new THREE.Mesh(
        new THREE.BoxGeometry(8.9, wallHeight, wallThickness),
        wallMat
      );
      northRightWall.position.set(5.95, wallHeight / 2, -halfD - wallThickness / 2);
      northRightWall.castShadow = true;
      northRightWall.receiveShadow = true;
      group.add(northRightWall);

      const northWindowSill = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.9, wallThickness),
        wallMat
      );
      northWindowSill.position.set(0.2, 0.45, -halfD - wallThickness / 2);
      northWindowSill.castShadow = true;
      northWindowSill.receiveShadow = true;
      group.add(northWindowSill);

      const northWindowLintel = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.3, wallThickness),
        wallMat
      );
      northWindowLintel.position.set(0.2, 2.45, -halfD - wallThickness / 2);
      northWindowLintel.castShadow = true;
      northWindowLintel.receiveShadow = true;
      group.add(northWindowLintel);
    } else {
      const solidNorthWall = new THREE.Mesh(
        new THREE.BoxGeometry(width + wallThickness * 2, wallHeight, wallThickness),
        wallMat
      );
      solidNorthWall.position.set(0, wallHeight / 2, -halfD - wallThickness / 2);
      solidNorthWall.castShadow = true;
      solidNorthWall.receiveShadow = true;
      group.add(solidNorthWall);
    }

    const westWall = new THREE.Mesh(
      new THREE.BoxGeometry(wallThickness, wallHeight, depth),
      wallMat
    );
    westWall.position.set(-halfW - wallThickness / 2, wallHeight / 2, 0);
    westWall.castShadow = true;
    westWall.receiveShadow = true;
    group.add(westWall);

    const eastWall = new THREE.Mesh(
      new THREE.BoxGeometry(wallThickness, wallHeight, depth),
      wallMat
    );
    eastWall.position.set(halfW + wallThickness / 2, wallHeight / 2, 0);
    eastWall.castShadow = true;
    eastWall.receiveShadow = true;
    group.add(eastWall);

    // Intact house/precinct windows on exterior walls
    const intactWindowMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.52,
      roughness: 0.2,
    });
    const intactFrameMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.7,
    });
    const addIntactWindow = (
      x: number,
      z: number,
      w: number,
      h: number,
      d: number
    ) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), intactFrameMat);
      frame.position.set(x, 1.45, z);
      group.add(frame);

      const pane = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(0.08, w - 0.16), h - 0.16, Math.max(0.08, d - 0.16)),
        intactWindowMat
      );
      pane.position.set(x, 1.45, z);
      group.add(pane);
    };

    if (location.id === 'casa_14') {
      addIntactWindow(-7.3, -halfD - wallThickness / 2, 2.0, 1.0, wallThickness + 0.08);
      addIntactWindow(7.2, -halfD - wallThickness / 2, 1.8, 1.0, wallThickness + 0.08);
      addIntactWindow(-halfW - wallThickness / 2, 4.2, wallThickness + 0.08, 1.0, 2.2);
      addIntactWindow(halfW + wallThickness / 2, 4.2, wallThickness + 0.08, 1.0, 2.2);
      addIntactWindow(halfW + wallThickness / 2, -2.2, wallThickness + 0.08, 1.0, 1.8);
    } else if (isPrecinct) {
      addIntactWindow(-4.2, -halfD - wallThickness / 2, 2.2, 1.0, wallThickness + 0.08);
      addIntactWindow(4.2, -halfD - wallThickness / 2, 2.2, 1.0, wallThickness + 0.08);
    }

    const southWallHeight = 0.35;
    const southWall = new THREE.Mesh(
      new THREE.BoxGeometry(width + wallThickness * 2, southWallHeight, wallThickness),
      wallMat
    );
    southWall.position.set(0, southWallHeight / 2, halfD + wallThickness / 2);
    southWall.receiveShadow = true;
    group.add(southWall);

    // Interior room partition walls
    const partitionMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.85,
    });
    for (const wall of location.interiorWalls ?? []) {
      const h = wall.height ?? wallHeight;
      const partition = new THREE.Mesh(
        new THREE.BoxGeometry(wall.width, h, wall.depth),
        partitionMat
      );
      partition.position.set(wall.x, h / 2, wall.z);
      partition.castShadow = true;
      partition.receiveShadow = true;
      group.add(partition);

      obstacles.push({
        minX: wall.x - wall.width / 2,
        maxX: wall.x + wall.width / 2,
        minZ: wall.z - wall.depth / 2,
        maxZ: wall.z + wall.depth / 2,
      });
    }

    // Exit door mat
    const exitMat = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.05, 1.0),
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
      radius: 1.85,
      prompt: '[E] Sair para a Rua',
      onInteract: onExitToStreet,
    });

    caseManager.spawnInteriorObjects(
      location,
      group,
      obstacles,
      interactables,
      callbacks
    );

    // Interior room ceiling lights + semi-transparent fixtures
    const roomLights: { color: number; intensity: number; distance: number; pos: [number, number, number] }[] = isPrecinct
      ? [
          { color: 0xe0f2fe, intensity: 11, distance: 15, pos: [0, 3.6, -2.5] },
          { color: 0xffe4b5, intensity: 10, distance: 14, pos: [0, 3.6, 3.4] },
        ]
      : [
          { color: 0xffe4b5, intensity: 10, distance: 14, pos: [0, 3.6, 4.4] },
          { color: 0xffdfa8, intensity: 12, distance: 15, pos: [-0.2, 3.6, -3.0] },
          { color: 0xdbeafe, intensity: 8, distance: 11, pos: [7.2, 3.4, -3.2] },
          { color: 0xe2e8f0, intensity: 8, distance: 11, pos: [-7.3, 3.4, -3.2] },
        ];
    for (const cfg of roomLights) {
      const light = new THREE.PointLight(cfg.color, cfg.intensity, cfg.distance, 1.5);
      light.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      group.add(light);

      const shade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.55, 0.35, 16),
        new THREE.MeshStandardMaterial({
          color: 0xf8fafc,
          emissive: cfg.color,
          emissiveIntensity: 0.35,
          transparent: true,
          opacity: 0.25,
          depthWrite: false,
          roughness: 0.4,
        })
      );
      shade.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      group.add(shade);

      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 12, 12),
        new THREE.MeshBasicMaterial({
          color: cfg.color,
          transparent: true,
          opacity: 0.4,
          depthWrite: false,
        })
      );
      bulb.position.set(cfg.pos[0], cfg.pos[1] - 0.1, cfg.pos[2]);
      group.add(bulb);
    }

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
      cameraOffset: new THREE.Vector3(0, 19, 13),
      sceneName: location.name,
      isInterior: true,
    };
  }
}
