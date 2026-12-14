# Troubleshooting

## Static site

| Symptom | Cause | Fix |
| --- | --- | --- |
| Blank page, assets 404 | Wrong base path | Rebuild with `VITE_BASE_PATH=/<repository>/` |
| 404 on refresh of `/app/...` | A non-hash routing build was deployed | Use the default build (hash routing) and keep `404.html` |
| "AI Strand Assistance could not open" | Browser storage is unavailable (private mode, disabled storage) | Use a normal window; records cannot persist in private mode |
| Google button missing | Static hosting cannot perform OAuth | Run the Node API and build with `VITE_API_MODE=server` |
| Account disappears | Different browser or device, or site data cleared | Expected in static mode; export records beforehand |
| Pages deployment skipped | Pages source not set to GitHub Actions, or environment approval pending | Set the source and approve the environment |
| Old page after a deploy | Cached `index.html` | Hard refresh |

## Node API

| Symptom | Cause | Fix |
| --- | --- | --- |
| `node:sqlite` not found | Node older than 22.13 | Upgrade Node |
| `SQLITE_CANTOPEN` | `DB_PATH` directory missing or not writable | Create the directory or set a writable path |
| Login returns 401 on every request | Cookie not sent: wrong origin or no HTTPS | Serve the frontend and API on the same origin over HTTPS |
| `GOOGLE_NOT_CONFIGURED` | Missing Google variables | Set the three Google variables and restart |
| `redirect_uri_mismatch` | Callback differs from Google Cloud registration | Use the exact registered URL |
| Email never arrives | SMTP not configured | Set the SMTP variables; check `/api/health` |
| Administrator cannot sign in | Account not seeded | Run `INITIAL_ADMIN_PASSWORD='…' npm run seed` |
| Seed says "Already exists" | Account exists; seeding never resets a password | Use the password-change flow or the documented reset command |

## Guidance agent

| Symptom | Cause | Fix |
| --- | --- | --- |
| Agent always asks to clarify | Question too short or far from the training wording | Ask a full question with a subject or career name |
| Low confidence shown | No close knowledge-base record | Expected; the answer states the limitation |
| Source title without a link | The record is a method note, not an official document | Check the curriculum or career page for the source list |
| Agent answer differs from a school's rule | Records are curated, not school-specific | Confirm with the school or agency |

## Tests and build

| Symptom | Cause | Fix |
| --- | --- | --- |
| `tsc` fails after adding a shared module | Missing `.d.ts` beside the `.js` module | Add a declaration file that matches the exports |
| Typecheck fails on a shared import | `allowJs` is off | Import through the declared module; keep the `.d.ts` current |
| Lint error `no-unused-vars` | Unused import or variable | Remove it; warnings do not fail the build |
| Test can't find module | Wrong relative path after moving a file | Update the import and run `npm test` |
| Pages deploy fails | A test step failed | Run the same commands locally and fix the failure |

## Documentation

Markdown links are checked before each documentation commit. To check them:

```bash
node -e "const fs=require('fs'),path=require('path');let bad=0;const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):e.name.endsWith('.md')?[path.join(d,e.name)]:[]);for(const f of walk('.')){if(f.includes('node_modules'))continue;const t=fs.readFileSync(f,'utf8');for(const m of t.matchAll(/\]\(([^)#]+)(#[^)]*)?\)/g)){const u=m[1];if(/^https?:|^mailto:/.test(u))continue;const p=path.resolve(path.dirname(f),u);if(!fs.existsSync(p)){console.log('MISSING',f,u);bad++;}}}process.exit(bad?1:0)"
```

## Still stuck?

Open an issue with the page, the browser, the steps you took and the console
error. Do not paste student data, passwords or database files.
