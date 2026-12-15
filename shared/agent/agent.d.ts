export interface Citation {
  title: string;
  type: string;
  url: string | null;
  sourceId: string | null;
}

export interface RetrievedRecord {
  id: string;
  title: string;
  type: string;
  score: number;
}

export interface AgentReply {
  ok: boolean;
  question?: string;
  intent: string;
  intentLabel: string;
  intentConfidence: number;
  confidence: number;
  needsClarification: boolean;
  answer: string[];
  citations: Citation[];
  retrieved: RetrievedRecord[];
  followUps: string[];
  limitation: string | null;
  agent: {
    name: string;
    version: string;
    method: string;
    classifierVersion: string;
    knowledgeVersion: string;
    inference: string;
    externalRequests: number;
  };
}

export interface StudentProfileContext {
  interests?: string | null;
  strengths?: string | null;
  goals?: string | null;
  careerInterest?: string | null;
  ranked?: { slug: string; code: string; name?: string; score: number; level?: string; explanation?: string }[];
  development?: { label: string; description?: string; developing?: string }[];
  /** Saved improvement programme progress and evaluation scores. */
  programme?: {
    name: string;
    status: string;
    progress: { completed: number; total: number; percent: number; awaitingReview?: number };
    activities: {
      id: number;
      title: string;
      status: string;
      score?: { percent: number; score: number; maxScore: number } | null;
      evaluationStatus?: string | null;
      strengths?: string[];
      missing?: string[];
      improvements?: string[];
      reviewRequired?: boolean;
    }[];
  } | null;
}

export interface CareerRecommendation {
  career: import('../careers/directory.js').CareerRecord;
  score: number;
  similarity: number;
  reasons: string[];
  linkedStrands: string[];
}

export const AGENT_INFO: AgentReply['agent'];
export const AGENT_EXAMPLES: string[];
export const AGENT_PROMPT_IDEAS: string[];
export const AGENT_INDEX_STATS: {
  documents: number;
  vocabulary: number;
  careers: number;
  intents: number;
};
export function askAgent(input: { question: string; profile?: StudentProfileContext | null }): AgentReply;
export function recommendCareers(
  profile?: StudentProfileContext | null,
  options?: { question?: string; limit?: number }
): CareerRecommendation[];
