export type ClueCategory = 'physical' | 'document' | 'observation';

export interface CaseClue {
  id: string;
  title: string;
  description: string;
  category: ClueCategory;
  locationName: string;
}

export interface CaseStatement {
  id: string;
  author: string;
  role: string;
  text: string;
}

export type CaseObjectKind = 'desk' | 'drawer' | 'safe' | 'papers' | 'table' | 'cabinet';

export interface CaseObject {
  id: string;
  label: string;
  kind: CaseObjectKind;
  position: { x: number; z: number };
  size: { width: number; height: number; depth: number };
  color: string;
  collidable: boolean;
  clue?: Omit<CaseClue, 'locationName'>;
}

export interface CaseLocation {
  id: string;
  name: string;
  streetBuildingIndex: number;
  roomSize: { width: number; depth: number };
  spawnPoint: { x: number; z: number };
  exitDoor: { x: number; z: number };
  objects: CaseObject[];
}

export interface CaseData {
  id: string;
  title: string;
  summary: string;
  statements: CaseStatement[];
  locations: CaseLocation[];
}
