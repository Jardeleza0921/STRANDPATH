export interface KnowledgeDocument {
  id: string;
  type: string;
  title: string;
  text: string;
  url: string | null;
  sourceId: string | null;
  meta: Record<string, unknown>;
}

export interface KnowledgeStats {
  version: string;
  documents: number;
  byType: Record<string, number>;
  curriculumSources: {
    id: string;
    title: string;
    agency: string;
    url: string;
    issued: string | null;
    verified: string;
  }[];
}

export const KNOWLEDGE_VERSION: string;
export function buildKnowledgeDocuments(): KnowledgeDocument[];
export function knowledgeStats(): KnowledgeStats;
