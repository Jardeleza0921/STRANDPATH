# Google Sign-Up and Sign-In

STRANDPATH implements **real Google OAuth 2.0 / OpenID Connect** in the optional Node API (`server/`). It is not simulated: the server builds Google's authorization URL, exchanges the authorization code on the server, and verifies the ID token signature, issuer, audience, expiry and verified-email claim against Google's published JWKS.

Google authentication is **not available in the static GitHub Pages build**. GitHub Pages cannot run the server-side token exchange or keep the client secret, and STRANDPATH does not fake a successful Google login. On the static site the Google button is hidden.

## 1. What is implemented

| Flow | Behaviour |
| --- | --- |
| Google Sign-Up | New Google accounts are created as **Student** only. The student is redirected to `/app/profile?confirmGrade=1` to confirm Grade 6–9 before using the app. |
| Google Sign-In | Existing Google accounts sign in and load their saved profile. |
| Email linking | A verified Google email can be linked to an existing verified email account. |
| Expired accounts | Grade 9 accounts past their expiration date are refused. |
| Suspended accounts | Refused with an explanatory message. |
| Administrator access | Never granted by Google. Administrators are provisioned separately with `INITIAL_ADMIN_PASSWORD=… npm run seed`; see [Creating the administrator account (server mode)](../README.md#creating-the-administrator-account-server-mode). |

Server routes:

- `GET /api/auth/google/status` — whether Google is configured.
- `GET /api/auth/google/start?intent=login|signup&consent=1` — starts the OAuth flow.
- `GET /api/auth/google/callback` — exchanges the code and verifies the identity token.

## 2. Required configuration

Set these environment variables on the server that runs the Node API. **Never commit them, and never expose `GOOGLE_CLIENT_SECRET` to the browser.**

| Variable | Required | Purpose |
| --- | --- | --- |
| `GOOGLE_CLIENT_ID` | Yes | Public OAuth client ID from Google Cloud Console. |
| `GOOGLE_CLIENT_SECRET` | Yes | Server-only client secret. |
| `GOOGLE_REDIRECT_URI` | Yes | Exact callback URL, e.g. `https://your-host/api/auth/google/callback`. |
| `APP_BASE_URL` | Recommended | Canonical origin used for redirects and emails, e.g. `https://your-host`. |
| `VITE_API_MODE` | Yes (build) | Must be `server` so the React app calls the API instead of localStorage. |

`GOOGLE_CLIENT_ID` and `GOOGLE_REDIRECT_URI` must match the values registered in Google Cloud Console exactly. If they differ, Google returns `redirect_uri_mismatch`.

## 3. Google Cloud Console steps

1. Create or select a project at <https://console.cloud.google.com/>.
2. Configure the **OAuth consent screen** (external or internal). Add the scopes `openid`, `email` and `profile`.
3. Create an **OAuth client ID** of type **Web application**.
4. Under **Authorized JavaScript origins**, add the site origin, e.g. `https://your-host`.
5. Under **Authorized redirect URIs**, add the exact callback:
   - Production: `https://your-host/api/auth/google/callback`
   - Local development: `http://localhost:3000/api/auth/google/callback` (or your Vite port)
6. Copy the client ID and client secret into the server environment.
7. Restart the Node API. `GET /api/auth/google/status` should report `configured: true`.

## 4. Local test

```bash
export GOOGLE_CLIENT_ID="..."
export GOOGLE_CLIENT_SECRET="..."
export GOOGLE_REDIRECT_URI="http://localhost:3000/api/auth/google/callback"
export APP_BASE_URL="http://localhost:3000"
export VITE_API_MODE=server

npm run seed
npm run dev:api   # Node API
npm run dev       # Vite with VITE_API_MODE=server
```

Open the app, choose **Continue with Google**, and confirm the redirect returns to the app. A new account must confirm its grade before the dashboard opens.

Google sign-up only ever creates Students. `npm run seed` on its own creates content but no accounts; an administrator needs `INITIAL_ADMIN_PASSWORD` and then signs in with email and password at `/login`. See [Creating the administrator account (server mode)](../README.md#creating-the-administrator-account-server-mode).

## 5. Verifying it is real

- Signing in without configured credentials returns `503 GOOGLE_NOT_CONFIGURED`; it does not fake success.
- A tampered or wrong-audience ID token is rejected.
- An unverified Google email is rejected.
- Signing in with Google never creates an administrator.

## 6. Static GitHub Pages limitation

GitHub Pages cannot:

- perform the server-side authorization-code exchange;
- keep `GOOGLE_CLIENT_SECRET` secret;
- set HTTP-only session cookies from a trusted server.

Do not put a client secret in frontend code, and do not claim Google authentication is functional on GitHub Pages. To use Google authentication, deploy the Node API (with HTTPS) and build the frontend with `VITE_API_MODE=server`.
