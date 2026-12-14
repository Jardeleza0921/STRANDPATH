/**
 * Philippine curriculum reference data used by STRANDPATH.
 *
 * Every record names the official issuance it comes from. Records are never
 * silently replaced: a superseded record keeps its `status` and `supersededBy`
 * fields so historical answers stay explainable.
 *
 * Sources are official DepEd issuances. Titles and elective names follow the
 * published annexes. STRANDPATH does not invent subjects, credit values or
 * eligibility rules, and it never presents a legacy strand as an official
 * equivalent of a Strengthened SHS track or cluster.
 */

export const CURRICULUM_VERSION = 'ph-2026.1';

export const SOURCES = {
  matatag: {
    id: 'deped-do-010-s-2024',
    title: 'DepEd Order No. 010, s. 2024 — Policy Guidelines on the Implementation of the MATATAG Curriculum',
    agency: 'Department of Education',
    url: 'https://www.deped.gov.ph/wp-content/uploads/DO_s2024_010.pdf',
    issued: '2024-07-23',
    verified: '2026-12-14'
  },
  sshs: {
    id: 'deped-do-017-s-2026',
    title: 'DepEd Order No. 017, s. 2026 — Strengthened Senior High School Curriculum',
    agency: 'Department of Education',
    url: 'https://www.deped.gov.ph/wp-content/uploads/DO_s2026_017r.pdf',
    issued: '2026-06-04',
    verified: '2026-12-14'
  },
  sshsGrade12Pilot: {
    id: 'deped-dm-036-s-2026',
    title: 'DepEd Memorandum No. 036, s. 2026 — Pilot Implementation of the Strengthened SHS Curriculum for Grade 12 in SY 2026-2027',
    agency: 'Department of Education',
    url: 'https://www.deped.gov.ph/2026/05/28/may-28-2026-dm-036-s-2026-pilot-implementation-of-the-strengthened-senior-high-school-curriculum-for-grade-12-in-school-year-2026-2027/',
    issued: '2026-05-28',
    verified: '2026-12-14'
  },
  shsLegacy: {
    id: 'deped-do-021-s-2019',
    title: 'DepEd Order No. 021, s. 2019 — Policy Guidelines on the K to 12 Basic Education Program (Senior High School)',
    agency: 'Department of Education',
    url: 'https://www.deped.gov.ph/2019/08/22/august-22-2019-do-021-s-2019-policy-guidelines-on-the-k-to-12-basic-education-program/',
    issued: '2019-08-22',
    verified: '2026-12-14'
  },
  shsLegacyGuide: {
    id: 'deped-shs-curriculum-guides',
    title: 'DepEd Senior High School Curriculum Guides (2016 K to 12 programme)',
    agency: 'Department of Education',
    url: 'https://www.deped.gov.ph/senior-high-school/',
    issued: '2016-01-01',
    verified: '2026-12-14'
  },
  ched: {
    id: 'ched-programs',
    title: 'CHED — Inventory of Higher Education Programs and Policies, Standards and Guidelines',
    agency: 'Commission on Higher Education',
    url: 'https://ched.gov.ph/',
    issued: null,
    verified: '2026-12-14'
  },
  tesda: {
    id: 'tesda-qualifications',
    title: 'TESDA — Training Regulations and Registry of Certified Workers',
    agency: 'Technical Education and Skills Development Authority',
    url: 'https://www.tesda.gov.ph/',
    issued: null,
    verified: '2026-12-14'
  },
  prc: {
    id: 'prc-licensure',
    title: 'PRC — Professional Regulatory Boards and Licensure Examination Information',
    agency: 'Professional Regulation Commission',
    url: 'https://www.prc.gov.ph/',
    issued: null,
    verified: '2026-12-14'
  },
  dole: {
    id: 'dole-occupations',
    title: 'DOLE — Philippine Occupational and Skills Information (jobs and skills demand)',
    agency: 'Department of Labor and Employment',
    url: 'https://www.dole.gov.ph/',
    issued: null,
    verified: '2026-12-14'
  }
};

