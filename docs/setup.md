# Installation, configuration and development

## Requirements

- Node.js **22.13 or newer** (the API uses the built-in `node:sqlite` module).
- npm, with the committed `package-lock.json`.

## Install and run

```bash
git clone https://github.com/Jardeleza0921/STRANDPATH.git
cd STRANDPATH
npm ci
npm run dev
```

Open the printed local URL. The default build is the static mode: no server, no
database, no API key. Accounts and records are stored in the browser.

Optional Node API, in a second terminal:

```bash
npm run dev:api                          # API on http://localhost:8787
VITE_API_MODE=server npm run dev         # app calls the API
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite development server |
| `npm run dev:api` | Node API with `--watch` |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run seed` | Seed the SQLite database (needs `INITIAL_ADMIN_PASSWORD`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint over JS, TS and TSX |
| `npm test` | API, engine, grade, notification and knowledge tests |
| `npm run test:guidance` | Guidance engine checks |
| `npm run test:development` | Development pathway checks |
| `npm run test:evaluation` | Activity evaluator checks |
| `npm run test:agent` | Curriculum data, agent, retrieval and validation checks |

## Configuration

### Frontend

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_MODE` | `static` | Set to `server` to call the Node API |
| `VITE_BASE_PATH` | `/` | Use `/<repository>/` for a GitHub Pages project site |
| `VITE_ALLOWED_HOSTS` | unset | Extra host names the Vite dev server may answer (production preview only) |

### Node API

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `8787` | API port |
| `DB_PATH` | `server/data/strandpath.db` | SQLite file location |
| `APP_BASE_URL` | request origin | Canonical origin for links in email |
| `OTP_TTL_MINUTES` | built-in default | Lifetime of email verification and reset codes |
| `INITIAL_ADMIN_EMAIL` / `ADMIN_EMAIL` | repository default | Administrator email to provision |
| `INITIAL_ADMIN_PASSWORD` / `ADMIN_PASSWORD` | none | Administrator first password; required for seeding |
| `INITIAL_ADMIN_NAME` | `admin` | Administrator display name |
| `GOOGLE_CLIENT_ID` | none | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | none | Google OAuth client secret (server only) |
| `GOOGLE_REDIRECT_URI` | none | Exact callback URL registered in Google Cloud |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` | none | Real email delivery |

Never commit these values. The repository ignores `.env`, `*.local` and
`server/data/`.

## Demo accounts (published static site)

The static build ships two fixed demonstration accounts. They are public by
design and are created in the visitor's browser on first use.

| Area | Email | Password |
| --- | --- | --- |
| Administrator | `admin@strandpath.demo` | `admin12345` |
| Student | `student@strandpath.demo` | `student12345` |

The demo administrator sees aggregate counts from that browser only. Real
administrator accounts exist only in server mode.

## Creating an administrator (server mode)

```bash
INITIAL_ADMIN_PASSWORD='choose-a-strong-password' npm run seed
```

Then start the API and the app as shown above and sign in with the administrator
email. The first sign-in forces a password change. Seeding is idempotent and never
resets an existing password.

## Developer guide

1. Read [tools and architecture](tools.md) for the folder map.
2. Shared rules live in `shared/`. Change a scoring rule there, never in a page.
3. Add or change a route in `server/routes/`, then mirror it in
   `src/lib/local/backend.ts` so static mode keeps working.
4. Run `npm run typecheck`, `npm test` and the matching check script before a
   commit.
5. Keep student privacy rules: no administrator route may return an individual
   student record.

Useful entry points:

| Task | File |
| --- | --- |
| Change a question | `shared/content.js` and the seeding in `server/seed.js` |
| Change strand weights | `STRAND_SEEDS` in `shared/content.js` |
| Change a rubric | `shared/strand-rubrics.js` |
| Add a career | `shared/careers/directory.js` |
| Add a curriculum record | `shared/curriculum/philippines.js` |
| Change agent behaviour | `shared/agent/agent.js` |
| Change a student page | `src/pages/app/` |
| Change an admin page | `src/pages/admin/` |

See [contributing](../CONTRIBUTING.md) before opening a pull request.
