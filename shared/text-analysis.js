/**
 * Built-in text analysis for activity evaluation.
 *
 * This is classical natural-language processing, not machine learning and not
 * an AI model: normalisation, tokenisation, light stemming, term weighting and
 * weighted coverage. It needs no network and no training data.
 *
 * The same code runs in the browser (static build) and in the Node API, so the
 * two backends can never disagree about how a submission is read.
 */

const STOPWORDS = new Set(
  `a about above after again against all am an and any are as at be because been before being below between both but by
   can cannot could did do does doing down during each few for from further had has have having he her here hers herself
   him himself his how i if in into is it its itself just me more most my myself no nor not now of off on once only or
   other ought our ours ourselves out over own same she should so some such than that the their theirs them themselves
   then there these they this those through to too under until up very was we were what when where which while who whom
   why will with would you your yours yourself yourselves also may might must shall about across along among around
   because become becomes becoming done get gets getting got make makes making made many much well really quite just
   still even ever never always often
   something anything everything nothing someone anyone everyone people person thing things way ways lot lots`
    .split(/\s+/)
    .filter(Boolean)
);

const IRREGULAR = new Map([
  ['measured', 'measure'],
  ['wrote', 'write'],
  ['written', 'write'],
  ['made', 'make'],
  ['used', 'use'],
  ['found', 'find'],
  ['drew', 'draw'],
  ['drawn', 'draw'],
  ['kept', 'keep'],
  ['taught', 'teach'],
  ['ran', 'run'],
  ['began', 'begin'],
  ['chose', 'choose'],
  ['chosen', 'choose'],
  ['thought', 'think']
]);

/** Lowercase, unify quotes, keep digits and percent signs. */
export function normalize(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/[^a-z0-9%'\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Light, deterministic suffix stripping. Good enough to match word families. */
export function stem(word) {
  let value = String(word ?? '');
  if (value.length <= 3) return value;
  if (IRREGULAR.has(value)) return IRREGULAR.get(value);
  if (value.endsWith('ies') && value.length > 5) value = `${value.slice(0, -3)}y`;
  else if (/(sses|shes|ches|xes)$/.test(value)) value = value.slice(0, -2);
  else if (value.endsWith('s') && !value.endsWith('ss') && !value.endsWith('us')) value = value.slice(0, -1);
  if (value.endsWith('ation') && value.length > 7) value = value.slice(0, -5);
  else if (value.endsWith('ment') && value.length > 6) value = value.slice(0, -4);
  if (value.endsWith('ing') && value.length > 6) value = value.slice(0, -3);
  else if (value.endsWith('edly') && value.length > 7) value = value.slice(0, -4);
  else if (value.endsWith('ed') && value.length > 5) value = value.slice(0, -2);
  if (value.endsWith('ly') && value.length > 5) value = value.slice(0, -2);
  if (value.endsWith('e') && value.length > 4) value = value.slice(0, -1);
  return value || word;
}

/** Content words: stopwords removed, words stemmed. Numbers are kept. */
export function tokenize(text) {
  const parts = normalize(text).split(/[^a-z0-9%]+/).filter(Boolean);
  const out = [];
  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      out.push(part);
      continue;
    }
    if (part.length < 2) continue;
    if (STOPWORDS.has(part)) continue;
    out.push(stem(part));
  }
  return out;
}

export function countWords(text) {
  return String(text ?? '')
    .split(/\s+/)
    .filter(Boolean).length;
}

export function sentences(text) {
  return String(text ?? '')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function termVector(tokens) {
  const map = new Map();
  for (const token of tokens) map.set(token, (map.get(token) ?? 0) + 1);
  return map;
}

/** Cosine similarity of two term-frequency vectors. Range 0–1. */
export function cosine(a, b) {
  if (!a.size || !b.size) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const value of a.values()) normA += value * value;
  for (const value of b.values()) normB += value * value;
  for (const [key, value] of a) dot += value * (b.get(key) ?? 0);
  if (!normA || !normB) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Share of the expected terms that the text actually uses.
 * `terms` may hold phrases; a phrase counts when every word is present.
 */
export function coverage(terms, tokens) {
  const unique = new Set(tokens);
  const list = (terms ?? []).filter(Boolean);
  if (!list.length) return { ratio: 0, matched: [], missing: [] };
  const matched = [];
  const missing = [];
  for (const term of list) {
    const parts = tokenize(term);
    const hit = parts.length > 0 && parts.every((part) => unique.has(part));
    if (hit) matched.push(term);
    else missing.push(term);
  }
  return { ratio: matched.length / list.length, matched, missing };
}

/** Weighted coverage used for relevance: objectives count more than instructions. */
export function weightedCoverage(weightedTerms, tokens) {
  const unique = new Set(tokens);
  let total = 0;
  let hit = 0;
  for (const { term, weight } of weightedTerms) {
    const parts = tokenize(term);
    if (!parts.length) continue;
    total += weight;
    if (parts.every((part) => unique.has(part))) hit += weight;
  }
  return total ? hit / total : 0;
}

const NUMBER_WORDS = /\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|half|double|twice)\b/i;

export function hasNumber(text) {
  return /\d/.test(String(text ?? '')) || NUMBER_WORDS.test(String(text ?? ''));
}

const CAUSAL = /\b(because|therefore|so that|since|however|as a result|which means|which shows|so)\b/i;

/** Causal or explanatory linking, a signal of reasoning rather than listing. */
export function hasCausal(text) {
  return CAUSAL.test(String(text ?? ''));
}

export function hasUnit(text) {
  return /\b\d+(?:\.\d+)?\s*(?:°?c|cm|mm|m|km|g|kg|ml|l|s|sec|second|seconds|min|minute|minutes|hour|hours|day|days|peso|php|%|percent|degrees?|celsius)\b|\b(cm|mm|m|km|g|kg|ml|l|s|sec|second|seconds|min|minute|minutes|hour|hours|day|days|peso|php|%|percent|degrees?|celsius)\b/i.test(
    String(text ?? '')
  );
}

export function negationCount(text) {
  const tokens = normalize(text).split(/\s+/);
  return tokens.filter((token) => ['not', 'no', 'never', 'cannot', "don't", "didn't", 'without'].includes(token)).length;
}

/** One pass of the measurements the evaluator needs. */
export function analyzeAnswer(text) {
  const value = String(text ?? '').trim();
  return {
    characters: value.length,
    words: countWords(value),
    sentences: sentences(value).length,
    tokens: tokenize(value),
    hasNumber: hasNumber(value),
    hasCausal: hasCausal(value),
    hasUnit: hasUnit(value),
    negations: negationCount(value)
  };
}

/** A short quote from the answer that contains the matched term, if any. */
export function evidenceFor(text, terms) {
  const list = (terms ?? []).map((term) => tokenize(term)).filter((parts) => parts.length);
  if (!list.length) return null;
  for (const line of sentences(text)) {
    const lineTokens = new Set(tokenize(line));
    if (list.some((parts) => parts.every((part) => lineTokens.has(part)))) {
      return line.length > 140 ? `${line.slice(0, 137)}…` : line;
    }
  }
  return null;
}

export { STOPWORDS };
