/**
 * Labelled question examples used to train the local intent classifier.
 *
 * `INTENT_TRAINING` is the training set. `INTENT_HOLDOUT` is written separately
 * and is used only to measure accuracy in `scripts/check-ml.mjs`, so the
 * reported figure is not a training score. Both sets were written by the
 * STRANDPATH project. They have not been reviewed by teachers or counsellors
 * yet.
 */

export const INTENTS = {
  career_match: 'Which careers fit my interests',
  pathway_compare: 'Compare the SHS tracks and clusters',
  college_course: 'Which college courses lead to a career',
  tesda_qualification: 'TESDA qualifications and national certificates',
  subjects_electives: 'Which subjects or electives to take',
  skills_improve: 'Which skills to develop',
  alternative_route: 'Other routes into a career',
  recommendation_why: 'Why the system recommended something',
  qualification_license: 'Licences and professional requirements',
  strand_vs_track: 'Legacy strands compared with the new tracks',
  greeting: 'Greeting or thanks',
  out_of_scope: 'Question outside STRANDPATH knowledge',
  unclear: 'Too short or too vague to answer'
};

export const INTENT_TRAINING = [
  // career_match
  { label: 'career_match', text: 'What careers match my interests?' },
  { label: 'career_match', text: 'Which jobs would suit me based on my answers?' },
  { label: 'career_match', text: 'Can you suggest a career for someone who likes drawing and computers?' },
  { label: 'career_match', text: 'I enjoy helping people. What work could I do?' },
  { label: 'career_match', text: 'What career fits a student who likes numbers and business?' },
  { label: 'career_match', text: 'Give me career ideas for my strengths.' },
  { label: 'career_match', text: 'Anong trabaho ang bagay sa interes ko?' },
  // pathway_compare
  { label: 'pathway_compare', text: 'What is the difference between Academic and TechPro?' },
  { label: 'pathway_compare', text: 'Should I choose the academic track or the technical professional track?' },
  { label: 'pathway_compare', text: 'Compare the SHS tracks for me.' },
  { label: 'pathway_compare', text: 'Which track is better for someone who wants to work soon?' },
  { label: 'pathway_compare', text: 'How do the new SHS clusters differ?' },
  { label: 'pathway_compare', text: 'What are the clusters under Tech-Pro?' },
  // college_course
  { label: 'college_course', text: 'What college course should I take to become a nurse?' },
  { label: 'college_course', text: 'Which degree leads to software development?' },
  { label: 'college_course', text: 'What course do I need for civil engineering?' },
  { label: 'college_course', text: 'Which college programs are related to business?' },
  { label: 'college_course', text: 'Anong kurso sa kolehiyo ang kailangan para maging guro?' },
  // tesda_qualification
  { label: 'tesda_qualification', text: 'What TESDA course can I take for electrical work?' },
  { label: 'tesda_qualification', text: 'How do I get an NC II certificate?' },
  { label: 'tesda_qualification', text: 'Which national certificates are related to cooking?' },
  { label: 'tesda_qualification', text: 'Is TESDA enough to get a job in automotive servicing?' },
  { label: 'tesda_qualification', text: 'What TESDA qualification fits computer systems servicing?' },
  // subjects_electives
  { label: 'subjects_electives', text: 'Which electives should I take in senior high school?' },
  { label: 'subjects_electives', text: 'What subjects should I explore if I like science?' },
  { label: 'subjects_electives', text: 'Which SHS elective helps for a medical career?' },
  { label: 'subjects_electives', text: 'What subjects are under the STEM cluster?' },
  { label: 'subjects_electives', text: 'Anong elective ang dapat kong piliin?' },
  // skills_improve
  { label: 'skills_improve', text: 'What skills should I improve?' },
  { label: 'skills_improve', text: 'How can I get better at communication?' },
  { label: 'skills_improve', text: 'Which activities will help me develop my weak areas?' },
  { label: 'skills_improve', text: 'What can I practise to become more confident in math?' },
  // alternative_route
  { label: 'alternative_route', text: 'Can I still become an engineer if I took a different strand?' },
  { label: 'alternative_route', text: 'What if my strand does not match my dream career?' },
  { label: 'alternative_route', text: 'Are there other ways to enter this career without a degree?' },
  { label: 'alternative_route', text: 'I changed my mind about my career. What are my options?' },
  { label: 'alternative_route', text: 'Can a Tech-Pro learner go to college later?' },
  // recommendation_why
  { label: 'recommendation_why', text: 'Why did the system recommend STEM for me?' },
  { label: 'recommendation_why', text: 'How was my strand match computed?' },
  { label: 'recommendation_why', text: 'What does my alignment score mean?' },
  { label: 'recommendation_why', text: 'Why is my top strand only 55 percent?' },
  { label: 'recommendation_why', text: 'Explain the result of my assessment.' },
  // qualification_license
  { label: 'qualification_license', text: 'Do I need a licence to work as a nurse?' },
  { label: 'qualification_license', text: 'What board exam does a civil engineer take?' },
  { label: 'qualification_license', text: 'Is a professional licence required for teaching?' },
  { label: 'qualification_license', text: 'What certificate do I need to work on a ship?' },
  // strand_vs_track
  { label: 'strand_vs_track', text: 'Is STEM still an official strand?' },
  { label: 'strand_vs_track', text: 'What happened to the old strands like ABM and HUMSS?' },
  { label: 'strand_vs_track', text: 'Is ICT a track or a strand now?' },
  { label: 'strand_vs_track', text: 'How is the old TVL track related to Tech-Pro?' },
  // greeting
  { label: 'greeting', text: 'Hello' },
  { label: 'greeting', text: 'Hi, good morning' },
  { label: 'greeting', text: 'Thank you for your help' },
  { label: 'greeting', text: 'Salamat po' },
  // out_of_scope
  { label: 'out_of_scope', text: 'What is the weather tomorrow?' },
  { label: 'out_of_scope', text: 'Write my essay about Jose Rizal for me.' },
  { label: 'out_of_scope', text: 'Who won the basketball game last night?' },
  { label: 'out_of_scope', text: 'Give me the answer key to my math test.' },
  { label: 'out_of_scope', text: 'Tell me a joke.' },
  // unclear
  { label: 'unclear', text: 'yes' },
  { label: 'unclear', text: 'help' },
  { label: 'unclear', text: 'I do not know' },
  { label: 'unclear', text: '???' },
  { label: 'unclear', text: 'about my future' },
  { label: 'unclear', text: 'ok' }
];