/** The two official Strengthened SHS tracks. */
export const TRACKS = [
  {
    id: 'academic',
    name: 'Academic Track',
    short: 'Academic',
    summary:
      'The Academic Track prepares learners for higher education. Its electives are grouped into clusters; a cluster is not a strand, and a learner may take electives from more than one cluster.',
    sourceId: 'deped-do-017-s-2026',
    effectiveFrom: 'SY 2026-2027',
    clusters: [
      {
        id: 'academic-ash',
        name: 'Arts, Social Sciences, and Humanities',
        focus: 'Language, literature, philosophy, social science, creative practice and civic engagement.',
        electives: [
          'Art Criticism and Creative Markets',
          'Creative Industries (Visual Arts, Literary Arts, Media Arts, Applied and Traditional Arts, Music, Dance, Theater Arts)',
          'Citizenship and Civic Engagement',
          'Contemporary Literature 1 and 2',
          'Creative Composition 1 and 2',
          'Creative Production and Presentation',
          'Filipino 1 (Wika at Komunikasyon sa Akademikong Filipino)',
          'Filipino 2 (Filipino sa Isports; Filipino sa Sining at Disenyo; Filipino sa Larang Teknikal-Propesyonal)',
          'Filipino Identity Through the Arts',
          'Introduction to the Philosophy of the Human Person',
          'Leadership and Management in the Arts',
          'Malikhaing Pagsulat',
          'Performance Criticism and Creative Markets',
          'Philippine Governance (Philippine Politics and Governance)',
          'Social Sciences (Theory and Practice)'
        ]
      },
      {
        id: 'academic-business',
        name: 'Business and Entrepreneurship',
        focus: 'Accounting, finance, economics, marketing, organisations and enterprise.',
        electives: [
          'Business 1 (Basic Accounting)',
          'Business 2 (Business Finance and Income Taxation)',
          'Business 3 (Business Economics)',
          'Contemporary Marketing',
          'Entrepreneurship',
          'Introduction to Organization and Management'
        ]
      },
      {
        id: 'academic-stem',
        name: 'Science, Technology, Engineering, and Mathematics (STEM)',
        focus: 'Advanced science, mathematics, computing and quantitative analysis.',
        electives: [
          'Advanced Mathematics',
          'Basic Calculus',
          'Biology 1 to 4',
          'Chemistry 1 to 4',
          'Conceptual Biology and Earth and Space Science',
          'Conceptual Physics and Chemistry in Daily Life',
          'Database Management',
          'Earth and Space Science 1 to 4',
          'Empowerment Technologies',
          'Finite Mathematics 1 and 2',
          'Fundamentals of Data Analytics',
          'Physics 1 to 4',
          'Pre-Calculus'
        ]
      },
      {
        id: 'academic-sports',
        name: 'Sports, Health, and Wellness',
        focus: 'Human movement, fitness, sports coaching and officiating, first aid and life support.',
        electives: [
          'Exercise and Sports Programming',
          'First Aid',
          'Fundamentals of Basic Life Support',
          'Human Movement 1 (Basic Anatomy in Sports and Exercise)',
          'Human Movement 2 (Motor Skills Development)',
          'Physical Education 1 (Fitness and Recreation)',
          'Physical Education 2 (Sports and Dance)',
          'Sports Activity Management',
          'Sports Coaching',
          'Sports Officiating'
        ]
      },
      {
        id: 'academic-field',
        name: 'Field Experience',
        focus: 'Research, design, apprenticeship and supervised field exposure. Shared across the Academic Track.',
        electives: [
          'Arts Apprenticeship (Dance, Literary Arts, Media Arts, Music, Theater Arts, Traditional Cultural Expressions, Visual Arts)',
          'Design and Innovation',
          'Research 1',
          'Research 2',
          'In-Campus Field Exposure for Sports',
          'Field Exposure (Off Campus)',
          'Work Immersion for Academic Track'
        ]
      }
    ]
  },
  {
    id: 'techpro',
    name: 'Technical-Professional (Tech-Pro) Track',
    short: 'Tech-Pro',
    summary:
      'The Tech-Pro Track is the successor to the former Technical-Vocational-Livelihood (TVL) track. It groups electives into ten clusters. Electives are not strands, and schools need not offer every elective.',
    sourceId: 'deped-do-017-s-2026',
    effectiveFrom: 'SY 2026-2027',
    clusters: [
      {
        id: 'techpro-aesthetic',
        name: 'Aesthetic, Wellness, and Human Care',
        focus: 'Beauty care, hairdressing and caregiving for children and adults.',
        electives: ['Aesthetic Services (Beauty Care)', 'Caregiving (Adult Care)', 'Caregiving (Child Care)', 'Hairdressing Services']
      },
      {
        id: 'techpro-agri',
        name: 'Agri-Fishery Business and Food Innovation',
        focus: 'Crop and animal production, aquaculture, food processing and agri-enterprise.',
        electives: [
          'Agricultural Crops Production',
          'Agro-entrepreneurship',
          'Aquaculture',
          'Fish Capture Operation',
          'Food Processing',
          'Organic Agriculture Production',
          'Poultry Production (Chicken)',
          'Ruminants Production',
          'Swine Production'
        ]
      },
      {
        id: 'techpro-artisanry',
        name: 'Artisanry and Creative Enterprise',
        focus: 'Garments and handwoven craft production.',
        electives: ['Garments Artisanry', 'Handicrafts: Weaving']
      },
      {
        id: 'techpro-auto',
        name: 'Automotive and Small Engine Technologies',
        focus: 'Automotive electrical, engine and chassis servicing, driving and small engines.',
        electives: [
          'Automotive Servicing (Electrical Repair)',
          'Automotive Servicing (Engine and Chassis Repairs)',
          'Driving and Automotive Servicing',
          'Motorcycle and Small Engine Servicing'
        ]
      },
      {
        id: 'techpro-construction',
        name: 'Construction and Building Technologies',
        focus: 'Carpentry, construction operations, welding and technical drafting.',
        electives: ['Carpentry', 'Construction Operation', 'Manual Metal Arc Welding', 'Technical Drafting']
      },
      {
        id: 'techpro-creative',
        name: 'Creative Arts and Design Technologies',
        focus: 'Animation, illustration and visual graphic design production.',
        electives: ['Animation', 'Illustration', 'Visual Graphic Design']
      },
      {
        id: 'techpro-hospitality',
        name: 'Hospitality and Tourism',
        focus: 'Kitchen, bakery, food and beverage, front office, housekeeping, events and tourism services.',
        electives: [
          'Bakery Operations',
          'Events Management Services',
          'Food and Beverage Operation',
          'Hotel Operations (Front Office Services)',
          'Hotel Operations (Housekeeping Services)',
          'Kitchen Operations',
          'Tourism Services'
        ]
      },
      {
        id: 'techpro-ict',
        name: 'ICT Support and Computer Programming Technologies',
        focus: 'Computer systems servicing, programming in Java, .NET and Oracle, broadband installation and contact centre services.',
        electives: [
          'Broadband Installation',
          'Computer Programming (Java)',
          'Computer Programming (.Net Technology)',
          'Computer Programming (Oracle Database)',
          'Computer Systems Servicing',
          'Contact Center Services'
        ]
      },
      {
        id: 'techpro-industrial',
        name: 'Industrial Technologies',
        focus: 'Electrical, electronics, mechatronics, refrigeration and photovoltaic systems.',
        electives: [
          'Commercial Air-Conditioning Installation and Servicing',
          'Domestic Refrigeration and Air-Conditioning Servicing',
          'Electrical Installation and Maintenance',
          'Electronic Products Assembly and Servicing',
          'Mechatronics',
          'Photovoltaic Systems Installation'
        ]
      },
      {
        id: 'techpro-maritime',
        name: 'Maritime',
        focus: 'Marine engineering and marine transportation at the support level, and ships catering.',
        electives: [
          'Marine Engineering at the Support Level',
          'Marine Transportation at the Support Level',
          'Ships Catering Services'
        ]
      }
    ]
  }
];

