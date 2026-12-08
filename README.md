# STRANDPATH

**An educational exploration, self-discovery and strand-guidance platform for Grade 6 to Grade 9 students.**

Live site: **https://jardeleza0921.github.io/STRANDPATH/**

STRANDPATH helps students understand their interests, talents, strengths, skills and learning preferences, explore possible Senior High School strands, college programmes and careers, and gradually prepare for future educational decisions. It is a guidance tool: it explains possibilities and next steps, and it never decides a student's future for them.

---

## 1. Project Overview

Students in Grades 6 to 9 are often asked to think about a Senior High School strand before they have had a structured chance to explore what they enjoy and what they are good at. STRANDPATH slows that decision down.

A pre-assessment produces **strand alignment indicators** with visible reasoning. AI Strand Assistance explains those results in the student's own context. Students can explore every strand, compare pathways, choose any strand (including one that needs preparation), follow a personalised development programme, and reassess as their interests grow.

The published application is a static website. It runs entirely in the browser, stores records in that browser, and is deployed with GitHub Pages. It does not require a server, database or API key. An optional Node/SQLite backend exists for shared accounts, real email, Google sign-in and administrator oversight.

## 2. Scope and Objectives

- Support **Grade 6, Grade 7, Grade 8 and Grade 9 only**. Grade 10–12 are not supported student grades.
- Help students describe interests, strengths, skills and learning preferences in their own words.
- Show which strands connect to those answers, and explain why.
- Let students choose any strand, including one that needs preparation.
- Turn a strand choice into a practical development plan with activities and progress tracking.
- Present every recommendation as exploratory, not as a prediction or a requirement.
- Encourage reflection and conversation with a teacher, parent or guardian.

## 3. Target Users

- **Grade 6–9 students** exploring interests, strengths and possible pathways.
- **Parents and guardians** who want to understand what a strand involves.

There are exactly **two roles**:

| Role | Capabilities |
| --- | --- |
| **Student** | Register, confirm grade, manage profile, complete assessments, view results, use AI Strand Assistance, explore strands and careers, follow a development programme, keep a private academic record, earn certificates and give anonymous feedback. |
| **Administrator** | Manage and validate questionnaires, publish validated versions, configure completion requirements, read aggregate usage and effectiveness statistics, and read anonymised feedback and support requests. Provisioned separately and securely. |

The Guidance Staff role has been removed entirely. Administrator accounts are never created by Google sign-up or student registration.

**Student records are private by design.** No administrator route, page or export exposes an individual student's profile, grades, assessment answers, submissions, certificates, growth record or support identity. Administrators see counts and cohort summaries only, and groups smaller than 10 students are suppressed. Anonymous feedback never stores a student id or email, and free text is redacted before an administrator can read it. See [`docs/PRIVACY_AND_RECORDS.md`](docs/PRIVACY_AND_RECORDS.md).

## 4. Grade Lifecycle

- Supported grades: **Grade 6 → Grade 7 → Grade 8 → Grade 9**.
- A student confirms their current grade during registration, before entering the dashboard.
- Grades only move **forward one level at a time**. A student cannot reset their lifecycle by re-entering an earlier grade.
- **Grade 9 is the final eligible grade.** Once Grade 9 enrolment is recorded, the account expiration date is calculated as **30 April of the calendar year following the Grade 9 enrolment year** (for example, Grade 9 in 2026 expires on 30 April 2027).
- Expiration is enforced by the authentication layer, not by hiding pages. Expired accounts cannot sign in or continue assessment and guidance functions.
- In the static build, expiration is enforced whenever the app reads the local account. There is **no background scheduler** in static hosting, so a browser that is never opened is not processed. The optional Node backend enforces expiry on every authenticated request and on sign-in.

`shared/grades.js` is the single implementation of these rules, used by the browser build, the Node API and the tests.

## 5. Key Features

- **Grade-personalised pre-assessment**: separate published questionnaire versions for Grades 6, 7, 8 and 9, with wording, length and complexity matched to the grade.
- **Seven strand profiles** (STEM, ABM, HUMSS, GAS, ICT, Arts & Design, Sports) with subjects, skills, activities, college fields, career areas and considerations.
- **AI Strand Assistance.** The final personalised guide after assessment. It explains results, strengths and recommended strands from the student's own records and a fixed, reviewed knowledge base. It does not invent scores, change results, or force a strand.
- **Strand and career exploration** with comparison.
- **Personalised development programme** generated from the student's biggest gaps, with reflections, optional knowledge checks and automatic completion checks. Ordinary activities are never sent to an administrator for grading.
- **Private academic record** owned by the student, with self-reported and school-verified labels that are never conflated, subject and period charts, and a Grades 6–9 growth timeline.
- **Certificates** computed only from configured requirements, each with a unique code, public verification page, revocation support and a clear statement that it is not a DepEd diploma.
- **Anonymous feedback** with star ratings and redacted free text; there is no author lookup.
- **Post-assessment comparison** showing what changed.
- **Progress and history** with dates, completion status and assessment records.
- **Four colour themes**, each with light and dark modes.
- **Accessible, responsive layout** with keyboard-friendly controls and visible focus states.