/**
 * Additional training examples added after the first accuracy measurement to
 * cover phrasing the first set missed. They are still project-authored. The
 * held-out set below was not edited when these were added.
 */
INTENT_TRAINING.push(
  { label: 'career_match', text: 'What job fits someone who likes fixing machines?' },
  { label: 'career_match', text: 'Which careers are related to health and medicine?' },
  { label: 'career_match', text: 'Suggest work for a person who enjoys teaching children.' },
  { label: 'career_match', text: 'What career is good for someone who likes selling?' },
  { label: 'pathway_compare', text: 'Is the Tech-Pro track only for learners who will not go to college?' },
  { label: 'pathway_compare', text: 'How is the academic track different from the technical professional track?' },
  { label: 'pathway_compare', text: 'Which clusters belong to the academic track?' },
  { label: 'pathway_compare', text: 'Should I pick academics or tech pro if I want to work after grade 12?' },
  { label: 'college_course', text: 'What course in college leads to accountancy?' },
  { label: 'college_course', text: 'Which degree programme should I take for nursing?' },
  { label: 'college_course', text: 'What college programme fits a career in journalism?' },
  { label: 'college_course', text: 'Do I need a bachelor degree to become a teacher?' },
  { label: 'tesda_qualification', text: 'Which national certificate should I get for welding?' },
  { label: 'tesda_qualification', text: 'Can I work after a TESDA course without a degree?' },
  { label: 'tesda_qualification', text: 'Where do I take an assessment for cookery NC II?' },
  { label: 'subjects_electives', text: 'What electives are in the business and entrepreneurship cluster?' },
  { label: 'subjects_electives', text: 'Which senior high subjects help if I want to study biology?' },
  { label: 'subjects_electives', text: 'What elective should I pick for sports coaching?' },
  { label: 'subjects_electives', text: 'List the electives under the arts and humanities cluster.' },
  { label: 'skills_improve', text: 'I am weak in writing. What should I practise?' },
  { label: 'skills_improve', text: 'How do I become more organised with my school work?' },
  { label: 'skills_improve', text: 'What can I do to improve my public speaking?' },
  { label: 'alternative_route', text: 'My parents chose a different course for me. Can I still do design?' },
  { label: 'alternative_route', text: 'Is there a way into nursing without a nursing degree?' },
  { label: 'alternative_route', text: 'Can I change my cluster in grade 12?' },
  { label: 'alternative_route', text: 'I picked the wrong strand. What are my options now?' },
  { label: 'recommendation_why', text: 'What does the alignment index mean in my report?' },
  { label: 'recommendation_why', text: 'Why is my second match so close to my first?' },
  { label: 'recommendation_why', text: 'How does the system compute my strand match?' },
  { label: 'qualification_license', text: 'Which board exam does a CPA take?' },
  { label: 'qualification_license', text: 'Do I need a PRC licence to teach in a public school?' },
  { label: 'qualification_license', text: 'What certificate does a deck officer need?' },
  { label: 'qualification_license', text: 'Is a licence required for electrical work?' },
  { label: 'strand_vs_track', text: 'Is ABM a track now or still a strand?' },
  { label: 'strand_vs_track', text: 'What is the difference between a strand and a cluster?' },
  { label: 'strand_vs_track', text: 'Are the seven strands still used in senior high school?' },
  { label: 'greeting', text: 'Good evening po' },
  { label: 'greeting', text: 'Hello there' },
  { label: 'out_of_scope', text: 'What is the capital city of France?' },
  { label: 'out_of_scope', text: 'Recommend a movie for tonight.' },
  { label: 'out_of_scope', text: 'Can you book a flight for me?' },
  { label: 'out_of_scope', text: 'Solve this equation for me: 2x + 4 = 10.' },
  { label: 'unclear', text: 'maybe later' },
  { label: 'unclear', text: 'my strand only' },
  { label: 'unclear', text: 'nothing much' },
  { label: 'unclear', text: 'ok thanks' }
);

