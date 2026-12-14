/**
 * The STRANDPATH knowledge base: one searchable document per curriculum record,
 * career record and method explanation. Retrieval is grounded in these documents
 * only, so an answer can always show where it came from.
 */

import {
  CURRICULUM_NOTES,
  JUNIOR_HIGH,
  LEGACY_STRANDS,
  SOURCES,
  TRACKS,
  TRACK_COMPARISON,
  TRANSITION,
  listClusters
} from '../curriculum/philippines.js';
import { CAREERS, CAREER_CATEGORIES, categoryLabel } from '../careers/directory.js';

export const KNOWLEDGE_VERSION = 'strandpath-kb-2026.12';

const doc = (id, type, title, text, meta = {}) => ({
  id,
  type,
  title,
  text,
  url: meta.url ?? null,
  sourceId: meta.sourceId ?? null,
  meta
});

export function buildKnowledgeDocuments() {
  const documents = [];

  for (const track of TRACKS) {
    documents.push(
      doc(
        `track-${track.id}`,
        'track',
        track.name,
        `${track.name}. ${track.summary} It has ${track.clusters.length} elective clusters. Effective from ${track.effectiveFrom}.`,
        { url: SOURCES.sshs.url, sourceId: SOURCES.sshs.id, trackId: track.id }
      )
    );
  }

  for (const cluster of listClusters()) {
    documents.push(
      doc(
        `cluster-${cluster.id}`,
        'cluster',
        `${cluster.name} (${cluster.trackName})`,
        `${cluster.name} is a ${cluster.trackName} elective cluster. ${cluster.focus} Electives: ${cluster.electives.join('; ')}.`,
        { url: SOURCES.sshs.url, sourceId: SOURCES.sshs.id, trackId: cluster.trackId, clusterId: cluster.id }
      )
    );
  }

  documents.push(
    doc(
      'jhs-matatag',
      'curriculum',
      JUNIOR_HIGH.name,
      `${JUNIOR_HIGH.summary} ${JUNIOR_HIGH.strandsNote}`,
      { url: SOURCES.matatag.url, sourceId: SOURCES.matatag.id }
    )
  );

  for (const rule of TRANSITION.rules) {
    documents.push(
      doc(
        `transition-${rule.id}`,
        'transition',
        `${rule.gradeLevel} in SY ${TRANSITION.schoolYear}: ${rule.curriculum}`,
        `${rule.detail} Applies to: ${rule.appliesTo}.`,
        { url: SOURCES.sshs.url, sourceId: rule.sourceId }
      )
    );
  }

  for (const strand of LEGACY_STRANDS) {
    documents.push(
      doc(
        `legacy-${strand.slug}`,
        'legacy-strand',
        `${strand.name} (legacy exploration category)`,
        `${strand.name} was a ${strand.legacyTrack} strand in the 2016 K to 12 programme. It is now a historical exploration category, not an official SHS structure. ${strand.relationship} ${strand.note}`,
        { url: SOURCES.shsLegacy.url, sourceId: SOURCES.shsLegacy.id, legacySlug: strand.slug }
      )
    );
  }

  documents.push(
    doc(
      'method-strand-vs-cluster',
      'method',
      'Strand, track and cluster: what each word means',
      'In the Strengthened SHS curriculum there are two tracks: Academic and Technical-Professional (Tech-Pro). Each track groups electives into clusters. A cluster is not a strand. A learner may take electives from different clusters, and a school need not offer every elective. The seven STRANDPATH strands (STEM, ABM, HUMSS, GAS, ICT, Arts and Design, Sports) are legacy and exploration categories from the 2016 K to 12 programme. They are related to the new clusters, but they are not equivalent to a track or a cluster.',
      { url: SOURCES.sshs.url, sourceId: SOURCES.sshs.id }
    )
  );

  documents.push(
    doc(
      'method-assessment',
      'method',
      'How the STRANDPATH alignment score works',
      'The assessment scores ten interest and strength dimensions from the selected options. Each option adds points to one or more dimensions. A dimension score is the points earned divided by the highest points that were possible for that dimension, clamped from 0 to 1. A strand alignment index is 100 times the weighted average of those dimension scores, using the weights stored with each strand. The index describes how closely the answers match a strand profile. It is not a probability of success, a grade, or a diagnosis, and it is not machine-learned.',
      { sourceId: 'strandpath-fit-1.0.0' }
    )
  );

  documents.push(
    doc(
      'method-privacy',
      'method',
      'Privacy rules for student answers',
      'Student answers, submissions, grades, certificates and academic records belong to the student. Administrators see aggregate counts only, never an individual student’s answers. STRANDPATH sends no student text to an external AI service. The guidance agent runs locally in the application and reads only the curated knowledge base and the student’s own context.',
      { sourceId: 'strandpath-privacy' }
    )
  );

  documents.push(
    doc(
      'method-tesda-college-licence',
      'method',
      'TESDA certificate, college degree and professional licence are different things',
      'A TESDA National Certificate (NC) is awarded after an assessment of a specific skill, such as Computer Systems Servicing NC II. It is not a college degree. A college degree is awarded by a higher education institution under CHED policies. A professional licence is granted by the PRC after a licensure examination, such as the Nurse Licensure Examination. Some careers need one of these, some need several, and some need none. Entry requirements belong to the school, employer or agency, and they change.',
      { url: SOURCES.prc.url, sourceId: 'strandpath-method' }
    )
  );

  documents.push(
    doc(
      'method-track-choice',
      'method',
      'Choosing between the Academic Track and the Tech-Pro Track',
      `${TRACK_COMPARISON.academic.purpose} ${TRACK_COMPARISON.academic.structure} ${TRACK_COMPARISON.techpro.purpose} ${TRACK_COMPARISON.techpro.structure} ${TRACK_COMPARISON.shared.join(' ')}`,
      { url: SOURCES.sshs.url, sourceId: SOURCES.sshs.id }
    )
  );

  documents.push(
    doc(
      'method-curriculum-notes',
      'method',
      'Limits of the STRANDPATH curriculum data',
      CURRICULUM_NOTES.join(' '),
      { url: SOURCES.sshs.url, sourceId: SOURCES.sshs.id }
    )
  );

  for (const category of CAREER_CATEGORIES) {
    const records = CAREERS.filter((career) => career.category === category.id);
    if (!records.length) continue;
    documents.push(
      doc(
        `category-${category.id}`,
        'career-category',
        category.label,
        `${category.label} includes: ${records.map((career) => career.title).join('; ')}.`,
        { categoryId: category.id }
      )
    );
  }

  for (const career of CAREERS) {
    const text = [
      `Career record: ${career.title}.`,
      career.title,
      career.description,
      `Category: ${categoryLabel(career.category)}.`,
      `Responsibilities: ${career.responsibilities.join('; ')}.`,
      `Skills: ${career.skills.join(', ')}.`,
      `Interests: ${career.interests.join(', ')}.`,
      `College programmes: ${career.collegePrograms.join(', ') || 'not required for every route'}.`,
      `TESDA: ${career.tesda.join(', ') || 'no specific qualification listed'}.`,
      `Licences: ${career.licenses.join('; ') || 'none listed'}.`,
      `Entry routes: ${career.entryRoutes.join('; ')}.`,
      `Alternative routes: ${career.alternatives.join('; ')}.`,
      career.specializations.length ? `Specialisations: ${career.specializations.join(', ')}.` : '',
      career.entrepreneurship ? `Self-employment: ${career.entrepreneurship}` : '',
      `Work settings: ${career.settings.join(', ')}.`
    ]
      .filter(Boolean)
      .join(' ');

    documents.push(
      doc(`career-${career.id}`, 'career', career.title, text, {
        careerId: career.id,
        categoryId: career.category,
        academicClusters: career.academicClusters,
        techProClusters: career.techProClusters,
        legacyStrands: career.legacyStrands
      })
    );
  }

  return documents;
}

export function knowledgeStats() {
  const documents = buildKnowledgeDocuments();
  const byType = documents.reduce((map, document) => {
    map[document.type] = (map[document.type] ?? 0) + 1;
    return map;
  }, {});
  return {
    version: KNOWLEDGE_VERSION,
    documents: documents.length,
    byType,
    curriculumSources: Object.values(SOURCES).map((source) => ({
      id: source.id,
      title: source.title,
      agency: source.agency,
      url: source.url,
      issued: source.issued,
      verified: source.verified
    }))
  };
}
