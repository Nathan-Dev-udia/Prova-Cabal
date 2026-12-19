export type ClueCategory = 'physical' | 'digital' | 'document' | 'observation';

/** Papel ou visor legível no exame; a descrição da pista não repete o conteúdo. */
export interface ClueDocument {
  heading: string;
  lines: string[];
}

export interface CaseClue {
  id: string;
  title: string;
  description: string;
  category: ClueCategory;
  locationName: string;
  document?: ClueDocument;
}

export interface CaseStatement {
  id: string;
  author: string;
  role: string;
  receivedAt: string;
  text: string;
}

export type CaseDay = 'sex' | 'sab' | 'dom' | 'seg' | 'ter';

export type SmsKind = 'mission' | 'info';

export interface DispatchSms {
  sender: string;
  time: string;
  address: string;
  preview: string;
  kind?: SmsKind;
  waypoint?: { x: number; z: number; label: string };
}

/** Horário como aparece na fonte, mesmo que o relógio dela esteja errado. */
export interface TimelineEvent {
  id: string;
  day: CaseDay;
  time: string;
  description: string;
  source: string;
}

export interface AlarmLogEntry {
  time: string;
  event: string;
}

export interface AlarmSensor {
  label: string;
  status: string;
  tone: 'ok' | 'alert';
}

export interface PcSheet {
  filename: string;
  title: string;
  columns: string[];
  rows: string[][];
  total: string;
  footnote: string;
}

export interface PcConfig {
  hint?: string;
  password: string;
  emails: PcEmail[];
  notes: string[];
  sheet: PcSheet;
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
  clue?: CaseClue;
  timelineEvents?: TimelineEvent[];
}

export interface CaseEmailAttachment {
  id: string;
  filename: string;
  title: string;
  sections: {
    heading: string;
    subheading?: string;
    body: string;
  }[];
  /** Registrada ao abrir o anexo. */
  clue?: CaseClue;
  timelineEvents?: TimelineEvent[];
}

/** E-mail que chega ao telefone quando todas as pistas exigidas forem coletadas. */
export interface CaseEmail {
  id: string;
  requiresClueIds: string[];
  sender: string;
  subject: string;
  subtitle: string;
  time: string;
  body: string;
  attachments?: CaseEmailAttachment[];
}

export interface InteriorWall {
  x: number;
  z: number;
  width: number;
  depth: number;
  height?: number;
}

export type CctvSceneType =
  | 'lucas_arrive'
  | 'lucas_leave'
  | 'sedan_arrive'
  | 'sedan_leave'
  | 'hatch_arrive'
  | 'clara_flee'
  | 'back_gate'
  | 'back_window';

export interface CctvEvent {
  id: string;
  cameraId: string;
  /** Minute of day (e.g. 19*60+5 = 1145 for 19:05). */
  startMin: number;
  /** Duration in minutes (e.g. 2). */
  durationMin: number;
  scene: CctvSceneType;
  plate?: string;
  /** Short neutral caption shown only when viewing that timestamp. */
  caption: string;
  timelineEvent: TimelineEvent;
}

export interface CctvCamera {
  id: string;
  label: string;
  locationLabel: string;
}

export interface CctvConfig {
  dateLabel: string;
  startMin: number;
  endMin: number;
  cameras: CctvCamera[];
  events: CctvEvent[];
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
  | 'body'
  | 'answering_machine'
  | 'trash'
  | 'mailbox'
  | 'cctv'
  | 'warrant_desk';

export interface CaseObject {
  id: string;
  label: string;
  kind: CaseObjectKind;
  position: { x: number; y?: number; z: number };
  size: { width: number; height: number; depth: number };
  color: string;
  collidable: boolean;
  interactionType?: 'inspect' | 'alarm' | 'pc' | 'cctv' | 'warrant';
  clue?: Omit<CaseClue, 'locationName'>;
  timelineEvents?: TimelineEvent[];
  alarmLogs?: AlarmLogEntry[];
  alarmSensors?: AlarmSensor[];
  /** Diferença do relógio da central para o horário oficial, em minutos. */
  alarmClockOffsetMin?: number;
  pcConfig?: PcConfig;
  cctvConfig?: CctvConfig;
}

export type MusicThemeId = 'precinct' | 'casa_14' | 'casa_18' | 'investigation_default';

export interface LocationMusicSpec {
  /** Tema procedural embutido (Web Audio), usado por padrão ou como fallback se `trackUrl` falhar. */
  themeId?: MusicThemeId;
  /** Caminho opcional de arquivo de áudio em `public/audio/...` (ex.: `/audio/vitima_01.ogg`). */
  trackUrl?: string;
  /** Multiplicador de volume do tema (0 a 1, padrão 1). */
  volume?: number;
}

export interface CaseLocation {
  id: string;
  name: string;
  locationKind?: 'crime_scene' | 'precinct';
  music?: LocationMusicSpec;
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
  /** A opção só aparece depois que esta pista for coletada. */
  requiresClueId?: string;
}

export interface WarrantField {
  id: string;
  label: string;
  mandatory: boolean;
  points: number;
  options: WarrantOption[];
  validOptionIds: string[];
}

export interface WarrantConfig {
  heading?: string;
  mandatoryHeading?: string;
  approvedStamp?: string;
  deniedStamp?: string;
  approvedMessage?: string;
  submitLabel?: string;
  fields: WarrantField[];
  /** Desfecho mostrado quando o mandado é aprovado. */
  epilogue: string[];
}

export interface CaseData {
  id: string;
  year: number;
  title: string;
  summary: string;
  startLocationId?: string;
  dispatchSms?: DispatchSms;
  dossierSubject?: string;
  dossierBody?: string;
  boSubheading?: string;
  policeReport: string;
  statements: CaseStatement[];
  initialTimeline: TimelineEvent[];
  infopolRecords: InfopolRecord[];
  dossierAttachments?: CaseEmailAttachment[];
  emails?: CaseEmail[];
  warrantConfig?: WarrantConfig;
  locations: CaseLocation[];
}
