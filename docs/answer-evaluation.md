# Answer validation and evaluation

STRANDPATH validates an answer before it uses the answer. Validation is separate
from scoring.

## States

`shared/validation/answers.js` returns one state:

| State | Meaning |
| --- | --- |
| `valid` | The answer can be used. |
| `incomplete` | Empty, too short, or a required part is missing. |
| `invalid_format` | Over the length limit, not readable text, or an instruction to the system. |
| `unclear` | Short and only loosely connected to the question. |
| `irrelevant` | No term from the question or criteria appears. |
| `inconsistent` | Reserved for contradictory answer sets; flags are advisory. |
| `needs_clarification` | A hedge such as "not sure" with no detail. |
| `needs_human_review` | Abusive language, extreme repetition, or another case a teacher should read. |

A wrong answer is not an invalid answer. `validateObjectiveAnswer` checks shape
only; correctness is scored separately from the answer key.

## Rules applied

- Length limits (40 to 6,000 characters for open answers).
- Prompt-injection phrases ("ignore previous instructions") and requests to do
  the student's homework are rejected with an explanation.
- Gibberish detection uses long consonant runs and character repetition.
- Relevance uses cosine similarity between the answer and the question plus
  criteria, using the same local tokeniser as the activity evaluator.
- Repeated-token ratio above 0.75 with 30 or more tokens goes to human review.
- No inference about intelligence, disability or personality is made.

## Scoring

- Open answers use the activity rubric in `shared/strand-rubrics.js`: criteria
  are met, partial or missing, with a suggested score and an explanation.
- Objective answers are scored deterministically from the answer key.
- Results carry the rubric version, evaluation time, confidence and the list of
  matched evidence.
- A confidence figure is a signal about the text, never a student's probability
  of success.

## Integration

`evaluateSubmission` in `shared/evaluation.js` returns a `validation` object
next to `evaluation`. Validation never changes an approved submission into a
rejection; it adds the readable reason so the student can revise.

## Human review

The evaluator is designed to return uncertain work with a reason. The interface
tells the student to ask a teacher when the automatic check is not confident.
A formal reviewer queue and calibrated human-reviewed sample set are **not**
implemented yet.

## Tests

- `npm run test:evaluation`: evaluator behaviour, plus the full 31-activity audit
  with realistic submissions for every strand activity. The audit writes
  `docs/evaluation-coverage-report.md`.
- `npm run test:agent`: validation states, injection and gibberish checks.
