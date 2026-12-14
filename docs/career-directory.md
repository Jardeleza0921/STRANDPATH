# Career and education directory

The directory in `shared/careers/directory.js` connects occupations to the study and
training routes that can lead to them. It is an exploration aid, not a list of job
openings.

## Current coverage

- **38 career records** across **32 categories**.
- **23** records list at least one TESDA qualification.
- **16** mention a professional licence.
- **38** list college programmes.
- Every record links to the official agency it drew from.

Categories include science, engineering, IT, business, finance, education, health,
psychology, law, government, social work, arts, media, agriculture, fisheries,
environment, sports, hospitality, culinary, automotive, electrical, construction,
manufacturing, maritime, logistics, aviation, sales, human resources, public
safety, self-employment, digital work and emerging occupations.

## Record fields

| Field | Meaning |
| --- | --- |
| `title`, `category`, `description` | What the work is |
| `responsibilities`, `skills`, `interests` | What the work involves and who may enjoy it |
| `academicClusters`, `techProClusters` | Related Strengthened SHS clusters |
| `legacyStrands` | Related exploration categories (legacy, not equivalent) |
| `collegePrograms` | Possible degree programmes |
| `tesda` | Related TESDA qualifications |
| `licenses` | Professional licence, where one applies |
| `entryRoutes`, `alternatives` | Typical and alternative routes |
| `settings`, `entrepreneurship` | Work environment and self-employment note |
| `sources`, `lastVerified`, `verification` | Agency links and record status |

## What the directory does not contain

- No salary figures.
- No employment rates or job-availability forecasts.
- No admission cut-offs or school-specific requirements.
- No claim that one route is the only route.

These are omitted on purpose: they change often and vary by school, employer and
year. A student should confirm them with the school, TESDA, PRC or employer.

## Search and filters

The interface supports free-text search and filters for career category, SHS
cluster and legacy exploration category. Results are computed locally from the
bundled records, so search works on the static site with no server.

## Status and review

Every record is `curated`: written from official agency information but not yet
signed off by a reviewer. The admin page shows this status and the checked date.
A reviewer workflow, editing and import are not implemented.

## Adding a record

1. Add an `entry({...})` object in `shared/careers/directory.js` with a unique `id`.
2. Use only verified agency information. Leave `tesda` or `licenses` empty when
   you are not sure; do not guess.
3. Set `lastVerified` to today's date.
4. Run `npm run test:agent`. It checks category coverage, sources and the absence
   of salary text.
5. Have a reviewer check the record before calling it verified.

## Using the directory in the agent

Each record becomes one knowledge document, so the guidance agent can cite it when
a student asks about a career, a college course, a TESDA qualification or a
licence. Recording a source is what allows an answer to show where it came from.
