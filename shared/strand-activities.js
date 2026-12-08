/**
 * Strand-specific improvement activities.
 *
 * The original library in content.js is organised by dimension only. An
 * Improvement Programme must be built around the strand a student chose, so
 * each supported strand gets its own set of activities here. `strand` is the
 * strand slug used everywhere else in STRANDPATH; `targetCategory` still
 * points at the dimension the activity develops so the programme can sequence
 * work against the strand's weighted requirements.
 *
 * Activities marked with a strand are only ever recommended to students whose
 * confirmed selection is that strand. Nothing here is generated at runtime.
 */

export const STRAND_ACTIVITIES = [
  /* ------------------------------------------------------------------ STEM */
  {
    slug: 'stem-control-the-variables',
    strand: 'stem',
    title: 'Design a fair comparison',
    type: 'experiment',
    targetCategory: 'scientific',
    tier: 'foundation',
    difficulty: 1,
    minutes: 30,
    objectives: [
      'Identify the variable you change and the variable you measure',
      'Hold everything else constant so a comparison is fair'
    ],
    instructions:
      'Choose something you can observe safely at home or school (paper plane distance, plant growth, cooling water).\nWrite the question you want to answer as "Does changing ___ affect ___?".\nList what you will keep the same, what you will change, and what you will measure.\nRun three trials for each setting and record every result, including ones that surprise you.',
    completionCriteria: 'A written question, a variables table, and results from at least three trials per setting.',
    check: [
      {
        prompt: 'In a fair comparison, the control variables are…',
        options: ['The ones you change on purpose', 'Everything kept the same across trials', 'The results you expect'],
        answer: 1,
        explanation: 'Control variables are held constant so the change you made is the only explanation left.'
      }
    ]
  },
  {
    slug: 'stem-model-a-real-system',
    strand: 'stem',
    title: 'Model a system with a diagram',
    type: 'project',
    targetCategory: 'analytical',
    tier: 'core',
    difficulty: 2,
    minutes: 40,
    objectives: ['Break a system into parts and connections', 'Use a model to predict one outcome'],
    instructions:
      'Pick a system you can observe: a water cycle in a school garden, a queue at the canteen, or the power use of one room.\nDraw the parts as boxes and label the connections with arrows and what flows along them.\nMark one input you could change and trace what would happen to the other parts.\nWrite three sentences on where your model is probably wrong.',
    completionCriteria: 'A labelled system diagram, one predicted outcome, and a written limitation.',
    check: null
  },
  {
    slug: 'stem-data-notebook',
    strand: 'stem',
    title: 'Keep a measured data notebook',
    type: 'research',
    targetCategory: 'numerical',
    tier: 'foundation',
    difficulty: 1,
    minutes: 25,
    objectives: ['Record measurements with units and uncertainty', 'Summarise a small dataset honestly'],
    instructions:
      'Measure one thing five times a day for three days (room temperature, walking time to school, plant height).\nRecord each value with its unit and note anything that could have affected it.\nCompute the average, the lowest and the highest value.\nWrite two sentences on what your numbers cannot tell you.',
    completionCriteria: 'Fifteen dated measurements with units, summary values, and a limitations note.',
    check: null
  },
  {
    slug: 'stem-calibrate-and-check',
    strand: 'stem',
    title: 'Check an instrument before you trust it',
    type: 'practice',
    targetCategory: 'technical',
    tier: 'core',
    difficulty: 2,
    minutes: 30,
    objectives: ['Test a tool against a known reference', 'Explain why a reading can drift'],
    instructions:
      'Choose a measuring tool you can access (ruler, thermometer, kitchen scale, stopwatch).\nFind a known reference to check it against, such as a 30 cm ruler or a 1 litre bottle of water.\nTake three readings and record how far each is from the reference.\nWrite a short note on when the tool is good enough and when it is not.',
    completionCriteria: 'Three comparison readings, a calculation of the difference, and a short note on limits.',
    check: null
  },

  /* ------------------------------------------------------------------- ABM */
  {
    slug: 'abm-unit-economics',
    strand: 'abm',
    title: 'Work out the economics of one product',
    type: 'project',
    targetCategory: 'enterprise',
    tier: 'foundation',
    difficulty: 1,
    minutes: 35,
    objectives: ['Separate fixed and variable costs', 'Set a price that covers cost'],
    instructions:
      'Choose a simple product a student could make or resell.\nList every cost for one unit, including packaging and transport.\nAdd a share of any cost you pay once, such as a tool or a permit.\nSet a price and calculate the margin, then write how many units must sell to cover your one-time costs.',
    completionCriteria: 'A unit cost table, a price, a margin, and a break-even calculation.',
    check: [
      {
        prompt: 'Which cost is variable?',
        options: ['The monthly stall rental', 'The ingredients used per item', 'The weighing scale'],
        answer: 1,
        explanation: 'Variable costs change with the number of units you produce.'
      }
    ]
  },
  {
    slug: 'abm-bookkeeping-week',
    strand: 'abm',
    title: 'Record one week of transactions',
    type: 'exercise',
    targetCategory: 'numerical',
    tier: 'foundation',
    difficulty: 1,
    minutes: 30,
    objectives: ['Record income and expenses accurately', 'Reconcile a record against cash on hand'],
    instructions:
      'For one week, record every amount of money you receive and spend, with the date and a short description.\nKeep a running balance after each entry.\nAt the end of the week, count your actual cash and compare it with your balance.\nWrite down the difference and one likely reason for it.',
    completionCriteria: 'A dated income and expense record with running balance and a reconciliation note.',
    check: null
  },
  {
    slug: 'abm-one-page-pitch',
    strand: 'abm',
    title: 'Write a one-page pitch',
    type: 'writing',
    targetCategory: 'communication',
    tier: 'core',
    difficulty: 2,
    minutes: 40,
    objectives: ['State a problem and a customer clearly', 'Support a claim with evidence'],
    instructions:
      'Describe a real problem you have seen in your school or community.\nName the specific person who has that problem and why current options fail them.\nExplain your solution in three sentences and the evidence that it could work.\nClose with one number that shows the size of the opportunity.',
    completionCriteria: 'A one-page pitch with problem, customer, solution, evidence, and one supporting number.',
    check: null
  },
  {
    slug: 'abm-decision-criteria',
    strand: 'abm',
    title: 'Compare two suppliers with criteria',
    type: 'exercise',
    targetCategory: 'analytical',
    tier: 'core',
    difficulty: 2,
    minutes: 30,
    objectives: ['Choose criteria before comparing options', 'Explain a decision with a score'],
    instructions:
      'Choose a real purchase or supplier decision for a school project or small business.\nWrite four criteria that matter, such as price, delivery time, quality, and reliability, and weight each one.\nScore two real options out of five per criterion.\nTotal the scores and write three sentences on whether the result matches your instinct.',
    completionCriteria: 'A weighted comparison table and a written justification of the choice.',
    check: null
  },

  /* ----------------------------------------------------------------- HUMSS */
  {
    slug: 'humss-community-listening',
    strand: 'humss',
    title: 'Listen to three community voices',
    type: 'research',
    targetCategory: 'social',
    tier: 'foundation',
    difficulty: 1,
    minutes: 40,
    objectives: ['Ask open questions without leading', 'Summarise a view you do not share fairly'],
    instructions:
      'Choose one community issue, such as transport, waste, or study space.\nAsk three people with different roles about their experience using open questions.\nDo not argue or give advice; record only what they say.\nWrite a summary that states each view in one sentence and note what all three agree on.',
    completionCriteria: 'Three anonymous interviews, one honest summary sentence each, and one shared finding.',
    check: null
  },
  {
    slug: 'humss-evidence-paragraph',
    strand: 'humss',
    title: 'Build a paragraph from evidence',
    type: 'writing',
    targetCategory: 'communication',
    tier: 'core',
    difficulty: 2,
    minutes: 35,
    objectives: ['Make a claim and support it with a source', 'Distinguish evidence from opinion'],
    instructions:
      'Choose a claim about your community that you can support with a document, an interview, or an observation.\nWrite one paragraph: claim, evidence, and an explanation of how the evidence supports the claim.\nAdd one sentence naming a limitation of your evidence.\nRead it aloud and cut any sentence that does not help the argument.',
    completionCriteria: 'One claim-evidence paragraph with a source, a limitation, and a revised second draft.',
    check: [
      {
        prompt: 'Which sentence is evidence rather than opinion?',
        options: ['The programme is clearly the best in the city.', 'Of 40 surveyed students, 28 said they used the library weekly.', 'Everyone knows the library is too small.'],
        answer: 1,
        explanation: 'It reports a countable result that someone else could check.'
      }
    ]
  },
  {
    slug: 'humss-source-check',
    strand: 'humss',
    title: 'Check a source before you cite it',
    type: 'exercise',
    targetCategory: 'analytical',
    tier: 'foundation',
    difficulty: 1,
    minutes: 25,
    objectives: ['Identify who produced a source and why', 'Spot a claim the source does not support'],
    instructions:
      'Take one article or post about a social issue that you have seen shared.\nIdentify the author, the publisher, the date, and who benefits from the message.\nFind one claim in it and check whether the source itself supplies evidence for that claim.\nWrite five sentences on how much you would trust it and why.',
    completionCriteria: 'A source profile and a written trust assessment with at least one specific reason.',
    check: null
  },
  {
    slug: 'humss-place-story',
    strand: 'humss',
    title: 'Tell the story of a place',
    type: 'writing',
    targetCategory: 'creative',
    tier: 'core',
    difficulty: 2,
    minutes: 45,
    objectives: ['Use concrete detail instead of general description', 'Revise for a reader who has never been there'],
    instructions:
      'Choose a place in your community that matters to you.\nWrite 250 words describing it through sound, smell, and one specific object.\nDo not explain why it matters; let the detail carry it.\nAsk someone who has not been there what they pictured, then revise one paragraph.',
    completionCriteria: 'A 250-word draft, one reader response, and a revised paragraph.',
    check: null
  },
  {
    slug: 'humss-study-commitment',
    strand: 'humss',
    title: 'Test a four-week study commitment',
    type: 'reflection',
    targetCategory: 'persistence',
    tier: 'foundation',
    difficulty: 1,
    minutes: 20,
    objectives: ['Set a small repeatable commitment', 'Notice what actually interrupts it'],
    instructions:
      'Choose one reading or writing habit you can do in 15 minutes.\nSchedule it on four days this week at a fixed time and record whether you did it.\nFor each missed day, write the real reason rather than "no time".\nRevise the schedule for next week using what you learned.',
    completionCriteria: 'A four-day log with reasons for misses and a revised plan.',
    check: null
  },

  /* ------------------------------------------------------------------- GAS */
  {
    slug: 'gas-explain-a-system',
    strand: 'gas',
    title: 'Explain a system to a younger student',
    type: 'writing',
    targetCategory: 'communication',
    tier: 'foundation',
    difficulty: 1,
    minutes: 25,
    objectives: ['Adapt an explanation to a specific reader', 'Replace jargon with concrete examples'],
    instructions:
      'Choose one idea you learned this quarter from any subject.\nWrite a 200-word explanation for a Grade 6 student.\nUnderline every technical word and replace three of them with an everyday example.\nRead it to someone younger and note one question they asked.',
    completionCriteria: 'A 200-word explanation, three replaced terms, and one recorded question.',
    check: null
  },
  {
    slug: 'gas-role-interviews',
    strand: 'gas',
    title: 'Interview two different roles',
    type: 'research',
    targetCategory: 'social',
    tier: 'foundation',
    difficulty: 1,
    minutes: 35,
    objectives: ['Compare how different roles see the same task', 'Listen without steering the answer'],
    instructions:
      'Choose one school or community task, such as organising an event.\nAsk two people with different roles how that task works and what usually goes wrong.\nRecord their answers separately and do not correct them.\nWrite a short comparison of where their accounts differ and why that might be.',
    completionCriteria: 'Two role interviews and a written comparison of at least three differences.',
    check: null
  },
  {
    slug: 'gas-compare-two-sources',
    strand: 'gas',
    title: 'Compare two explanations of one event',
    type: 'exercise',
    targetCategory: 'analytical',
    tier: 'core',
    difficulty: 2,
    minutes: 35,
    objectives: ['Identify where two accounts disagree', 'Judge which claim is better supported'],
    instructions:
      'Find two sources describing the same local or national event.\nWrite what each one says happened, who is quoted, and what each leaves out.\nIdentify one factual disagreement and one difference in emphasis.\nWrite four sentences on which account you find more reliable and why.',
    completionCriteria: 'A two-column comparison and a written judgement with reasons.',
    check: null
  },
  {
    slug: 'gas-four-week-experiment',
    strand: 'gas',
    title: 'Run a four-week self-experiment',
    type: 'reflection',
    targetCategory: 'persistence',
    tier: 'core',
    difficulty: 2,
    minutes: 30,
    objectives: ['Change one habit at a time', 'Review evidence instead of impressions'],
    instructions:
      'Choose one habit to change for four weeks, such as reviewing notes the same day.\nWrite what you will measure each week, such as minutes or pages completed.\nRecord the measurement weekly, including weeks that go badly.\nAt the end, write what the record shows that your memory would have missed.',
    completionCriteria: 'Four weekly measurements and a written review grounded in the record.',
    check: null
  },
  {
    slug: 'gas-field-observation',
    strand: 'gas',
    title: 'Observe a system in the field',
    type: 'experiment',
    targetCategory: 'scientific',
    tier: 'foundation',
    difficulty: 1,
    minutes: 30,
    objectives: ['Observe before explaining', 'Separate observation from inference'],
    instructions:
      'Spend 15 minutes observing a natural or built system nearby, such as drainage, shade, or foot traffic.\nRecord only what you can see, hear, or count, with times.\nThen write three inferences, each starting with "This suggests…".\nMark which inferences would need a measurement to confirm.',
    completionCriteria: 'A timestamped observation log, three labelled inferences, and one measurement plan.',
    check: null
  },

  /* ------------------------------------------------------------------- ICT */
  {
    slug: 'ict-static-page',
    strand: 'ict',
    title: 'Build and test a static web page',
    type: 'project',
    targetCategory: 'technical',
    tier: 'foundation',
    difficulty: 1,
    minutes: 45,
    objectives: ['Use semantic HTML structure', 'Test layout at phone width'],
    instructions:
      'Create one HTML file with a heading, a short paragraph, and a list of three links.\nAdd CSS for readable spacing and one accent colour; do not use a framework.\nOpen it in a browser and check it at phone width using the device toolbar.\nWrite down one problem you found and the exact change that fixed it.',
    completionCriteria: 'A working page, a phone-width check, and a short troubleshooting note.',
    check: [
      {
        prompt: 'Which element gives a list of links structure that a screen reader can announce?',
        options: ['Repeated <div> elements', 'A <ul> containing <li> items', 'A <p> with line breaks'],
        answer: 1,
        explanation: 'List semantics tell assistive technology how many items there are and where the list starts and ends.'
      }
    ]
  },
  {
    slug: 'ict-troubleshooting-tree',
    strand: 'ict',
    title: 'Draw a troubleshooting tree',
    type: 'exercise',
    targetCategory: 'analytical',
    tier: 'foundation',
    difficulty: 1,
    minutes: 30,
    objectives: ['Split a fault into testable causes', 'Test one variable at a time'],
    instructions:
      'Choose a fault you have actually seen: no internet, a printer that will not print, or a laptop that will not charge.\nDraw a tree that splits the possible causes into testable checks, starting with the cheapest check.\nRun the first three checks on a real device and record the result of each.\nWrite which branch you would test next and why.',
    completionCriteria: 'A labelled troubleshooting tree and results from three real checks.',
    check: null
  },
  {
    slug: 'ict-request-trace',
    strand: 'ict',
    title: 'Trace a request from click to response',
    type: 'research',
    targetCategory: 'technical',
    tier: 'core',
    difficulty: 2,
    minutes: 35,
    objectives: ['Read a network panel accurately', 'Explain status codes in your own words'],
    instructions:
      'Open a simple public website with the browser developer tools open on the Network tab.\nReload, then record the first five requests, their methods, status codes, and sizes.\nFind the slowest request and the largest file.\nWrite a short explanation of what the browser asked for and what came back.',
    completionCriteria: 'A five-request table and a written explanation using the recorded values.',
    check: null
  },
  {
    slug: 'ict-inventory-sheet',
    strand: 'ict',
    title: 'Build a working inventory sheet',
    type: 'exercise',
    targetCategory: 'numerical',
    tier: 'core',
    difficulty: 2,
    minutes: 40,
    objectives: ['Use formulas instead of retyping totals', 'Check a sheet against real data'],
    instructions:
      'Create a spreadsheet listing at least ten items with quantity, unit cost, and a total column.\nUse a formula for each total and one SUM for the grand total.\nAdd conditional formatting that highlights any item below a reorder level.\nChange one quantity and confirm every dependent total updates.',
    completionCriteria: 'A working sheet with formulas, one SUM, one conditional format, and a note on what changed.',
    check: null
  },
  {
    slug: 'ict-usability-check',
    strand: 'ict',
    title: 'Run a five-minute usability check',
    type: 'practice',
    targetCategory: 'creative',
    tier: 'core',
    difficulty: 2,
    minutes: 30,
    objectives: ['Watch a real user instead of guessing', 'Turn an observation into one design change'],
    instructions:
      'Choose an app or school website you use often and one simple task, such as finding a schedule.\nAsk someone to do the task while you watch without helping.\nNote where they hesitate, misclick, or ask a question.\nChange one thing in a sketch of the screen and explain what you expect to improve.',
    completionCriteria: 'Notes from one observed session and a revised sketch with a stated reason.',
    check: null
  },

  /* ------------------------------------------------------------- Arts & Design */
  {
    slug: 'ad-sketchbook-week',
    strand: 'arts-design',
    title: 'Keep a seven-day sketchbook',
    type: 'practice',
    targetCategory: 'creative',
    tier: 'foundation',
    difficulty: 1,
    minutes: 20,
    objectives: ['Build a daily making habit', 'Separate exploration from finished work'],
    instructions:
      'Make one small piece each day for seven days: a sketch, a colour study, or a ten-second melody.\nKeep each under ten minutes and do not erase or restart.\nLabel each page with the date and one word for what you were exploring.\nAt the end, circle the one you want to develop and write why.',
    completionCriteria: 'Seven dated pieces and one chosen for development with a written reason.',
    check: null
  },
  {
    slug: 'ad-critique-and-revise',
    strand: 'arts-design',
    title: 'Revise a piece after critique',
    type: 'project',
    targetCategory: 'creative',
    tier: 'core',
    difficulty: 2,
    minutes: 50,
    objectives: ['Ask for specific feedback', 'Make one deliberate revision'],
    instructions:
      'Choose a piece you have already made and photograph or record the current version.\nAsk two people what they notice first and what confuses them; do not defend the work.\nChoose one piece of feedback that matches your own intention and revise only that aspect.\nPlace the two versions side by side and write three sentences on what changed.',
    completionCriteria: 'Before and after versions, the questions you asked, and a written revision note.',
    check: [
      {
        prompt: 'The most useful critique question is…',
        options: ['Do you like it?', 'What did you notice first, and where did you get confused?', 'Is this good?'],
        answer: 1,
        explanation: 'It produces an observation you can act on instead of a verdict you cannot use.'
      }
    ]
  },
  {
    slug: 'ad-work-caption',
    strand: 'arts-design',
    title: 'Write a caption that explains your work',
    type: 'writing',
    targetCategory: 'communication',
    tier: 'foundation',
    difficulty: 1,
    minutes: 25,
    objectives: ['State intent without over-explaining', 'Describe materials and process precisely'],
    instructions:
      'Choose one piece you made and write a 100-word caption.\nInclude what you made it with, the decision you are proudest of, and one thing you would change.\nRemove any sentence that only says the work is "meaningful" or "unique".\nRead it to someone and ask what they expected to see before viewing the work.',
    completionCriteria: 'A 100-word caption with materials, one decision, and one change, revised once.',
    check: null
  },
  {
    slug: 'ad-tool-drill',
    strand: 'arts-design',
    title: 'Practise one tool deliberately',
    type: 'practice',
    targetCategory: 'technical',
    tier: 'core',
    difficulty: 2,
    minutes: 30,
    objectives: ['Learn a tool through repeated controlled exercises', 'Document settings that work'],
    instructions:
      'Choose one tool from your medium: a brush, a pen, a camera setting, or a software tool.\nRun five short exercises that change one setting at a time.\nPhotograph or export each result and label the setting used.\nWrite the three settings you would reuse and why.',
    completionCriteria: 'Five labelled exercises and a short list of settings worth keeping.',
    check: null
  },

  /* ---------------------------------------------------------------- SPORTS */
  {
    slug: 'sports-training-log',
    strand: 'sports',
    title: 'Keep a training log for one week',
    type: 'practice',
    targetCategory: 'practical',
    tier: 'foundation',
    difficulty: 1,
    minutes: 20,
    objectives: ['Record training accurately', 'Notice the link between load and recovery'],
    instructions:
      'Record every training session for one week: what you did, how long, and how hard it felt out of ten.\nAdd sleep hours and any soreness the next morning.\nDo not change your routine this week; only observe it.\nWrite three sentences on what the pattern suggests.',
    completionCriteria: 'A seven-day training log with effort ratings and a written observation.',
    check: null
  },
  {
    slug: 'sports-four-week-plan',
    strand: 'sports',
    title: 'Build a four-week conditioning plan',
    type: 'project',
    targetCategory: 'persistence',
    tier: 'core',
    difficulty: 2,
    minutes: 40,
    objectives: ['Progress load gradually', 'Plan for a missed session'],
    instructions:
      'Choose one component to improve, such as endurance or mobility, and a safe starting level.\nWrite four weeks of sessions that increase gradually, with at least one rest day each week.\nName one obstacle per week and the response you will use.\nAsk a coach or PE teacher to check the plan before you start.',
    completionCriteria: 'A four-week plan with progression, rest days, obstacle responses, and one adult check.',
    check: [
      {
        prompt: 'The safest way to increase training load is to…',
        options: ['Double it in the second week', 'Increase gradually and include recovery days', 'Train every day without rest'],
        answer: 1,
        explanation: 'Adaptation happens during recovery, so gradual increases reduce injury risk.'
      }
    ]
  },
  {
    slug: 'sports-coach-a-drill',
    strand: 'sports',
    title: 'Teach a drill to someone else',
    type: 'practice',
    targetCategory: 'social',
    tier: 'core',
    difficulty: 2,
    minutes: 35,
    objectives: ['Explain a skill in teachable steps', 'Give feedback that is specific and kind'],
    instructions:
      'Choose a basic skill you can perform safely, such as a chest pass or a dynamic warm-up.\nBreak it into three steps and demonstrate each one slowly.\nTeach it to one person and watch without interrupting.\nGive one specific correction and ask them to repeat the skill.',
    completionCriteria: 'Three written teaching steps, one taught session, and one specific correction applied.',
    check: null
  },
  {
    slug: 'sports-recovery-check',
    strand: 'sports',
    title: 'Check hydration and recovery habits',
    type: 'research',
    targetCategory: 'scientific',
    tier: 'foundation',
    difficulty: 1,
    minutes: 25,
    objectives: ['Collect simple evidence about recovery', 'Separate feeling from measurement'],
    instructions:
      'For three days, record water intake, sleep hours, and how rested you feel out of ten before training.\nUse the same container to measure water so the amounts are comparable.\nPut the results in a small table.\nWrite two sentences on what the record shows and one thing it cannot prove.',
    completionCriteria: 'A three-day recovery table and a written note separating evidence from feeling.',
    check: null
  }
];

/** Strand slugs that have at least one activity in this file. */
export const STRAND_ACTIVITY_STRANDS = [...new Set(STRAND_ACTIVITIES.map((activity) => activity.strand))];
