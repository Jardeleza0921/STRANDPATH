/**
 * STRANDPATH's built-in guidance agent.
 *
 * Everything runs in this process: a Naive Bayes intent classifier trained on
 * the project's labelled examples, a TF-IDF retrieval index over the curated
 * knowledge base, and template composition grounded in the retrieved records.
 * There is no external AI service and no network request.
 *
 * The agent explains possibilities. It does not decide a learner's track, does
 * not replace a guidance counselor, and does not invent requirements.
 */

import { buildTfidfIndex } from '../ml/vectorizer.js';
import { CLASSIFIER_VERSION, predict, trainClassifier } from '../ml/classifier.js';
import { INTENT_TRAINING, INTENTS } from '../ml/intents.js';
import { KNOWLEDGE_VERSION, buildKnowledgeDocuments } from './knowledge.js';
import { CAREERS, CAREER_CATEGORIES, careerById, categoryLabel, searchCareers } from '../careers/directory.js';
import {
  LEGACY_STRANDS,
  TRACK_COMPARISON,
  TRACKS,
  getCluster,
  listClusters
} from '../curriculum/philippines.js';
import { tokenize } from '../text-analysis.js';

export const AGENT_INFO = {
  name: 'STRANDPATH Guide',
  version: 'guide-1.0.0',
  method: 'local-tfidf-retrieval + multinomial-naive-bayes-intent',
  classifierVersion: CLASSIFIER_VERSION,
  knowledgeVersion: KNOWLEDGE_VERSION,
  inference: 'local',
  externalRequests: 0
};

const CAREER_TEXT = (career) =>
  [
    career.title,
    career.description,
    categoryLabel(career.category),
    ...career.skills,
    ...career.interests,
    ...career.collegePrograms,
    ...career.tesda,
    ...career.academicClusters,
    ...career.techProClusters,
    ...career.legacyStrands,
    ...career.responsibilities,
    ...career.entryRoutes,
    ...career.settings
  ].join(' ');

const documents = buildKnowledgeDocuments();
const kbIndex = buildTfidfIndex(documents);
const intentModel = trainClassifier(INTENT_TRAINING);
const careerIndex = buildTfidfIndex(CAREERS.map((career) => ({ id: career.id, title: career.title, text: CAREER_TEXT(career) })));
const careerByIdMap = new Map(CAREERS.map((career) => [career.id, career]));

export const AGENT_INDEX_STATS = {
  documents: documents.length,
  vocabulary: kbIndex.vocabularySize,
  careers: CAREERS.length,
  intents: intentModel.labels.length
};

const unique = (list) => [...new Set(list.filter(Boolean))];

function profileText(profile, question = '') {
  if (!profile) return String(question ?? '');
  return [
    profile.interests,
    profile.strengths,
    profile.goals,
    profile.careerInterest,
    question,
    ...(profile.ranked ?? []).slice(0, 2).map((row) => `${row.code} ${row.name ?? ''}`)
  ]
    .filter(Boolean)
    .join(' ');
}

/**
 * Rank careers for a student profile. The score blends text similarity with the
 * student's own assessment alignment. It is described as fit for exploration,
 * never as a probability of success.
 */
