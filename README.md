# STRANDPATH

**Student pathway guidance for Grades 6–9 in the Philippines.** Explore interests,
understand strengths, and see how Senior High School tracks, college programmes,
TESDA qualifications and careers connect.

[![Deploy STRANDPATH to GitHub Pages](https://github.com/Jardeleza0921/STRANDPATH/actions/workflows/deploy.yml/badge.svg)](https://github.com/Jardeleza0921/STRANDPATH/actions/workflows/deploy.yml)
[![Live site](https://img.shields.io/badge/live-jardeleza0921.github.io%2FSTRANDPATH-2f6f4f)](https://jardeleza0921.github.io/STRANDPATH/)
![Node](https://img.shields.io/badge/node-%E2%89%A522.13-339933)
![AI](https://img.shields.io/badge/AI-local%20only-6b7280)

**Navigation:** [Overview](#overview) · [Developments](#developments) · [Tools](#tools) · [Contents](#contents) · [About](#about) · [Ownership](#ownership)

![STRANDPATH landing page](docs/assets/screenshots/landing.png)

| Guidance agent | Career directory | Curriculum reference |
| --- | --- | --- |
| ![Guidance agent](docs/assets/screenshots/guidance-agent.png) | ![Career directory](docs/assets/screenshots/career-directory.png) | ![Curriculum](docs/assets/screenshots/curriculum.png) |

Screenshots are taken from the deployed application.

---

## Overview

STRANDPATH is a guidance tool for students in Grades 6 to 9. It does not decide a
student's future. It shows possibilities, explains the reasoning, and keeps every
record private to the student.

A student takes a grade-level assessment, reads an explained alignment result,
explores the seven familiar strand categories and the current Senior High School
structure, follows a short improvement programme, and can reassess as interests
change. A separate career directory links 38 occupations to SHS clusters, college
programmes, TESDA qualifications and licences.

- **Live application:** <https://jardeleza0921.github.io/STRANDPATH/>
- **Modes:** static browser build (GitHub Pages) and an optional Node + SQLite API.
- **Scope:** Grades 6–9 only. Grade 10–12 are outside the student scope.
- **Privacy:** administrators see aggregate counts only, never an individual student record.

Start with [What STRANDPATH is](docs/about.md) or go straight to [installation](docs/setup.md).

---

## Developments

| Status | Item |
| --- | --- |
| ✅ Completed | Assessment engine, results, guidance, development programme, private growth record, certificates, notifications, admin aggregate dashboards |
| ✅ Completed | Strengthened SHS curriculum reference and SY 2026–2027 transition rules |
| ✅ Completed | 38-record career directory and local guidance agent (no external AI) |
| ✅ Completed | Updates & announcements, collapsed tree navigation, mobile notification menu |
| 🔄 In progress | Repository presentation and documentation (this phase) |
| 🧭 Planned | Reviewer workflow, admin content editing, deeper curriculum competencies |
| 🗑️ Deprecated | Guidance Staff role; use of the seven strands as the official SHS structure |

Delivery is by commit to `main` and a GitHub Pages deploy. The repository has
**no tagged releases yet**.

Details: [development history and status](docs/developments/README.md) ·
[changelog](docs/developments/changelog.md) · [roadmap](docs/developments/roadmap.md).

---

## Tools

| Layer | Used in this repository |
| --- | --- |
| Frontend | React 18, TypeScript, Vite 5, React Router 6, Tailwind CSS 3, lucide-react |
| Backend (optional) | Node.js 22, built-in `node:http` server, `node:sqlite` |
| Database | SQLite, schema version 6 |
| Machine learning | Local Naive Bayes intent classifier + BM25 retrieval over a TF-IDF index |
| Testing | Node.js test runner and four check scripts |
| Deployment | GitHub Actions, GitHub Pages, optional self-hosted Node host |
| Development tools | npm, ESLint, TypeScript compiler, Vite dev server |

No paid AI service, external AI API or API key is used. The agent runs in the
browser and in the Node process.

Read [Tools and architecture](docs/tools.md).

---

## Contents

| Area | Documents |
| --- | --- |
| Get started | [Installation](docs/setup.md) · [Configuration](docs/setup.md#configuration) · [Developer guide](docs/setup.md#developer-guide) |
| Use it | [Student guide](docs/user-guide.md) · [Administrator guide](docs/admin-guide.md) |
| Curriculum | [Curriculum reference](docs/curriculum.md) · [Career directory](docs/career-directory.md) |
| Intelligence | [Guidance agent](docs/ai-guidance-agent.md) · [Assessment and evaluation](docs/answer-evaluation.md) · [Evaluation audit](docs/evaluation-audit.md) |
| Technical | [API](docs/api.md) · [Testing](docs/testing.md) · [Deployment](docs/deployment.md) · [Troubleshooting](docs/troubleshooting.md) |
| Policy | [Privacy and records](docs/privacy.md) · [Development pathways](docs/development-pathways.md) · [Notifications](docs/notifications.md) |

Full index: [documentation contents](docs/README.md).

---

## About

Students are often asked to choose a Senior High School strand before they have
explored what they enjoy. STRANDPATH slows that decision down. It gives Grade 6–9
students a structured way to describe their interests and strengths, then shows
the SHS tracks, clusters, college programmes and careers that connect to them.

The guidance is deliberately modest. Alignment scores describe answers, not
ability. The assessment is not a validated psychometric test. The agent is a
local retrieval system, not a general-purpose chatbot.

Read [About STRANDPATH](docs/about.md) for purpose, users, impact and limits.

---

## Ownership

Designed and maintained by **Jaru Iori N. Jardeleza** ([Jardeleza0921](https://github.com/Jardeleza0921)).

© 2026 STRANDPATH. All rights reserved. The repository contains **no licence file**;
do not assume permission to reuse the code beyond GitHub's terms and applicable law.

Credits, data attributions and third-party licences are listed in
[Ownership and credits](docs/ownership.md).
