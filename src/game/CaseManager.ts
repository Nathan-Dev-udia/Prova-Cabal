import * as THREE from 'three';
import case01Raw from '../data/case_01.json';
import { useGameStore } from '../store/useGameStore';
import type { CaseClue, CaseData, CaseLocation, CaseObject } from './caseTypes';
import type { AABB, Interactable } from './types';

/** Manages the active case JSON, location lookup, and data-driven interior object spawning. */
export class CaseManager {
  private readonly caseData: CaseData;

  constructor() {
    this.caseData = case01Raw as CaseData;

    const totalClues = this.caseData.locations.reduce(
      (sum, loc) => sum + loc.objects.filter((obj) => Boolean(obj.clue)).length,
      0
    );

    useGameStore.getState().initCase({
      title: this.caseData.title,
      summary: this.caseData.summary,
      statements: this.caseData.statements,
      totalClues,
    });
  }

  public getCaseData(): CaseData {
    return this.caseData;
  }

  public getLocationById(id: string): CaseLocation | undefined {
    return this.caseData.locations.find((loc) => loc.id === id);
  }

  public getLocationByBuildingIndex(index: number): CaseLocation | undefined {
    return this.caseData.locations.find((loc) => loc.streetBuildingIndex === index);
  }

  /** Spawns 3D furniture/clue objects from JSON into the given scene group. */
  public spawnInteriorObjects(
    location: CaseLocation,
    group: THREE.Group,
    obstacles: AABB[],
    interactables: Interactable[],
    onInspectClue: (clue: CaseClue) => void,
    onInspectEmpty: (label: string) => void
  ): void {
    const collectedIds = new Set(
      useGameStore.getState().collectedClues.map((c) => c.id)
    );

    for (const obj of location.objects) {
      const objGroup = this.buildObjectMesh(obj);
      group.add(objGroup);

      if (obj.collidable) {
        obstacles.push({
          minX: obj.position.x - obj.size.width / 2,
          maxX: obj.position.x + obj.size.width / 2,
          minZ: obj.position.z - obj.size.depth / 2,
          maxZ: obj.position.z + obj.size.depth / 2,
        });
      }

      const alreadyCollected = obj.clue ? collectedIds.has(obj.clue.id) : false;
      const interactable: Interactable = {
        id: `obj_${obj.id}`,
        x: obj.position.x,
        z: obj.position.z,
        radius: Math.max(obj.size.width, obj.size.depth) / 2 + 1.25,
        prompt: alreadyCollected
          ? `[E] Reexaminar: ${obj.label}`
          : `[E] Examinar: ${obj.label}`,
        onInteract: () => {
          if (obj.clue) {
            onInspectClue({
              ...obj.clue,
              locationName: location.name,
            });
            interactable.prompt = `[E] Reexaminar: ${obj.label}`;
          } else {
            onInspectEmpty(obj.label);
          }
        },
      };

      interactables.push(interactable);
    }
  }

  private buildObjectMesh(obj: CaseObject): THREE.Group {
    const objGroup = new THREE.Group();
    objGroup.position.set(obj.position.x, 0, obj.position.z);

    const baseMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(obj.color),
      roughness: obj.kind === 'safe' ? 0.45 : 0.78,
      metalness: obj.kind === 'safe' ? 0.45 : 0.05,
    });

    const baseMesh = new THREE.Mesh(
      new THREE.BoxGeometry(obj.size.width, obj.size.height, obj.size.depth),
      baseMat
    );
    baseMesh.position.y = obj.size.height / 2;
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    objGroup.add(baseMesh);

    this.addKindDetails(objGroup, obj);

    if (obj.clue) {
      const pin = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xca8a04,
          emissiveIntensity: 0.75,
          roughness: 0.3,
        })
      );
      pin.position.y = obj.size.height + 0.35;
      objGroup.add(pin);
    }

    return objGroup;
  }

  private addKindDetails(objGroup: THREE.Group, obj: CaseObject): void {
    const accentMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.4,
      metalness: 0.6,
    });

    switch (obj.kind) {
      case 'safe': {
        const dial = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.18, 0.1, 16),
          accentMat
        );
        dial.rotation.x = Math.PI / 2;
        dial.position.set(0, obj.size.height * 0.55, obj.size.depth / 2 + 0.04);
        objGroup.add(dial);
        break;
      }
      case 'desk':
      case 'table': {
        const paper = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 0.02, 0.35),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 })
        );
        paper.position.set(-0.35, obj.size.height + 0.01, 0.1);
        paper.rotation.y = 0.18;
        objGroup.add(paper);
        break;
      }
      case 'drawer':
      case 'cabinet': {
        const handle = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.06, 0.06),
          accentMat
        );
        handle.position.set(0, obj.size.height * 0.65, obj.size.depth / 2 + 0.04);
        objGroup.add(handle);
        break;
      }
      case 'papers': {
        const secondSheet = new THREE.Mesh(
          new THREE.BoxGeometry(obj.size.width * 0.7, 0.04, obj.size.depth * 0.7),
          new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 })
        );
        secondSheet.position.set(0.14, obj.size.height + 0.02, -0.08);
        secondSheet.rotation.y = -0.35;
        objGroup.add(secondSheet);
        break;
      }
    }
  }
}