export function recommendCareers(profile = null, { question = '', limit = 5 } = {}) {
  const text = profileText(profile, question);
  const ranked = Array.isArray(profile?.ranked) ? profile.ranked : [];
  const topRanked = ranked.length ? Math.max(...ranked.map((row) => Number(row.score) || 0), 1) : 1;
  const textHits = new Map(careerIndex.search(text, { limit: CAREERS.length }).map((hit) => [hit.document.id, hit.score]));
  const maxHit = Math.max(0, ...textHits.values());

  const scored = CAREERS.map((career) => {
    const similarity = textHits.get(career.id) ?? 0;
    const normalised = maxHit ? similarity / maxHit : 0;
    const linked = ranked.filter((row) => career.legacyStrands.includes(row.slug));
    const strandFit = linked.length
      ? Math.max(...linked.map((row) => (Number(row.score) || 0) / topRanked))
      : 0;
    const score = Number((normalised * 0.7 + strandFit * 0.3).toFixed(3));

    const careerTokens = new Set(tokenize(CAREER_TEXT(career)));
    const matched = unique(tokenize(text))
      .filter((token) => careerTokens.has(token))
      .slice(0, 5);

    const reasons = [];
    if (matched.length) reasons.push(`Your words “${matched.join('”, “')}” appear in this career record`);
    if (linked.length) {
      reasons.push(
        `It connects to your assessment match ${linked
          .slice(0, 2)
          .map((row) => `${row.code} (${Math.round(Number(row.score) || 0)}%)`)
          .join(' and ')}`
      );
    }
    if (!reasons.length) reasons.push('It is part of the directory and can be explored like any other record');

    return { career, score, reasons, similarity: Number(similarity.toFixed(3)), linkedStrands: linked.map((row) => row.code) };
  })
    .filter((row) => (text.trim() ? row.score > 0 : true))
    .sort((a, b) => b.score - a.score || a.career.title.localeCompare(b.career.title))
    .slice(0, limit);

  return scored;
}

function clusterNames(career) {
  return unique(
    [...career.academicClusters, ...career.techProClusters].map((id) => getCluster(id)?.name ?? id)
  );
}

function careerLine(career) {
  const clusters = clusterNames(career);
  const parts = [`**${career.title}** (${categoryLabel(career.category)}). ${career.description}`];
  if (clusters.length) parts.push(`Related SHS clusters: ${clusters.join('; ')}.`);
  if (career.collegePrograms.length) parts.push(`College programmes: ${career.collegePrograms.join(', ')}.`);
  if (career.tesda.length) parts.push(`TESDA qualifications listed: ${career.tesda.join(', ')}.`);
  if (career.licenses.length) parts.push(`Licence: ${career.licenses.join('; ')}.`);
  return parts.join(' ');
}

function citationFor(document) {
  return {
    title: document.title,
    type: document.type,
    url: document.url ?? null,
    sourceId: document.sourceId ?? null
  };
}

function retrievalFor(question, { limit = 4, types = null } = {}) {
  const results = kbIndex.search(question, {
    limit,
    filter: types ? (document) => types.includes(document.type) : null
  });
  return results;
}

function derivedTopScore(results) {
  return results.length ? Math.max(...results.map((result) => result.score)) : 0;
}

function confidenceFor(intentConfidence, topScore, hasGroundedRecord) {
  const retrieval = Math.min(1, topScore * 4);
  const combined = intentConfidence * 0.45 + retrieval * 0.4 + (hasGroundedRecord ? 0.15 : 0);
  return Number(Math.max(0.15, Math.min(0.95, combined)).toFixed(2));
}

const BOUNDARY =
  'This answer comes from the STRANDPATH knowledge base. Admission rules, elective offerings and qualification requirements are set by schools, CHED, TESDA, PRC and employers. Confirm them with the school or agency before you plan.';

const CLARIFY_SUGGESTIONS = [
  'Which careers match my interests?',
  'What is the difference between the Academic and Tech-Pro tracks?',
  'Which college courses lead to nursing?',
  'What TESDA qualification fits computer systems servicing?'
];

function clarification(message, extra = {}) {
  return {
    ok: true,
    needsClarification: true,
    answer: [message, `You can ask, for example: “${CLARIFY_SUGGESTIONS[0]}” or “${CLARIFY_SUGGESTIONS[1]}”.`],
    citations: [],
    retrieved: [],
    followUps: CLARIFY_SUGGESTIONS.slice(0, 3),
    confidence: 0.2,
    limitation: null,
    ...extra
  };
}

/**
 * Answer one question.
 * @param {{question: string, profile?: object|null}} input
 *   profile may contain interests, strengths, goals, careerInterest and the
 *   ranked strands from the student's own latest assessment.
 */
