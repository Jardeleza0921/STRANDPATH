/**
 * Locally hosted text vectorisation and retrieval.
 *
 * This is genuine, classical information retrieval and machine learning:
 * TF-IDF weights trained on the STRANDPATH corpus for text similarity, and
 * BM25 ranking for search over an in-memory index. It runs in the browser and
 * in the Node API with the same code. It needs no network, no API key and no
 * external inference service.
 */

import { tokenize } from '../text-analysis.js';

export const VECTORIZER_VERSION = 'tfidf-bm25-1.1.0';
const K1 = 1.4;
const B = 0.75;

/** Fit an IDF table, document vectors and a BM25 index on a corpus. */
export function buildTfidfIndex(documents) {
  // A document title is repeated so that a title match outweighs a passing
  // mention inside another document's body text.
  const docs = documents.map((doc) => {
    const tokens = tokenize(`${doc.title ?? ''} ${doc.title ?? ''} ${doc.text ?? ''}`);
    const tf = new Map();
    for (const token of tokens) tf.set(token, (tf.get(token) ?? 0) + 1);
    return { ...doc, tokens, tf, length: tokens.length };
  });

  const df = new Map();
  for (const doc of docs) {
    for (const term of doc.tf.keys()) df.set(term, (df.get(term) ?? 0) + 1);
  }
  const n = docs.length || 1;
  const idf = new Map();
  for (const [term, count] of df) idf.set(term, Math.log((n + 1) / (count + 0.5)) + 1);
  const averageLength = docs.reduce((sum, doc) => sum + doc.length, 0) / n || 1;
  const bm25Idf = new Map();
  for (const [term, count] of df) bm25Idf.set(term, Math.log(1 + (n - count + 0.5) / (count + 0.5)));

  const vectorise = (tokens) => {
    const tf = new Map();
    for (const term of tokens) {
      if (!idf.has(term)) continue;
      tf.set(term, (tf.get(term) ?? 0) + 1);
    }
    const vector = new Map();
    let norm = 0;
    for (const [term, count] of tf) {
      const weight = (1 + Math.log(count)) * (idf.get(term) ?? 0);
      vector.set(term, weight);
      norm += weight * weight;
    }
    norm = Math.sqrt(norm);
    if (norm > 0) for (const [term, weight] of vector) vector.set(term, weight / norm);
    return { vector, norm };
  };

  const indexed = docs.map((doc) => ({ doc, ...vectorise(doc.tokens) }));

  function search(query, { limit = 5, filter = null } = {}) {
    const terms = [...new Set(tokenize(String(query ?? '')))].filter((term) => bm25Idf.has(term));
    if (!terms.length) return [];
    const results = [];
    for (const item of indexed) {
      if (filter && !filter(item.doc)) continue;
      let score = 0;
      for (const term of terms) {
        const tf = item.doc.tf.get(term);
        if (!tf) continue;
        const denominator = tf + K1 * (1 - B + (B * item.doc.length) / averageLength);
        score += bm25Idf.get(term) * ((tf * (K1 + 1)) / denominator);
      }
      if (score > 0) results.push({ document: item.doc, score: Number(score.toFixed(4)) });
    }
    const best = results.reduce((max, row) => Math.max(max, row.score), 0);
    return results
      .map((row) => ({ ...row, score: Number((row.score / (best || 1)).toFixed(4)) }))
      .sort((a, b) => b.score - a.score || String(a.document.id).localeCompare(String(b.document.id)))
      .slice(0, limit);
  }

  return {
    version: VECTORIZER_VERSION,
    size: indexed.length,
    vocabularySize: idf.size,
    averageLength,
    idf,
    search,
    /** Cosine similarity between two free-text strings, using the trained IDF table. */
    similarity(a, b) {
      const first = vectorise(tokenize(String(a ?? ''))).vector;
      const second = vectorise(tokenize(String(b ?? ''))).vector;
      if (!first.size || !second.size) return 0;
      let dot = 0;
      const [small, large] = first.size <= second.size ? [first, second] : [second, first];
      for (const [term, weight] of small) dot += weight * (large.get(term) ?? 0);
      return Number(dot.toFixed(4));
    }
  };
}
