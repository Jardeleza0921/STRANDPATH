/**
 * Strand and activity evaluation configuration (draft).
 *
 * Every entry is written from content that already exists in STRANDPATH:
 * `shared/content.js` (strand summary, interests, skills, learn, suited) and
 * `shared/strand-activities.js` (objectives, instructions, completionCriteria).
 *
 * Status is `draft` on purpose. The criteria were derived, not approved by a
 * subject teacher, so they produce an advisory score and cannot fail a student
 * on their own. No expected answer, answer key or competency is invented.
 */

export const RUBRIC_VERSION = '1.0';
export const RUBRIC_STATUS = 'draft';

/**
 * What each strand asks a student to demonstrate. Used as context and to weight
 * reasoning markers. `evidenceOf` lists the kinds of work the strand values.
 */
export const STRAND_PROFILES = {
  stem: {
    code: 'STEM',
    name: 'Science, Technology, Engineering & Mathematics',
    description: 'Investigation, measurement, data and structured problem solving.',
    knowledgeAreas: ['Scientific method', 'Mathematics', 'Data handling', 'Laboratory and field practice'],
    evidenceOf: ['Testable question', 'Controlled variables', 'Recorded measurements', 'Evidence-based conclusion'],
    reasoningTerms: ['because', 'therefore', 'evidence', 'result', 'measure', 'variable', 'test', 'compare', 'data'],
    unsureWhen: ['No measurement or trial is reported', 'The answer describes a topic but not a test']
  },
  abm: {
    code: 'ABM',
    name: 'Accountancy, Business & Management',
    description: 'Business operations, financial records, planning and presentation.',
    knowledgeAreas: ['Business mathematics', 'Bookkeeping', 'Marketing', 'Management and economics'],
    evidenceOf: ['Cost or record table', 'Stated decision criteria', 'Numbers that add up', 'Clear customer or problem'],
    reasoningTerms: ['cost', 'price', 'profit', 'margin', 'customer', 'because', 'therefore', 'record', 'balance'],
    unsureWhen: ['Costs or amounts are named but never calculated', 'No decision or customer is identified']
  },
  humss: {
    code: 'HUMSS',
    name: 'Humanities & Social Sciences',
    description: 'People, society, language and ideas, with evidence-based argument.',
    knowledgeAreas: ['Social sciences', 'Writing', 'Critical reading', 'Community engagement'],
    evidenceOf: ['Claim supported by a source', 'Quoted or recorded voices', 'Considered limitation', 'Clear written argument'],
    reasoningTerms: ['because', 'however', 'evidence', 'source', 'claim', 'therefore', 'suggests', 'although'],
    unsureWhen: ['Only opinion is given, with no source or observation', 'The view of other people is summarised as fact']
  },
  gas: {
    code: 'GAS',
    name: 'General Academic Strand',
    description: 'A broad base across academic strands, with adaptability and self-direction.',
    knowledgeAreas: ['Cross-disciplinary study', 'Communication', 'Research in daily life', 'Self-management'],
    evidenceOf: ['Explanation adapted to a reader', 'Two accounts compared', 'Four-week record', 'Observation separated from inference'],
    reasoningTerms: ['because', 'compare', 'differ', 'therefore', 'measure', 'record', 'suggest', 'explain'],
    unsureWhen: ['The answer stays general and names no real example', 'Two sources are mentioned but not compared']
  },
  ict: {
    code: 'ICT',
    name: 'Information & Communications Technology (TVL)',
    description: 'Project-based building, testing and troubleshooting of digital systems.',
    knowledgeAreas: ['Programming fundamentals', 'Computer systems', 'Networking', 'Digital media'],
    evidenceOf: ['A working output or file', 'Test result at a stated setting', 'Ordered troubleshooting steps', 'Recorded request or setting values'],
    reasoningTerms: ['because', 'test', 'error', 'check', 'status', 'fix', 'result', 'setting'],
    unsureWhen: ['No output, screenshot or test result is described', 'Steps are listed without any result']
  },
  'arts-design': {
    code: 'A&D',
    name: 'Arts & Design',
    description: 'Creative practice, craft and revision after feedback.',
    knowledgeAreas: ['Creative industries', 'Composition', 'Materials and tools', 'Portfolio practice'],
    evidenceOf: ['Dated piece or version', 'Stated intent', 'Specific revision', 'Feedback that was used'],
    reasoningTerms: ['because', 'notice', 'change', 'revision', 'material', 'intent', 'feedback'],
    unsureWhen: ['The work is described only as nice or meaningful', 'No piece, version or decision is named']
  },
  sports: {
    code: 'SPORTS',
    name: 'Sports Track',
    description: 'Training, safety, coaching and fitness leadership with sports science basics.',
    knowledgeAreas: ['Human movement', 'Safety in physical activity', 'Coaching and officiating', 'Fitness testing'],
    evidenceOf: ['Dated training log', 'Effort or recovery measure', 'Progression with rest days', 'Specific correction given'],
    reasoningTerms: ['because', 'load', 'rest', 'recovery', 'effort', 'week', 'safety', 'improve'],
    unsureWhen: ['No session, date or measure is reported', 'A plan is described without progression or rest']
  }
};