export function askAgent({ question = '', profile = null } = {}) {
  const text = String(question ?? '').trim();
  const words = tokenize(text);
  if (text.length < 3 || words.length < 2) {
    return {
      ...clarification('Ask a full question so I can look for a useful answer.'),
      intent: 'unclear',
      intentLabel: INTENTS.unclear,
      intentConfidence: 0.9,
      agent: AGENT_INFO
    };
  }

  const prediction = predict(intentModel, text);
  const intent = prediction.label;
  const label = INTENTS[intent] ?? intent;
  const base = {
    ok: true,
    question: text,
    intent,
    intentLabel: label,
    intentConfidence: prediction.confidence,
    needsClarification: false,
    citations: [],
    retrieved: [],
    followUps: [],
    limitation: null,
    agent: AGENT_INFO
  };
  const pushCitations = (docs) => {
    const seen = new Set();
    return docs
      .map((document) => citationFor(document))
      .filter((citation) => {
        const key = `${citation.title}|${citation.url ?? ''}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 3);
  };

  if (intent === 'greeting') {
    return {
      ...base,
      answer: [
        'Hello. I am the STRANDPATH Guide. I run inside STRANDPATH, so no answer is sent to an outside AI service.',
        'I can explain the Strengthened SHS tracks and clusters, suggest careers and college programmes to explore, and answer questions about TESDA qualifications and licences.'
      ],
      confidence: 0.8,
      followUps: CLARIFY_SUGGESTIONS
    };
  }

  if (intent === 'out_of_scope') {
    return {
      ...base,
      answer: [
        'That question is outside what I can answer. I only use the STRANDPATH education and career knowledge base.',
        'I can help with SHS tracks and clusters, careers, college programmes, TESDA qualifications and how your results were computed.'
      ],
      confidence: 0.7,
      followUps: CLARIFY_SUGGESTIONS
    };
  }

  if (intent === 'unclear' || prediction.confidence < 0.35) {
    return clarification(
      'I am not sure what you are asking yet. Give me a little more detail, such as a subject, a career, or a track.',
      { ...base, intent, intentLabel: label, intentConfidence: prediction.confidence }
    );
  }

  // Activity score and feedback questions use the student's saved evaluation
  // records. They never claim that a score proves ability or decides a career.
  const wantsActivityFeedback =
    /\b(score|scores|feedback|evaluation|evaluated|my activity|my activities|my work|my answer|my submission|what did i miss|why did i get|improve my activity)\b/i.test(
      text
    );
  if (wantsActivityFeedback && profile?.programme) {
    const programme = profile.programme;
    const evaluated = (programme.activities ?? []).filter((activity) => activity.score);
    if (evaluated.length) {
      const latest = evaluated[evaluated.length - 1];
      const answer = [
        `I can read your saved activity evaluations. Your programme has ${evaluated.length} evaluated ${evaluated.length === 1 ? 'activity' : 'activities'}, with ${programme.progress.completed} of ${programme.progress.total} approved so far.`,
        `**${latest.title}**: ${latest.score.score} of ${latest.score.maxScore} (${latest.score.percent}%). ${
          latest.evaluationStatus === 'requires_review'
            ? 'The automatic check was not certain about this work, so ask your teacher to go through it with you.'
            : latest.evaluationStatus === 'failed'
              ? 'The automatic check did not finish. Your work is saved; try it again on the activity page.'
              : ''
        }`.trim()
      ];
      if (latest.strengths?.length) answer.push(`Strengths shown: ${latest.strengths.join('; ')}.`);
      if (latest.missing?.length) answer.push(`Not shown yet: ${latest.missing.join('; ')}.`);
      if (latest.improvements?.length) answer.push(`Next step suggested by the check: ${latest.improvements.slice(0, 2).join(' ')}`);
      answer.push(
        'This score comes from local text analysis of your answer against the activity rubric. It is feedback for this piece of work, not a grade, not proof of your permanent ability, and it does not decide your future career.'
      );
      return {
        ...base,
        intent: 'skills_improve',
        intentLabel: INTENTS.skills_improve,
        answer,
        confidence: 0.8,
        citations: [],
        retrieved: [],
        followUps: ['What should I do next?', 'Which activities are in my improvement programme?', 'What skills should I improve?'],
        limitation: 'Activity scores are automatic draft rubric checks, not teacher-graded marks. Ask your teacher for human review.'
      };
    }
  }

  let answer = [];
  let retrieved = [];
  let followUps = [];

  if (intent === 'career_match') {
    const ranked = recommendCareers(profile, { question: text, limit: 4 });
    const fallback = ranked.length ? ranked : searchCareers({ query: text }).slice(0, 4).map((career) => ({ career, reasons: [] }));
    if (!fallback.length) {
      return clarification(
        'I do not have a career record that matches those words yet. Tell me a subject you enjoy, a task you like, or a work setting.',
        { ...base, intent, intentLabel: label }
      );
    }
    answer.push(
      profile
        ? 'These are careers worth exploring from your own interests, strengths and latest assessment. They are suggestions, not predictions.'
        : 'These careers are related to what you described. They are starting points for exploration.'
    );
    for (const row of fallback.slice(0, 3)) {
      answer.push(`${careerLine(row.career)} Why it appears: ${row.reasons.join('; ')}.`);
    }
    retrieved = fallback.map((row) => ({
      id: `career-${row.career.id}`,
      title: row.career.title,
      type: 'career',
      score: row.score ?? 0
    }));
    followUps = [
      'Which college courses lead to this career?',
      'What TESDA qualification fits this work?',
      'What skills should I improve for this career?'
    ];
  } else if (intent === 'pathway_compare') {
    const clusters = listClusters();
    answer.push(
      `**Academic Track.** ${TRACK_COMPARISON.academic.purpose} It has ${clusters.filter((c) => c.trackId === 'academic').length} clusters: ${clusters
        .filter((c) => c.trackId === 'academic')
        .map((c) => c.name)
        .join('; ')}.`
    );
    answer.push(
      `**Technical-Professional (Tech-Pro) Track.** ${TRACK_COMPARISON.techpro.purpose} It has ${clusters.filter((c) => c.trackId === 'techpro').length} clusters: ${clusters
        .filter((c) => c.trackId === 'techpro')
        .map((c) => c.name)
        .join('; ')}.`
    );
    answer.push(TRACK_COMPARISON.shared.join(' '));
    retrieved = retrievalFor(text, { limit: 3, types: ['track', 'method'] });
  } else if (intent === 'college_course') {
    const hits = careerIndex.search(text, {
      limit: 6,
      filter: (document) => (careerByIdMap.get(document.id)?.collegePrograms.length ?? 0) > 0
    });
    const careers = hits.map((hit) => careerByIdMap.get(hit.document.id)).filter(Boolean);
    if (!careers.length) {
      answer.push(
        'I could not find a college programme in the directory for those words. Tell me the career you have in mind, for example nursing, accountancy or civil engineering.'
      );
    } else {
      for (const career of careers.slice(0, 3)) {
        answer.push(
          `For **${career.title}**, the directory lists: ${career.collegePrograms.join(', ')}. ${
            career.licenses.length ? `Licence note: ${career.licenses.join('; ')}.` : ''
          } Entry requirements differ by institution, so check each school’s admission office.`
        );
      }
    }
    retrieved = hits.map((hit) => ({ id: `career-${hit.document.id}`, title: hit.document.title, type: 'career', score: hit.score }));
    followUps = ['What is the difference between a college degree and a TESDA certificate?', 'Which SHS electives help for this course?'];
  } else if (intent === 'tesda_qualification') {
    const hits = careerIndex.search(text, {
      limit: 8,
      filter: (document) => (careerByIdMap.get(document.id)?.tesda.length ?? 0) > 0
    });
    const careers = hits.map((hit) => careerByIdMap.get(hit.document.id)).filter(Boolean).slice(0, 4);
    if (!careers.length) {
      answer.push(
        'I could not find a TESDA qualification in the directory for those words. TESDA publishes the current list of qualifications and accredited assessment centres.'
      );
    } else {
      answer.push(
        'TESDA qualifications listed in the directory for related work. A National Certificate is awarded after an assessment at an accredited centre, and the centre sets its schedule and requirements.'
      );
      for (const career of careers) {
        answer.push(`**${career.title}**: ${career.tesda.join(', ')}.`);
      }
    }
    retrieved = hits.map((hit) => ({ id: `career-${hit.document.id}`, title: hit.document.title, type: 'career', score: hit.score }));
    followUps = ['Is a TESDA certificate the same as a college degree?', 'Which careers need a PRC licence?'];
  } else if (intent === 'subjects_electives') {
    const hits = retrievalFor(text, { limit: 4, types: ['cluster', 'track', 'method'] });
    retrieved = hits;
    for (const hit of hits.slice(0, 2)) {
      if (hit.document.type === 'cluster') {
        const cluster = getCluster(hit.document.meta.clusterId);
        if (cluster) {
          answer.push(
            `**${cluster.name}** (${cluster.trackName}). ${cluster.focus} Electives include: ${cluster.electives
              .slice(0, 8)
              .join('; ')}${cluster.electives.length > 8 ? '; and more in the official list' : ''}.`
          );
        }
      }
    }
    if (!answer.length) {
      answer.push(
        'Electives are grouped into clusters under the Academic and Tech-Pro tracks. Tell me a subject area, such as science, business, ICT or hospitality, and I will list the related electives.'
      );
    }
    answer.push('Schools need not offer every elective. Ask your school which electives it will run.');
    followUps = ['What electives are under the STEM cluster?', 'What is the difference between a strand and a cluster?'];
  } else if (intent === 'skills_improve') {
    const focus = Array.isArray(profile?.development) ? profile.development.slice(0, 3) : [];
    const failed = (profile?.programme?.activities ?? []).filter((activity) => activity.score && activity.score.percent < 60);
    if (focus.length) {
      answer.push('From your latest assessment, these areas scored lower in that attempt. A lower score describes your answers that day, not a limit on what you can learn.');
      for (const area of focus) {
        answer.push(`**${area.label}** — ${area.developing ?? area.description ?? 'practise this area in a small activity.'}`);
      }
    }
    if (failed.length) {
      answer.push('Your saved activity evaluations also point to areas to practise.');
      for (const activity of failed.slice(0, 2)) {
        const gaps = (activity.missing ?? []).slice(0, 2).join('; ');
        answer.push(
          `**${activity.title}** scored ${activity.score.percent}%${gaps ? `. Not shown yet: ${gaps}` : ''}. Open the activity to read the full feedback and resubmit when ready.`
        );
      }
    }
    if (!focus.length && !failed.length) {
      answer.push(
        'Choose one skill and practise it in a small, finished piece of work. The STRANDPATH activity library has short activities for communication, analysis, persistence, technology and people skills.'
      );
    }
    answer.push('Your improvement programme page shows the activities matched to your own results.');
    followUps = ['Why did my activity get this score?', 'Which activities are in my improvement programme?', 'How do I know if an activity was approved?'];
  } else if (intent === 'alternative_route') {
    const career = recommendCareers(profile, { question: text, limit: 1 })[0]?.career ?? null;
    answer.push(
      'No legacy strand and no SHS track permanently closes a career. Each school, college and employer sets its own entry rules, and learners can take bridging subjects, additional training or a different first qualification.'
    );
    if (career) {
      answer.push(
        `For **${career.title}**, the directory lists these entry routes: ${career.entryRoutes.join('; ')}. Alternative routes: ${career.alternatives.join('; ')}.`
      );
    }
    answer.push('Ask your guidance counselor which bridging options your school or target college accepts. STRANDPATH cannot confirm admission decisions.');
    followUps = ['Can a Tech-Pro learner go to college later?', 'Is a TESDA certificate enough to start working?'];
  } else if (intent === 'recommendation_why') {
    const top = Array.isArray(profile?.ranked) ? profile.ranked[0] : null;
    if (top) {
      answer.push(
        `Your latest assessment ranked **${top.code}** first with an alignment index of ${top.score}. ${top.explanation ?? ''}`.trim()
      );
    }
    answer.push(
      'The index is 100 times a weighted average of your dimension scores, where each dimension is the points you earned divided by the highest points possible for that dimension. It describes how closely your selected answers match a strand profile.'
    );
    answer.push('It is not a probability of success, not a grade, and not a machine-learning prediction. A small difference between two strands is worth exploring rather than treating as a result.');
    retrieved = retrievalFor('how the assessment alignment score works', { limit: 2, types: ['method'] });
    followUps = ['What does my second match mean?', 'How can I explore a strand before choosing?'];
  } else if (intent === 'qualification_license') {
    const hits = careerIndex.search(text, {
      limit: 8,
      filter: (document) => (careerByIdMap.get(document.id)?.licenses.length ?? 0) > 0
    });
    const careers = hits.map((hit) => careerByIdMap.get(hit.document.id)).filter(Boolean).slice(0, 3);
    if (!careers.length) {
      answer.push(
        'Not every career needs a professional licence. Where one is required, the Professional Regulation Commission publishes the board, the examination and the requirements.'
      );
    } else {
      for (const career of careers) {
        answer.push(`**${career.title}**: ${career.licenses.join('; ')}.`);
      }
    }
    answer.push('A licence is different from a TESDA National Certificate and different from a college diploma. Check the current PRC rules for the exact requirement.');
    retrieved = hits.map((hit) => ({ id: `career-${hit.document.id}`, title: hit.document.title, type: 'career', score: hit.score }));
    followUps = ['What is the difference between TESDA, CHED and PRC?', 'Which careers in the directory need a licence?'];
  } else if (intent === 'strand_vs_track') {
    answer.push(
      'The seven STRANDPATH strands (STEM, ABM, HUMSS, GAS, ICT, Arts and Design, Sports) are legacy and exploration categories from the 2016 K to 12 programme. They are not the current official SHS structure.'
    );
    answer.push(
      `The Strengthened SHS curriculum has two tracks: ${TRACKS.map((track) => track.name).join(' and ')}. Each track groups electives into clusters. A cluster is not a strand, and a learner may take electives from more than one cluster.`
    );
    answer.push(
      `For example, the old ICT strand is related to the Tech-Pro ICT Support and Computer Programming Technologies cluster and to the Academic STEM cluster. It is not equivalent to either one.`
    );
    answer.push(
      `${LEGACY_STRANDS.length} legacy categories remain in STRANDPATH for exploration and historical context. Open the curriculum explorer to see every mapping.`
    );
    retrieved = retrievalFor(text, { limit: 3, types: ['legacy-strand', 'method', 'track'] });
    followUps = ['Is STEM still an official strand?', 'What electives are in the ICT cluster?'];
  } else {
    return clarification('I did not catch the topic. Ask about a career, a track, a cluster or a qualification.', {
      ...base,
      intent,
      intentLabel: label
    });
  }

  const topScore = derivedTopScore(retrieved);
  const noGrounding = retrieved.length === 0 || topScore < 0.04;
  if (noGrounding) {
    answer.push(
      'The knowledge base has no record that directly matches this question, so treat the general explanation above as guidance and ask your counselor about the specific case.'
    );
  }
  answer.push(BOUNDARY);

  return {
    ...base,
    answer,
    citations: pushCitations(retrieved.map((row) => documents.find((document) => document.id === row.id)).filter(Boolean)),
    retrieved,
    followUps: unique(followUps).slice(0, 3),
    confidence: confidenceFor(prediction.confidence, topScore, !noGrounding),
    limitation: noGrounding ? 'No directly matching knowledge-base record was found.' : null
  };
}

export const AGENT_EXAMPLES = CLARIFY_SUGGESTIONS;

/** Question starters shown in the interface. */
export const AGENT_PROMPT_IDEAS = [
  'Which careers match my interests?',
  'What is the difference between the Academic and Tech-Pro tracks?',
  'Which college courses lead to nursing?',
  'What TESDA qualification fits computer systems servicing?',
  'Why did the system recommend my top strand?',
  'Can I still pursue this career if my strand is different?'
];

export { documents as KNOWLEDGE_DOCUMENTS, categoryLabel, careerById, CAREER_CATEGORIES };
