export type ClueCategory = 'physical' | 'digital' | 'document' | 'observation';

export interface CaseClue {
  id: string;
  title: string;
  description: string;
  category: ClueCategory;
  locationName: string;
  objectKind?: CaseObjectKind;
}

export interface CaseStatement {
  id: string;
  author: string;
  role: string;
  receivedAt: string;
  text: string;
}

export interface TimelineEvent {
  id: string;
  time: string;
  description: string;
  source: string;
}

export interface AlarmLogEntry {
  time: string;
  event: string;
}

export interface PcEmail {
  from: string;
  to: string;
  time: string;
  subject: string;
  body: string;
  attachment?: {
    title: string;
    summary: string;
  };
}

export interface InfopolRecord {
  plate: string;
  vehicle: string;
  owner: string;
  status: string;
  notes: string;
}

export interface InteriorWall {
  x: number;
  z: number;
  width: number;
  depth: number;
  height?: number;
}

export type CaseObjectKind =
  | 'desk'
  | 'drawer'
  | 'safe'
  | 'papers'
  | 'table'
  | 'cabinet'
  | 'alarm'
  | 'pc'
  | 'painting'
  | 'statuette'
  | 'window'
  | 'sink'
  | 'body_marker'
  | 'trash'
  | 'mailbox'
  | 'warrant_desk';

export interface CaseObject {
  id: string;
  label: string;
  kind: CaseObjectKind;
  position: { x: number; z: number };
  size: { width: number; height: number; depth: number };
  color: string;
  collidable: boolean;
  interactionType?: 'inspect' | 'alarm' | 'pc' | 'warrant';
  clue?: Omit<CaseClue, 'locationName'>;
  timelineEvents?: TimelineEvent[];
  alarmLogs?: AlarmLogEntry[];
  pcConfig?: {
    hint: string;
    password: string;
    emails: PcEmail[];
  };
}

export interface CaseLocation {
  id: string;
  name: string;
  locationKind?: 'crime_scene' | 'precinct';
  streetBuildingIndex: number;
  roomSize: { width: number; depth: number };
  spawnPoint: { x: number; z: number };
  exitDoor: { x: number; z: number };
  interiorWalls?: InteriorWall[];
  objects: CaseObject[];
}

export interface WarrantOption {
  id: string;
  label: string;
}

export interface WarrantConfig {
  suspects: WarrantOption[];
  crimeNatures: WarrantOption[];
  alibiProofs: WarrantOption[];
  weapons: WarrantOption[];
  motives: WarrantOption[];
  stagingProofs: WarrantOption[];
  solution: {
    suspectId: string;
    crimeNatureId: string;
    validAlibiProofIds: string[];
    weaponId: string;
    motiveId: string;
    validStagingProofIds: string[];
  };
}

export interface CaseData {
  id: string;
  year: number;
  title: string;
  summary: string;
  policeReport: string;
  statements: CaseStatement[];
  initialTimeline: TimelineEvent[];
  infopolRecords: InfopolRecord[];
  infopolClue?: CaseClue;
  infopolTimelineEvent?: TimelineEvent;
  warrantConfig?: WarrantConfig;
  locations: CaseLocation[];
}