/**
 * One rubric per strand activity. `points` add up to `maxScore`.
 * `terms` are the concepts the answer must show, with simple equivalents.
 * `requires` marks evidence that cannot be inferred from wording alone.
 */
export const ACTIVITY_RUBRICS = {
  /* ------------------------------------------------------------------ STEM */
  'stem-control-the-variables': {
    maxScore: 10,
    criteria: [
      { id: 'question', label: 'States a testable question', points: 2, type: 'concept', looksFor: 'A question in the form "Does changing ___ affect ___?"', terms: ['does changing', 'affect', 'question', 'want to answer'] },
      { id: 'variables', label: 'Separates changed, kept and measured variables', points: 4, type: 'concept', looksFor: 'A variables table with what changes, what stays the same, what is measured', terms: ['keep the same', 'control', 'change', 'measure', 'variable'] },
      { id: 'trials', label: 'Runs three trials per setting', points: 2, type: 'evidence', looksFor: 'At least three trials for every setting', terms: ['trial', 'three', '3'], requires: 'number' },
      { id: 'results', label: 'Records every result, including surprises', points: 2, type: 'evidence', looksFor: 'A results table with all trials, not only the expected one', terms: ['result', 'record', 'table', 'surprise'] }
    ]
  },
  'stem-model-a-real-system': {
    maxScore: 10,
    criteria: [
      { id: 'parts', label: 'Breaks the system into labelled parts', points: 3, type: 'structure', looksFor: 'Boxes for parts, each with a label', terms: ['part', 'box', 'label', 'diagram'] },
      { id: 'connections', label: 'Shows what flows between parts', points: 3, type: 'structure', looksFor: 'Arrows labelled with what moves along them', terms: ['arrow', 'flow', 'connect', 'input', 'output'] },
      { id: 'prediction', label: 'Predicts one outcome', points: 2, type: 'reasoning', looksFor: 'One traced change and its effect on another part', terms: ['predict', 'would happen', 'change', 'effect'] },
      { id: 'limitation', label: 'Names where the model is wrong', points: 2, type: 'reasoning', looksFor: 'A written limitation of the model', terms: ['wrong', 'limit', 'probably', 'not show'] }
    ]
  },
  'stem-data-notebook': {
    maxScore: 10,
    criteria: [
      { id: 'measurements', label: 'Records dated measurements', points: 3, type: 'evidence', looksFor: 'Fifteen dated values', terms: ['day', 'date', 'measure', 'record'], requires: 'number' },
      { id: 'units', label: 'Uses units', points: 2, type: 'evidence', looksFor: 'Every value has a unit', terms: ['unit', 'cm', 'ml', 'minutes', 'grams'], requires: 'unit' },
      { id: 'summary', label: 'Summarises the data', points: 3, type: 'reasoning', looksFor: 'Average, lowest and highest value', terms: ['average', 'mean', 'lowest', 'highest', 'total'] },
      { id: 'limitation', label: 'States what the numbers cannot show', points: 2, type: 'reasoning', looksFor: 'An honest limitation of the data', terms: ['cannot tell', 'limit', 'not prove', 'affected'] }
    ]
  },
  'stem-calibrate-and-check': {
    maxScore: 10,
    criteria: [
      { id: 'reference', label: 'Checks the tool against a known reference', points: 3, type: 'evidence', looksFor: 'The reference used and why it is known', terms: ['reference', 'known', 'check against', 'ruler', 'litre'] },
      { id: 'readings', label: 'Takes three comparison readings', points: 3, type: 'evidence', looksFor: 'Three readings with the difference for each', terms: ['reading', 'three', '3', 'difference'], requires: 'number' },
      { id: 'difference', label: 'Calculates how far each reading is off', points: 2, type: 'reasoning', looksFor: 'A stated gap between reading and reference', terms: ['difference', 'off by', 'error', 'gap'] },
      { id: 'note', label: 'Says when the tool is good enough', points: 2, type: 'reasoning', looksFor: 'A note on acceptable limits', terms: ['good enough', 'limit', 'acceptable', 'when'] }
    ]
  },

  /* ------------------------------------------------------------------- ABM */
  'abm-unit-economics': {
    maxScore: 10,
    criteria: [
      { id: 'unit-costs', label: 'Lists the cost of one unit', points: 3, type: 'evidence', looksFor: 'Every cost per unit, including packaging and transport', terms: ['cost', 'unit', 'packaging', 'transport', 'ingredient'] },
      { id: 'fixed-share', label: 'Adds a share of one-time costs', points: 2, type: 'reasoning', looksFor: 'A tool, permit or rental spread across units', terms: ['fixed', 'once', 'one time', 'rental', 'permit', 'tool'] },
      { id: 'price-margin', label: 'Sets a price and a margin', points: 3, type: 'reasoning', looksFor: 'Price, margin and the arithmetic behind them', terms: ['price', 'margin', 'profit', 'sell'], requires: 'number' },
      { id: 'break-even', label: 'Calculates break-even', points: 2, type: 'reasoning', looksFor: 'Units needed to cover the one-time costs', terms: ['break even', 'break-even', 'units', 'cover', 'sell'] }
    ]
  },
  'abm-bookkeeping-week': {
    maxScore: 10,
    criteria: [
      { id: 'entries', label: 'Records income and expenses with dates', points: 3, type: 'evidence', looksFor: 'Dated entries with a short description', terms: ['date', 'income', 'expense', 'amount', 'description'], requires: 'number' },
      { id: 'balance', label: 'Keeps a running balance', points: 3, type: 'evidence', looksFor: 'A balance after each entry', terms: ['balance', 'running', 'total', 'after each'] },
      { id: 'reconcile', label: 'Compares the record with cash on hand', points: 2, type: 'reasoning', looksFor: 'Actual cash counted and compared', terms: ['cash', 'count', 'compare', 'actual'] },
      { id: 'reason', label: 'Explains the difference', points: 2, type: 'reasoning', looksFor: 'One likely reason for any gap', terms: ['difference', 'reason', 'because', 'likely'] }
    ]
  },
  'abm-one-page-pitch': {
    maxScore: 10,
    criteria: [
      { id: 'problem-customer', label: 'Names the problem and the customer', points: 3, type: 'concept', looksFor: 'One real problem and the specific person who has it', terms: ['problem', 'customer', 'person', 'who'] },
      { id: 'solution', label: 'Explains the solution briefly', points: 2, type: 'concept', looksFor: 'The solution in about three sentences', terms: ['solution', 'solve', 'offer', 'would'] },
      { id: 'evidence', label: 'Supports the claim with evidence', points: 3, type: 'evidence', looksFor: 'A survey, test or observation that supports it', terms: ['evidence', 'survey', 'test', 'data', 'observation', 'proof'] },
      { id: 'number', label: 'Gives one number for the opportunity', points: 2, type: 'evidence', looksFor: 'One figure that shows size', terms: ['number', 'market', 'size', 'opportunity', 'students'], requires: 'number' }
    ]
  },
  'abm-decision-criteria': {
    maxScore: 10,
    criteria: [
      { id: 'criteria', label: 'Writes four criteria before comparing', points: 3, type: 'concept', looksFor: 'Four named criteria such as price, delivery, quality, reliability', terms: ['criteria', 'price', 'delivery', 'quality', 'reliability'] },
      { id: 'weights', label: 'Weights each criterion', points: 2, type: 'reasoning', looksFor: 'A weight or importance order for each', terms: ['weight', 'important', 'rank', 'score'] },
      { id: 'comparison', label: 'Scores two real options', points: 3, type: 'evidence', looksFor: 'Two options scored per criterion', terms: ['option', 'supplier', 'score', 'out of five', 'compare'], requires: 'number' },
      { id: 'justification', label: 'Explains whether the result fits instinct', points: 2, type: 'reasoning', looksFor: 'A written reason for the choice', terms: ['because', 'choose', 'decision', 'instinct', 'justify'] }
    ]
  },

  /* ----------------------------------------------------------------- HUMSS */
  'humss-community-listening': {
    maxScore: 10,
    criteria: [
      { id: 'open-questions', label: 'Asks open questions', points: 3, type: 'concept', looksFor: 'Questions about experience, without advice', terms: ['ask', 'question', 'open', 'experience', 'how'] },
      { id: 'three-voices', label: 'Records three different voices', points: 2, type: 'evidence', looksFor: 'Three people with different roles', terms: ['three', '3', 'people', 'different', 'role'] },
      { id: 'no-steering', label: 'Keeps the answer unsteered', points: 2, type: 'reasoning', looksFor: 'Says they did not argue or advise', terms: ['did not', 'record only', 'without', 'no advice', 'argue'] },
      { id: 'summary', label: 'Summarises each view and one shared finding', points: 3, type: 'reasoning', looksFor: 'One sentence per view plus what all three agree on', terms: ['summary', 'agree', 'shared', 'view', 'sentence'] }
    ]
  },
  'humss-evidence-paragraph': {
    maxScore: 10,
    criteria: [
      { id: 'claim', label: 'Makes one clear claim', points: 2, type: 'concept', looksFor: 'A single arguable statement', terms: ['claim', 'argue', 'statement'] },
      { id: 'evidence', label: 'Supports the claim with a source', points: 4, type: 'evidence', looksFor: 'A document, interview or observation with details', terms: ['evidence', 'source', 'document', 'interview', 'observation', 'survey'] },
      { id: 'explanation', label: 'Explains how the evidence supports the claim', points: 2, type: 'reasoning', looksFor: 'Link between evidence and claim', terms: ['because', 'supports', 'shows', 'means'] },
      { id: 'limitation', label: 'Names a limitation of the evidence', points: 2, type: 'reasoning', looksFor: 'One honest limit of the source', terms: ['limit', 'weak', 'cannot', 'small sample', 'only'] }
    ]
  },
  'humss-source-check': {
    maxScore: 10,
    criteria: [
      { id: 'profile', label: 'Profiles the source', points: 4, type: 'evidence', looksFor: 'Author, publisher, date and who benefits', terms: ['author', 'publisher', 'date', 'benefit', 'who'] },
      { id: 'claim-check', label: 'Checks one claim against the source', points: 3, type: 'reasoning', looksFor: 'Whether the source itself supplies evidence', terms: ['claim', 'evidence', 'supports', 'does not'] },
      { id: 'trust', label: 'Gives a trust judgement with a reason', points: 3, type: 'reasoning', looksFor: 'How much they trust it and why', terms: ['trust', 'would', 'reason', 'because', 'reliable'] }
    ]
  },
  'humss-place-story': {
    maxScore: 10,
    criteria: [
      { id: 'detail', label: 'Uses concrete sensory detail', points: 4, type: 'concept', looksFor: 'Sound, smell and one specific object', terms: ['sound', 'smell', 'object', 'detail', 'hear'] },
      { id: 'length', label: 'Writes about 250 words', points: 2, type: 'structure', looksFor: 'A draft near the asked length', terms: ['250', 'words', 'draft'] },
      { id: 'show-not-tell', label: 'Lets detail carry the meaning', points: 1, type: 'reasoning', looksFor: 'Little or no explaining of why it matters', terms: ['matters', 'means', 'important'] },
      { id: 'revision', label: 'Records a reader response and a revision', points: 3, type: 'evidence', looksFor: 'What the reader pictured and what changed', terms: ['reader', 'asked', 'revise', 'changed', 'paragraph'] }
    ]
  },
  'humss-study-commitment': {
    maxScore: 10,
    criteria: [
      { id: 'commitment', label: 'Sets one small repeatable habit', points: 3, type: 'concept', looksFor: 'A 15-minute habit at a fixed time', terms: ['habit', '15 minute', 'read', 'write', 'schedule', 'fixed'] },
      { id: 'log', label: 'Logs four days', points: 3, type: 'evidence', looksFor: 'A day-by-day record of doing or missing it', terms: ['day', 'date', 'did', 'missed', 'log'], requires: 'number' },
      { id: 'reasons', label: 'Gives real reasons for misses', points: 2, type: 'reasoning', looksFor: 'Reasons other than "no time"', terms: ['reason', 'missed', 'because', 'instead'] },
      { id: 'revision', label: 'Revises the plan for next week', points: 2, type: 'reasoning', looksFor: 'A changed schedule based on the log', terms: ['next week', 'revise', 'plan', 'change'] }
    ]
  },

  /* ------------------------------------------------------------------- GAS */
  'gas-explain-a-system': {
    maxScore: 10,
    criteria: [
      { id: 'idea', label: 'Chooses one real idea', points: 2, type: 'concept', looksFor: 'An idea actually learned this quarter', terms: ['learn', 'idea', 'quarter', 'lesson', 'subject'] },
      { id: 'audience', label: 'Writes for a younger reader', points: 3, type: 'reasoning', looksFor: 'Grade 6 words and examples', terms: ['grade 6', 'younger', 'simple', 'example', 'imagine'] },
      { id: 'jargon', label: 'Replaces technical words', points: 3, type: 'reasoning', looksFor: 'Three technical terms replaced with examples', terms: ['technical', 'word', 'replace', 'example', 'term'] },
      { id: 'question', label: 'Records one question from the reader', points: 2, type: 'evidence', looksFor: 'A real question someone asked', terms: ['question', 'asked', 'read', 'they'] }
    ]
  },
  'gas-role-interviews': {
    maxScore: 10,
    criteria: [
      { id: 'roles', label: 'Interviews two different roles', points: 3, type: 'evidence', looksFor: 'Two named roles and what each does', terms: ['role', 'two', '2', 'people', 'different'] },
      { id: 'records', label: 'Keeps the two accounts separate', points: 2, type: 'structure', looksFor: 'Separate notes instead of a merged summary', terms: ['record', 'separate', 'note', 'answer', 'first', 'second'] },
      { id: 'differences', label: 'Compares where the accounts differ', points: 3, type: 'reasoning', looksFor: 'At least three differences and why', terms: ['differ', 'difference', 'because', 'compare', 'disagree'] },
      { id: 'no-steering', label: 'Does not correct the interviewees', points: 2, type: 'reasoning', looksFor: 'States that they listened without steering', terms: ['did not', 'correct', 'without', 'listen', 'argue'] }
    ]
  },
  'gas-compare-two-sources': {
    maxScore: 10,
    criteria: [
      { id: 'two-accounts', label: 'States what each source says happened', points: 3, type: 'evidence', looksFor: 'Two accounts side by side', terms: ['source', 'account', 'says', 'two', 'first', 'second'] },
      { id: 'omissions', label: 'Names what each leaves out', points: 3, type: 'reasoning', looksFor: 'Missing facts and differences in emphasis', terms: ['leaves out', 'omit', 'missing', 'emphasis', 'does not mention'] },
      { id: 'disagreement', label: 'Identifies a factual disagreement', points: 2, type: 'reasoning', looksFor: 'One fact the two accounts disagree on', terms: ['disagree', 'fact', 'claim', 'different'] },
      { id: 'judgement', label: 'Judges which is better supported', points: 2, type: 'reasoning', looksFor: 'A choice with reasons', terms: ['reliable', 'because', 'better', 'supported', 'why'] }
    ]
  },
  'gas-four-week-experiment': {
    maxScore: 10,
    criteria: [
      { id: 'habit', label: 'Changes one habit', points: 2, type: 'concept', looksFor: 'A single habit and a four-week window', terms: ['habit', 'one', 'four week', 'change'] },
      { id: 'measure', label: 'States what is measured each week', points: 3, type: 'concept', looksFor: 'A weekly measure such as minutes or pages', terms: ['measure', 'minute', 'page', 'each week', 'record'] },
      { id: 'log', label: 'Records four weekly measurements', points: 3, type: 'evidence', looksFor: 'Four weeks of values, including bad weeks', terms: ['week', 'four', 'record', 'log', 'data'], requires: 'number' },
      { id: 'review', label: 'Reviews what the record shows', points: 2, type: 'reasoning', looksFor: 'A review grounded in the record, not memory', terms: ['record', 'shows', 'memory', 'review', 'learned'] }
    ]
  },
  'gas-field-observation': {
    maxScore: 10,
    criteria: [
      { id: 'observation', label: 'Records only what can be observed', points: 4, type: 'evidence', looksFor: 'Seen, heard or counted detail with times', terms: ['see', 'hear', 'count', 'time', 'record', 'observed'] },
      { id: 'inference', label: 'Separates inference from observation', points: 2, type: 'reasoning', looksFor: 'Inferences marked as such', terms: ['this suggests', 'inference', 'maybe', 'might'] },
      { id: 'system', label: 'Observes a real system', points: 2, type: 'concept', looksFor: 'Drainage, shade, foot traffic or similar', terms: ['system', 'drainage', 'shade', 'traffic', 'path'] },
      { id: 'measurement', label: 'Plans a measurement to confirm', points: 2, type: 'reasoning', looksFor: 'One measurement that would test an inference', terms: ['measure', 'confirm', 'test', 'would need'] }
    ]
  },

  /* ------------------------------------------------------------------- ICT */
  'ict-static-page': {
    maxScore: 10,
    criteria: [
      { id: 'structure', label: 'Uses semantic HTML', points: 3, type: 'structure', looksFor: 'Heading, paragraph and a list of links', terms: ['html', 'heading', 'paragraph', 'list', 'link'] },
      { id: 'css', label: 'Adds simple CSS', points: 3, type: 'structure', looksFor: 'Spacing and one accent colour, no framework', terms: ['css', 'colour', 'spacing', 'style', 'font'] },
      { id: 'phone-check', label: 'Checks the page at phone width', points: 2, type: 'evidence', looksFor: 'A device-toolbar test and what it showed', terms: ['phone', 'mobile', 'width', 'device', 'toolbar'] },
      { id: 'troubleshooting', label: 'Records one problem and its fix', points: 2, type: 'reasoning', looksFor: 'The exact change that solved it', terms: ['problem', 'fix', 'change', 'solved', 'because'] }
    ]
  },
  'ict-troubleshooting-tree': {
    maxScore: 10,
    criteria: [
      { id: 'tree', label: 'Splits the fault into testable causes', points: 3, type: 'structure', looksFor: 'A tree of causes and checks', terms: ['tree', 'cause', 'branch', 'check', 'possible'] },
      { id: 'cheapest-first', label: 'Starts with the cheapest check', points: 2, type: 'reasoning', looksFor: 'Check order with a reason', terms: ['cheap', 'first', 'start', 'order', 'because'] },
      { id: 'three-checks', label: 'Runs three real checks', points: 3, type: 'evidence', looksFor: 'Three checks with their results', terms: ['three', '3', 'check', 'result', 'device'], requires: 'number' },
      { id: 'next', label: 'Chooses the next branch with a reason', points: 2, type: 'reasoning', looksFor: 'A stated next test and why', terms: ['next', 'would', 'because', 'branch'] }
    ]
  },
  'ict-request-trace': {
    maxScore: 10,
    criteria: [
      { id: 'requests', label: 'Records five requests', points: 4, type: 'evidence', looksFor: 'Method, status and size for each', terms: ['request', 'method', 'status', 'size', 'network'] },
      { id: 'extremes', label: 'Finds the slowest and the largest', points: 2, type: 'evidence', looksFor: 'Values that match the recording', terms: ['slowest', 'largest', 'biggest', 'longest'] },
      { id: 'explanation', label: 'Explains the exchange in own words', points: 4, type: 'reasoning', looksFor: 'What the browser asked for and what came back', terms: ['browser', 'asked', 'came back', 'response', 'server'] }
    ]
  },
  'ict-inventory-sheet': {
    maxScore: 10,
    criteria: [
      { id: 'items', label: 'Lists at least ten items', points: 3, type: 'evidence', looksFor: 'Quantity and unit cost per item', terms: ['item', 'quantity', 'unit cost', 'ten'] },
      { id: 'formulas', label: 'Uses formulas for totals', points: 4, type: 'structure', looksFor: 'A formula per row and one SUM', terms: ['formula', 'total', 'sum', 'column'] },
      { id: 'formatting', label: 'Highlights items below reorder level', points: 2, type: 'structure', looksFor: 'Conditional formatting on a reorder level', terms: ['conditional', 'highlight', 'reorder', 'level'] },
      { id: 'check', label: 'Confirms dependent totals update', points: 1, type: 'evidence', looksFor: 'One quantity changed and the result', terms: ['change', 'update', 'confirm', 'dependent'] }
    ]
  },
  'ict-usability-check': {
    maxScore: 10,
    criteria: [
      { id: 'task', label: 'Chooses one real task', points: 2, type: 'concept', looksFor: 'A single task in an app the student uses', terms: ['task', 'find', 'schedule', 'app', 'website'] },
      { id: 'observation', label: 'Watches without helping', points: 4, type: 'evidence', looksFor: 'Where the person hesitated, misclicked or asked', terms: ['watch', 'hesitate', 'misclick', 'question', 'observed'] },
      { id: 'no-help', label: 'Does not step in', points: 1, type: 'reasoning', looksFor: 'States that no help was given', terms: ['without helping', 'did not help', 'no help', 'silent'] },
      { id: 'change', label: 'Proposes one design change', points: 3, type: 'reasoning', looksFor: 'A sketch change and the expected effect', terms: ['sketch', 'change', 'expect', 'improve', 'because'] }
    ]
  },

  /* ------------------------------------------------------------ Arts & Design */
  'ad-sketchbook-week': {
    maxScore: 10,
    criteria: [
      { id: 'seven', label: 'Makes one piece on each of seven days', points: 3, type: 'evidence', looksFor: 'Seven dated pieces', terms: ['seven', '7', 'day', 'date'], requires: 'number' },
      { id: 'daily', label: 'Keeps each piece small and unfinished', points: 3, type: 'concept', looksFor: 'Short studies, no erasing or restarting', terms: ['minute', 'small', 'sketch', 'study', 'colour'] },
      { id: 'labels', label: 'Labels each page', points: 2, type: 'structure', looksFor: 'A date and one word per page', terms: ['label', 'date', 'word', 'exploring'] },
      { id: 'choice', label: 'Chooses one piece to develop', points: 2, type: 'reasoning', looksFor: 'The chosen piece and a written reason', terms: ['circle', 'choose', 'develop', 'why', 'because'] }
    ]
  },
  'ad-critique-and-revise': {
    maxScore: 10,
    criteria: [
      { id: 'versions', label: 'Records the work before and after', points: 3, type: 'evidence', looksFor: 'Two versions, photographed or exported', terms: ['before', 'after', 'version', 'photograph', 'record'] },
      { id: 'questions', label: 'Asks specific critique questions', points: 3, type: 'reasoning', looksFor: 'What people noticed first and where they were confused', terms: ['notice', 'confused', 'ask', 'question', 'feedback'] },
      { id: 'revision', label: 'Makes one deliberate revision', points: 2, type: 'reasoning', looksFor: 'One aspect changed on purpose', terms: ['one', 'change', 'revise', 'aspect'] },
      { id: 'note', label: 'Explains what changed', points: 2, type: 'reasoning', looksFor: 'A written note comparing the two versions', terms: ['changed', 'because', 'sentences', 'different'] }
    ]
  },
  'ad-work-caption': {
    maxScore: 10,
    criteria: [
      { id: 'materials', label: 'States materials and process', points: 3, type: 'concept', looksFor: 'What the piece is made with', terms: ['material', 'made', 'used', 'process', 'paper', 'paint'] },
      { id: 'decision', label: 'Names the decision behind the work', points: 3, type: 'reasoning', looksFor: 'One choice the student is proudest of', terms: ['decision', 'proud', 'choose', 'choice'] },
      { id: 'change', label: 'Names one thing they would change', points: 2, type: 'reasoning', looksFor: 'A specific change, not a general wish', terms: ['change', 'would', 'different', 'instead'] },
      { id: 'length', label: 'Keeps the caption near 100 words', points: 2, type: 'structure', looksFor: 'A short caption without empty praise', terms: ['100', 'words', 'caption', 'meaningful', 'unique'] }
    ]
  },
  'ad-tool-drill': {
    maxScore: 10,
    criteria: [
      { id: 'tool', label: 'Chooses one tool or setting', points: 2, type: 'concept', looksFor: 'A named tool from the student medium', terms: ['tool', 'brush', 'pen', 'camera', 'setting'] },
      { id: 'exercises', label: 'Runs five controlled exercises', points: 3, type: 'evidence', looksFor: 'Five trials, one setting changed each time', terms: ['five', '5', 'exercise', 'setting'], requires: 'number' },
      { id: 'labels', label: 'Labels each result with its setting', points: 3, type: 'structure', looksFor: 'A label per exercise', terms: ['label', 'setting', 'result', 'photo', 'export'] },
      { id: 'keep', label: 'Names the settings worth keeping', points: 2, type: 'reasoning', looksFor: 'Three settings and why', terms: ['reuse', 'keep', 'because', 'settings'] }
    ]
  },

  /* ---------------------------------------------------------------- SPORTS */
  'sports-training-log': {
    maxScore: 10,
    criteria: [
      { id: 'sessions', label: 'Records every session for a week', points: 3, type: 'evidence', looksFor: 'What was done and for how long', terms: ['session', 'training', 'long', 'week'], requires: 'number' },
      { id: 'effort', label: 'Rates effort and recovery', points: 3, type: 'evidence', looksFor: 'Effort out of ten, sleep and soreness', terms: ['effort', 'hard', 'ten', 'sleep', 'soreness'] },
      { id: 'week', label: 'Covers a full week without changes', points: 2, type: 'structure', looksFor: 'Seven days logged as they were', terms: ['seven', '7', 'day', 'week'] },
      { id: 'observation', label: 'Describes the pattern', points: 2, type: 'reasoning', looksFor: 'Three sentences on what the pattern suggests', terms: ['pattern', 'suggest', 'shows', 'because'] }
    ]
  },
  'sports-four-week-plan': {
    maxScore: 10,
    criteria: [
      { id: 'component', label: 'Chooses one component to improve', points: 2, type: 'concept', looksFor: 'Endurance, mobility or similar, with a safe start', terms: ['endurance', 'mobility', 'component', 'start', 'level'] },
      { id: 'progression', label: 'Progresses gradually across four weeks', points: 4, type: 'reasoning', looksFor: 'Four weeks that increase slowly, with rest days', terms: ['week', 'four', 'gradual', 'increase', 'rest'] },
      { id: 'obstacles', label: 'Names an obstacle and a response per week', points: 2, type: 'reasoning', looksFor: 'One obstacle and planned response each week', terms: ['obstacle', 'missed', 'response', 'if'] },
      { id: 'check', label: 'Gets an adult to check the plan', points: 2, type: 'evidence', looksFor: 'A coach or PE teacher reviewed it', terms: ['coach', 'teacher', 'check', 'adult'] }
    ]
  },
  'sports-coach-a-drill': {
    maxScore: 10,
    criteria: [
      { id: 'skill', label: 'Chooses one basic skill', points: 2, type: 'concept', looksFor: 'A safe, teachable skill', terms: ['skill', 'pass', 'warm up', 'drill'] },
      { id: 'steps', label: 'Breaks it into three steps', points: 3, type: 'structure', looksFor: 'Three steps demonstrated slowly', terms: ['step', 'three', '3', 'demonstrate'] },
      { id: 'taught', label: 'Teaches it to one person', points: 3, type: 'evidence', looksFor: 'One taught session, watched without interrupting', terms: ['teach', 'watch', 'one person', 'session'] },
      { id: 'feedback', label: 'Gives one specific correction', points: 2, type: 'reasoning', looksFor: 'A correction and the repeat attempt', terms: ['correction', 'specific', 'repeat', 'feedback'] }
    ]
  },
  'sports-recovery-check': {
    maxScore: 10,
    criteria: [
      { id: 'days', label: 'Records three days', points: 2, type: 'structure', looksFor: 'Three dated days', terms: ['three', '3', 'day'], requires: 'number' },
      { id: 'measures', label: 'Measures water, sleep and restedness', points: 4, type: 'evidence', looksFor: 'Comparable amounts and ratings', terms: ['water', 'sleep', 'rested', 'ten', 'container'] },
      { id: 'table', label: 'Puts the results in a table', points: 2, type: 'structure', looksFor: 'A small table of the three days', terms: ['table', 'record', 'result', 'row'] },
      { id: 'evidence', label: 'Separates evidence from feeling', points: 2, type: 'reasoning', looksFor: 'What the record shows and what it cannot prove', terms: ['cannot prove', 'shows', 'feeling', 'evidence'] }
    ]
  }
};

/** Rubric for an activity slug, or null when none is configured. */
export function rubricFor(slug) {
  return ACTIVITY_RUBRICS[slug] ?? null;
}

export function strandProfile(slug) {
  return STRAND_PROFILES[slug] ?? null;
}