export const JUNIOR_HIGH = {
  id: 'matatag-jhs',
  name: 'MATATAG Curriculum — Key Stage 3 (Grades 7 to 10)',
  summary:
    'DepEd Order No. 010, s. 2024 sets the MATATAG curriculum for Kindergarten to Grade 10. Grade 7 started in SY 2024-2025, Grade 8 in SY 2025-2026, and Grades 9 and 10 in SY 2026-2027.',
  sourceId: 'deped-do-010-s-2024',
  phaseIn: [
    { gradeLevel: 'Grade 7', schoolYear: '2024-2025' },
    { gradeLevel: 'Grade 8', schoolYear: '2025-2026' },
    { gradeLevel: 'Grade 9', schoolYear: '2026-2027' },
    { gradeLevel: 'Grade 10', schoolYear: '2026-2027' }
  ],
  strandsNote:
    'STRANDPATH uses Grades 6 to 9 for exploration only. Younger learners are not asked to make a permanent SHS or career decision.'
};

/**
 * SY 2026-2027 transition rules. `resolveShsCurriculum` returns which
 * curriculum applies, and why, for a learner in a given situation.
 */
export const TRANSITION = {
  schoolYear: '2026-2027',
  rules: [
    {
      id: 'grade-11-all',
      appliesTo: 'All schools',
      gradeLevel: 'Grade 11',
      curriculum: 'Strengthened SHS (DO 017, s. 2026)',
      detail: 'Incoming Grade 11 learners follow the Strengthened SHS curriculum in every school.',
      sourceId: 'deped-do-017-s-2026'
    },
    {
      id: 'grade-12-pilot',
      appliesTo: 'Schools that piloted Strengthened SHS Grade 11 in SY 2025-2026',
      gradeLevel: 'Grade 12',
      curriculum: 'Strengthened SHS (DO 017, s. 2026)',
      detail: 'Grade 12 learners in pilot schools continue the Strengthened SHS Grade 12 pilot.',
      sourceId: 'deped-dm-036-s-2026'
    },
    {
      id: 'grade-12-non-pilot',
      appliesTo: 'Non-pilot schools',
      gradeLevel: 'Grade 12',
      curriculum: '2016 K to 12 SHS curriculum',
      detail:
        'Grade 12 learners in non-pilot schools continue under the 2016 K to 12 SHS curriculum, with focus on the Most Essential Learning Competencies. Legacy TVL specialisations apply.',
      sourceId: 'deped-do-021-s-2019'
    },
    {
      id: 'nationwide',
      appliesTo: 'All schools',
      gradeLevel: 'Grades 11 and 12',
      curriculum: 'Strengthened SHS (DO 017, s. 2026)',
      detail: 'The nationwide phase-in reaches both Grade 11 and Grade 12 in SY 2027-2028.',
      sourceId: 'deped-do-017-s-2026'
    }
  ]
};

