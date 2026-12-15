# STRANDPATH Guide: the built-in guidance agent

The guidance agent answers student questions with a locally trained model and a
local retrieval index. It makes no external AI request.

## Architecture

| Part | Implementation | File |
| --- | --- | --- |
| Intent classifier | Multinomial Naive Bayes, unigrams plus bigrams, Laplace smoothing | `shared/ml/classifier.js` |
| Training data | 13 intents, project-authored labelled questions | `shared/ml/intents.js` |
| Retrieval | BM25 over TF-IDF weights, trained on the knowledge base | `shared/ml/vectorizer.js` |
| Knowledge base | 105 documents: tracks, clusters, transition rules, legacy strands, method notes, 38 careers, 32 career categories | `shared/agent/knowledge.js` |
| Orchestration | Intent routing, grounded composition, citations, uncertainty, follow-up questions | `shared/agent/agent.js` |
| API | `GET /api/curriculum`, `GET /api/careers/directory`, `GET /api/knowledge/status`, `POST /api/agent/ask` | `server/routes/knowledge.js` |

The same modules run in the browser (static GitHub Pages build) and in the Node
API. The interface calls the modules directly, so the static deployment keeps a
working agent without a server.

`/app/guidance` is the single guidance assistant. The older `/app/assistance`
and `/app/coach` links redirect there.

## Model details

- Architecture: Naive Bayes classifier plus BM25 retrieval. No neural network,
  no downloaded weights, no hosted inference.
- Training: the classifier trains at load time from `INTENT_TRAINING` (about 100
  labelled questions). Retrieval trains its IDF and length statistics from the
  knowledge documents.
- Version: `guide-1.0.0`, classifier `multinomial-nb-1.1.0`, retrieval
  `tfidf-bm25-1.1.0`.
- License: the code and the training text were written for this project. No
  third-party model or dataset is bundled.
- Inference requirements: a normal browser or a Node process. The index fits in
  memory (about 1,000 terms). No GPU.

## Measured performance

`npm run test:agent` prints the current figures. At the time of writing:

- Held-out intent accuracy: **86.8%** (33 of 38 examples), macro F1 **0.864**.
- The held-out set is 38 questions written separately from the training set.
- Majority-class baseline on the same set: about 7.9%, because the labels are
  balanced.
- The training and held-out text is **project-authored and not reviewed by
  teachers or guidance counselors**. These figures are a development check, not
  an external benchmark. Do not quote them as a validated measure of student
  outcomes.

## Behaviour rules

- If the intent is unclear, the confidence is below 0.35, or the question has
  fewer than two content words, the agent asks a clarifying question.
- If no knowledge document matches, the answer says so and points to a
  counselor.
- Answers cite the documents they used. Each citation shows the official URL
  when one exists.
- The agent never states a salary, an employment rate, an admission cut-off or
  a job guarantee. Directory records do not contain those fields.
- Out-of-scope requests (homework, essays, general trivia) are refused.

## Privacy

- No question is sent to an external AI service.
- `POST /api/agent/ask` does not store the question or the answer. No
  conversation table exists.
- The agent uses only the signed-in student's own profile and latest result.
- Tests replace `fetch` with a throwing stub and assert that it is never called.

## Limits

- The agent is a retrieval and template system, not a large language model. It
  handles the supported intents well and falls back to clarification elsewhere.
- Paraphrases far from the training wording can be misclassified.
- Conversation history is kept in the page only. It is not saved.
- No human review workflow exists for agent answers yet.