## 6. How the System Works

```
REGISTER → CONFIRM GRADE (6–9) → PRE-ASSESSMENT → RESULTS → AI STRAND ASSISTANCE
        → STRAND & CAREER EXPLORATION → DEVELOPMENT PROGRAMME → PRIVATE GROWTH RECORD
        → CERTIFICATE (when requirements are met) → REASSESS
```

**Readiness** is computed from defined checkpoints. Completed activities without a knowledge check count as participation, not mastery. 100% means the STRANDPATH criteria are met; it is not an admission guarantee, a grade, or proof of competence.

## 7. Assessment and Questionnaire Management

- The assessment engine in `shared/engine.js` is shared by the browser build and the Node API so both produce identical results.
- Results are described as **strand alignment indicators**, never probabilities, guarantees or predictions.
- Administrators can create a draft version, add/edit/remove questions, review factor scores and weights, **validate** the version, then **publish** it. Only validated versions can be published.
- Validation checks empty questions, duplicate codes, missing answer choices, missing or unknown factor scores, invalid weights and choice limits, missing sections, and out-of-scope references (Grade 10–12).
- Published versions are immutable and archived versions are read-only, so historical assessments keep the questionnaire version they were taken with. Drafts, validation status, publication status and version history are retained.
- Validation is a structural and content review. It is **not** scientific or psychometric validation, and the system never claims otherwise.

## 8. Technology Used

- **React 18** with **TypeScript**
- **Vite 5** for development and production builds
- **React Router 6** (hash routing on GitHub Pages, browser routing in server mode)
- **Tailwind CSS 3** with custom theme tokens
- **lucide-react** icons
- **Node.js test runner** for the API, assessment engine, grade rules, guidance and development models
- **GitHub Actions** and **GitHub Pages** for deployment

## 9. System Architecture

```
Browser
├── React pages and components        presentation, themes, navigation
├── shared/content.js                 strands, dimensions, activity library
├── shared/engine.js                  assessment scoring and strand matching
├── shared/grades.js                  Grade 6-9 scope and Grade 9 expiration
├── shared/grade-levels.js            grade-specific questionnaire and stage rules
├── shared/academics.js               private academic records and growth timeline
├── shared/evaluation.js              automatic activity completion checks
├── shared/certification.js           requirements, certificate codes, disclaimers
├── shared/privacy.js                 cohort suppression and feedback redaction
├── src/development/                  pathways, readiness, next action
├── src/guidance/                     rule-based AI Strand Assistance
└── src/lib/local/                    request handlers + localStorage store
Optional Node API (server/)
├── routes/auth.js                    email/password, Google OAuth, sessions
├── routes/admin.js                   questionnaires, aggregate statistics, anonymised feedback
└── SQLite database                   users, profiles, assessments, academic records, certificates
```

- **Routing.** `HashRouter` keeps deep links working on GitHub Pages, where the server cannot rewrite paths. `dist/404.html` covers direct path requests.
- **Storage.** Static mode stores accounts, assessments, plans, reflections and support requests in `localStorage`. Passwords are hashed with PBKDF2 before storage. Data stays on that device and is not synced.
- **Server mode.** Set `VITE_API_MODE=server` to use the optional Node API with shared accounts, email delivery, Google sign-in and the administrator dashboard. See `docs/GOOGLE_AUTH.md`.

## 10. Installation and Local Development

Requirements: **Node.js 22.13 or newer** and npm.

```bash
git clone https://github.com/Jardeleza0921/STRANDPATH.git
cd STRANDPATH
npm ci
npm run dev
```

