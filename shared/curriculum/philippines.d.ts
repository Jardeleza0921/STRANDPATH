export interface CurriculumSource {
  id: string;
  title: string;
  agency: string;
  url: string;
  issued: string | null;
  verified: string;
}

export interface ElectiveCluster {
  id: string;
  name: string;
  focus: string;
  electives: string[];
  trackId?: string;
  trackName?: string;
}

export interface SHSCluster extends ElectiveCluster {
  trackId: string;
  trackName: string;
}

export interface SHSTrack {
  id: string;
  name: string;
  short: string;
  summary: string;
  sourceId: string;
  effectiveFrom: string;
  clusters: ElectiveCluster[];
}

export interface LegacyStrandRecord {
  slug: string;
  name: string;
  legacyTrack: string;
  status: string;
  relatedAcademicClusters: string[];
  relatedTechProClusters: string[];
  relationship: string;
  note: string;
}

export interface TransitionRule {
  id: string;
  appliesTo: string;
  gradeLevel: string;
  curriculum: string;
  detail: string;
  sourceId: string;
}

export interface ResolvedCurriculum {
  curriculum: string;
  label: string;
  reason: string;
  source: CurriculumSource;
  confidence: string;
}

export const CURRICULUM_VERSION: string;
export const SOURCES: Record<string, CurriculumSource>;
export const TRACKS: SHSTrack[];
export const JUNIOR_HIGH: {
  id: string;
  name: string;
  summary: string;
  sourceId: string;
  phaseIn: { gradeLevel: string; schoolYear: string }[];
  strandsNote: string;
};
export const TRANSITION: { schoolYear: string; rules: TransitionRule[] };
export const LEGACY_STRANDS: LegacyStrandRecord[];
export const TRACK_COMPARISON: {
  academic: { purpose: string; structure: string; doesNotDecide: string };
  techpro: { purpose: string; structure: string; doesNotDecide: string };
  shared: string[];
};
export const CURRICULUM_NOTES: string[];
export function listClusters(options?: { trackId?: string | null }): SHSCluster[];
export function getCluster(clusterId: string): SHSCluster | null;
export function getTrack(trackId: string): SHSTrack | null;
export function legacyStrand(slug: string): LegacyStrandRecord | null;
export function resolveShsCurriculum(input: {
  gradeLevel?: string;
  schoolYear?: string;
  pilotSchool?: boolean;
}): ResolvedCurriculum;
