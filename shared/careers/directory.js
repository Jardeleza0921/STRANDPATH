/**
 * Philippine career and education directory.
 *
 * Each record links a career to SHS clusters, college programmes, TESDA
 * qualifications and (where they exist) professional licences. Records are
 * curated from official agency sources. They deliberately contain no salary
 * figures, employment rates or admission cut-offs, because those change and
 * vary by institution and employer.
 *
 * `verification` is one of:
 *   curated        — written from official agency information, not yet checked
 *                    by a curriculum reviewer.
 *   needs-review   — the record needs a reviewer before it is treated as final.
 * Nothing here is presented as an official DepEd, CHED, TESDA or PRC ruling.
 */

import { SOURCES } from '../curriculum/philippines.js';

export const DIRECTORY_VERSION = 'ph-careers-2026.1';
export const DIRECTORY_UPDATED = '2026-12-14';

export const CAREER_CATEGORIES = [
  { id: 'science', label: 'Science and Research', icon: 'FlaskConical' },
  { id: 'engineering', label: 'Engineering and Architecture', icon: 'Ruler' },
  { id: 'it', label: 'Information Technology and Computing', icon: 'Cpu' },
  { id: 'business', label: 'Business and Entrepreneurship', icon: 'Briefcase' },
  { id: 'finance', label: 'Accounting and Finance', icon: 'Calculator' },
  { id: 'education', label: 'Education and Teaching', icon: 'GraduationCap' },
  { id: 'health', label: 'Healthcare and Medical Professions', icon: 'HeartPulse' },
  { id: 'psychology', label: 'Psychology and Mental Health', icon: 'Brain' },
  { id: 'law', label: 'Law and Legal Services', icon: 'Scale' },
  { id: 'government', label: 'Government and Public Administration', icon: 'Landmark' },
  { id: 'social', label: 'Social Work and Community Development', icon: 'Users' },
  { id: 'arts', label: 'Arts and Creative Industries', icon: 'Palette' },
  { id: 'media', label: 'Film, Media, and Communication', icon: 'Clapperboard' },
  { id: 'agriculture', label: 'Agriculture and Agribusiness', icon: 'Sprout' },
  { id: 'fisheries', label: 'Fisheries and Marine Sciences', icon: 'Fish' },
  { id: 'environment', label: 'Environmental and Natural Resources', icon: 'Leaf' },
  { id: 'sports', label: 'Sports and Physical Education', icon: 'Dumbbell' },
  { id: 'hospitality', label: 'Hospitality and Tourism', icon: 'Hotel' },
  { id: 'culinary', label: 'Culinary and Food Services', icon: 'UtensilsCrossed' },
  { id: 'automotive', label: 'Automotive and Mechanical Technology', icon: 'Wrench' },
  { id: 'electrical', label: 'Electrical and Electronics Technology', icon: 'Zap' },
  { id: 'construction', label: 'Construction and Industrial Technology', icon: 'HardHat' },
  { id: 'manufacturing', label: 'Manufacturing and Skilled Trades', icon: 'Factory' },
  { id: 'maritime', label: 'Maritime and Marine Operations', icon: 'Ship' },
  { id: 'logistics', label: 'Transportation and Logistics', icon: 'Truck' },
  { id: 'aviation', label: 'Aviation', icon: 'Plane' },
  { id: 'sales', label: 'Sales and Marketing', icon: 'Megaphone' },
  { id: 'hr', label: 'Human Resources', icon: 'UserCog' },
  { id: 'safety', label: 'Public Safety and Emergency Services', icon: 'Shield' },
  { id: 'selfemployment', label: 'Entrepreneurship and Self-Employment', icon: 'Store' },
  { id: 'digital', label: 'Digital and Remote Work', icon: 'Laptop' },
  { id: 'emerging', label: 'Emerging and Future Occupations', icon: 'Sparkles' }
];

const SOURCE_KEYS = ['ched', 'tesda', 'prc', 'dole'];

function entry(data) {
  return {
    verification: 'curated',
    related: [],
    specializations: [],
    licenses: [],
    tesda: [],
    entrepreneurship: null,
    settings: [],
    ...data,
    sources: (data.sources ?? SOURCE_KEYS).map((key) => SOURCES[key]).filter(Boolean),
    lastVerified: DIRECTORY_UPDATED
  };
}