export function resolveShsCurriculum({ gradeLevel, schoolYear = '2026-2027', pilotSchool = false } = {}) {
  const grade = String(gradeLevel ?? '').trim();
  if (grade === 'Grade 11') {
    return {
      curriculum: 'Strengthened SHS',
      label: 'Strengthened Senior High School curriculum',
      reason: 'All Grade 11 learners follow the Strengthened SHS curriculum from SY 2026-2027.',
      source: SOURCES.sshs,
      confidence: 'official'
    };
  }
  if (grade === 'Grade 12') {
    if (String(schoolYear) >= '2027') {
      return {
        curriculum: 'Strengthened SHS',
        label: 'Strengthened Senior High School curriculum',
        reason: 'From SY 2027-2028 both Grade 11 and Grade 12 follow the Strengthened SHS curriculum.',
        source: SOURCES.sshs,
        confidence: 'official'
      };
    }
    return pilotSchool
      ? {
          curriculum: 'Strengthened SHS',
          label: 'Strengthened Senior High School curriculum (Grade 12 pilot)',
          reason: 'Your school piloted Strengthened SHS in Grade 11, so Grade 12 continues the pilot.',
          source: SOURCES.sshsGrade12Pilot,
          confidence: 'official'
        }
      : {
          curriculum: '2016 K to 12 SHS',
          label: '2016 K to 12 Senior High School curriculum',
          reason:
            'Your school did not join the Strengthened SHS pilot, so Grade 12 continues under the 2016 K to 12 curriculum for SY 2026-2027.',
          source: SOURCES.shsLegacy,
          confidence: 'official'
        };
  }
  return {
    curriculum: 'MATATAG',
    label: 'MATATAG Curriculum (Kindergarten to Grade 10)',
    reason: 'Grades 7 to 10 follow the MATATAG curriculum under DepEd Order No. 010, s. 2024.',
    source: SOURCES.matatag,
    confidence: 'official'
  };
}

/**
 * The seven exploration categories STRANDPATH has always used. They are kept
 * as familiar, historical exploration labels. Each maps to related Strengthened
 * SHS clusters with an explicit relationship. None is described as equivalent.
 */
