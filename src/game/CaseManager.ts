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

/** Manages the active case JSON, location lookup, and data-driven interior object registration. */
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

  /** Registers AABB obstacles and interactive triggers for interior objects from JSON. */
  public registerInteriorObjects(
    location: CaseLocation,
    obstacles: AABB[],
    interactables: Interactable[],
    callbacks: InteriorCallbacks
  ): void {
    const collectedIds = new Set(
      useGameStore.getState().collectedClues.map((c) => c.id)
    );

    for (const obj of location.objects) {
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
}
