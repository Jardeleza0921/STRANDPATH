/**
 * Public curriculum and career data, plus the local guidance agent.
 *
 * The agent runs in-process. This route does not call any external AI service
 * and does not store the question or the answer.
 */

import { HttpError } from '../router.js';
import { get } from '../db.js';
import {
  CAREERS,
  CAREER_CATEGORIES,
  DIRECTORY_COUNTS,
  DIRECTORY_DISCLAIMER,
  DIRECTORY_UPDATED,
  DIRECTORY_VERSION,
  searchCareers
} from '../../shared/careers/directory.js';
import {
  CURRICULUM_NOTES,
  CURRICULUM_VERSION,
  JUNIOR_HIGH,
  LEGACY_STRANDS,
  SOURCES,
  TRACKS,
  TRANSITION,
  listClusters,
  resolveShsCurriculum
} from '../../shared/curriculum/philippines.js';
import { AGENT_INDEX_STATS, AGENT_INFO, askAgent } from '../../shared/agent/agent.js';
import { knowledgeStats } from '../../shared/agent/knowledge.js';

const parseJson = (value, fallback) => {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

function profileContext(db, user) {
  const row = get(db, 'SELECT * FROM profiles WHERE user_id = ?', user.id);
  const latest = get(
    db,
    "SELECT result FROM assessments WHERE user_id = ? AND status = 'submitted' ORDER BY submitted_at DESC, id DESC LIMIT 1",
    user.id
  );
  const result = latest ? parseJson(latest.result, null) : null;
  return {
    interests: row?.interests ?? null,
    strengths: row?.strengths ?? null,
    goals: row?.goals ?? null,
    careerInterest: row?.career_interest ?? null,
    ranked: result?.ranked ?? [],
    development: result?.development ?? []
  };
}

export function registerKnowledgeRoutes(router, { db }) {
  router.get('/api/curriculum', async ({ query }) => ({
    body: {
      version: CURRICULUM_VERSION,
      tracks: TRACKS,
      clusters: listClusters(),
      legacyStrands: LEGACY_STRANDS,
      juniorHigh: JUNIOR_HIGH,
      transition: TRANSITION,
      sources: Object.values(SOURCES),
      notes: CURRICULUM_NOTES,
      resolved:
        query.get('grade') || query.get('schoolYear') || query.get('pilot')
          ? resolveShsCurriculum({
              gradeLevel: query.get('grade') ?? undefined,
              schoolYear: query.get('schoolYear') ?? undefined,
              pilotSchool: query.get('pilot') === 'true'
            })
          : null
    }
  }));

  router.get('/api/careers/directory', async ({ query }) => {
    const filtered = searchCareers({
      query: query.get('q') ?? '',
      category: query.get('category'),
      cluster: query.get('cluster'),
      legacyStrand: query.get('strand')
    });
    return {
      body: {
        version: DIRECTORY_VERSION,
        updated: DIRECTORY_UPDATED,
        careers: filtered,
        categories: CAREER_CATEGORIES,
        counts: DIRECTORY_COUNTS,
        disclaimer: DIRECTORY_DISCLAIMER
      }
    };
  });

  router.get('/api/careers/directory/:id', async ({ params }) => {
    const career = CAREERS.find((record) => record.id === params.id);
    if (!career) throw new HttpError(404, 'Career record not found');
    return { body: { career } };
  });

  router.get('/api/knowledge/status', async () => ({
    body: {
      agent: AGENT_INFO,
      index: AGENT_INDEX_STATS,
      knowledge: knowledgeStats(),
      directory: { version: DIRECTORY_VERSION, updated: DIRECTORY_UPDATED, ...DIRECTORY_COUNTS },
      curriculum: { version: CURRICULUM_VERSION, tracks: TRACKS.length, clusters: listClusters().length },
      note: 'The agent runs in this process. No question is sent to an external AI service or stored by this route.'
    }
  }));

  router.post(
    '/api/agent/ask',
    async ({ user, body }) => {
      const question = typeof body?.question === 'string' ? body.question.trim() : '';
      if (question.length < 3) throw new HttpError(400, 'Ask a question with at least three characters.');
      if (question.length > 500) throw new HttpError(400, 'Keep the question under 500 characters.');
      const reply = askAgent({ question, profile: profileContext(db, user) });
      return {
        body: {
          ...reply,
          privacy: 'Your question is answered inside STRANDPATH. It is not sent to an external AI service and this route does not store it.'
        }
      };
    },
    { auth: true }
  );
}
