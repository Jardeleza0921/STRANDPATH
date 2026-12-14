# Philippine curriculum reference in STRANDPATH

STRANDPATH records the official issuance behind every curriculum statement. The
data lives in `shared/curriculum/philippines.js` and is used by the guidance
agent, the curriculum explorer and the admin knowledge page.

## Sources recorded

| Record | Issuance | Used for |
| --- | --- | --- |
| MATATAG | DepEd Order No. 010, s. 2024 | Grades 7–10 (Key Stage 3) and the phase-in schedule |
| Strengthened SHS | DepEd Order No. 017, s. 2026 | Two tracks, cluster and elective lists |
| Grade 12 pilot | DepEd Memorandum No. 036, s. 2026 | Grade 12 pilot continuation in SY 2026–2027 |
| 2016 K to 12 SHS | DepEd Order No. 021, s. 2019 | Historical SHS structure and non-pilot Grade 12 |
| CHED / TESDA / PRC / DOLE | Agency websites | Career, programme and qualification references |

Each source records its title, agency, URL, issue date and last verification
date. `SOURCES` is exported so the interface can link to the original document.

## Structure implemented

- **Academic Track** with five elective clusters: Arts, Social Sciences, and
  Humanities; Business and Entrepreneurship; STEM; Sports, Health, and
  Wellness; Field Experience.
- **Technical-Professional (Tech-Pro) Track** with ten clusters: Aesthetic,
  Wellness, and Human Care; Agri-Fishery Business and Food Innovation;
  Artisanry and Creative Enterprise; Automotive and Small Engine Technologies;
  Construction and Building Technologies; Creative Arts and Design
  Technologies; Hospitality and Tourism; ICT Support and Computer Programming
  Technologies; Industrial Technologies; Maritime.
- Elective names follow the published order and annexes. The interface states
  that a school need not offer every elective.

## Transition rules (SY 2026–2027)

`resolveShsCurriculum({ gradeLevel, schoolYear, pilotSchool })` returns the
curriculum that applies and the reason.

- Grade 11: Strengthened SHS in every school.
- Grade 12, pilot school: Strengthened SHS Grade 12 pilot.
- Grade 12, non-pilot school: 2016 K to 12 SHS, with MELC focus.
- SY 2027–2028: both grades follow Strengthened SHS.

## Legacy strands

The seven STRANDPATH strands (STEM, ABM, HUMSS, GAS, ICT, Arts and Design,
Sports) remain as exploration categories. Each record has
`status: 'historical-exploration'`, the legacy track it belonged to, the related
clusters and an explicit relationship sentence. GAS has no equivalent and says
so. No record claims that a strand equals a track or a cluster.

## Update process

1. Read the new issuance and record its title, URL and date in `SOURCES`.
2. Add a new record or mark the old one `superseded` with a `supersededBy`
   field. Never overwrite a historical record in place.
3. Update the agent knowledge documents (`shared/agent/knowledge.js`) through
   the same data.
4. Run `npm run test:agent` and `npm test`.
5. Have a reviewer check the change before it is described as verified.

## Known gaps

- The elective list is transcribed from the order and annexes; the full
  curriculum guides (learning competencies per elective) are not encoded.
- No reviewer has signed off the records yet; `verification` stays `curated`.
- Admin create, edit, archive and approval actions are not implemented. The
  admin page reports status only.
- Private school and higher education admission rules are out of scope.