Other commands:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the static development server |
| `npm run dev:api` | Start the optional Node API |
| `npm run build` | Create the production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run seed` | Seed the optional SQLite database (the administrator account needs `INITIAL_ADMIN_PASSWORD`) |
| `npm run typecheck` | TypeScript check |
| `npm test` | API, engine, auth and grade-rule tests |
| `npm run test:guidance` | Guidance engine checks |
| `npm run test:development` | Development pathway checks |

No environment variables or secrets are required for the static application. Server mode requires the Google variables documented in `docs/GOOGLE_AUTH.md` and an administrator password as described below. No password is stored in the repository.

### Demo accounts on the published static site

The published site has no server, so it ships two fixed demonstration accounts. They are published on purpose so the student and administrator areas can both be opened on the live link, and they are created in the visitor's browser the first time they are used. Signing in on `/login` offers a button that fills either one in.

| Area | Email | Password |
| --- | --- | --- |
| Administrator | `admin@strandpath.demo` | `admin12345` |
| Student | `student@strandpath.demo` | `student12345` |

These credentials protect nothing: any visitor can read them in `src/lib/local/demoAccounts.ts`. The demo administrator only sees aggregate counts from records stored in the same browser, and cannot open any individual student record, so treat its dashboard as a demonstration of the interface, not as school oversight. Anyone can still create their own student account from `/register`. Real administrator accounts with real separation exist only in the optional Node API, described next.

### Creating the administrator account (server mode)

This section applies to server mode (`VITE_API_MODE=server`). There, administrator accounts exist only in the Node API and the seed script provisions them from environment variables.

1. **Choose the credentials.** Export them in the shell that runs the seed:

   | Variable | Required | Purpose |
   | --- | --- | --- |
   | `INITIAL_ADMIN_PASSWORD` (or `ADMIN_PASSWORD`) | Yes | The administrator's first password: at least 8 characters, with a letter and a number. |
   | `INITIAL_ADMIN_EMAIL` (or `ADMIN_EMAIL`) | No | Defaults to `jjardeleza@paterostechnologicalcollege.edu.ph`. |
   | `INITIAL_ADMIN_NAME` | No | Defaults to `admin`. |

2. **Seed the database.** Either run the seed command:

   ```bash
   INITIAL_ADMIN_PASSWORD='choose-a-strong-password' npm run seed
   ```

   … or start the API with the variable exported; `npm run dev:api` seeds on boot and prints `Provisioned admin account: <email>` the first time.

3. **Start the API and the app in server mode** (two terminals):

   ```bash
   INITIAL_ADMIN_PASSWORD='choose-a-strong-password' npm run dev:api   # API on :8787
   VITE_API_MODE=server npm run dev                                    # app on :3000
   ```

4. **Sign in.** Open `http://localhost:3000/login` and use the administrator email and the password above. The first sign-in forces a password change at `/change-password`; afterwards `http://localhost:3000/admin` opens the administrator dashboard.

Notes:

- Seeding is idempotent but never resets an existing password. If the email already exists it reports `Already exists` and keeps the stored password.
- To reset a forgotten administrator password, run this from the repository root. It reads the new password from the environment, never writes it to disk, and forces a change at next sign-in:

  ```bash
  NEW_ADMIN_PASSWORD='new-strong-password' ADMIN_EMAIL='jjardeleza@paterostechnologicalcollege.edu.ph' node --input-type=module -e "
    import { openDb } from './server/db.js';
    import { hashPassword } from './server/auth.js';
    const db = openDb();
    const email = (process.env.ADMIN_EMAIL || 'jjardeleza@paterostechnologicalcollege.edu.ph').toLowerCase();
    const result = db.prepare('UPDATE users SET password_hash = ?, must_change_password = 1 WHERE email = ?').run(hashPassword(process.env.NEW_ADMIN_PASSWORD), email);
    if (!result.changes) { console.error('No account with that email:', email); process.exit(1); }
    console.log('Password reset for', email);
    db.close();
  "
  ```

- For a deployed server build, set `INITIAL_ADMIN_PASSWORD` in that host's environment and run `npm run seed` once; keep the value out of the repository.

## 11. GitHub Pages Deployment

Deployment is automatic. A push to `main` triggers [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which installs dependencies, type-checks, runs the model tests, builds with the repository base path, copies `index.html` to `404.html`, and deploys to GitHub Pages.

**Repository setup:** under **Settings → Pages**, set **Source** to **GitHub Actions**.

For a user site or custom domain at the root, build with `VITE_BASE_PATH=/`. See [`docs/STATIC_DEPLOYMENT.md`](docs/STATIC_DEPLOYMENT.md).

## 12. Project Limitations (stated honestly)

- **Static hosting cannot provide** server-side authentication, a shared database, background scheduled jobs, guaranteed automatic account deletion, real email delivery, or globally synced statistics. The GitHub Pages build does not pretend otherwise.
- **Data is per browser.** In static mode, clearing site data, using private mode, or switching device removes the records, and there is no server copy.
- **Account expiration in static mode** is checked by the application when it runs. There is no scheduler that expires an account while the site is closed. Guaranteed expiration and removal require the Node backend or another scheduled service.
- **Google sign-in** requires the Node backend and Google OAuth configuration. It is not simulated on GitHub Pages. See `docs/GOOGLE_AUTH.md`.
- **Not a validated psychometric instrument.** The questionnaire is a transparent, reviewed draft, not a statistically validated test.
- **AI Strand Assistance is rule-based.** It uses a fixed knowledge base and the student's own records. It is not a generative model and cannot answer arbitrary questions.
- **Readiness and alignment are not guarantees.** They do not promise admission, a grade or success.

## 13. Author and Ownership

Designed and maintained by **Jardeleza0921**.

© 2026 STRANDPATH. All rights reserved.