export const LEGACY_STRANDS = [
  {
    slug: 'stem',
    name: 'Science, Technology, Engineering & Mathematics',
    legacyTrack: 'Academic (2016 K to 12)',
    status: 'historical-exploration',
    relatedAcademicClusters: ['academic-stem', 'academic-field'],
    relatedTechProClusters: ['techpro-industrial', 'techpro-ict'],
    relationship:
      'Related, not equivalent. STEM interests often continue through the Academic STEM cluster, but the Strengthened SHS cluster is broader and is not a strand.',
    note: 'The 2016 K to 12 strand is no longer the official SHS structure.'
  },
  {
    slug: 'abm',
    name: 'Accountancy, Business & Management',
    legacyTrack: 'Academic (2016 K to 12)',
    status: 'historical-exploration',
    relatedAcademicClusters: ['academic-business', 'academic-field'],
    relatedTechProClusters: ['techpro-agri'],
    relationship:
      'Related, not equivalent. Business interests often continue through the Business and Entrepreneurship cluster.',
    note: 'The 2016 K to 12 strand is no longer the official SHS structure.'
  },
  {
    slug: 'humss',
    name: 'Humanities & Social Sciences',
    legacyTrack: 'Academic (2016 K to 12)',
    status: 'historical-exploration',
    relatedAcademicClusters: ['academic-ash', 'academic-field'],
    relatedTechProClusters: [],
    relationship:
      'Related, not equivalent. Humanities and social science interests often continue through the Arts, Social Sciences, and Humanities cluster.',
    note: 'The 2016 K to 12 strand is no longer the official SHS structure.'
  },
  {
    slug: 'gas',
    name: 'General Academic Strand',
    legacyTrack: 'Academic (2016 K to 12)',
    status: 'historical-exploration',
    relatedAcademicClusters: ['academic-field'],
    relatedTechProClusters: [],
    relationship:
      'No equivalent. GAS was a broad 2016 K to 12 strand. Strengthened SHS has no GAS equivalent; learners choose electives, and electives may come from different clusters.',
    note: 'The 2016 K to 12 strand is no longer the official SHS structure.'
  },
  {
    slug: 'ict',
    name: 'Information & Communications Technology',
    legacyTrack: 'TVL (2016 K to 12)',
    status: 'historical-exploration',
    relatedAcademicClusters: ['academic-stem'],
    relatedTechProClusters: ['techpro-ict', 'techpro-creative'],
    relationship:
      'Related, not equivalent. ICT interests often continue through the Tech-Pro ICT Support and Computer Programming Technologies cluster, or the Academic STEM cluster for a college-bound route.',
    note: 'The 2016 K to 12 strand is no longer the official SHS structure.'
  },
  {
    slug: 'arts-design',
    name: 'Arts & Design',
    legacyTrack: 'Arts and Design (2016 K to 12)',
    status: 'historical-exploration',
    relatedAcademicClusters: ['academic-ash'],
    relatedTechProClusters: ['techpro-creative', 'techpro-artisanry'],
    relationship:
      'Related, not equivalent. Creative interests can continue through Creative Arts and Design Technologies, or the Arts, Social Sciences, and Humanities cluster.',
    note: 'The 2016 K to 12 strand is no longer the official SHS structure.'
  },
  {
    slug: 'sports',
    name: 'Sports Track',
    legacyTrack: 'Sports (2016 K to 12)',
    status: 'historical-exploration',
    relatedAcademicClusters: ['academic-sports'],
    relatedTechProClusters: ['techpro-aesthetic'],
    relationship:
      'Related, not equivalent. Sports interests often continue through the Sports, Health, and Wellness cluster.',
    note: 'The 2016 K to 12 strand is no longer the official SHS structure.'
  }
];

const ALL_CLUSTERS = TRACKS.flatMap((track) =>
  track.clusters.map((cluster) => ({ ...cluster, trackId: track.id, trackName: track.name }))
);

export function listClusters({ trackId = null } = {}) {
  return trackId ? ALL_CLUSTERS.filter((cluster) => cluster.trackId === trackId) : ALL_CLUSTERS;
}

export function getCluster(clusterId) {
  return ALL_CLUSTERS.find((cluster) => cluster.id === clusterId) ?? null;
}

export function getTrack(trackId) {
  return TRACKS.find((track) => track.id === trackId) ?? null;
}

export function legacyStrand(slug) {
  return LEGACY_STRANDS.find((strand) => strand.slug === slug) ?? null;
}

/** Plain-language comparison used by the guidance agent. */
export const TRACK_COMPARISON = {
  academic: {
    purpose: 'Usually chosen by learners who plan to enter college or another higher education programme.',
    structure: 'Five elective clusters plus field experience. Electives can come from more than one cluster.',
    doesNotDecide: 'The track does not lock a learner into one college course or one career.'
  },
  techpro: {
    purpose:
      'Usually chosen by learners who want job-ready technical skills, and who may also continue to college or take TESDA assessment.',
    structure: 'Ten elective clusters covering care, agriculture, crafts, automotive, construction, creative production, hospitality, ICT, industrial and maritime work.',
    doesNotDecide: 'A Tech-Pro learner can still enter college later, subject to the school’s admission rules.'
  },
  shared: [
    'Both tracks lead to a Grade 12 certificate and to further study or work.',
    'Neither track is a permanent label. Admission rules belong to each school, college or employer.',
    'STRANDPATH recommends clusters and electives to explore. It does not decide a learner’s track.'
  ]
};

export const CURRICULUM_NOTES = [
  'Elective lists follow DepEd Order No. 017, s. 2026 and its annexes.',
  'Schools need not offer every elective, and offerings vary by school. Ask your school which electives it offers.',
  'College admission requirements and TESDA assessment availability are set by CHED, TESDA and each institution, not by STRANDPATH.'
];
