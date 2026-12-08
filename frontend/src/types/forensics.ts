// SPDX-License-Identifier: Apache-2.0

export interface DesktopStatus {
  version: string;
  platform: string;
  architecture: string;
  sqlite_version: string;
}

export type RuntimeCheck =
  | { state: 'idle' }
  | { state: 'running' }
  | { state: 'passed'; status: DesktopStatus }
  | { state: 'failed'; detail: string };

export type ThemeMode = 'dark' | 'light';
export type DensityMode = 'comfortable' | 'compact';
export type MotionPreference = 'system' | 'reduced';
export type ViewStateMode = 'populated' | 'loading' | 'empty' | 'error';

export type NavSectionId =
  | 'overview'
  | 'evidence'
  | 'analysis'
  | 'hex'
  | 'artifacts'
  | 'timeline'
  | 'jobs'
  | 'reports';

export interface NavItem {
  id: NavSectionId;
  label: string;
  shortLabel: string;
  blueprintRef: string;
  description: string;
}

export type SemanticTone =
  | 'verified'
  | 'planned'
  | 'warning'
  | 'error'
  | 'running'
  | 'observation'
  | 'inference'
  | 'examiner';

export interface SyntheticCase {
  caseId: string;
  title: string;
  examiner: string;
  scope: string;
  status: 'Active Prototype' | 'Frozen Snapshot (Synthetic)';
  createdUtc: string;
  timezoneBasis: string;
  caseDbPath: string;
  derivedDir: string;
  exportsDir: string;
}

export interface SyntheticEvidenceItem {
  evidenceId: string;
  label: string;
  sourceType: 'RAW/DD Image' | 'Single-segment E01' | 'Simulated NTFS Image';
  acquisitionMethod: string;
  sourcePath: string;
  sizeBytes: number;
  mediaSizeBytes?: number;
  sectorSize: number;
  sha256: string | null;
  md5Legacy: string | null;
  readErrors: number | null;
  examiner: string;
}

export interface CustodyEvent {
  seq: number;
  utcTimestamp: string;
  actor: string;
  action: string;
  targetId: string;
  priorHashPrefix: string;
  eventHashPrefix: string;
}

export interface EvidenceTreeNode {
  id: string;
  label: string;
  kind: 'image' | 'partition' | 'folder' | 'module';
  meta: string;
  children?: EvidenceTreeNode[];
}

export interface SyntheticFileRecord {
  recordId: string;
  treeNodeId: string;
  name: string;
  path: string;
  category: 'Document' | 'System' | 'Deleted' | 'Executable' | 'Browser DB';
  allocation: 'Allocated' | 'Deleted (Metadata)';
  sizeBytes: number;
  lbaStart: number;
  byteOffset: string;
  modifiedRaw: string;
  modifiedUtc: string | null;
  timezoneNote: string;
  sha256: string | null;
  signatureMatch: 'Match' | 'Mismatch' | 'Unverified';
  parserVersion: string;
  epistemicKind: 'observation' | 'inference';
  rawSummary: string;
}

export interface HexWindow {
  id: string;
  label: string;
  sourceName: string;
  startOffset: number;
  signatureLabel: string;
  lines: {
    offset: string;
    hex: string[];
    annotation?: string;
  }[];
}

export interface WindowsArtifactRow {
  id: string;
  family: 'Prefetch' | 'USBSTOR' | 'EVTX' | 'LNK';
  item: string;
  rawTimestamp: string;
  utcTimestamp: string;
  precisionNote: string;
  locator: string;
  parser: string;
  interpretationNote: string;
}

export interface BrowserArtifactRow {
  id: string;
  browser: 'Edge' | 'Chrome' | 'Firefox';
  tableKind: 'History' | 'Downloads' | 'Bookmarks';
  urlOrTarget: string;
  detail: string;
  walState: 'Copied DB + WAL' | 'Main DB Only';
  utcTimestamp: string;
  locator: string;
}

export interface MemoryProcessRow {
  pid: number;
  ppid: number;
  imageName: string;
  commandLine: string;
  status: 'Active' | 'Terminated (Synthetic)';
  symbolState: string;
}

export interface NetworkFlowRow {
  frameRange: string;
  protocol: 'DNS' | 'TLS' | 'HTTP' | 'ARP';
  src: string;
  dst: string;
  summary: string;
  utcTimestamp: string;
}

export interface TimelineEventRow {
  eventId: string;
  utcTimestamp: string | null;
  rawTimestamp: string;
  timezoneBasis: string;
  precision: 'Seconds' | 'Milliseconds' | 'Two-second resolution';
  sourceModule: string;
  actorOrEntity: string;
  description: string;
  locator: string;
  epistemicKind: 'observation' | 'inference' | 'examiner';
  caveat?: string;
}

export interface JobItem {
  jobId: string;
  attempt: number;
  taskName: string;
  worker: string;
  target: string;
  destination: string;
  status: 'queued' | 'running' | 'succeeded' | 'partial' | 'failed' | 'cancelled';
  progressPct: number;
  processedBytes: number;
  totalBytes: number;
  readErrors: number;
  startedUtc: string;
  exitCode: number | null;
  stderrSummary: string;
}

export interface EngineReadinessRow {
  name: string;
  role: string;
  phase: string;
  status: 'Verified Smoke' | 'Pending Trial' | 'Held (License/Runtime)';
  licenseNote: string;
}
