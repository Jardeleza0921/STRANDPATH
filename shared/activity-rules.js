/**
 * Concrete evidence rules for the 31 strand activities.
 *
 * Each rule describes the work a criterion must actually show. Term coverage
 * alone is not enough: a rule requires the matching detail, number, date,
 * table, code or explanation that the activity asks for. Rules are plain
 * regular expressions and counts so the browser and server evaluators stay
 * identical and deterministic.
 */

import { normalize, sentences } from './text-analysis.js';

const BECAUSE = /\b(because|since|so that|therefore|as a result|which is why)\b/i;

function has(pattern, text) {
  return new RegExp(pattern.source, pattern.flags.replace('g', '')).test(String(text));
}

export const ACTIVITY_RULES = {
  /* ------------------------------------------------------------------ STEM */
  'stem-control-the-variables': {
    criteria: {
      question: {
        mandatory: true,
        any: [/\bdoes\s+(changing|increasing|decreasing|adding|using|the)\b[^?]{5,}\?/i, /\b(question|test)\b[^.!?]{0,80}\b(does|affect|increase|decrease|effect)\b[^?]{0,80}\?/i]
      },
      variables: {
        mandatory: true,
        all: [
          /\bI (will )?change\b[^.!?\n]{3,}|\b(changed|independent) variable\s*[:=-]/i,
          /\bI (will )?(keep|hold)\b[^.!?\n]{3,}|\b(keep|kept|hold|held)\b[^.!?\n]{0,40}\b(same|constant|everything|rest)\b/i,
          /\bI (will )?(measure|record|count|time)\b[^.!?\n]{3,}|\b(measured|dependent) variable\s*[:=-]/i
        ]
      },
      trials: {
        mandatory: true,
        any: [/(three|3)\s+(trials?|runs?|repeats?|attempts?|times)/i, /(trials?|runs?|repeats?|attempts?)\s*[:=-]?\s*(three|3|\d+)/i]
      },
      results: {
        mandatory: true,
        all: [/\b(result|results|data|table|row)\b/i, /\b(table|row|column|recorded)\b/i],
        occurrences: [
          { pattern: /\b\d+(?:\.\d+)?\b/g, min: 3, distinct: true }
        ]
      }
    }
  },
  'stem-model-a-real-system': {
    artifact: 'The system diagram is a drawing or file. The built-in check cannot inspect it, so a teacher must review the diagram before the activity can be marked complete.',
    criteria: {
      parts: {
        mandatory: true,
        any: [/\b(parts?|components?|boxes?|nodes?)\s*[:-]/i, /\b(parts?|components?|boxes?)\b[^.!?]{0,35}\b(are|include)\b/i],
        occurrences: [{ pattern: /\b(parts?|components?|boxes?|nodes?)\b/gi, min: 1, distinct: false }]
      },
      connections: {
        mandatory: true,
        any: [/->|→/, /\bfrom\s+\w+[^.!?]{0,60}\s+to\s+\w+/i],
        all: [/\b(arrow|arrows|flow|flows|connect|connection|leads? to|moves?)\b/i]
      },
      prediction: {
        mandatory: true,
        any: [/\bif\b[^.!?]{8,}\b(then|would|will)\b/i, /\b(changing|increasing|decreasing|removing|adding|more|less)\b[^.!?]{5,}\b(would|will|leads to|results in|causes)\b/i, /\bprediction\s*[:-]/i]
      },
      limitation: {
        mandatory: true,
        any: [/\b(is|are|was|were|may be|might be|could be)\b[^.!?]{0,60}\b(wrong|incomplete|simplified|limited|missing|not accurate)\b/i, /\b(limit\w*|weakness)\b[^.!?]{5,}\b(because|since|does not|cannot|only|miss\w*)\b/i, /\b(does not|cannot|doesn't|fails to)\s+(show|capture|include|explain|model)\b/i]
      }
    }
  },
  'stem-data-notebook': {
    criteria: {
      measurements: {
        mandatory: true,
        occurrences: [
          { pattern: /\bday\s*[123]\b|\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b|\b\d{1,2}\/\d{1,2}\b/gi, min: 3, distinct: true },
          { pattern: /\b\d+(?:\.\d+)?\s*(?:°?c|degrees?|cm|mm|kg|g|ml|l|seconds?|minutes?|hours?)\b/gi, min: 15, distinct: false }
        ]
      },
      units: {
        mandatory: true,
        occurrences: [{ pattern: /\b\d+(?:\.\d+)?\s*(?:°?c|degrees?|cm|mm|kg|g|ml|l|seconds?|minutes?|hours?)\b/gi, min: 5, distinct: false }]
      },
      summary: {
        mandatory: true,
        all: [/\b(average|mean)\b/i, /\b(lowest|minimum|min)\b/i, /\b(highest|maximum|max)\b/i],
        occurrences: [{ pattern: /\b\d+(?:\.\d+)?\b/g, min: 2, distinct: true }]
      },
      limitation: {
        mandatory: true,
        any: [/\b(cannot tell|cannot show|cannot prove|not prove|does not show|limitation|limit)\b[^.!?]{0,100}\b(because|since|only|small|few|one|three|class|sample|home|week)\b/i, /\b(only|small|few|one)\b[^.!?]{0,50}\b(cannot|not enough|does not)\b/i]
      }
    }
  },
  'stem-calibrate-and-check': {
    criteria: {
      reference: {
        mandatory: true,
        any: [/\b(reference|known)\b/i],
        occurrences: [{ pattern: /\b\d+(?:\.\d+)?\s*(?:cm|mm|ml|l|litres?|liters?|g|kg|°c|degrees?)\b|\b(30\s*cm\s*ruler|one\s*litre|1\s*litre|boiling|freezing)\b/gi, min: 1, distinct: false }]
      },
      readings: {
        mandatory: true,
        occurrences: [
          { pattern: /(?:reading|trial)\s*[123]\s*[:=-]?\s*-?\d+(?:\.\d+)?|(?:first|second|third)[^.!?\n]{0,35}\d+(?:\.\d+)?\s*(?:cm|mm|ml|l|g|kg|°c|degrees?)/gi, min: 3, distinct: true }
        ]
      },
      difference: {
        mandatory: true,
        occurrences: [
          { pattern: /\b(?:off by|difference|error|gap)\b[^.!?\n]{0,30}-?\d+(?:\.\d+)?\s*(?:cm|mm|ml|l|g|kg|°c|degrees?)|\b\d+(?:\.\d+)?\s*-\s*\d+(?:\.\d+)?\s*=\s*-?\d+(?:\.\d+)?\b/gi, min: 3, distinct: false }
        ]
      },
      note: {
        mandatory: true,
        any: [/\b(good enough|acceptable|within|accurate enough|too (small|large)|not good enough|use it when|precise to)\b/i, /\b(limit|limitation|error of|tolerance|drift)\b[^.!?]{5,}/i]
      }
    }
  },

  /* ------------------------------------------------------------------- ABM */
  'abm-unit-economics': {
    criteria: {
      'unit-costs': {
        mandatory: true,
        any: [/\b(cost|costs|packaging|transport|ingredient|ingredients|materials?)\b[^.!?\n]{0,25}\d+(?:\.\d+)?|\d+(?:\.\d+)?\s*(?:pesos?|php|₱)\b/i],
        occurrences: [{ pattern: /\b\d+(?:\.\d+)?\s*(?:pesos?|php|₱)?\b/gi, min: 3, distinct: true }]
      },
      'fixed-share': {
        mandatory: true,
        all: [/\b(once|one-time|one time|fixed|startup|equipment|mixer|tool|permit|rental|stove|printer|machine)\b[^.!?]{0,40}\d+|\b\d+(?:\.\d+)?\s*(?:pesos?|php|₱)\b[^.!?]{0,30}\b(once|one-time|fixed|tool|mixer|permit|rental)\b/i],
        any: [/\b(divide|divided|spread|share|per (pack|unit|piece|item|product|bag|box|cup)|each (pack|unit|piece|item))\b/i, /\/\s*\d+|÷\s*\d+/]
      },
      'price-margin': {
        mandatory: true,
        all: [
          /\b(sell|price|charge)\b[^.!?\n]{0,30}\d+(?:\.\d+)?|\d+(?:\.\d+)?\s*(?:pesos?|php|₱)\s*(each|per)\b/i,
          /\b(margin|profit)\b[^.!?\n]{0,30}\d+(?:\.\d+)?|\d+(?:\.\d+)?[^.!?\n]{0,20}\b(margin|profit)\b/i
        ]
      },
      'break-even': {
        mandatory: true,
        all: [/\b(break[ -]?even|cover)\b/i],
        any: [/\b\d+(?:\.\d+)?\s*(units?|packs?|pieces?|items?|cups?|bags?|boxes?|sales?)\b/i, /\b(sell|need|must sell)\s+\d+\b/i]
      }
    }
  },
  'abm-bookkeeping-week': {
    criteria: {
      entries: {
        mandatory: true,
        occurrences: [
          { pattern: /\b(mon(day)?|tue(sday)?|wed(nesday)?|thu(rsday)?|fri(day)?|sat(urday)?|sun(day)?|day\s*[1-7]|\d{1,2}\/\d{1,2})\b/gi, min: 5, distinct: true },
          { pattern: /\b(income|allowance|received|sold|earned|expense|spent|paid|bought)\b/gi, min: 4, distinct: false }
        ]
      },
      balance: {
        mandatory: true,
        occurrences: [{ pattern: /\b(?:running\s+)?balance\b[^.!?\n]{0,25}\d+(?:\.\d+)?/gi, min: 4, distinct: false }]
      },
      reconcile: {
        mandatory: true,
        all: [/\b(cash|counted|actual cash|on hand)\b/i, /\b(compare|compared|difference|should be|matches|short|over|less|more)\b/i],
        occurrences: [{ pattern: /\b\d+(?:\.\d+)?\b/g, min: 1, distinct: false }]
      },
      reason: {
        mandatory: true,
        any: [/\b(difference|gap|short|over)\b[\s\S]{0,140}\b(because|since|likely|forgot|unrecorded|mistake|change|borrow|lent|reason)\b/i, /\b(because|since|likely reason)\b[\s\S]{0,120}\b(difference|gap|short|over|cash|balance|record)\b/i, /\b(because|since)\b[^.!?]{15,}/i]
      }
    }
  },
  'abm-one-page-pitch': {
    criteria: {
      'problem-customer': {
        mandatory: true,
        all: [
          /\b(problem|issue|struggle|cannot|can't|lack|wait|waste|expensive|late|hungry|crowded)\b/i,
          /\b(students?|teachers?|parents?|commuters?|residents?|vendors?|customers?|workers?|farmers?|riders?|families|buyers?)\b/i
        ],
        any: [/\b(who|cannot|can't|struggle|need|lack|wait|spend|pay|have to|often)\b[^.!?]{10,}/i]
      },
      solution: {
        mandatory: true,
        any: [/\b(our solution is|my solution is|the solution is|we will|i will|i propose|we propose|offer|provide|create|build|make|sell|service|app|programme|program|shop|kit|stall|delivery)\b[^.!?]{12,}/i],
        minHits: 2
      },
      evidence: {
        mandatory: true,
        any: [/\b(survey|interview|observed|observation|tested|tried|counted|data|responded|reported|found)\b[^.!?]{10,}\b(\d+|students?|parents?|people|respondents?|said|reported|found)\b/i, /\b\d+\s*(?:out of|of)\s*\d*\s*(?:students?|people|parents?|respondents?)\b[^.!?]{0,80}\b(said|reported|use|want|need|bought|struggle|agreed)\b/i]
      },
      number: {
        mandatory: true,
        any: [/\b\d+\s*(students?|people|customers?|families|residents?|buyers?|per day|per week|a day|a week)\b/i, /\b(market|opportunity|potential|customers?|students?)\b[^.!?]{0,50}\d+/i],
        occurrences: [{ pattern: /\b\d+(?:\.\d+)?\b/g, min: 1, distinct: false }]
      }
    }
  },
  'abm-decision-criteria': {
    criteria: {
      criteria: {
        mandatory: true,
        occurrences: [{ pattern: /\b(price|cost|delivery|quality|reliability|speed|warranty|service|taste|durability|distance|time)\b/gi, min: 4, distinct: true }],
        any: [/\b(criteria|weights?)\s*[:-]/i, /\b(criteria|consider)\b[^.!?]{10,}/i]
      },
      weights: {
        mandatory: true,
        occurrences: [{ pattern: /\b(?:weight\s*[:=]?\s*\d+%?|\d+%\s*(?:weight|importance)?|(?:price|delivery|quality|reliability|speed|warranty|service|taste|durability)\s*[:-]?\s*\d+%)/gi, min: 4, distinct: true }]
      },
      comparison: {
        mandatory: true,
        occurrences: [
          { pattern: /\b(?:option|supplier|vendor|shop|store|brand)\s*[ab12]\b/gi, min: 2, distinct: true },
          { pattern: /\b[1-5]\s*\/\s*5\b|\b[1-5]\s*out of\s*5\b/gi, min: 4, distinct: false }
        ]
      },
      justification: {
        mandatory: true,
        any: [/\b(result|total|score)\b[^.!?]{0,80}\b(matches|match|does not match|differs?|surprised|same as|fits)\b[^.!?]{0,60}\b(instinct|gut|first choice|expected|feeling)\b/i, /\binstinct\b[^.!?]{5,}\b(because|so|therefore|but)\b/i, /\b(choose|chose|selected|pick|go with)\b[^.!?]{5,}\b(because|since|as)\b/i]
      }
    }
  },

  /* ----------------------------------------------------------------- HUMSS */
  'humss-community-listening': {
    criteria: {
      'open-questions': {
        mandatory: true,
        any: [/\b(asked|question)\b[^.!?\n]{0,80}\b(how|what|why|can you describe|tell me about)\b/i, /\b(how|what|why)\b[^?]{10,}\?/i]
      },
      'three-voices': {
        mandatory: true,
        occurrences: [{ pattern: /\b(driver|vendor|student|teacher|parent|resident|commuter|guard|worker|canteen|tricycle|jeepney|neighbou?r|principal|nurse|caretaker|janitor|seller|rider|operator|sari-sari)\b/gi, min: 3, distinct: true }]
      },
      'no-steering': {
        mandatory: true,
        any: [/\b(did not|didn't|never)\s+(argue|advise|correct|interrupt|steer|push|persuade)\b/i, /\bwithout\s+(arguing|advising|correcting|giving advice|steering)\b/i]
      },
      summary: {
        mandatory: true,
        occurrences: [{ pattern: /\b(first|second|third)\b[^.!?\n]{10,}\b(said|shared|explained|felt|mentioned|reported|noted|told)\b/gi, min: 3, distinct: true }],
        all: [/\b(all three|they all|common|shared|everyone|each)\b[^.!?]{0,40}\b(agree|agreed|said|want|need|felt|reported|noted|same)\b/i]
      }
    }
  },
  'humss-evidence-paragraph': {
    criteria: {
      claim: {
        mandatory: true,
        any: [/\b(claim|argue|should|need|must|is not|are not|too|causes?|leads? to)\b[^.!?]{15,}/i]
      },
      evidence: {
        mandatory: true,
        any: [/\b(survey|interview|observation|report|document|record|data|study|article)\b[^.!?]{0,100}\b\d+\b[^.!?]{5,}/i, /\b\d+\s*(?:out of|of)\s*\d*\s*(?:students?|people|parents?|residents?|respondents?|teachers?)\b/i, /\b(interviewed|surveyed|observed|counted|asked)\b[^.!?]{0,60}\b\d+\b/i]
      },
      explanation: {
        mandatory: true,
        any: [/\b(this|the)\b[^.!?]{0,45}\b(supports|shows|means|proves|suggests|demonstrates|indicates)\b/i, /\bbecause\b[^.!?]{0,100}\b(most|many|said|students|evidence|result|data)\b/i]
      },
      limitation: {
        mandatory: true,
        any: [/\b(limitation|small sample|weakness)\b[^.!?]{10,}\b(because|only|one|single|few|cannot|may not)\b/i, /\b(cannot|does not)\b[^.!?]{5,}\b(prove|show|represent|generalis|generaliz|explain|cover)\b[^.!?]{5,}/i]
      }
    }
  },
  'humss-source-check': {
    criteria: {
      profile: {
        mandatory: true,
        all: [
          /\b(author|written by|posted by|created by)\b[^.!?]{2,}/i,
          /\b(publisher|published by|published on|site|website|newspaper|station|page|group|organi[sz]ation|account)\b/i,
          /\b(date|20\d\d|january|february|march|april|may|june|july|august|september|october|november|december|yesterday|last week|\d{1,2}\/\d{1,2})\b/i,
          /\b(benefits?|profitable|profit|gains?|sells?|paid|advertis\w*|supports?|favou?rs?)\b[^.!?]{5,}/i
        ]
      },
      'claim-check': {
        mandatory: true,
        any: [/\b(claim|says|states|argues)\b[^.!?]{10,}\b(evidence|proof|data|source|survey|number|study|quote)\b/i, /\b(supplies?|provides?|gives?|includes?|does not (supply|provide|give|include))\b[^.!?]{0,50}\b(evidence|proof|data|source|numbers?|study)\b/i]
      },
      trust: {
        mandatory: true,
        any: [/\b(trust|reliable|believe|credible|doubt|suspicious)\b[^.!?]{10,}\b(because|since|as|so|therefore|only|but|yet)\b[^.!?]{10,}/i, /\b(because|since)\b[^.!?]{10,}\b(trust|reliable|believe|credible|source|evidence)\b/i]
      }
    }
  },
  'humss-place-story': {
    criteria: {
      detail: {
        mandatory: true,
        all: [
          /\b(sound|sounds|heard|hearing|noise|loud|quiet|hum|buzz|creak|rattle|whisper|echo|splash|music|clatter|rustle|ring|honk|chirp|cheer|shout)\b/i,
          /\b(smell|smells|smelt|smelled|scent|odou?r|fragrance|stinks?|aroma|reek|fragrant|smoke)\b/i,
          /\b(door|bench|stool|chair|desk|window|table|counter|gate|fence|wall|floor|board|bell|fan|lamp|post|sign|shelf|roof|stair|basket|glass|cup|book|bucket|tricycle|jeepney|bicycle|shoe|bag|tile|paint|sack|crate|mat)\b/i
        ]
      },
      length: {
        mandatory: true,
        minWords: 200,
        maxWords: 340
      },
      'show-not-tell': {
        mandatory: false,
        any: [/\b(stand|stands|stood|sit|sits|sat|watch|watches|watched|wait|waits|waited|lean|leans|leaned|walk|walks|walked|hear|hears|heard|see|sees|saw|notice|notices|noticed|smell|smells|smelt|touched|touch|listen|listens|listened|look|looks|looked|run|runs|ran|pause|pauses|paused|move|moves|moved|read|reads)\b/i],
        forbid: [/\bthis place (is|was) (very )?(important|meaningful|special)\b/i]
      },
      revision: {
        mandatory: true,
        all: [
          /\b(asked|showed|read|shared)\b[^.!?]{0,80}\b(reader|friend|classmate|seatmate|sister|brother|mother|father|someone|person|cousin|teacher)\b|\b(reader|friend|classmate|seatmate|sister|brother|mother|father|someone|person|cousin|teacher)\b[^.!?]{0,80}\b(asked|said|told|pictured|responded)\b/i,
          /\b(revised|rewrote|revise|revision|changed|cut|added|moved|replaced)\b[^.!?]{5,}/i
        ]
      }
    }
  },
  'humss-study-commitment': {
    criteria: {
      commitment: {
        mandatory: true,
        all: [
          /\b(minutes?|mins?|15|fifteen)\b/i,
          /\b(read|write|review|revise|journal|practice|practise|vocabulary|notes?|book|chapter|essay|paragraph)\b/i,
          /\b(at|after|before|every|each|schedule|fixed|same time)\b[^.!?]{0,40}\b(\d|am|pm|noon|morning|evening|night|dismissal|break|lunch|class)\b/i
        ]
      },
      log: {
        mandatory: true,
        occurrences: [
          { pattern: /\b(mon(day)?|tue(sday)?|wed(nesday)?|thu(rsday)?|fri(day)?|sat(urday)?|sun(day)?|day\s*[1-7]|\d{1,2}\/\d{1,2})\b/gi, min: 4, distinct: true },
          { pattern: /\b(did|done|completed|missed|skipped|finished)\b/gi, min: 4, distinct: false }
        ]
      },
      reasons: {
        mandatory: true,
        forbid: [/\bno time\b/i],
        any: [/\b(missed|skipped)\b[^.!?]{5,}\b(because|since|due to)\b[^.!?]{8,}/i, /\b(because|since)\b[^.!?]{15,}/i]
      },
      revision: {
        mandatory: true,
        any: [/\b(next week|following week|next time)\b[^.!?]{0,170}\b(move|moved|change|changed|switch|swap|at \d|earlier|later|before|after|lunch|bus|shorter|longer|reduce|bring|prepare|improve)\b/i, /\b(revised plan|new plan)\b[^.!?]{0,140}\b(move|moved|change|changed|switch|swap|at \d|earlier|later|before|after|lunch|bus|shorter|longer|reduce|bring|prepare|improve)\b/i]
      }
    }
  },

  /* ------------------------------------------------------------------- GAS */
  'gas-explain-a-system': {
    criteria: {
      idea: {
        mandatory: true,
        all: [
          /\b(photosynthesis|water cycle|gravity|friction|decimal|fraction|equation|mitosis|ecosystem|volcano|weather|climate|democracy|supply and demand|probability|algebra|geometry|energy|force|electricity|magnetism|cell|atom|newton|area|volume|percent|ratio|evaporation|condensation)\b/i,
          /\b(learned|studied|lesson|quarter|subject|science|math|english|filipino|social studies)\b/i
        ]
      },
      audience: {
        mandatory: true,
        minWords: 150,
        all: [
          /\b(grade 6|grade six|younger|11-year-old|twelve-year-old|child|kid|sixth grader)\b/i,
          /\b(example|imagine|like a|think of|for example|such as)\b[^.!?]{5,}/i
        ]
      },
      jargon: {
        mandatory: true,
        occurrences: [{ pattern: /\b(instead of|rather than|replaced|replace|or simply|which is like|i call it)\b/gi, min: 3, distinct: false }]
      },
      question: {
        mandatory: true,
        any: [/\b(asked|questioned)\b[^.!?]{5,}\?/i, /["“][^"”]{10,}\?["”]/i, /\b(they asked|she asked|he asked|my (sister|brother|cousin|neighbou?r|reader) asked)\b[^.!?]{5,}/i]
      }
    }
  },
  'gas-role-interviews': {
    criteria: {
      roles: {
        mandatory: true,
        occurrences: [{ pattern: /\b(teacher|student|principal|coordinator|organi[sz]er|coach|captain|volunteer|guard|canteen|manager|vendor|technician|secretary|treasurer|janitor|custodian|adviser|advisor|president|leader|driver|nurse|librarian|officer|chairperson)\b/gi, min: 2, distinct: true }]
      },
      records: {
        mandatory: true,
        all: [
          /\b(first|role 1|person 1|interview 1)\b[^.!?]{10,}\b(said|explained|told|shared|noted|described|reported)\b/i,
          /\b(second|role 2|person 2|interview 2)\b[^.!?]{10,}\b(said|explained|told|shared|noted|described|reported)\b/i
        ]
      },
      differences: {
        mandatory: true,
        occurrences: [{ pattern: /\b(differs?|difference|whereas|while|but|however|unlike|disagree(?:d)?)\b/gi, min: 4, distinct: false }],
        any: [BECAUSE, /\bwhy\b/i]
      },
      'no-steering': {
        mandatory: true,
        any: [/\b(did not|didn't|never)\s+(correct|argue|interrupt|advise|steer)\b/i, /\bwithout\s+(correcting|arguing|steering|interrupting)\b/i, /\brecorded (their answers|each answer|separately)\b[^.!?]{0,60}\bwithout\b/i]
      }
    }
  },
  'gas-compare-two-sources': {
    criteria: {
      'two-accounts': {
        mandatory: true,
        all: [
          /\b(first|source a|article a|report a|account a|news a)\b[^.!?]{10,}\b(said|says|reported|posted|published|stated|claimed|wrote|shows|showed)\b/i,
          /\b(second|source b|article b|report b|account b|news b)\b[^.!?]{10,}\b(said|says|reported|posted|published|stated|claimed|wrote|shows|showed)\b/i
        ]
      },
      omissions: {
        mandatory: true,
        all: [
          /\b(leaves? out|omits?|omitted|does not mention|did not mention|left out|missing)\b[^.!?]{5,}/i,
          /\b(emphasis|focus|focuses|emphasi[sz]es|highlights?|stresses|more space|headline)\b[^.!?]{5,}/i
        ]
      },
      disagreement: {
        mandatory: true,
        any: [/\b(disagree|differ|conflict|contradict)\b[^.!?]{15,}/i, /\b(first|source a)\b[^.!?]{0,80}\b(but|while|whereas)\b[^.!?]{0,80}\b(second|source b)\b/i]
      },
      judgement: {
        mandatory: true,
        all: [
          /\b(reliable|trust|believe|accurate|credible)\b/i,
          /\b(first|second|source a|source b|account a|account b|one of them|the report)\b[^.!?]{0,60}\b(more|less|because|since|as|therefore)\b/i
        ]
      }
    }
  },
  'gas-four-week-experiment': {
    criteria: {
      habit: {
        mandatory: true,
        all: [/\b(habit|routine|practice|practise|review|revise|read|write|exercise|sleep|study|notes?)\b[^.!?]{5,}/i, /\b(four|4)[- ]weeks?\b|\bfour-week\b/i]
      },
      measure: {
        mandatory: true,
        any: [/\b(measur\w*|record\w*|track\w*|count\w*|logging?|logs?)\b[^.!?]{0,50}\b(minutes?|pages?|hours?|words?|sentences?|problems?|questions?|chapters?|kilometres?|kilometers?|steps?|reps?|glasses?|times?)\b/i, /\b(minutes?|pages?|hours?|words?|sentences?|questions?|chapters?)\b[^.!?]{0,40}\b(per day|each day|each week|daily|weekly|every week)\b/i]
      },
      log: {
        mandatory: true,
        occurrences: [
          { pattern: /\b(?:week|wk)\s*[1-4]\b/gi, min: 4, distinct: true },
          { pattern: /\b(?:week|wk)\s*[1-4]\b[^.\n]{0,45}\d+(?:\.\d+)?/gi, min: 4, distinct: false }
        ]
      },
      review: {
        mandatory: true,
        any: [/\b(record|data|log)\b[^.!?]{0,40}\b(shows?|showed|reveals?|tells?|proves?|suggests?)\b/i, /\b(memory|remember|thought|felt)\b[^.!?]{0,80}\b(missed|wrong|different|overestimated|underestimated|would have)\b/i]
      }
    }
  },
  'gas-field-observation': {
    criteria: {
      observation: {
        mandatory: true,
        all: [/\b(saw|seen|observed|noticed|heard|counted|watched|recorded|arrived|passed|stood|sat)\b/i],
        occurrences: [{ pattern: /\b\d{1,2}(?::\d{2})?\s*(?:am|pm|a\.m\.|p\.m\.)\b|\b\d{1,2}:\d{2}\b/gi, min: 2, distinct: true }]
      },
      inference: {
        mandatory: true,
        occurrences: [{ pattern: /\b(this suggests|that suggests|i infer|inference\s*[123])\b/gi, min: 3, distinct: false }]
      },
      system: {
        mandatory: true,
        any: [/\b(drainage|drain|gutter|creek|river|shade|canopy|foot traffic|queue|canteen|corridor|walkway|path|stairs|gate|road|street|court|garden|roof|window|ventilation|tap|faucet)\b[^.!?]{5,}/i]
      },
      measurement: {
        mandatory: true,
        any: [/\b(measure|count|time|weigh|meter|thermometer|stopwatch|ruler|scale)\b[^.!?]{5,}\b(confirm|test|check|verify|compare|see if|would show)\b/i, /\b(confirm|test|check|verify)\b[^.!?]{5,}\b(measure|count|time|weigh|ruler|scale|stopwatch)\b/i, /\bwould need (a |to )?(measure|count|time|ruler|scale|stopwatch|check)\b/i]
      }
    }
  },

  /* ------------------------------------------------------------------- ICT */
  'ict-static-page': {
    criteria: {
      structure: {
        mandatory: true,
        all: [/<\s*h[1-6][^>]*>/i, /<\s*p[^>]*>/i, /<\s*ul[^>]*>/i, /<\s*li[^>]*>/i, /<\s*a\s[^>]*href=/i],
        occurrences: [{ pattern: /<\s*li[^>]*>/gi, min: 3, distinct: false }]
      },
      css: {
        mandatory: true,
        all: [/\b(?:margin|padding|gap|line-height)\s*:/i, /\b(?:color|background(?:-color)?|border-color)\s*:/i, /\{[^}]{5,}\}/i]
      },
      'phone-check': {
        mandatory: true,
        all: [/\b(phone|mobile|device toolbar|375\s*px|360\s*px|narrow screen)\b/i, /\b(check(?:ed)?|test(?:ed)?|open(?:ed)?|looked|saw|showed|found)\b[^.!?]{5,}/i]
      },
      troubleshooting: {
        mandatory: true,
        all: [/\b(problem|issue|found|saw|noticed|broke|overlap|overflow|touching|cut off|too small|too large)\b[^.!?]{5,}/i, /\b(changed|change|added|set|removed|fixed|fix|renamed|replaced)\b[^.!?]{5,}\b(margin|padding|width|max-width|font-size|flex|grid|display|rem|px|percent|%|colou?r|line-height|wrap|rule|property|value)\b/i]
      }
    }
  },
  'ict-troubleshooting-tree': {
    criteria: {
      tree: {
        mandatory: true,
        all: [/\b(tree|branches?|causes?|checks?)\b/i],
        any: [/\b(if|when)\b[^.!?]{5,}\b(then|check|test|try|replace|restart|plug|inspect|open|look|ask|move)\b/i, /\n\s*[-*\d]/]
      },
      'cheapest-first': {
        mandatory: true,
        any: [/\b(cheapest|cheap|easiest|simplest|free|no cost|first)\b[^.!?]{5,}\b(because|since|costs? nothing|before|so|then)\b/i, /\b(because|since)\b[^.!?]{5,}\b(cheapest|cheap|easiest|simplest|free)\b/i]
      },
      'three-checks': {
        mandatory: true,
        occurrences: [
          { pattern: /\b(?:check|test)\s*[1-3]\s*[:=-]?\s*[^.\n]{8,}/gi, min: 3, distinct: false },
          { pattern: /\b(result|still|worked|did not|turned on|connected|showed|found|no change|failed)\b/gi, min: 2, distinct: false }
        ]
      },
      next: {
        mandatory: true,
        any: [/\bnext\b[^.!?]{5,}\b(branch|test|check|try)\b[^.!?]{0,80}\b(because|since|as|if)\b/i, /\bif\b[^.!?]{5,}\b(then|next|would)\b/i, /\bwould (test|check|try)\b[^.!?]{5,}\b(because|next|since)\b/i]
      }
    }
  },
  'ict-request-trace': {
    criteria: {
      requests: {
        mandatory: true,
        occurrences: [{ pattern: /\b(?:GET|POST|PUT|DELETE|PATCH)\s+\S+[^\n]{0,70}\b(?:200|201|204|301|302|304|400|401|403|404|500)\b/gi, min: 5, distinct: false }]
      },
      extremes: {
        mandatory: true,
        all: [
          /\b(slowest|longest)\b[^\n]{0,70}\d+(?:\.\d+)?\s*(ms|milliseconds?|s|seconds?)/i,
          /\b(largest|biggest)\b[^\n]{0,70}\d+(?:\.\d+)?\s*(kb|mb|bytes?)/i
        ]
      },
      explanation: {
        mandatory: true,
        all: [
          /\b(browser|requested)\b[^.!?]{5,}/i,
          /\b(server|came back|returned|responded|response)\b[^.!?]{5,}/i
        ],
        any: [/\b(200|404|index\.html|style\.css|\.png|\.jpg|script|file|status)\b/i]
      }
    }
  },
  'ict-inventory-sheet': {
    criteria: {
      items: {
        mandatory: true,
        occurrences: [
          { pattern: /(?:^|\n)\s*(?:item\s*)?\d*[).:-]?\s*[A-Za-z][^\n]{0,90}\d+[^\n]{0,50}\d+(?:\.\d+)?/gm, min: 10, distinct: false }
        ],
        any: [/\b(item|items|quantity|unit cost)\b/i]
      },
      formulas: {
        mandatory: true,
        all: [
          /=\s*[A-Z]+\d+\s*\*\s*[A-Z]+\d+|=\s*(?:quantity|qty)\s*\*\s*(?:unit cost|price)/i,
          /=\s*SUM\s*\([^)]+\)/i
        ]
      },
      formatting: {
        mandatory: true,
        all: [/\bconditional format(?:ting)?\b/i, /\breorder (?:level|point)|below (?:the )?reorder|less than\b[^.!?]{0,40}\b(?:reorder|minimum|level)\b/i]
      },
      check: {
        mandatory: true,
        any: [/\b(changed|increased|decreased|edited|updated)\b[^.!?]{0,60}\bquantity\b[^.!?]{0,60}\b(\d+|from \d+ to \d+)\b/i, /\bquantity\b[^.!?]{0,60}\b(changed|increased|decreased|from \d+ to \d+)\b[^.!?]{0,80}\b(total|sum|updated|changed)\b/i, /\bfrom \d+ to \d+\b[^.!?]{0,80}\b(total|updated|changed)\b/i]
      }
    }
  },
  'ict-usability-check': {
    artifact: 'The revised screen sketch is a drawing. The built-in check can read the observation notes, but a teacher must review the sketch before the activity can be marked complete.',
    criteria: {
      task: {
        mandatory: true,
        all: [/\b(app|website|site|school portal|platform|form|menu)\b[^.!?]{5,}/i, /\b(task|find|schedule|search|log in|login|submit|book|pay|register|check)\b[^.!?]{5,}/i]
      },
      observation: {
        mandatory: true,
        any: [/\b(hesitat\w*|paused|stuck|misclick\w*|clicked the wrong|tapped the wrong|asked (me|where|how|what|why)|looked confused|scrolled back|could not find|confused)\b[^.!?]{8,}/i]
      },
      'no-help': {
        mandatory: true,
        any: [/\b(did not|didn't|never)\s+(help|step in|answer|point|interrupt|guide)\b/i, /\bwatched\b[^.!?]{0,60}\bwithout (helping|speaking|interrupting|pointing)\b/i, /\bwithout helping\b/i]
      },
      change: {
        mandatory: true,
        all: [
          /\b(sketch|wireframe|screen|mockup)\b[^.!?]{5,}\b(button|label|box|menu|icon|text|search|filter|header|form|field|bar|list|card|tab)\b/i,
          /\b(change|changed|move|moved|make|made|add|added|enlarge|larger|label|bigger|separate)\b[^.!?]{5,}/i,
          /\b(expect|so that|because|would help|should help|to help|to make|so users?)\b[^.!?]{5,}/i
        ]
      }
    }
  },

  /* ------------------------------------------------------------ Arts & Design */
  'ad-sketchbook-week': {
    artifact: 'The seven sketchbook pieces are drawings or recordings. The built-in check cannot inspect them, so a teacher must review the sketchbook before the activity can be marked complete.',
    criteria: {
      seven: {
        mandatory: true,
        occurrences: [{ pattern: /\b(?:day|piece|sketch|number)\s*[1-7]\b|\b(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\b|\b\d{1,2}\/\d{1,2}\b/gi, min: 7, distinct: true }]
      },
      daily: {
        mandatory: true,
        all: [
          /\b(?:under|less than|about|five|5|ten|10|\d+)\s*(?:minutes?|mins?)\b/i,
          /\b(did not|didn't|never)\s+(erase|restart|start over)\b|\bno erasing\b|\bwithout erasing\b|\bkept going\b|\bno restart/i
        ]
      },
      labels: {
        mandatory: true,
        occurrences: [{ pattern: /(?:day|date|piece|\d{1,2}\/\d{1,2}|mon|tue|wed|thu|fri|sat|sun)[^\n]{0,70}(?:word|focus|theme|exploring)[^\n]*/gi, min: 7, distinct: false }]
      },
      choice: {
        mandatory: true,
        any: [/\b(day|piece|sketch|number)\s*[1-7][^.!?]{0,80}\b(because|since|why)\b/i, /\b(chosen|selected|picked|choose|chose|circled)\b[^.!?]{0,40}\b(day|piece|sketch)\s*[1-7]/i]
      }
    }
  },
  'ad-critique-and-revise': {
    artifact: 'The before and after artwork versions are images or recordings. The built-in check cannot inspect them, so a teacher must review both versions before the activity can be marked complete.',
    criteria: {
      versions: {
        mandatory: true,
        all: [
          /\b(before|original|first version|draft 1|v1)\b[^.!?]{5,}/i,
          /\b(after|revised version|second version|final version|v2)\b[^.!?]{5,}/i,
          /\b(photograph\w*|photo\w*|image\w*|recorded|attached|exported|scanned|saved)\b/i
        ]
      },
      questions: {
        mandatory: true,
        all: [
          /\b(two|both|classmates?|friends?|viewers?|person 1|person 2)\b/i,
          /\b(what did you notice|what do you notice|where (did|do) you (get )?confus|what confused|what was confusing|what confuses)\b/i
        ]
      },
      revision: {
        mandatory: true,
        any: [/\b(revised|changed|adjusted|altered|simplified|enlarged|darkened|moved|reworked)\b[^.!?]{5,}\b(one|only|aspect|contrast|colou?r|value|text|font|letter|shape|line|background|foreground|position|spacing|composition)\b/i, /\b(one|only one|single)\b[^.!?]{0,30}\b(feedback|aspect|thing)\b[^.!?]{5,}/i]
      },
      note: {
        mandatory: true,
        all: [
          /\b(before|original)\b[^.!?]{5,}\b(after|revised|new)\b|\bchanged\b[^.!?]{10,}/i,
          /\b(because|so that|now|makes?|helps?|shows?|clearer|easier|stronger|more visible|stands out)\b[^.!?]{5,}/i
        ],
        minSentences: 2
      }
    }
  },
  'ad-work-caption': {
    criteria: {
      materials: {
        mandatory: true,
        all: [
          /\b(watercolou?r|acrylic|oil paint|paint|pencil|charcoal|ink|pastel|paper|canvas|clay|wood|cardboard|fabric|thread|digital|marker|pen|brush|glue|string|metal|photo(?:graph)?)\b/i,
          /\b(painted|drew|drawn|sketched|cut|folded|glued|built|mixed|printed|scanned|layered|brushed|used|made)\b[^.!?]{5,}/i
        ]
      },
      decision: {
        mandatory: true,
        any: [/\b(proudest|most proud|proud of)\b[^.!?]{5,}\b(decision|choice|chose|choosing|made|painted|left|placed|kept)\b/i, /\b(decision|choice)\b[^.!?]{0,40}\b(proudest|most proud|proud of|proud|chose|choosing|decided)\b/i, /\bI (chose|decided)\b[^.!?]{10,}\b(because|to|instead)\b/i]
      },
      change: {
        mandatory: true,
        any: [/\b(would change|change (the |one |this )?(background|colou?r|line|shape|spacing|composition|paper|size|position|tone|washing|shading)|next time I would)\b[^.!?]{5,}/i, /\bwould\b[^.!?]{5,}\b(instead|different|change|adjust|improve|make|lighten|darken)\b[^.!?]{5,}/i]
      },
      length: {
        mandatory: true,
        minWords: 80,
        maxWords: 170,
        any: [/\b(revised|rewrote|edited|cut|removed|second draft|after reading)\b[^.!?]{5,}/i]
      }
    }
  },
  'ad-tool-drill': {
    artifact: 'The five exercises are photographs or exported files. The built-in check can read the labels, but a teacher must review the results before the activity can be marked complete.',
    criteria: {
      tool: {
        mandatory: true,
        all: [/\b(brush|pen|pencil|camera|shutter|aperture|iso|exposure|focal length|software|blender|photoshop|procreate|clay|needle|knife|chisel|marker|watercolou?r|charcoal)\b/i, /\b(brush\s*size|size|opacity|pressure|shutter\s*speed|shutter|aperture|iso|focal\s*length|temperature|angle|weight|tip)\b/i]
      },
      exercises: {
        mandatory: true,
        occurrences: [{ pattern: /\b(?:exercise|trial|test|round)\s*[1-5]\b/gi, min: 5, distinct: true }]
      },
      labels: {
        mandatory: true,
        occurrences: [{ pattern: /\b(?:brush\s*size|size|opacity|pressure|shutter\s*speed|shutter|aperture|iso|focal\s*length|temperature|angle|weight|tip)\b[^.\n]{0,30}\d/gi, min: 5, distinct: false }]
      },
      keep: {
        mandatory: true,
        all: [/\b(reuse|keep|use again|worked well|would use)\b/i, /\b(three|3)\b/i],
        any: [BECAUSE, /\bsince\b/i]
      }
    }
  },

  /* ---------------------------------------------------------------- SPORTS */
  'sports-training-log': {
    criteria: {
      sessions: {
        mandatory: true,
        occurrences: [
          { pattern: /\b(mon(day)?|tue(sday)?|wed(nesday)?|thu(rsday)?|fri(day)?|sat(urday)?|sun(day)?|day\s*[1-7]|\d{1,2}\/\d{1,2})\b/gi, min: 7, distinct: true },
          { pattern: /\b\d+\s*(?:minutes?|mins?|hours?|hrs?)\b/gi, min: 5, distinct: false }
        ],
        any: [/\b(run|jog|walk|gym|basketball|volleyball|football|soccer|swim|cycle|bike|push-?ups?|squats?|drills?|practice|dance|stretch|rest|training)\b/i]
      },
      effort: {
        mandatory: true,
        all: [
          /\b(effort|hard|rpe|rating)\b[^.\n]{0,25}\b(?:[1-9]|10)\s*(?:\/\s*10|out of 10)\b|\b(?:[1-9]|10)\s*\/\s*10\b/i,
          /\bsleep\b[^.\n]{0,20}\b\d+(?:\.\d+)?\s*(?:hours?|hrs?|h)\b|\b\d+(?:\.\d+)?\s*hours?\s+(?:of\s+)?sleep\b/i,
          /\bsore(?:ness)?\b[^.\n]{0,30}/i
        ],
        occurrences: [{ pattern: /(?:\/\s*10|out of 10)\b/gi, min: 6, distinct: false }]
      },
      week: {
        mandatory: true,
        occurrences: [{ pattern: /\b(mon(day)?|tue(sday)?|wed(nesday)?|thu(rsday)?|fri(day)?|sat(urday)?|sun(day)?|day\s*[1-7]|\d{1,2}\/\d{1,2})\b/gi, min: 7, distinct: true }]
      },
      observation: {
        mandatory: true,
        any: [/\b(pattern|record|log|data)\b[^.!?]{0,40}\b(shows?|suggests?|indicates?|means|tells?)\b/i, BECAUSE]
      }
    }
  },
  'sports-four-week-plan': {
    criteria: {
      component: {
        mandatory: true,
        all: [
          /\b(endurance|mobility|strength|speed|flexibility|balance|stamina|power|agility|core|cardiovascular|aerobic|anaerobic)\b/i,
          /\b(can|currently|starting|start|now|level)\b[^.!?]{0,60}\d+|\b(can|currently|now)\b[^.!?]{5,}/i
        ]
      },
      progression: {
        mandatory: true,
        occurrences: [
          { pattern: /\bweek\s*[1-4]\b/gi, min: 4, distinct: true },
          { pattern: /\bweek\s*[1-4]\b[^.\n]{0,90}\d+(?:\.\d+)?/gi, min: 4, distinct: false }
        ],
        all: [/\b(rest|recovery)\b/i, /\b(increase|progress|gradual|build|longer|more|add|from \d+ to \d+)\b/i]
      },
      obstacles: {
        mandatory: true,
        occurrences: [{ pattern: /\bweek\s*[1-4]\b[^.\n]{0,140}\b(obstacle|if|missed|instead|backup|rain|exam|tired|sick|busy|travel|weather|swap|move)\b/gi, min: 4, distinct: false }]
      },
      check: {
        mandatory: true,
        all: [
          /\b(coach|teacher|adult|trainer|instructor|parent|guardian)\b/i,
          /\b(checked|reviewed|approved|signed|looked at|advised|said|suggested|confirmed)\b[^.!?]{5,}/i,
          /\b(on|last|before|after)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|practice|training|\d)|\b(and|because|so|said|told|suggested|added|change|rest|safe)\b/i
        ]
      }
    }
  },
  'sports-coach-a-drill': {
    artifact: 'The teaching demonstration is a live performance. The built-in check can read the written steps, but a teacher must observe or review the demonstration before the activity can be marked complete.',
    criteria: {
      skill: {
        mandatory: true,
        any: [/\b(chest pass|bounce pass|dribbl\w*|shooting|free throw|lay-?up|serve|setting|spike|warm-?up|stretching|squat|push-?up|plank|lunge|jogging|running|batting|bowling|kicking|heading|volleyball pass|footwork|passing)\b/i]
      },
      steps: {
        mandatory: true,
        occurrences: [{ pattern: /\bstep\s*[1-3]\b/gi, min: 3, distinct: true }],
        all: [/\b(slowly|demonstrat\w*|showed|modell?ed|explain\w*)\b/i]
      },
      taught: {
        mandatory: true,
        all: [
          /\b(taught|teach|demonstrated to|showed)\b[^.!?]{5,}\b(friend|classmate|partner|sibling|brother|sister|cousin|student|player|learner|one person)\b/i,
          /\b(watched|observed)\b[^.!?]{0,80}\b(without interrupting|without stopping|without helping|did not interrupt|silently)\b/i
        ]
      },
      feedback: {
        mandatory: true,
        all: [
          /\b(correct(?:ion|ed)?|told (her|him|them)|suggested|adjusted|fixed)\b[^.!?]{5,}/i,
          /\b(repeat(?:ed)?|tried again|second attempt|did it again|again)\b[^.!?]{5,}/i,
          /\b(elbow|elbows|knee|knees|feet|hands?|wrist|shoulder|hips?|thumb|fingers|stance|follow through|target|balance|step|angle|aim)\b/i
        ]
      }
    }
  },
  'sports-recovery-check': {
    criteria: {
      days: {
        mandatory: true,
        occurrences: [{ pattern: /\b(?:day\s*[1-3]|mon(day)?|tue(sday)?|wed(nesday)?|thu(rsday)?|fri(day)?|sat(urday)?|sun(day)?|\d{1,2}\/\d{1,2})\b/gi, min: 3, distinct: true }]
      },
      measures: {
        mandatory: true,
        occurrences: [
          { pattern: /\b(?:water|drank)[^.\n]{0,25}\d+(?:\.\d+)?\s*(?:ml|l|litres?|liters?|glasses?|cups?|bottles?)\b/gi, min: 3, distinct: false },
          { pattern: /\bsleep\s*[:=]?\s*\d+(?:\.\d+)?\s*(?:hours?|hrs?|h)\b/gi, min: 3, distinct: false },
          { pattern: /\brested(?:ness)?\s*[:=]?\s*(?:[1-9]|10)\s*\/\s*10\b/gi, min: 3, distinct: false }
        ],
        any: [/\b(same (container|bottle|cup)|same \d+\s*ml|same bottle|same cup|measured with the same)\b/i]
      },
      table: {
        mandatory: true,
        any: [/\b(table|row|column)\b/i],
        occurrences: [{ pattern: /\b(?:day\s*[1-3]|mon(day)?|tue(sday)?|wed(nesday)?|thu(rsday)?|fri(day)?|sat(urday)?|sun(day)?|\d{1,2}\/\d{1,2})\b/gi, min: 3, distinct: true }]
      },
      evidence: {
        mandatory: true,
        any: [/\b(record|data|table)\b[^.!?]{0,40}\b(shows?|suggests?|indicates?)\b/i, /\bshows?\b[^.!?]{0,40}\b(sleep|water|rested)\b/i],
        all: [/\b(cannot prove|does not prove|can't prove|not prove|only shows|correlation|not cause|cannot tell)\b[^.!?]{5,}/i]
      }
    }
  }
};

export function criterionRuleFor(slug, criterionId) {
  return ACTIVITY_RULES[slug]?.criteria?.[criterionId] ?? null;
}

export function artifactReviewFor(slug) {
  return ACTIVITY_RULES[slug]?.artifact ?? null;
}

function matchesRule(pattern, text) {
  const clean = pattern.flags.includes('g')
    ? pattern
    : new RegExp(pattern.source, `${pattern.flags}g`);
  clean.lastIndex = 0;
  return [...String(text).matchAll(clean)];
}

/**
 * Return null when the answer satisfies a rule, or a short reason when it does
 * not. The reason is used in student feedback instead of a generic "missing".
 */
export function ruleFailure(rule, answer, words) {
  if (!rule) return null;
  const text = String(answer ?? '');
  if (rule.forbid) {
    for (const pattern of rule.forbid) {
      if (has(pattern, text)) return 'Replace that phrase with the specific detail or reason the activity asks for.';
    }
  }
  if (rule.all) {
    for (const pattern of rule.all) {
      if (!has(pattern, text)) return 'Add the concrete detail this requirement asks for.';
    }
  }
  if (rule.any && !rule.any.some((pattern) => has(pattern, text))) {
    return 'Add the concrete detail this requirement asks for.';
  }
  if (rule.occurrences) {
    for (const item of rule.occurrences) {
      const found = matchesRule(item.pattern, text);
      const count = item.distinct
        ? new Set(found.map((match) => normalize(match[0]))).size
        : found.length;
      if (count < item.min) {
        return `Show at least ${item.min} separate piece${item.min === 1 ? '' : 's'} of evidence for this requirement.`;
      }
    }
  }
  if (rule.minWords !== undefined && words < rule.minWords) {
    return `Write a fuller response (at least about ${rule.minWords} words) for this requirement.`;
  }
  if (rule.maxWords !== undefined && words > rule.maxWords) {
    return `Keep this part near the requested length (about ${rule.maxWords} words or fewer).`;
  }
  if (rule.minSentences !== undefined && sentences(text).length < rule.minSentences) {
    return `Write at least ${rule.minSentences} sentences for this requirement.`;
  }
  return null;
}
