# Tools and architecture

This page lists what the project actually uses. Nothing listed here is planned,
aspirational or unused.

## Stack

| Layer | Technology | Where |
| --- | --- | --- |
| Frontend | React 18.3, TypeScript 5.5 | `src/` |
| Build tool | Vite 5 | `vite.config.ts` |
| Routing | React Router 6 (`HashRouter` on Pages, `BrowserRouter` in server mode) | `src/App.tsx` |
| Styling | Tailwind CSS 3.4 with theme tokens and CSS variables | `tailwind.config.js`, `src/index.css` |
| Icons | lucide-react 0.522 | `src/components/` |
| Backend (optional) | Node.js 22 built-in `node:http` server | `server/` |
| Database (optional) | SQLite through the built-in `node:sqlite` module, schema version 6 | `server/db.js` |
| Mail (optional) | nodemailer 6, only when SMTP is configured | `server/mailer.js` |
| Local ML | Naive Bayes classifier, TF-IDF and BM25 retrieval, written in the repository | `shared/ml/`, `shared/agent/` |
| Testing | Node.js test runner (`node --test`) and four `.mjs` check scripts | `server/tests/`, `scripts/` |
| Deployment | GitHub Actions and GitHub Pages | `.github/workflows/deploy.yml` |
| Development tools | npm, ESLint 8, `tsc --noEmit` | root config |

There is **no** external AI provider, no cloud inference endpoint, no Python
service, no container runtime in the deployed path and no analytics SDK.

## Folder map

```
.
├── src/                    React application
│   ├── pages/              public, student (/app) and admin (/admin) pages
│   ├── components/         layout, UI primitives, charts, navigation
│   ├── lib/                API client, static-mode backend, storage
│   ├── contexts/           auth and theme providers
│   └── assets/images/      local photographs bundled by Vite
├── shared/                 code used by both the browser and Node
│   ├── content.js          seven strand profiles, questionnaire, activities
│   ├── engine.js           assessment scoring and alignment
│   ├── evaluation.js       activity completion checks
│   ├── curriculum/         Strengthened SHS and MATATAG reference
│   ├── careers/            38-record career directory
│   ├── ml/                 classifier, vectoriser, intent training data
│   ├── agent/              knowledge base and guidance agent
│   ├── validation/         answer-state validation
│   └── *.js                grades, academics, certification, privacy, program
├── server/                 optional Node API
│   ├── routes/             auth, admin, knowledge and agent routes
│   ├── tests/              API and lifecycle tests
│   └── db.js               SQLite schema and migrations
├── scripts/                guidance, development, evaluation and agent checks
├── docs/                   documentation (this folder)
└── .github/workflows/      Pages deployment
```

## Request flow

![Student system flowchart](assets/diagrams/Student_System_Flowchart.svg)


```
Browser (static mode)
  React page -> src/lib/api.ts -> src/lib/local/backend.ts -> localStorage
  Guidance agent -> shared/agent/agent.js -> shared/ml/* + shared/agent/knowledge.js

Browser (server mode, VITE_API_MODE=server)
  React page -> src/lib/api.ts -> /api/* -> server/app.js -> SQLite
```

Both modes use the same `shared/` modules for assessment scoring, evaluation,
curriculum data, careers and the agent. The two backends cannot disagree about a
score or a recommendation.

## How the local agent works

1. **Classify the question.** A multinomial Naive Bayes model, trained at load
   time on about 100 project-authored labelled questions, predicts one of 13
   intents. Features are unigrams plus adjacent bigrams.
2. **Retrieve evidence.** BM25 ranks 105 knowledge documents. Titles are weighted
   by repetition, and scores are normalised so the top document scores 1.0.
3. **Compose an answer.** A template per intent uses the retrieved records, adds
   the student's own ranked strands when available, lists citations and states
   the boundary: requirements belong to schools, CHED, TESDA and PRC.
4. **Show uncertainty.** A low intent confidence, fewer than two content words or
   no matching record produces a clarifying question or an explicit limitation.

Measured on a project-authored held-out set of 38 questions: 86.8% intent
accuracy, macro F1 0.864. The labels are not yet reviewed by teachers, so this is
a development check. Run `npm run test:agent` to reproduce it.

## Database

SQLite is created on first run. Tables cover users, profiles, sessions, password
resets, questionnaires, questions, options, assessments, scores, recommendations,
programmes, activities, submissions, academic records, certificates, support
tickets, feedback, notifications, settings and the administrative audit log.
Schema migrations are additive and tracked with a schema version. Deleting
`server/data/` resets a local database; never do that to a database that holds
real records.

## Dependencies

Runtime: `react`, `react-dom`, `react-router-dom`, `lucide-react`, `nodemailer`.
Development: `vite`, `@vitejs/plugin-react`, `typescript`, `tailwindcss`,
`postcss`, `autoprefixer`, `eslint` with the TypeScript and React Hooks plugins,
`@types/*`. Full versions are in `package.json`; the lockfile is authoritative.

See [setup](setup.md) for commands and [deployment](deployment.md) for hosting.
