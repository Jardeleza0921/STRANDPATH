# Deployment guide

The repository has one deployed target: **GitHub Pages**, serving a static build.
An optional Node API can be hosted separately for shared accounts, real email and
Google sign-in. This page covers both.

## 1. Static build on GitHub Pages

### Build locally

```bash
npm ci
npm run typecheck
npm test
npm run test:agent
VITE_BASE_PATH=/<repository>/ npm run build
cp dist/index.html dist/404.html
touch dist/.nojekyll
```

`dist/` is the complete site. It contains no secrets and no server code.

### Automatic deployment

[`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) runs on pushes to
`main` and on manual dispatch:

1. checkout, Node 22, `npm ci`;
2. `npm run typecheck`;
3. `npm test`, `npm run test:guidance`, `npm run test:development`,
   `npm run test:evaluation`, `npm run test:agent`;
4. `npm run build` with `VITE_BASE_PATH=/${{ github.event.repository.name }}/`;
5. copy `index.html` to `404.html`, add `.nojekyll`;
6. upload `dist/` as a Pages artifact and deploy it with `actions/deploy-pages`.

Set **Settings → Pages → Source** to **GitHub Actions**. The first deployment
creates the Pages environment; approve it if approval is required. A failed test
step stops the deployment, so a broken build cannot replace the live site.

### Base path

- Project site (`https://user.github.io/repo/`): `VITE_BASE_PATH=/repo/`.
- User site or custom domain at the root: `VITE_BASE_PATH=/`.

The workflow derives the repository name automatically. Without the variable,
assets are requested from `/assets/…`, which 404s on a project site.

### Routing and caching

The app uses `HashRouter` on Pages, so every route is a fragment
(`/#/app/results`) and a refresh cannot produce a 404. `dist/404.html` covers a
direct hit on a path without a hash.

GitHub Pages serves hashed files from `dist/assets/` with long cache lifetimes and
`index.html` with a short one. After a deploy, a hard refresh may be needed if the
browser cached the previous `index.html`.

## 2. Static build data expectations

- Each browser profile has its own accounts and records. There is no cross-device
  sync and no server copy.
- Clearing site data deletes everything stored there. The app offers export
  (Profile) and account deletion (Settings).
- Support requests are local notes in the static build; they are not delivered to
  a school.
- The static build ships two public demonstration accounts
  (`admin@strandpath.demo` / `admin12345` and `student@strandpath.demo` /
  `student12345`). The administrator dashboard they open reports only aggregate
  counts from that browser.
- Content editing in that dashboard is read-only.
- Grades 6–9 only. Grade 9 accounts expire on 30 April of the following year,
  checked when the app runs. Static hosting has **no background scheduler**.
- Statistics describe only the current browser and are never shown as school-wide.

## 3. Optional Node API host

Requirements: Node.js 22.13 or newer, a persistent disk for SQLite, HTTPS, and the
environment variables in [setup](setup.md#configuration). Build the frontend with
`VITE_API_MODE=server` and the API origin reachable at the same site (the server
can also serve `dist/`).

```bash
npm ci
INITIAL_ADMIN_PASSWORD='choose-a-strong-password' npm run seed
PORT=8787 node server/index.js
```

Place it behind a TLS-terminating proxy. Set `APP_BASE_URL` to the public origin so
email links are correct. Back up the SQLite file; it holds the only copy of server
mode records.

### Google sign-in (server mode only)

Real Google OAuth 2.0 / OpenID Connect is implemented. The server builds the
authorisation URL, exchanges the code and verifies the ID token signature, issuer,
audience, expiry and verified-email claim against Google's published keys. GitHub
Pages cannot do this, so the Google button is hidden in the static build.

Environment:

| Variable | Required | Purpose |
| --- | --- | --- |
| `GOOGLE_CLIENT_ID` | Yes | Public client ID |
| `GOOGLE_CLIENT_SECRET` | Yes | Server-only secret |
| `GOOGLE_REDIRECT_URI` | Yes | Exact callback URL |
| `APP_BASE_URL` | Recommended | Canonical origin |
| `VITE_API_MODE` | Yes (build) | Must be `server` |

Google Cloud Console steps:

1. Create or select a project at <https://console.cloud.google.com/>.
2. Configure the OAuth consent screen. Add scopes `openid`, `email`, `profile`.
3. Create an OAuth client ID of type **Web application**.
4. Add the site origin to **Authorized JavaScript origins**.
5. Add the exact callback to **Authorized redirect URIs**, for example
   `https://your-host/api/auth/google/callback` or
   `http://localhost:3000/api/auth/google/callback`.
6. Put the client ID and secret in the server environment and restart.
7. `GET /api/auth/google/status` must report `configured: true`.

Rules:

- Google sign-up creates **students only**.
- An unverified Google email is rejected.
- A tampered or wrong-audience ID token is rejected.
- Signing in with Google never creates an administrator.
- Without configured credentials the route returns `503 GOOGLE_NOT_CONFIGURED`; it
  never fakes success.

### Email delivery

Without SMTP configuration, the API reports email as unconfigured and does not
pretend to deliver messages. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`,
`SMTP_PASSWORD` and `EMAIL_FROM` to enable verification and password-reset email.

## 4. What static hosting cannot do

- Server-side authentication or a shared database.
- Background scheduled jobs, including guaranteed account expiry.
- Real email delivery.
- Google OAuth token exchange or a hidden client secret.
- School-wide statistics.

The application states these limits in the interface. Do not describe the static
site as having them.