export const CAREERS = [
  entry({
    id: 'research-scientist',
    title: 'Research scientist (natural sciences)',
    category: 'science',
    description:
      'Designs and runs experiments to answer questions about the physical, chemical or biological world, then reports the results for other scientists to check.',
    responsibilities: ['Plan experiments and prepare materials', 'Record and analyse measurements', 'Write reports and present findings', 'Follow laboratory safety rules'],
    skills: ['Scientific reasoning', 'Measurement and data handling', 'Patience with repetition', 'Clear technical writing'],
    interests: ['How living and physical systems work', 'Laboratory work', 'Long investigations'],
    academicClusters: ['academic-stem', 'academic-field'],
    techProClusters: [],
    legacyStrands: ['stem'],
    collegePrograms: ['BS Biology', 'BS Chemistry', 'BS Physics', 'BS Environmental Science', 'MS or PhD for research leadership'],
    entryRoutes: ['Academic STEM electives, then a science degree', 'Research assistantships during college', 'Graduate study for independent research roles'],
    alternatives: ['Laboratory technician through a science degree or TESDA-aligned training', 'Science teaching', 'Quality control in industry'],
    settings: ['University laboratories', 'Government research institutes', 'Private laboratories'],
    sources: ['ched', 'dole']
  }),
  entry({
    id: 'civil-engineer',
    title: 'Civil engineer',
    category: 'engineering',
    description:
      'Plans, designs and supervises structures and infrastructure such as roads, bridges, water systems and buildings.',
    responsibilities: ['Prepare and check structural designs', 'Estimate materials and costs', 'Supervise construction work', 'Check compliance with building codes'],
    skills: ['Mathematics and mechanics', 'Technical drawing and modelling', 'Site problem solving', 'Project coordination'],
    interests: ['Building and infrastructure', 'Applied mathematics', 'Seeing a physical result'],
    academicClusters: ['academic-stem', 'academic-field'],
    techProClusters: ['techpro-construction'],
    legacyStrands: ['stem'],
    collegePrograms: ['BS Civil Engineering'],
    tesda: ['Technical Drafting NC II', 'Carpentry NC II'],
    licenses: ['PRC Civil Engineer Licensure Examination, required for many engineering positions and for signing and sealing plans'],
    entryRoutes: ['Academic STEM electives, then BS Civil Engineering, then the PRC board examination', 'Tech-Pro construction electives lead to technician and site roles, and to college later'],
    alternatives: ['Construction site supervisor', 'Technical drafter', 'Quantity surveying and estimating'],
    settings: ['Construction sites', 'Design offices', 'Government infrastructure agencies'],
    sources: ['ched', 'prc', 'dole']
  }),
  entry({
    id: 'architect',
    title: 'Architect',
    category: 'engineering',
    description:
      'Designs buildings and spaces, balancing how they look, how they are used, safety and cost.',
    responsibilities: ['Develop design concepts and drawings', 'Coordinate with engineers and contractors', 'Prepare permit documents', 'Check work on site'],
    skills: ['Spatial design', 'Drawing and modelling', 'Client communication', 'Building regulations'],
    interests: ['Design and structure', 'Drawing', 'Buildings and public spaces'],
    academicClusters: ['academic-stem', 'academic-ash'],
    techProClusters: ['techpro-construction'],
    legacyStrands: ['stem', 'arts-design'],
    collegePrograms: ['BS Architecture'],
    tesda: ['Technical Drafting NC II'],
    licenses: ['PRC Architect Licensure Examination, required to practise as an architect and to sign architectural plans'],
    entryRoutes: ['Academic electives in mathematics and design, then BS Architecture', 'Portfolio preparation helps at admission; requirements vary by school'],
    alternatives: ['Interior design', 'Landscape architecture', 'Drafting and building information modelling'],
    settings: ['Architecture firms', 'Construction sites', 'Government planning offices'],
    sources: ['ched', 'prc']
  }),
  entry({
    id: 'software-developer',
    title: 'Software developer',
    category: 'it',
    description:
      'Builds and maintains programs, websites and apps, turning requirements into working software that people can use.',
    responsibilities: ['Write and test code', 'Fix defects', 'Review other developers’ work', 'Document how a system works'],
    skills: ['Programming', 'Logical problem solving', 'Testing and debugging', 'Working with a team'],
    interests: ['Making tools people use', 'Problem solving on a screen', 'Learning new technology'],
    academicClusters: ['academic-stem', 'academic-field'],
    techProClusters: ['techpro-ict'],
    legacyStrands: ['ict', 'stem'],
    collegePrograms: ['BS Computer Science', 'BS Information Technology', 'BS Information Systems', 'BS Computer Engineering'],
    tesda: ['Computer Programming NC IV', 'Computer Systems Servicing NC II'],
    entryRoutes: ['Tech-Pro ICT electives, then work or college', 'Academic STEM electives, then a computing degree', 'Portfolio projects help at entry level; employer requirements vary'],
    alternatives: ['Web development', 'Quality assurance testing', 'Technical support and systems administration'],
    settings: ['Software companies', 'Remote teams', 'In-house IT departments'],
    entrepreneurship: 'Freelance development and small software products are common self-employment routes.',
    related: ['cybersecurity-analyst', 'data-analyst', 'graphic-designer'],
    sources: ['ched', 'tesda', 'dole']
  }),
  entry({
    id: 'cybersecurity-analyst',
    title: 'Cybersecurity analyst',
    category: 'it',
    description:
      'Protects an organisation’s systems and data by watching for attacks, closing weaknesses and responding to incidents.',
    responsibilities: ['Monitor alerts and logs', 'Test systems for weaknesses', 'Apply security fixes', 'Write incident reports and train staff'],
    skills: ['Networking', 'Operating systems', 'Methodical investigation', 'Clear reporting'],
    interests: ['How systems can be broken and protected', 'Investigation', 'Rules and safety'],
    academicClusters: ['academic-stem'],
    techProClusters: ['techpro-ict'],
    legacyStrands: ['ict'],
    collegePrograms: ['BS Information Technology', 'BS Computer Science', 'BS Computer Engineering'],
    tesda: ['Computer Systems Servicing NC II'],
    licenses: [],
    entryRoutes: ['Computing degree or Tech-Pro ICT electives', 'Entry roles in IT support or network operations', 'Vendor-neutral certifications are common; check which ones an employer asks for'],
    alternatives: ['Network administration', 'IT audit', 'Data protection and compliance work'],
    settings: ['Security operations centres', 'Banks and large organisations', 'Government agencies'],
    sources: ['ched', 'dole']
  }),
  entry({
    id: 'data-analyst',
    title: 'Data analyst',
    category: 'digital',
    description:
      'Turns raw data into clear findings that help people make decisions, using spreadsheets, databases and charts.',
    responsibilities: ['Clean and organise data', 'Build queries and reports', 'Check that numbers are correct', 'Explain findings to non-specialists'],
    skills: ['Numeracy', 'Spreadsheets and databases', 'Statistical care', 'Clear visual explanation'],
    interests: ['Patterns in numbers', 'Answering questions with evidence', 'Reporting'],
    academicClusters: ['academic-stem', 'academic-business'],
    techProClusters: ['techpro-ict'],
    legacyStrands: ['stem', 'abm', 'ict'],
    collegePrograms: ['BS Statistics', 'BS Mathematics', 'BS Computer Science', 'BS Economics', 'BS Data Science where offered'],
    entryRoutes: ['Academic STEM or Business electives, then a quantitative degree', 'Tech-Pro ICT electives, then work and further study'],
    alternatives: ['Business intelligence reporting', 'Market research', 'Monitoring and evaluation work'],
    settings: ['Businesses', 'Government agencies', 'Research organisations', 'Remote teams'],
    entrepreneurship: 'Freelance analysis and reporting services are possible with a strong portfolio.',
    sources: ['ched', 'dole']
  }),
  entry({
    id: 'entrepreneur',
    title: 'Entrepreneur or small business owner',
    category: 'business',
    description:
      'Starts and runs a business: finding a product or service people need, managing money and people, and adapting when conditions change.',
    responsibilities: ['Plan the product and market', 'Manage cash flow and records', 'Hire and coordinate people', 'Follow registration and tax rules'],
    skills: ['Planning', 'Numeracy and record keeping', 'Selling and listening to customers', 'Resilience'],
    interests: ['Making something people will buy', 'Independence', 'Organising resources'],
    academicClusters: ['academic-business', 'academic-field'],
    techProClusters: ['techpro-agri', 'techpro-artisanry', 'techpro-hospitality'],
    legacyStrands: ['abm', 'gas'],
    collegePrograms: ['BS Entrepreneurship', 'BS Business Administration', 'BS Accountancy', 'BS Agribusiness'],
    tesda: ['Bookkeeping NC III', 'Food Processing NC II', 'Organic Agriculture Production NC II'],
    entryRoutes: ['Business electives with a small real venture', 'Any degree plus practical selling experience', 'Business registration steps are set by DTI, BIR and the local government; ask the nearest Negosyo Center'],
    alternatives: ['Family business management', 'Franchise operations', 'Social enterprise'],
    settings: ['Own business', 'Family enterprise', 'Online and physical shops'],
    entrepreneurship: 'This record is itself the self-employment route.',
    sources: ['ched', 'tesda', 'dole']
  }),
  entry({
    id: 'accountant',
    title: 'Accountant',
    category: 'finance',
    description:
      'Prepares and checks financial records and reports, and helps organisations follow accounting and tax rules.',
    responsibilities: ['Record transactions', 'Prepare financial statements', 'Support audits', 'Check tax compliance'],
    skills: ['Accuracy with numbers', 'Accounting rules', 'Attention to detail', 'Ethical judgement'],
    interests: ['Money and records', 'Finding errors', 'Structured rules'],
    academicClusters: ['academic-business'],
    techProClusters: [],
    legacyStrands: ['abm'],
    collegePrograms: ['BS Accountancy', 'BS Accounting Information Systems', 'BS Management Accounting'],
    tesda: ['Bookkeeping NC III'],
    licenses: ['PRC Certified Public Accountant examination, required for signing certain financial statements and for some roles'],
    entryRoutes: ['Business electives, then BS Accountancy', 'Bookkeeping work can lead to further study; check each employer’s requirements'],
    alternatives: ['Internal audit', 'Tax preparation', 'Payroll and bookkeeping services'],
    settings: ['Accounting firms', 'Company finance departments', 'Government agencies'],
    entrepreneurship: 'Bookkeeping services for small businesses are a common sideline or small enterprise.',
    sources: ['ched', 'prc', 'tesda']
  }),
  entry({
    id: 'teacher',
    title: 'Teacher (basic education)',
    category: 'education',
    description:
      'Plans lessons and helps learners understand a subject, checking progress and supporting learners who need more help.',
    responsibilities: ['Prepare lessons and materials', 'Assess learning fairly', 'Manage a classroom', 'Communicate with parents or guardians'],
    skills: ['Explanation', 'Lesson planning', 'Patience', 'Fair assessment'],
    interests: ['Helping people understand', 'A subject you enjoy', 'Working with young people'],
    academicClusters: ['academic-ash', 'academic-stem', 'academic-field'],
    techProClusters: [],
    legacyStrands: ['humss', 'gas', 'stem'],
    collegePrograms: ['Bachelor of Elementary Education', 'Bachelor of Secondary Education', 'Bachelor of Early Childhood Education'],
    licenses: ['PRC Licensure Examination for Teachers (LET), required for public school teaching and for many private schools'],
    entryRoutes: ['Any track, then an education degree', 'Subject specialisation through the chosen degree major'],
    alternatives: ['Tutoring and learning centres', 'Training and development work', 'Instructional material design'],
    settings: ['Public and private schools', 'Learning centres', 'Online teaching'],
    related: ['guidance-counselor'],
    sources: ['ched', 'prc']
  }),
  entry({
    id: 'nurse',
    title: 'Nurse',
    category: 'health',
    description:
      'Cares for patients, gives treatment under a care plan, records observations and supports patients and families.',
    responsibilities: ['Monitor vital signs and symptoms', 'Give medication and care', 'Record and report changes', 'Explain care to patients and families'],
    skills: ['Careful observation', 'Calm communication', 'Procedure accuracy', 'Stamina'],
    interests: ['Health and the human body', 'Direct care for people', 'Clinical practice'],
    academicClusters: ['academic-stem'],
    techProClusters: ['techpro-aesthetic'],
    legacyStrands: ['stem'],
    collegePrograms: ['BS Nursing'],
    tesda: ['Caregiving NC II'],
    licenses: ['PRC Nurse Licensure Examination, required to practise as a registered nurse'],
    entryRoutes: ['Academic STEM electives, then BS Nursing', 'Caregiving training supports entry-level care work but is not a nursing licence'],
    alternatives: ['Caregiving', 'Medical assisting', 'Community health work'],
    settings: ['Hospitals', 'Clinics', 'Community health centres'],
    sources: ['ched', 'prc', 'tesda']
  }),
  entry({
    id: 'medical-technologist',
    title: 'Medical technologist',
    category: 'health',
    description:
      'Runs laboratory tests on blood, tissue and other samples that doctors use to diagnose and monitor illness.',
    responsibilities: ['Prepare samples and reagents', 'Run and check laboratory tests', 'Record results accurately', 'Follow biosafety rules'],
    skills: ['Laboratory technique', 'Accuracy', 'Quality control', 'Record keeping'],
    interests: ['Laboratory science', 'Health', 'Careful procedures'],
    academicClusters: ['academic-stem'],
    techProClusters: [],
    legacyStrands: ['stem'],
    collegePrograms: ['BS Medical Technology', 'BS Medical Laboratory Science'],
    licenses: ['PRC Medical Technologist Licensure Examination'],
    entryRoutes: ['STEM electives, then a medical technology degree', 'Hospital laboratory internship is part of the degree'],
    alternatives: ['Laboratory aide roles with training', 'Research laboratory work', 'Public health laboratory support'],
    settings: ['Hospital laboratories', 'Diagnostic centres', 'Public health laboratories'],
    sources: ['ched', 'prc']
  }),
  entry({
    id: 'guidance-counselor',
    title: 'Guidance counselor',
    category: 'psychology',
    description:
      'Helps students understand their options, plan their studies and manage personal or academic difficulties, and refers them to specialists when needed.',
    responsibilities: ['Run individual and group guidance sessions', 'Help students plan studies and pathways', 'Keep confidential records', 'Refer cases that need clinical care'],
    skills: ['Active listening', 'Confidentiality', 'Assessment interpretation', 'Coordination with teachers and families'],
    interests: ['Understanding people', 'Student development', 'Careful, private work'],
    academicClusters: ['academic-ash'],
    techProClusters: [],
    legacyStrands: ['humss'],
    collegePrograms: ['BS Psychology', 'Master of Arts in Education (Guidance and Counseling) or an equivalent counselling programme'],
    licenses: ['PRC Guidance Counselor licensure requires the prescribed graduate study; check current PRC rules'],
    entryRoutes: ['Psychology degree, then graduate study in guidance and counselling', 'Some schools employ guidance teachers who work under a licensed counselor'],
    alternatives: ['Human resources and people development', 'Community case work', 'Training and workshops'],
    settings: ['Schools', 'Guidance offices', 'Community programmes'],
    sources: ['ched', 'prc']
  }),
  entry({
    id: 'lawyer',
    title: 'Lawyer',
    category: 'law',
    description:
      'Advises clients on their rights and obligations, prepares legal documents and represents them in court or before agencies.',
    responsibilities: ['Research law and precedent', 'Draft contracts and pleadings', 'Advise clients', 'Represent clients in proceedings'],
    skills: ['Reading and reasoning', 'Clear writing', 'Advocacy', 'Ethical judgement'],
    interests: ['Rules and fairness', 'Argument and debate', 'Reading and writing'],
    academicClusters: ['academic-ash'],
    techProClusters: [],
    legacyStrands: ['humss', 'gas'],
    collegePrograms: ['Any bachelor’s degree (Political Science and related programmes are common), then Juris Doctor'],
    licenses: ['Philippine Bar Examination, then admission to the Bar'],
    entryRoutes: ['Academic electives in social science and writing, then a bachelor’s degree, then law school', 'Law school admission rules differ by school'],
    alternatives: ['Paralegal work', 'Legal research', 'Compliance and policy roles'],
    settings: ['Law firms', 'Courts', 'Corporate legal departments', 'Government'],
    sources: ['ched', 'prc']
  }),
  entry({
    id: 'local-government-officer',
    title: 'Local government officer',
    category: 'government',
    description:
      'Carries out public services and programmes in a city or municipal hall, from planning and budgeting to frontline service.',
    responsibilities: ['Prepare programme documents', 'Coordinate with barangays and agencies', 'Track budgets and reports', 'Serve residents at the counter or in the field'],
    skills: ['Public administration basics', 'Written communication', 'Coordination', 'Record keeping'],
    interests: ['Public service', 'Community issues', 'Organising programmes'],
    academicClusters: ['academic-ash', 'academic-business'],
    techProClusters: [],
    legacyStrands: ['humss', 'abm', 'gas'],
    collegePrograms: ['BS Public Administration', 'BA Political Science', 'BS Community Development'],
    licenses: ['Civil service eligibility is required for many government positions; rules are set by the Civil Service Commission'],
    entryRoutes: ['Social science or business electives, then a relevant degree', 'Civil service eligibility examinations; check CSC announcements'],
    alternatives: ['Barangay or community programme work', 'Non-government organisation roles', 'Administrative support in public offices'],
    settings: ['City or municipal halls', 'National agencies', 'Barangays'],
    sources: ['ched', 'dole']
  }),
  entry({
    id: 'social-worker',
    title: 'Social worker',
    category: 'social',
    description:
      'Supports individuals, families and communities facing hardship, connects them to services and helps them plan next steps.',
    responsibilities: ['Assess needs and situations', 'Coordinate services and referrals', 'Keep confidential case records', 'Run community programmes'],
    skills: ['Listening and interviewing', 'Case documentation', 'Coordination', 'Boundary setting'],
    interests: ['Helping people directly', 'Community issues', 'Social justice'],
    academicClusters: ['academic-ash'],
    techProClusters: [],
    legacyStrands: ['humss'],
    collegePrograms: ['BS Social Work', 'BS Community Development'],
    licenses: ['PRC Social Worker Licensure Examination, required for registered social work positions'],
    entryRoutes: ['Social science electives, then BS Social Work', 'Field instruction is part of the degree'],
    alternatives: ['Community organising', 'Programme coordination in NGOs', 'Case management support roles'],
    settings: ['Social welfare offices', 'NGOs', 'Hospitals and schools'],
    sources: ['ched', 'prc']
  }),
  entry({
    id: 'graphic-designer',
    title: 'Graphic designer',
    category: 'arts',
    description:
      'Designs visual material such as posters, packaging, interfaces and social media content so that a message is clear and attractive.',
    responsibilities: ['Interpret a design brief', 'Produce layouts and artwork', 'Prepare files for print or screen', 'Revise work after feedback'],
    skills: ['Composition and colour', 'Design software', 'Typography', 'Taking critique'],
    interests: ['Visual communication', 'Making things look clear', 'Creative tools'],
    academicClusters: ['academic-ash'],
    techProClusters: ['techpro-creative'],
    legacyStrands: ['arts-design', 'ict'],
    collegePrograms: ['BS Fine Arts', 'BS Multimedia Arts', 'BA Communication Arts', 'BS Industrial Design'],
    tesda: ['Visual Graphic Design NC III', 'Animation NC II'],
    entryRoutes: ['Tech-Pro creative electives, then work or college', 'Academic arts electives, then a design or multimedia degree', 'A portfolio is usually the main entry requirement; check each employer'],
    alternatives: ['Illustration', 'User interface design', 'Print production'],
    settings: ['Design studios', 'Advertising agencies', 'Freelance', 'In-house creative teams'],
    entrepreneurship: 'Freelance design is a common self-employment route.',
    sources: ['ched', 'tesda']
  }),
  entry({
    id: 'multimedia-journalist',
    title: 'Multimedia journalist',
    category: 'media',
    description:
      'Researches, verifies and reports news across text, photo, video and audio for an audience.',
    responsibilities: ['Interview sources and check facts', 'Write and edit stories', 'Shoot or edit photo and video', 'Follow libel and ethics rules'],
    skills: ['Clear writing', 'Interviewing', 'Verification', 'Working to deadlines'],
    interests: ['Current events', 'Telling true stories', 'Asking questions'],
    academicClusters: ['academic-ash'],
    techProClusters: ['techpro-creative'],
    legacyStrands: ['humss', 'arts-design'],
    collegePrograms: ['BA Journalism', 'BA Communication', 'BA Broadcasting'],
    entryRoutes: ['Humanities or creative electives, then a communication degree', 'Campus publications and internships help build a portfolio'],
    alternatives: ['Public relations', 'Content production', 'Documentary work'],
    settings: ['Newsrooms', 'Digital publications', 'Freelance'],
    entrepreneurship: 'Independent reporting and content production are possible, usually after newsroom experience.',
    sources: ['ched', 'dole']
  }),
  entry({
    id: 'agronomist',
    title: 'Agronomist or farm manager',
    category: 'agriculture',
    description:
      'Improves crop production by choosing varieties, managing soil and water, and controlling pests and disease safely.',
    responsibilities: ['Plan planting and harvest schedules', 'Check soil and crop health', 'Manage inputs and labour', 'Record yields and costs'],
    skills: ['Plant science', 'Observation in the field', 'Planning and budgeting', 'Practical problem solving'],
    interests: ['Plants and food production', 'Outdoor work', 'Improving yields'],
    academicClusters: ['academic-stem'],
    techProClusters: ['techpro-agri'],
    legacyStrands: ['stem', 'gas'],
    collegePrograms: ['BS Agriculture', 'BS Agribusiness', 'BS Agricultural Engineering'],
    tesda: ['Agricultural Crops Production NC II', 'Organic Agriculture Production NC II', 'Agro-entrepreneurship NC II'],
    entryRoutes: ['Tech-Pro agri-fishery electives, then work or college', 'Academic STEM electives, then an agriculture degree'],
    alternatives: ['Agri-enterprise management', 'Agricultural extension work', 'Post-harvest handling'],
    settings: ['Farms', 'Agricultural companies', 'Extension offices'],
    entrepreneurship: 'Small farm enterprises and agri-supply businesses are common.',
    sources: ['ched', 'tesda', 'dole']
  }),
  entry({
    id: 'aquaculturist',
    title: 'Aquaculture technician or aquaculturist',
    category: 'fisheries',
    description:
      'Raises and monitors fish, shrimp or seaweed, manages water quality and keeps stock healthy.',
    responsibilities: ['Feed and sample stock', 'Test water quality', 'Prevent and report disease', 'Record growth and mortality'],
    skills: ['Observation', 'Water chemistry basics', 'Record keeping', 'Practical maintenance'],
    interests: ['Fish and marine life', 'Water environments', 'Hands-on production'],
    academicClusters: ['academic-stem'],
    techProClusters: ['techpro-agri'],
    legacyStrands: ['stem'],
    collegePrograms: ['BS Fisheries', 'BS Marine Biology', 'BS Aquaculture'],
    tesda: ['Aquaculture NC II'],
    entryRoutes: ['Tech-Pro agri-fishery electives, then work or college', 'STEM electives, then a fisheries degree'],
    alternatives: ['Fish processing and food safety', 'Coastal resource management', 'Marine transport work'],
    settings: ['Fish farms', 'Hatcheries', 'Coastal communities'],
    entrepreneurship: 'Small-scale aquaculture is a possible enterprise, subject to local permits.',
    sources: ['ched', 'tesda']
  }),
  entry({
    id: 'environmental-specialist',
    title: 'Environmental science specialist',
    category: 'environment',
    description:
      'Measures environmental conditions, assesses impacts and helps organisations reduce harm to air, water and land.',
    responsibilities: ['Collect field samples and data', 'Prepare impact assessments', 'Check compliance with environmental rules', 'Advise on mitigation'],
    skills: ['Field sampling', 'Data analysis', 'Report writing', 'Knowledge of environmental rules'],
    interests: ['Nature and ecosystems', 'Fieldwork', 'Evidence-based policy'],
    academicClusters: ['academic-stem'],
    techProClusters: ['techpro-agri'],
    legacyStrands: ['stem'],
    collegePrograms: ['BS Environmental Science', 'BS Environmental Engineering', 'BS Forestry', 'BS Geology'],
    entryRoutes: ['STEM electives, then an environmental degree', 'Technician roles can start from related vocational training'],
    alternatives: ['Environmental compliance work', 'Waste management operations', 'Conservation programmes'],
    settings: ['Government agencies', 'Consultancies', 'Industry compliance teams', 'NGOs'],
    sources: ['ched', 'dole']
  }),
  entry({
    id: 'sports-coach',
    title: 'Sports coach',
    category: 'sports',
    description:
      'Plans training, teaches technique and prepares athletes or teams for competition, with attention to safety and recovery.',
    responsibilities: ['Plan training sessions', 'Teach technique and tactics', 'Track athlete progress', 'Apply first aid and safety rules'],
    skills: ['Sport-specific technique', 'Planning', 'Communication', 'First aid'],
    interests: ['Sport and training', 'Teaching movement', 'Competition'],
    academicClusters: ['academic-sports'],
    techProClusters: ['techpro-aesthetic'],
    legacyStrands: ['sports'],
    collegePrograms: ['BS Sports Science', 'Bachelor of Physical Education', 'BS Exercise and Sports Sciences'],
    tesda: ['Fitness Training NC II where offered'],
    licenses: ['Coaching certification requirements are set by sports associations and schools, not by one national licence'],
    entryRoutes: ['Academic sports electives, then a sports science or PE degree', 'Playing experience plus coaching certification'],
    alternatives: ['Fitness trainer', 'PE teaching', 'Sports event management'],
    settings: ['Schools', 'Sports clubs', 'Community programmes'],
    entrepreneurship: 'Private coaching and fitness programmes are possible with the required local permits.',
    sources: ['ched', 'dole']
  }),
  entry({
    id: 'hospitality-supervisor',
    title: 'Hospitality operations supervisor',
    category: 'hospitality',
    description:
      'Runs the day-to-day service of a hotel, restaurant or events venue so guests are served well and costs stay controlled.',
    responsibilities: ['Schedule staff and shifts', 'Check service standards', 'Handle guest concerns', 'Track supplies and costs'],
    skills: ['Service standards', 'Team leadership', 'Guest communication', 'Cost awareness'],
    interests: ['Serving guests', 'Organising operations', 'Travel and tourism'],
    academicClusters: ['academic-business'],
    techProClusters: ['techpro-hospitality', 'techpro-aesthetic'],
    legacyStrands: ['abm', 'ict', 'gas'],
    collegePrograms: ['BS Hospitality Management', 'BS Tourism Management', 'BS Hotel and Restaurant Management'],
    tesda: ['Housekeeping NC II', 'Food and Beverage Services NC II', 'Events Management Services NC III', 'Front Office Services NC II where offered'],
    entryRoutes: ['Tech-Pro hospitality electives, then work or college', 'Business electives, then a hospitality degree'],
    alternatives: ['Front office work', 'Events coordination', 'Tourism promotion'],
    settings: ['Hotels and resorts', 'Restaurants', 'Convention centres'],
    entrepreneurship: 'Small accommodation, catering or events businesses are possible.',
    sources: ['ched', 'tesda', 'dole']
  }),
  entry({
    id: 'chef',
    title: 'Cook or chef',
    category: 'culinary',
    description:
      'Prepares food safely and consistently, develops menus and manages a kitchen’s production and hygiene.',
    responsibilities: ['Prepare and cook dishes', 'Follow food safety rules', 'Plan menus and portions', 'Manage kitchen stock and staff'],
    skills: ['Knife skills and cooking technique', 'Food safety', 'Timing under pressure', 'Teamwork'],
    interests: ['Cooking', 'Food quality', 'Working with your hands'],
    academicClusters: ['academic-business'],
    techProClusters: ['techpro-hospitality', 'techpro-agri'],
    legacyStrands: ['gas', 'abm'],
    collegePrograms: ['BS Culinary Arts', 'BS Hospitality Management'],
    tesda: ['Cookery NC II', 'Bread and Pastry Production NC II', 'Food Processing NC II'],
    entryRoutes: ['Tech-Pro hospitality electives, then work or college', 'Apprenticeship in a kitchen plus TESDA assessment; check the assessment centre’s requirements'],
    alternatives: ['Bakery production', 'Food processing', 'Catering operations'],
    settings: ['Restaurants', 'Hotels', 'Institutional kitchens', 'Catering'],
    entrepreneurship: 'Home-based food production and catering require food safety compliance and local permits.',
    sources: ['ched', 'tesda']
  }),
  entry({
    id: 'automotive-technician',
    title: 'Automotive service technician',
    category: 'automotive',
    description:
      'Inspects, repairs and maintains vehicles and engines, using diagnostic tools and following safety procedures.',
    responsibilities: ['Diagnose faults', 'Repair engines, electrical and chassis systems', 'Test vehicles after repair', 'Maintain tools and records'],
    skills: ['Mechanical reasoning', 'Tool use', 'Electrical basics', 'Safe work habits'],
    interests: ['Engines and machines', 'Fixing things', 'Practical diagnosis'],
    academicClusters: [],
    techProClusters: ['techpro-auto'],
    legacyStrands: ['ict', 'gas'],
    collegePrograms: ['BS Automotive Technology', 'BS Mechanical Engineering (for design roles)'],
    tesda: ['Automotive Servicing NC II', 'Motorcycle and Small Engine Servicing NC II'],
    entryRoutes: ['Tech-Pro automotive electives, then TESDA assessment or work', 'Entry-level helper roles lead to technician work with experience'],
    alternatives: ['Motorcycle servicing', 'Service adviser work', 'Parts and supply business'],
    settings: ['Service centres', 'Fleet garages', 'Dealerships'],
    entrepreneurship: 'Small repair shops are a common enterprise; local permits and safety rules apply.',
    sources: ['ched', 'tesda', 'dole']
  }),
  entry({
    id: 'electrical-technician',
    title: 'Electrical technician',
    category: 'electrical',
    description:
      'Installs, tests and maintains electrical wiring, panels and equipment safely, following the Philippine Electrical Code.',
    responsibilities: ['Install and terminate wiring', 'Test circuits and equipment', 'Find and fix faults', 'Follow safety and code requirements'],
    skills: ['Electrical theory basics', 'Safe measurement', 'Code compliance', 'Systematic troubleshooting'],
    interests: ['Electricity and circuits', 'Practical installation', 'Safety'],
    academicClusters: ['academic-stem'],
    techProClusters: ['techpro-industrial'],
    legacyStrands: ['stem', 'ict'],
    collegePrograms: ['BS Electrical Engineering', 'BS Electrical Technology'],
    tesda: ['Electrical Installation and Maintenance NC II', 'Photovoltaic Systems Installation NC II'],
    licenses: ['PRC Registered Master Electrician licence for some roles; check the scope of work and current PRC rules'],
    entryRoutes: ['Tech-Pro industrial electives, then TESDA assessment', 'Engineering degree route for design and supervisory roles'],
    alternatives: ['Electronics assembly and servicing', 'Solar photovoltaic installation', 'Building maintenance'],
    settings: ['Construction sites', 'Manufacturing plants', 'Building maintenance', 'Utilities'],
    entrepreneurship: 'Electrical services contracting is possible with the required licences and permits.',
    sources: ['ched', 'tesda', 'prc']
  }),
  entry({
    id: 'construction-supervisor',
    title: 'Construction site supervisor',
    category: 'construction',
    description:
      'Coordinates workers, materials and schedules on a construction site, and checks that work meets plans and safety rules.',
    responsibilities: ['Assign daily work', 'Check work against drawings', 'Track materials and progress', 'Enforce site safety'],
    skills: ['Reading plans', 'Coordination', 'Safety enforcement', 'Practical estimating'],
    interests: ['Building', 'Leading a crew', 'Outdoor practical work'],
    academicClusters: ['academic-stem'],
    techProClusters: ['techpro-construction'],
    legacyStrands: ['stem', 'gas'],
    collegePrograms: ['BS Civil Engineering', 'BS Construction Engineering and Management where offered'],
    tesda: ['Carpentry NC II', 'Masonry NC II', 'Shielded Metal Arc Welding NC II', 'Technical Drafting NC II'],
    entryRoutes: ['Tech-Pro construction electives, then work and TESDA assessment', 'Engineering degree for design and management roles'],
    alternatives: ['Skilled trades work', 'Quantity surveying', 'Safety officer roles with the required training'],
    settings: ['Construction sites', 'Contractor offices'],
    entrepreneurship: 'Small contracting and renovation businesses are possible with the required licences.',
    sources: ['ched', 'tesda']
  }),
  entry({
    id: 'mechatronics-technician',
    title: 'Mechatronics or production technician',
    category: 'manufacturing',
    description:
      'Maintains automated production equipment that combines mechanical, electrical and control systems.',
    responsibilities: ['Set up and test machines', 'Diagnose faults in control systems', 'Perform preventive maintenance', 'Record downtime and repairs'],
    skills: ['Mechanics and electronics', 'Programmable logic controllers', 'Systematic troubleshooting', 'Safety'],
    interests: ['Machines and automation', 'How systems combine', 'Precision work'],
    academicClusters: ['academic-stem'],
    techProClusters: ['techpro-industrial'],
    legacyStrands: ['stem', 'ict'],
    collegePrograms: ['BS Mechatronics Engineering', 'BS Mechanical Engineering', 'BS Electronics Engineering'],
    tesda: ['Mechatronics Servicing NC II', 'Electronic Products Assembly and Servicing NC II'],
    entryRoutes: ['Tech-Pro industrial electives, then TESDA assessment or work', 'Engineering degree for design roles'],
    alternatives: ['Industrial maintenance', 'Electronics servicing', 'Quality inspection'],
    settings: ['Factories', 'Processing plants', 'Utilities'],
    sources: ['ched', 'tesda', 'dole']
  }),
  entry({
    id: 'marine-deck-officer',
    title: 'Marine deck officer or seafarer',
    category: 'maritime',
    description:
      'Stands watch, navigates and runs deck operations on a vessel, following international safety and environmental rules.',
    responsibilities: ['Stand navigational watches', 'Plan and check the voyage', 'Run deck and cargo operations', 'Follow safety and pollution rules'],
    skills: ['Navigation', 'Discipline and watchkeeping', 'Teamwork at sea', 'Emergency response'],
    interests: ['The sea and ships', 'Travel', 'Structured work'],
    academicClusters: [],
    techProClusters: ['techpro-maritime'],
    legacyStrands: ['gas'],
    collegePrograms: ['BS Marine Transportation'],
    licenses: ['MARINA Certificate of Competency and PRC marine deck officer requirements apply; check current rules'],
    entryRoutes: ['Tech-Pro maritime electives, then BS Marine Transportation', 'Cadetship and sea service are part of progression'],
    alternatives: ['Ships catering', 'Port operations', 'Marine engineering support'],
    settings: ['Cargo and passenger vessels', 'Ports'],
    sources: ['ched', 'prc']
  }),
  entry({
    id: 'logistics-coordinator',
    title: 'Logistics coordinator',
    category: 'logistics',
    description:
      'Moves goods on time by coordinating suppliers, warehouses, transport and delivery schedules.',
    responsibilities: ['Plan shipments and routes', 'Track stock and deliveries', 'Coordinate with suppliers and drivers', 'Resolve delays and document them'],
    skills: ['Planning', 'Spreadsheet tracking', 'Communication', 'Problem solving under time pressure'],
    interests: ['Organising movement of goods', 'Schedules and systems', 'Practical coordination'],
    academicClusters: ['academic-business'],
    techProClusters: ['techpro-auto'],
    legacyStrands: ['abm', 'gas'],
    collegePrograms: ['BS Customs Administration', 'BS Logistics Management', 'BS Business Administration'],
    entryRoutes: ['Business electives, then a logistics or business degree', 'Entry roles in warehousing and delivery operations'],
    alternatives: ['Warehouse supervision', 'Customs brokerage assistance', 'Fleet scheduling'],
    settings: ['Warehouses', 'Distribution companies', 'Freight forwarders'],
    sources: ['ched', 'dole']
  }),
  entry({
    id: 'aircraft-maintenance-technician',
    title: 'Aircraft maintenance technician',
    category: 'aviation',
    description:
      'Inspects and repairs aircraft systems and structures under strict maintenance and safety procedures.',
    responsibilities: ['Perform scheduled inspections', 'Repair or replace components', 'Record maintenance accurately', 'Follow aviation safety rules'],
    skills: ['Mechanical and electrical systems', 'Precision work', 'Strict documentation', 'Safety discipline'],
    interests: ['Aircraft', 'Technical precision', 'Structured procedures'],
    academicClusters: ['academic-stem'],
    techProClusters: ['techpro-industrial'],
    legacyStrands: ['stem'],
    collegePrograms: ['BS Aircraft Maintenance Technology', 'BS Aeronautical Engineering'],
    tesda: ['Aircraft Maintenance Technology NC II where offered'],
    licenses: ['CAAP aircraft maintenance licence requirements apply; check current CAAP rules'],
    entryRoutes: ['STEM or industrial electives, then an aviation maintenance programme', 'Licensed technician progression requires documented experience'],
    alternatives: ['Avionics work', 'Ground support equipment maintenance', 'Airline technical records'],
    settings: ['Airports', 'Maintenance hangars', 'Airlines'],
    sources: ['ched', 'tesda']
  }),
  entry({
    id: 'marketing-officer',
    title: 'Marketing or sales officer',
    category: 'sales',
    description:
      'Finds out what customers need, plans how to reach them and measures whether a campaign or sales approach worked.',
    responsibilities: ['Research customers and competitors', 'Plan campaigns or sales targets', 'Coordinate content and events', 'Report results'],
    skills: ['Communication', 'Market research', 'Numeracy', 'Relationship building'],
    interests: ['Persuading and listening', 'Markets and trends', 'Creative campaigns'],
    academicClusters: ['academic-business', 'academic-ash'],
    techProClusters: ['techpro-creative'],
    legacyStrands: ['abm', 'humss'],
    collegePrograms: ['BS Business Administration (Marketing)', 'BS Marketing Management', 'BA Communication'],
    entryRoutes: ['Business electives, then a business or communication degree', 'Sales experience can lead to marketing roles'],
    alternatives: ['Retail management', 'Public relations', 'Market research'],
    settings: ['Companies', 'Agencies', 'Retail', 'Online businesses'],
    entrepreneurship: 'Affiliate selling and small online shops are common entry points to self-employment.',
    sources: ['ched', 'dole']
  }),
  entry({
    id: 'hr-officer',
    title: 'Human resources officer',
    category: 'hr',
    description:
      'Handles recruitment, employee records, pay and benefits support, and workplace policies.',
    responsibilities: ['Post vacancies and screen applicants', 'Maintain employee records', 'Support payroll and benefits', 'Explain policies and handle concerns'],
    skills: ['Confidentiality', 'Interviewing', 'Record accuracy', 'Labour law awareness'],
    interests: ['People and organisations', 'Fair process', 'Structured administration'],
    academicClusters: ['academic-business', 'academic-ash'],
    techProClusters: [],
    legacyStrands: ['abm', 'humss'],
    collegePrograms: ['BS Psychology', 'BS Business Administration', 'BS Human Resource Management'],
    entryRoutes: ['Business or social science electives, then a relevant degree', 'Administrative experience supports entry'],
    alternatives: ['Training coordination', 'Recruitment agency work', 'Payroll administration'],
    settings: ['Company HR departments', 'Recruitment agencies', 'Government offices'],
    sources: ['ched', 'dole']
  }),
  entry({
    id: 'emergency-medical-technician',
    title: 'Emergency medical technician or paramedic',
    category: 'safety',
    description:
      'Responds to emergencies, gives first aid and stabilises patients while transporting them to care.',
    responsibilities: ['Assess patients at the scene', 'Give first aid and basic life support', 'Transport patients safely', 'Record and hand over observations'],
    skills: ['First aid and basic life support', 'Calm decision making', 'Physical fitness', 'Clear reporting'],
    interests: ['Helping in emergencies', 'Health', 'Working in a team under pressure'],
    academicClusters: ['academic-sports', 'academic-stem'],
    techProClusters: ['techpro-aesthetic'],
    legacyStrands: ['sports', 'stem'],
    collegePrograms: ['BS Nursing', 'BS Emergency Medical Services where offered', 'BS Public Health'],
    tesda: ['First Aid and Basic Life Support training under the Academic Sports, Health, and Wellness cluster'],
    licenses: ['Emergency medical services certification requirements are set by DOH and local health offices; check current rules'],
    entryRoutes: ['Health or sports electives, then a health-related degree or EMS training', 'Volunteer emergency response work provides experience'],
    alternatives: ['Hospital aide roles', 'Safety officer work', 'Community health programmes'],
    settings: ['Ambulance services', 'Hospitals', 'Disaster response units'],
    sources: ['ched', 'dole']
  }),
  entry({
    id: 'ecommerce-seller',
    title: 'Online seller or e-commerce operator',
    category: 'selfemployment',
    description:
      'Sells products or services online, managing listings, orders, delivery and customer messages.',
    responsibilities: ['Source or make products', 'Create listings and content', 'Handle orders and returns', 'Track costs and earnings'],
    skills: ['Selling and writing', 'Basic photography', 'Record keeping', 'Customer service'],
    interests: ['Running your own venture', 'Online selling', 'Products and customers'],
    academicClusters: ['academic-business'],
    techProClusters: ['techpro-creative', 'techpro-artisanry'],
    legacyStrands: ['abm', 'ict', 'arts-design'],
    collegePrograms: ['BS Entrepreneurship', 'BS Business Administration', 'BS Marketing Management'],
    tesda: ['Bookkeeping NC III', 'Visual Graphic Design NC III'],
    entryRoutes: ['Business electives with a small real shop', 'Any track plus practical selling experience', 'Business registration and tax rules apply; ask the nearest Negosyo Center'],
    alternatives: ['Affiliate marketing', 'Content creation for brands', 'Physical retail'],
    settings: ['Home-based', 'Online marketplaces', 'Small warehouses'],
    entrepreneurship: 'This record is itself the self-employment route.',
    sources: ['ched', 'tesda', 'dole']
  }),
  entry({
    id: 'renewable-energy-technician',
    title: 'Renewable energy technician',
    category: 'emerging',
    description:
      'Installs and maintains solar, small wind and other renewable energy systems, including inverters and storage.',
    responsibilities: ['Mount panels or equipment', 'Wire and commission systems', 'Test performance', 'Maintain and troubleshoot installations'],
    skills: ['Electrical basics', 'Safe work at height', 'Measurement and testing', 'Customer explanation'],
    interests: ['Clean energy', 'Electrical systems', 'Practical installation'],
    academicClusters: ['academic-stem'],
    techProClusters: ['techpro-industrial'],
    legacyStrands: ['stem', 'ict'],
    collegePrograms: ['BS Electrical Engineering', 'BS Renewable Energy Engineering where offered', 'BS Electrical Technology'],
    tesda: ['Photovoltaic Systems Installation NC II', 'Electrical Installation and Maintenance NC II'],
    entryRoutes: ['Tech-Pro industrial electives, then TESDA assessment', 'Engineering degree for design and project roles'],
    alternatives: ['Energy efficiency auditing', 'Electrical maintenance', 'Sales and installation support'],
    settings: ['Installation sites', 'Energy companies', 'Building maintenance'],
    entrepreneurship: 'Solar installation services are a growing small-enterprise route; licences and permits apply.',
    sources: ['ched', 'tesda', 'dole']
  }),
  entry({
    id: 'digital-content-creator',
    title: 'Digital content creator',
    category: 'digital',
    description:
      'Plans, produces and publishes video, audio and written content for an audience or a client.',
    responsibilities: ['Research topics and plan content', 'Record and edit material', 'Publish and respond to the audience', 'Measure what worked'],
    skills: ['Storytelling', 'Editing tools', 'Consistency', 'Audience awareness'],
    interests: ['Making media', 'Topics you can explain', 'Working independently'],
    academicClusters: ['academic-ash'],
    techProClusters: ['techpro-creative'],
    legacyStrands: ['arts-design', 'humss', 'ict'],
    collegePrograms: ['BA Communication', 'BS Multimedia Arts', 'BA Film'],
    tesda: ['Animation NC II', 'Visual Graphic Design NC III'],
    entryRoutes: ['Creative electives and a public portfolio', 'Client work or a personal channel builds evidence of skill'],
    alternatives: ['Video editing', 'Social media management', 'Copywriting'],
    settings: ['Freelance', 'Agencies', 'Media companies'],
    entrepreneurship: 'Most content work is freelance or small-enterprise work; income varies and is not guaranteed.',
    sources: ['ched', 'tesda']
  }),
  entry({
    id: 'pharmacist',
    title: 'Pharmacist',
    category: 'health',
    description:
      'Dispenses medicines, checks prescriptions and advises patients and health workers on safe medicine use.',
    responsibilities: ['Check and dispense prescriptions', 'Explain dosage and precautions', 'Manage medicine stock safely', 'Record controlled substances correctly'],
    skills: ['Pharmacology', 'Accuracy', 'Patient communication', 'Regulatory compliance'],
    interests: ['Medicines and health', 'Careful detail', 'Advising people'],
    academicClusters: ['academic-stem'],
    techProClusters: [],
    legacyStrands: ['stem'],
    collegePrograms: ['BS Pharmacy'],
    licenses: ['PRC Pharmacist Licensure Examination'],
    entryRoutes: ['STEM electives, then BS Pharmacy', 'Internship hours are part of licensure requirements'],
    alternatives: ['Pharmacy assistance with training', 'Medical sales', 'Regulatory affairs'],
    settings: ['Pharmacies', 'Hospitals', 'Pharmaceutical companies'],
    sources: ['ched', 'prc']
  }),
  entry({
    id: 'agricultural-entrepreneur',
    title: 'Agri-entrepreneur',
    category: 'agriculture',
    description:
      'Runs a farm-based or food-supply business, from production through processing and selling.',
    responsibilities: ['Plan production and costs', 'Coordinate suppliers and buyers', 'Manage post-harvest handling', 'Keep financial records'],
    skills: ['Planning and budgeting', 'Production knowledge', 'Selling', 'Record keeping'],
    interests: ['Food and farming', 'Running a business', 'Rural enterprise'],
    academicClusters: ['academic-business'],
    techProClusters: ['techpro-agri'],
    legacyStrands: ['abm', 'stem'],
    collegePrograms: ['BS Agribusiness', 'BS Agriculture', 'BS Entrepreneurship'],
    tesda: ['Agro-entrepreneurship NC II', 'Food Processing NC II', 'Organic Agriculture Production NC II'],
    entryRoutes: ['Tech-Pro agri electives, then work or college', 'Family farm experience plus business training'],
    alternatives: ['Farm production management', 'Agricultural supply business', 'Food processing'],
    settings: ['Farms', 'Cooperatives', 'Food enterprises'],
    entrepreneurship: 'This record is itself the self-employment route.',
    sources: ['ched', 'tesda']
  })
];

