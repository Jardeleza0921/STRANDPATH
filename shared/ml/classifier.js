/**
 * Multinomial Naive Bayes text classifier, trained in-process on labelled
 * STRANDPATH examples. Everything here is plain arithmetic over the training
 * set: no external model, no API call, no download.
 *
 * Training data is authored by the STRANDPATH project. It is small, so measured
 * accuracy is reported on a held-out split in `scripts/check-ml.mjs` and must
 * be read as an initial figure, not a validated benchmark.
 */

import { tokenize } from '../text-analysis.js';

export const CLASSIFIER_VERSION = 'multinomial-nb-1.1.0';

/**
 * Unigrams plus adjacent bigrams. Bigrams separate phrases such as "college
 * course" from "which track", which unigrams alone cannot do on a small set.
 */
export function featureTokens(text) {
  const tokens = tokenize(text);
  const features = [...tokens];
  for (let i = 0; i < tokens.length - 1; i += 1) features.push(`${tokens[i]}_${tokens[i + 1]}`);
  return features;
}

export function trainClassifier(samples, { alpha = 0.2 } = {}) {
  if (!Array.isArray(samples) || samples.length === 0) throw new Error('Training samples are required.');
  const labels = [...new Set(samples.map((s) => s.label))].sort();
  const labelCounts = new Map(labels.map((label) => [label, 0]));
  const tokenCounts = new Map(labels.map((label) => [label, new Map()]));
  const totalTokens = new Map(labels.map((label) => [label, 0]));
  const vocabulary = new Set();

  for (const sample of samples) {
    if (!labels.includes(sample.label)) throw new Error(`Unknown label: ${sample.label}`);
    const tokens = featureTokens(sample.text);
    labelCounts.set(sample.label, labelCounts.get(sample.label) + 1);
    const bucket = tokenCounts.get(sample.label);
    for (const token of tokens) {
      bucket.set(token, (bucket.get(token) ?? 0) + 1);
      totalTokens.set(sample.label, totalTokens.get(sample.label) + 1);
      vocabulary.add(token);
    }
  }

  const docCount = samples.length;
  const vocabularySize = vocabulary.size;
  const logPrior = new Map();
  for (const label of labels) logPrior.set(label, Math.log(labelCounts.get(label) / docCount));

  const logLikelihood = new Map();
  for (const label of labels) {
    const bucket = tokenCounts.get(label);
    const denominator = totalTokens.get(label) + alpha * vocabularySize;
    const table = new Map();
    for (const token of vocabulary) {
      table.set(token, Math.log(((bucket.get(token) ?? 0) + alpha) / denominator));
    }
    const unknown = Math.log(alpha / denominator);
    logLikelihood.set(label, { table, unknown });
  }

  return {
    version: CLASSIFIER_VERSION,
    labels,
    alpha,
    docCount,
    vocabularySize,
    labelCounts,
    logPrior,
    logLikelihood,
    trainedAt: new Date().toISOString()
  };
}

const softmax = (scores) => {
  const max = Math.max(...scores.map((score) => score.value));
  const exps = scores.map((score) => ({ ...score, value: Math.exp(score.value - max) }));
  const total = exps.reduce((sum, score) => sum + score.value, 0) || 1;
  return exps.map((score) => ({ label: score.label, value: score.value / total }));
};

/** Predict the intent label with a calibrated-ish posterior over labels. */
export function predict(model, text) {
  const tokens = featureTokens(String(text ?? ''));
  const scores = model.labels.map((label) => {
    const { table, unknown } = model.logLikelihood.get(label);
    let value = model.logPrior.get(label);
    for (const token of tokens) value += table.get(token) ?? unknown;
    return { label, value };
  });
  const posterior = softmax(scores).sort((a, b) => b.value - a.value);
  return {
    label: posterior[0]?.label ?? null,
    confidence: Number((posterior[0]?.value ?? 0).toFixed(3)),
    margin: Number(((posterior[0]?.value ?? 0) - (posterior[1]?.value ?? 0)).toFixed(3)),
    scores: posterior.map((entry) => ({ label: entry.label, probability: Number(entry.value.toFixed(3)) }))
  };
}

export function evaluateClassifier(model, samples) {
  const labels = [...new Set(samples.map((s) => s.label))].sort();
  const confusion = new Map(labels.map((label) => [label, new Map(labels.map((other) => [other, 0]))]));
  let correct = 0;
  for (const sample of samples) {
    const { label } = predict(model, sample.text);
    confusion.get(sample.label).set(label, (confusion.get(sample.label).get(label) ?? 0) + 1);
    if (label === sample.label) correct += 1;
  }
  const perLabel = labels.map((label) => {
    const truePositive = confusion.get(label).get(label) ?? 0;
    const support = [...confusion.get(label).values()].reduce((a, b) => a + b, 0);
    const predicted = labels.reduce((sum, other) => sum + (confusion.get(other).get(label) ?? 0), 0);
    const precision = predicted ? truePositive / predicted : 0;
    const recall = support ? truePositive / support : 0;
    return {
      label,
      support,
      precision: Number(precision.toFixed(3)),
      recall: Number(recall.toFixed(3)),
      f1: Number((precision + recall ? (2 * precision * recall) / (precision + recall) : 0).toFixed(3))
    };
  });
  return {
    count: samples.length,
    correct,
    accuracy: Number((correct / samples.length).toFixed(3)),
    macroF1: Number((perLabel.reduce((sum, row) => sum + row.f1, 0) / perLabel.length).toFixed(3)),
    perLabel,
    confusion: Object.fromEntries(
      [...confusion.entries()].map(([label, row]) => [label, Object.fromEntries(row)])
    )
  };
}
