import case01Raw from '../data/case_01.json';
import case02Raw from '../data/case_02.json';
import casePrologoRaw from '../data/case_prologo.json';
import { useGameStore } from '../store/useGameStore';
import type {
  CaseClue,
  CaseData,
  CaseLocation,
  CaseObject,
  TimelineEvent,
} from './caseTypes';
import type { AABB, Interactable } from './types';

const AVAILABLE_CASES: Record<string, CaseData> = {
  case_prologo: casePrologoRaw as CaseData,
  case_01: case01Raw as CaseData,
  case_02: case02Raw as CaseData,
};

export interface InteriorCallbacks {
  onInspectObject: (obj: CaseObject, locationName: string) => void;
  onOpenAlarm: (obj: CaseObject, locationName: string) => void;
  onOpenPc: (obj: CaseObject, locationName: string) => void;
  onOpenCctv: (obj: CaseObject, locationName: string) => void;
  onOpenWarrant: (obj: CaseObject, locationName: string) => void;
}

/** Manages the active case JSON, location lookup, and data-driven interior object registration. */
export class CaseManager {
  private caseData: CaseData;

  constructor(initialCaseId = 'case_prologo') {
    this.caseData = AVAILABLE_CASES[initialCaseId] ?? AVAILABLE_CASES.case_prologo;
    this.syncStore();
  }

  public loadCase(caseId: string): void {
    const next = AVAILABLE_CASES[caseId];
    if (!next) return;
    this.caseData = next;
    this.syncStore();
  }

  private syncStore(): void {
    useGameStore.getState().initCase({
      id: this.caseData.id,
      title: this.caseData.title,
      summary: this.caseData.summary,
      dossierSubject: this.caseData.dossierSubject,
      dossierBody: this.caseData.dossierBody,
      boSubheading: this.caseData.boSubheading,
      policeReport: this.caseData.policeReport,
      statements: this.caseData.statements,
      initialTimeline: this.caseData.initialTimeline ?? [],
      infopolRecords: this.caseData.infopolRecords ?? [],
      dossierAttachments: this.caseData.dossierAttachments ?? [],
      emails: this.caseData.emails ?? [],
      dispatchSms: this.caseData.dispatchSms,
      warrantConfig: this.caseData.warrantConfig ?? null,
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
        const objY = Math.max(0, obj.position.y ?? 0);
        obstacles.push({
          minX: obj.position.x - obj.size.width / 2,
          maxX: obj.position.x + obj.size.width / 2,
          minZ: obj.position.z - obj.size.depth / 2,
          maxZ: obj.position.z + obj.size.depth / 2,
          minY: objY,
          maxY: objY + obj.size.height + 0.5,
        });
      }

      const mode = obj.interactionType ?? 'inspect';
      const isInteractive =
        Boolean(obj.clue) ||
        mode === 'alarm' ||
        mode === 'pc' ||
        mode === 'cctv' ||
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
          if (mode === 'cctv') {
            callbacks.onOpenCctv(obj, location.name);
            interactable.prompt = `[E] Reexaminar: ${obj.label}`;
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
    return { ...obj.clue, locationName };
  }

  public static getTimelineEvents(obj: CaseObject): TimelineEvent[] {
    return obj.timelineEvents ?? [];
  }
}
