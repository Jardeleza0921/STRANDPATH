# Contributing to STRANDPATH

Thank you for helping. This project handles school-age student data, so accuracy
and privacy matter more than speed.

## Before you start

- Read [Tools and architecture](docs/tools.md) and [setup](docs/setup.md).
- Read [Privacy and records](docs/privacy.md). Administrators must never receive an
  individual student record.
- Check [developments](docs/developments/README.md) so you do not duplicate work.

## Set up

```bash
npm ci
npm run dev
npm run typecheck
npm test
```

## Make a change

1. Keep shared rules in `shared/`. The browser and the Node API must agree.
2. If you add a route, mirror it in `src/lib/local/backend.ts` so static mode keeps
   working.
3. If you add a shared `.js` module that TypeScript imports, add a matching `.d.ts`.
4. Do not add an external AI provider, a paid API or a key.
5. Do not add invented curriculum facts, salaries, employment rates or
   qualification requirements. Record a source or leave the field empty.
6. Add or update tests for behaviour, not for wording.

## Before a pull request

```bash
npm run typecheck
npm run lint
npm test
npm run test:guidance
npm run test:development
npm run test:evaluation
npm run test:agent
npm run build
```

Also open the changed pages at desktop and phone width and check the console.

## Commit messages

Use a short imperative subject line, then a paragraph that says why. Example:

```
Add the SY 2026-2027 transition resolver.

The curriculum page now states which curriculum applies to Grade 12 in a
pilot and a non-pilot school, with the DepEd source for each rule.
```

Keep documentation and presentation changes in their own commit, separate from
application changes.

## Privacy rules

- Never commit a real student record, database file, `.env` file or key.
- Never log student answers, grades or passwords.
- Keep aggregate suppression: groups smaller than 10 students stay hidden.
- Anonymous feedback stays anonymous. Do not add an author lookup.
- Ask before adding a new data field about a student.

## Documentation

- Update the page that describes the behaviour you changed.
- Keep the README short. Put detail in `docs/` and link it.
- Check Markdown links and image paths before you commit. The checker is in
  [troubleshooting](docs/troubleshooting.md#documentation).

## Repository settings

The repository description and topics are set in GitHub, not in a file. Suggested
values, once the owner applies them:

- **Description:** "Student pathway guidance for Grades 6–9 in the Philippines:
  assessment, Strengthened SHS curriculum, career directory and a local guidance
  agent."
- **Topics:** `education`, `philippines`, `deped`, `career-guidance`, `react`,
  `typescript`, `vite`, `tailwindcss`, `sqlite`, `naive-bayes`, `retrieval`,
  `github-pages`.

## Licence

The repository has no `LICENSE` file. © 2026 STRANDPATH, all rights reserved.
Do not add a licence or relicense the project without the owner's decision.