const CAREER_BY_ID = new Map(CAREERS.map((career) => [career.id, career]));

export function careerById(id) {
  return CAREER_BY_ID.get(String(id)) ?? null;
}

export function categoryLabel(id) {
  return CAREER_CATEGORIES.find((category) => category.id === id)?.label ?? id;
}

/** Free-text search over titles, descriptions, skills, programmes and clusters. */
export function searchCareers({ query = '', category = null, cluster = null, legacyStrand = null } = {}) {
  const q = String(query ?? '').trim().toLowerCase();
  return CAREERS.filter((career) => {
    if (category && career.category !== category) return false;
    if (cluster && !(career.academicClusters.includes(cluster) || career.techProClusters.includes(cluster))) return false;
    if (legacyStrand && !career.legacyStrands.includes(legacyStrand)) return false;
    if (!q) return true;
    const haystack = [
      career.title,
      career.description,
      career.category,
      ...career.skills,
      ...career.interests,
      ...career.collegePrograms,
      ...career.tesda,
      ...career.academicClusters,
      ...career.techProClusters,
      ...career.legacyStrands
    ]
      .join(' ')
      .toLowerCase();
    return q.split(/\s+/).every((word) => haystack.includes(word));
  });
}

export const DIRECTORY_COUNTS = {
  careers: CAREERS.length,
  categories: CAREER_CATEGORIES.length,
  withTesda: CAREERS.filter((career) => career.tesda.length > 0).length,
  withLicence: CAREERS.filter((career) => career.licenses.length > 0).length,
  withCollege: CAREERS.filter((career) => career.collegePrograms.length > 0).length
};

export const DIRECTORY_DISCLAIMER =
  'These records are curated from official agency information for exploration. They do not list salaries, employment rates or admission cut-offs, because those change and vary by school and employer. Confirm current requirements with the school, TESDA, PRC or employer.';
