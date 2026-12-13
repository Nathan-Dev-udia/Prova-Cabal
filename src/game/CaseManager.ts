import * as THREE from 'three';
import case01Raw from '../data/case_01.json';
import { useGameStore } from '../store/useGameStore';
import type {
  CaseClue,
  CaseData,
  CaseLocation,
  CaseObject,
  TimelineEvent,
} from './caseTypes';
import type { AABB, Interactable } from './types';

export interface InteriorCallbacks {
  onInspectObject: (obj: CaseObject, locationName: string) => void;
  onOpenAlarm: (obj: CaseObject, locationName: string) => void;
  onOpenPc: (obj: CaseObject, locationName: string) => void;
  onOpenWarrant: (obj: CaseObject, locationName: string) => void;
}

/** Manages the active case JSON, location lookup, and data-driven interior object spawning. */
export class CaseManager {
  private readonly caseData: CaseData;

  constructor() {
    this.caseData = case01Raw as CaseData;

    const locationClues = this.caseData.locations.reduce(
      (sum, loc) => sum + loc.objects.filter((obj) => Boolean(obj.clue)).length,
      0
    );
    const totalClues = locationClues + (this.caseData.infopolClue ? 1 : 0);

    useGameStore.getState().initCase({
      title: this.caseData.title,
      summary: this.caseData.summary,
      policeReport: this.caseData.policeReport,
      statements: this.caseData.statements,
      initialTimeline: this.caseData.initialTimeline ?? [],
      infopolRecords: this.caseData.infopolRecords ?? [],
      infopolClue: this.caseData.infopolClue ?? null,
      infopolTimelineEvent: this.caseData.infopolTimelineEvent ?? null,
      warrantConfig: this.caseData.warrantConfig ?? null,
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

  /** Spawns 3D furniture and evidence objects from JSON into the given scene group. */
  public spawnInteriorObjects(
    location: CaseLocation,
    group: THREE.Group,
    obstacles: AABB[],
    interactables: Interactable[],
    callbacks: InteriorCallbacks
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

      const mode = obj.interactionType ?? 'inspect';
      const isInteractive =
        Boolean(obj.clue) ||
        mode === 'alarm' ||
        mode === 'pc' ||
        mode === 'warrant';
      if (!isInteractive) continue;

      const alreadyCollected = obj.clue ? collectedIds.has(obj.clue.id) : false;
      const interactable: Interactable = {
        id: `obj_${obj.id}`,
        x: obj.position.x,
        z: obj.position.z,
        radius: Math.max(obj.size.width, obj.size.depth) / 2 + 1.35,
        prompt:
          mode === 'warrant'
            ? '[E] Sentar na Mesa: Relatório e Mandado'
            : alreadyCollected
              ? `[E] Reexaminar: ${obj.label}`
              : `[E] Examinar: ${obj.label}`,
        onInteract: () => {
          if (mode === 'alarm') {
            callbacks.onOpenAlarm(obj, location.name);
            interactable.prompt = `[E] Reexaminar: ${obj.label}`;
            return;
          }
          if (mode === 'pc') {
            callbacks.onOpenPc(obj, location.name);
            if (useGameStore.getState().pcUnlocked) {
              interactable.prompt = `[E] Reexaminar: ${obj.label}`;
            }
            return;
          }
          if (mode === 'warrant') {
            callbacks.onOpenWarrant(obj, location.name);
            return;
          }

          callbacks.onInspectObject(obj, location.name);
          interactable.prompt = `[E] Reexaminar: ${obj.label}`;
        },
      };

      interactables.push(interactable);
    }
  }

  public static buildClue(obj: CaseObject, locationName: string): CaseClue | undefined {
    if (!obj.clue) return undefined;
    return { ...obj.clue, locationName, objectKind: obj.kind };
  }

  public static getTimelineEvents(obj: CaseObject): TimelineEvent[] {
    return obj.timelineEvents ?? [];
  }

  private buildObjectMesh(obj: CaseObject): THREE.Group {
    const objGroup = new THREE.Group();
    objGroup.position.set(obj.position.x, 0, obj.position.z);

    if (obj.kind === 'body_marker') {
      this.buildBodyMarkerMesh(objGroup, obj);
      return objGroup;
    }

    if (obj.kind === 'window') {
      this.buildWindowMesh(objGroup, obj);
      return objGroup;
    }

    const baseMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(obj.color),
      roughness: obj.kind === 'safe' || obj.kind === 'sink' ? 0.42 : 0.78,
      metalness: obj.kind === 'safe' ? 0.45 : 0.06,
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

    if (obj.clue || obj.kind === 'warrant_desk') {
      const isWarrant = obj.kind === 'warrant_desk';
      const pin = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        new THREE.MeshStandardMaterial({
          color: isWarrant ? 0x38bdf8 : 0xfacc15,
          emissive: isWarrant ? 0x0284c7 : 0xca8a04,
          emissiveIntensity: 0.85,
          roughness: 0.3,
        })
      );
      pin.position.y = obj.size.height + 0.65;
      objGroup.add(pin);
    }

    return objGroup;
  }

  private buildBodyMarkerMesh(objGroup: THREE.Group, obj: CaseObject): void {
    const tapeMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x94a3b8,
      emissiveIntensity: 0.25,
      roughness: 0.7,
    });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.02, 1.05), tapeMat);
    torso.position.y = 0.02;
    objGroup.add(torso);

    const head = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.02, 14),
      tapeMat
    );
    head.position.set(0, 0.02, -0.68);
    objGroup.add(head);

    const card = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.24, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 })
    );
    card.position.set(obj.size.width * 0.45, 0.12, 0.35);
    objGroup.add(card);
  }

  private buildWindowMesh(objGroup: THREE.Group, obj: CaseObject): void {
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.7,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.65,
      roughness: 0.18,
    });

    // Sill + Lintel + Left/Right Jambs framing an open broken hole
    const sill = new THREE.Mesh(
      new THREE.BoxGeometry(obj.size.width, 0.14, obj.size.depth + 0.18),
      frameMat
    );
    sill.position.y = 0.9;
    sill.castShadow = true;
    objGroup.add(sill);

    const lintel = new THREE.Mesh(
      new THREE.BoxGeometry(obj.size.width, 0.14, obj.size.depth + 0.16),
      frameMat
    );
    lintel.position.y = 2.25;
    objGroup.add(lintel);

    const jambGeo = new THREE.BoxGeometry(0.14, 1.35, obj.size.depth + 0.16);
    const leftJamb = new THREE.Mesh(jambGeo, frameMat);
    leftJamb.position.set(-obj.size.width / 2 + 0.07, 1.57, 0);
    objGroup.add(leftJamb);

    const rightJamb = new THREE.Mesh(jambGeo, frameMat);
    rightJamb.position.set(obj.size.width / 2 - 0.07, 1.57, 0);
    objGroup.add(rightJamb);

    // Jagged broken glass teeth clinging inside the frame corners
    const edgeSpikes: { pos: [number, number, number]; rot: [number, number, number]; scale: [number, number, number] }[] = [
      { pos: [-1.02, 2.02, 0], rot: [0, 0, -2.3], scale: [1.4, 1.8, 0.4] },
      { pos: [-1.05, 1.25, 0], rot: [0, 0, -1.3], scale: [1.1, 1.5, 0.4] },
      { pos: [1.02, 1.98, 0], rot: [0, 0, 2.3], scale: [1.4, 1.7, 0.4] },
      { pos: [1.04, 1.18, 0], rot: [0, 0, 1.4], scale: [1.0, 1.4, 0.4] },
      { pos: [-0.45, 1.03, 0], rot: [0, 0, 0.15], scale: [1.0, 1.1, 0.4] },
      { pos: [0.38, 2.12, 0], rot: [0, 0, 3.05], scale: [1.1, 1.2, 0.4] },
    ];
    for (const s of edgeSpikes) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 3), glassMat);
      spike.position.set(s.pos[0], s.pos[1], s.pos[2]);
      spike.rotation.set(s.rot[0], s.rot[1], s.rot[2]);
      spike.scale.set(s.scale[0], s.scale[1], s.scale[2]);
      objGroup.add(spike);
    }

    // Scattered broken glass shards outside on the backyard (-Z)
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.15,
    });
    const shardOffsets: [number, number, number][] = [
      [-0.6, -1.2, 0.3],
      [-0.1, -1.5, -0.5],
      [0.35, -1.05, 0.8],
      [0.75, -1.45, -0.2],
      [0.05, -1.85, 0.4],
    ];
    for (const [sx, sz, rot] of shardOffsets) {
      const shard = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.04, 3),
        shardMat
      );
      shard.position.set(sx, 0.03, sz);
      shard.rotation.y = rot;
      objGroup.add(shard);
    }

    const pin = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xca8a04,
        emissiveIntensity: 0.75,
        roughness: 0.3,
      })
    );
    pin.position.y = 2.55;
    objGroup.add(pin);
  }

  private addKindDetails(objGroup: THREE.Group, obj: CaseObject): void {
    const accentMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.4,
      metalness: 0.6,
    });

    switch (obj.kind) {
      case 'alarm': {
        const screen = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.34, 0.06),
          new THREE.MeshStandardMaterial({
            color: 0x0ea5e9,
            emissive: 0x0284c7,
            emissiveIntensity: 0.85,
          })
        );
        screen.position.set(0, obj.size.height * 0.74, -obj.size.depth / 2 - 0.02);
        objGroup.add(screen);
        break;
      }
      case 'pc': {
        const monitor = new THREE.Mesh(
          new THREE.BoxGeometry(0.85, 0.55, 0.08),
          new THREE.MeshStandardMaterial({
            color: 0x0f172a,
            roughness: 0.4,
          })
        );
        monitor.position.set(0, obj.size.height + 0.32, -0.22);
        monitor.castShadow = true;
        objGroup.add(monitor);

        const screenGlow = new THREE.Mesh(
          new THREE.PlaneGeometry(0.75, 0.44),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0284c7,
            emissiveIntensity: 0.9,
          })
        );
        screenGlow.position.set(0, obj.size.height + 0.32, -0.17);
        objGroup.add(screenGlow);

        const keyboard = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.04, 0.22),
          accentMat
        );
        keyboard.position.set(0, obj.size.height + 0.02, 0.22);
        objGroup.add(keyboard);
        break;
      }
      case 'painting': {
        const canvas = new THREE.Mesh(
          new THREE.BoxGeometry(obj.size.width - 0.24, obj.size.height - 0.24, 0.06),
          new THREE.MeshStandardMaterial({
            color: 0xfef3c7,
            roughness: 0.7,
          })
        );
        canvas.position.set(0, obj.size.height / 2 + 0.45, 0.12);
        objGroup.add(canvas);
        break;
      }
      case 'statuette': {
        const bronze = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.24, 0.65, 10),
          new THREE.MeshStandardMaterial({
            color: 0xd97706,
            metalness: 0.7,
            roughness: 0.35,
          })
        );
        bronze.position.set(0, obj.size.height + 0.32, 0);
        bronze.castShadow = true;
        objGroup.add(bronze);

        const darkStain = new THREE.Mesh(
          new THREE.CylinderGeometry(0.25, 0.25, 0.06, 10),
          new THREE.MeshStandardMaterial({
            color: 0x7f1d1d,
            roughness: 0.65,
          })
        );
        darkStain.position.set(0, obj.size.height + 0.04, 0);
        objGroup.add(darkStain);
        break;
      }
      case 'sink': {
        const basin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.22, 0.12, 14),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 })
        );
        basin.position.set(0, obj.size.height + 0.04, 0);
        objGroup.add(basin);

        const faucet = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.24, 0.18),
          accentMat
        );
        faucet.position.set(0, obj.size.height + 0.14, -0.34);
        objGroup.add(faucet);

        const drainRing = new THREE.Mesh(
          new THREE.RingGeometry(0.06, 0.18, 16),
          new THREE.MeshStandardMaterial({
            color: 0x7f1d1d,
            side: THREE.DoubleSide,
            roughness: 0.5,
          })
        );
        drainRing.rotation.x = -Math.PI / 2;
        drainRing.position.set(0, obj.size.height + 0.11, 0);
        objGroup.add(drainRing);
        break;
      }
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
      case 'trash': {
        const bag = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.42, 0),
          new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.55 })
        );
        bag.position.set(0, obj.size.height + 0.15, 0);
        bag.castShadow = true;
        objGroup.add(bag);
        break;
      }
      case 'mailbox': {
        const note = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 0.03, 0.32),
          new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 })
        );
        note.position.set(0, obj.size.height + 0.02, 0);
        note.rotation.y = 0.25;
        objGroup.add(note);
        break;
      }
      case 'warrant_desk': {
        // Precinct monitor
        const monitor = new THREE.Mesh(
          new THREE.BoxGeometry(0.75, 0.5, 0.08),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
        );
        monitor.position.set(-0.55, obj.size.height + 0.28, -0.25);
        monitor.castShadow = true;
        objGroup.add(monitor);

        // Case dossier & warrant sheet
        const dossier = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 0.04, 0.48),
          new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 })
        );
        dossier.position.set(0.35, obj.size.height + 0.02, 0.12);
        dossier.rotation.y = -0.12;
        objGroup.add(dossier);

        // Desk lamp
        const lampBase = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.16, 0.38, 10),
          new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.4 })
        );
        lampBase.position.set(1.1, obj.size.height + 0.19, -0.2);
        objGroup.add(lampBase);
        break;
      }
    }
  }
}