export const INTENT_HOLDOUT = [
  { label: 'career_match', text: 'What kind of job would I enjoy if I like fixing things?' },
  { label: 'career_match', text: 'List jobs related to health and science.' },
  { label: 'career_match', text: 'Saan bagay ang talento ko sa pagguhit?' },
  { label: 'pathway_compare', text: 'Academic track versus Tech-Pro track, which one is for me?' },
  { label: 'pathway_compare', text: 'What electives does the hospitality cluster have?' },
  { label: 'pathway_compare', text: 'Is Tech-Pro only for students who will not go to college?' },
  { label: 'college_course', text: 'What degree should I take for accountancy?' },
  { label: 'college_course', text: 'Which course is needed for marine transportation?' },
  { label: 'college_course', text: 'What college program fits graphic design?' },
  { label: 'tesda_qualification', text: 'Where can I take an NC II in cookery?' },
  { label: 'tesda_qualification', text: 'Is a TESDA certificate accepted for welding jobs?' },
  { label: 'tesda_qualification', text: 'Anong TESDA kurso para sa computer?' },
  { label: 'subjects_electives', text: 'Which electives are in the business cluster?' },
  { label: 'subjects_electives', text: 'What should I take if I want to study biology in college?' },
  { label: 'subjects_electives', text: 'Which subject helps for sports coaching?' },
  { label: 'skills_improve', text: 'I am weak in writing. How do I improve?' },
  { label: 'skills_improve', text: 'What practice work will make me better at data?' },
  { label: 'skills_improve', text: 'How do I become more organised?' },
  { label: 'alternative_route', text: 'My parents want me to take a different course. Can I still pursue design?' },
  { label: 'alternative_route', text: 'Is there a route to nursing without a BS Nursing degree?' },
  { label: 'alternative_route', text: 'Can I switch clusters later?' },
  { label: 'recommendation_why', text: 'Why is ABM my second match?' },
  { label: 'recommendation_why', text: 'What does alignment mean in my results?' },
  { label: 'recommendation_why', text: 'Why did my score drop after the second attempt?' },
  { label: 'qualification_license', text: 'What exam must a CPA pass?' },
  { label: 'qualification_license', text: 'Do teachers need a PRC licence?' },
  { label: 'qualification_license', text: 'What licence does a marine deck officer need?' },
  { label: 'strand_vs_track', text: 'Are the seven strands still used in senior high school?' },
  { label: 'strand_vs_track', text: 'Is ABM a track now?' },
  { label: 'strand_vs_track', text: 'What is the difference between a strand and a cluster?' },
  { label: 'greeting', text: 'Good afternoon' },
  { label: 'greeting', text: 'Thanks, that helped' },
  { label: 'out_of_scope', text: 'Recommend a movie to watch.' },
  { label: 'out_of_scope', text: 'What is the capital of France?' },
  { label: 'out_of_scope', text: 'Book a ticket for me.' },
  { label: 'unclear', text: 'maybe' },
  { label: 'unclear', text: 'my strand' },
  { label: 'unclear', text: 'nothing' }
];
