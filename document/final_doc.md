# CPE 334 Final Project Delivery

## Macau678 Purchase Approval System

**Complete integrated product release**  
**Course:** CPE 334 - Introduction to Software Engineering in the Age of AI Agents  
**Semester:** 1/2026  
**Theme:** Theme 5 - Workflow and Approval System  
**Submission deadline:** 13 December 2026, 23:59  
**Assessment:** 100 points

> **Evidence status:** This file is the submission document draft. Replace every `[ADD ...]` instruction with the actual evidence or an honest status before exporting the assessed PDF. A confirmed GCP deployment is recorded below; it does not by itself prove the live behavior checks listed in Part D.

## Submission identity

| Item | Value |
|---|---|
| Team | Punnapob Wirojwongchai (SaintCrois), ID `67070503425`; Patcharak Plipat (bravefe), ID `67070503427` |
| Project | Macau678 Purchase Approval System |
| Repository | [bravefe/Software-Engineer-2](https://github.com/bravefe/Software-Engineer-2) |
| Submitted release | `v1.0.1` / `050a8a5483a53a1295f2325ffad862f93b3b3053` — verify this is the immutable release on `main` |
| Deployed application | [Macau678 Purchase Approval System](https://macau678-purchase-approval-1084101367777.asia-southeast1.run.app/) |
| Deployed version/revision | `1.0.1` / `macau678-migrate-9ccn4` (GCP deployment confirmed by team; record live check results in Part D) |
| Sprint 1 accepted baseline | `v0.2.3` / `71080afe5302c4152e4895528f0a43665147ee4e` |
| Sprint 2 accepted baseline | `v0.3.0` / `a9d0a832e6f9a5008b9c76a6c2df28a8ba8d1142` |
| Sprint 3 integrated release | `v1.0.0` / `3ffe0003af91bc816bb6e5b296e99110d6f21ae4`, Cloud Run revision `macau678-migrate-rcqwd` |

> Check both students' official name spellings against the course roster before submission. Earlier drafts used inconsistent spellings.

## Contents and PDF navigation

Fill in final PDF page numbers after assembling the complete PDF. The appendices are part of that same PDF.

| Rubric part | Content | PDF pages |
|---|---|---|
| A | Final working product, completion table, selected demonstrations | `[ADD]` |
| B | Engineering process, team contributions, Issue/PR chains, AI use | `[ADD]` |
| C | Final requirements, contracts, traceability, specification appendices | `[ADD]` |
| D | Final QA, UAT/retests, defects, DoD, deployment and handoff | `[ADD]` |
| E | Demonstration video and timestamp index | `[ADD]` |
| Appendices | SRS, feature inventory, System-Level SDS, contracts/AC/STS, RTM | `[ADD]` |

# Part A - Final Working Product (35 points)

## A1. Product and feature completion

The assessed product is the deployed `v1.0.1` release. The status below summarizes the known implementation and automated coverage. Attach final-version demonstration evidence in A2 and reconcile statuses against the full requirements matrix in Part C.

| Feature / scope | Sprint | Requirement coverage | Delivered behavior | Current status / evidence |
|---|---:|---|---|---|
| Authentication, roles, ownership and reviewer assignment | 1 | FR/BR/AC IDs: `[map in Part C]` | Authenticated Requester and Reviewer workflows; server-side access checks | Implemented; regression references include TEST-E2E-03 and TEST-INT-04/05. Add final deployed checks in A2/D2. |
| Purchase request lifecycle and audit history | 1 | `[map in Part C]` | Create, submit, approve, reject/return, edit/resubmit, persistent history | Implemented; TEST-E2E-01/02. Add final deployed workflow evidence. |
| Multi-criteria filtering | 2 | FR-08, AC-12, NFR-02 | Status, viewer-local dates, title/request-number search, role-scoped results | Implemented; TEST-INT-09 and TEST-E2E-04; 1.0.1 patches same-day boundaries. |
| Status and financial reporting | 2 | FR-08, AC-12 | Status counts and monetary summaries using database aggregation | Implemented; TEST-UNIT-06, TEST-INT-10, TEST-E2E-04. |
| Enhanced input validation | 2 | FR-02, FR-04, NFR-02, NFR-04 | Bounded title/text/amount fields and structured validation feedback | Implemented; TEST-UNIT-05, TEST-COMP-02/03. |
| Performance and security hardening | 3 | NFR-01, NFR-03 | Security headers, cookie policy, rate limits, sanitized errors, indexes, latency target | Implemented and automated checks recorded; TEST-UNIT-07, TEST-INT-11/12. Include actual target/result in Part C/D. |
| End-to-end verification and release packaging | 3 | NFR-04/05, ACs: `[map in Part C]` | Playwright journeys, Docker packaging, migrations, deployment scripts and smoke checks | Implemented; seven E2E tests reported. Deployed version is confirmed; attach post-deployment results in Part D. |
| Approved Lab 7 change: edit/withdraw pending request | Maintenance | FR-05, BR-06, BR-07, AC-13; AD-10 | Owner may edit/withdraw pending request; reviewer sees edits; withdrawn request is terminal | Implemented; TEST-E2E-06. Demonstrate an allowed transition and rejected invalid transition in A2. |

## A2. Selected demonstrations on the final deployed product

Use actual screenshots/screen dumps and backend/API evidence. For each row provide the feature and AC IDs, role, starting conditions, steps, expected and actual result, and tested version. A UI screenshot alone does not prove persistence or backend authorization.

| Demonstration | Required evidence | Status |
|---|---|---|
| Multi-step purchase workflow | Requester creates/submits; assigned Reviewer returns or approves; Requester updates/resubmits; show related history/state | `[ADD screenshots, captions, AC IDs, role, steps, expected/actual, v1.0.1]` |
| Sprint 2 filtering/reporting | Show a date/status/search filter and resulting report with appropriate role | `[ADD screenshots and results; identify AC/FEAT IDs]` |
| Validation or domain rule rejection | Submit invalid amount/text or attempt an invalid/terminal transition; show useful feedback and unchanged protected data | `[ADD screenshot/API response, IDs, expected/actual, version]` |
| Persistence retrieval | Show saved request/history after navigating away and retrieving it again; state how persistence was verified | `[ADD evidence; UI evidence plus retrieval/backend record]` |
| Forbidden access | Show unauthenticated, wrong-role, cross-user, or unassigned-reviewer API operation rejected by backend | `[ADD request/response evidence, role, expected/actual, version]` |

## A3. Approved scope changes

Lab 6 findings were recorded as follows; include the independent tester and affected release details in Part D.

| Finding | Description | Recorded disposition |
|---|---|---|
| F-01 | Draft privacy or reviewer visibility | Resolved and retested — attach UAT/retest record in D1 |
| F-02 | Audit timeline visibility or resubmission note | Resolved and retested — attach UAT/retest record in D1 |
| F-03 | UAT label/specification mismatch | Corrected — attach record in D1 |

Approved Lab 7 changes permit the Requester to edit an owned `PENDING_REVIEW` request without resetting its lifecycle, make those edits visible to the assigned Reviewer, and withdraw an owned pending request. `WITHDRAWN` is terminal. These changes supersede the earlier edit-only-after-return assumption and are recorded as AD-10 with revised FR-05, BR-06, BR-07, and AC-13.

# Part B - Engineering Process and Team Evidence (15 points)

## B1. Release and integration history

| Milestone | Branch/tag and commit | Integration/deployment evidence |
|---|---|---|
| Sprint 1 accepted baseline | `v0.2.3`, `71080afe5302c4152e4895528f0a43665147ee4e` | Cloud Run revision `macau678-migrate-xltvr` |
| Sprint 2 accepted baseline | `v0.3.0`, `a9d0a832e6f9a5008b9c76a6c2df28a8ba8d1142` | Cloud Run revision `macau678-migrate-8l7h8` |
| Sprint 3 integrated release | `v1.0.0`, `3ffe0003af91bc816bb6e5b296e99110d6f21ae4` | Release branch `release/final-e2e-verification`; revision `macau678-migrate-rcqwd`; release record date 9 Dec 2026 |
| Date-filter patch / assessed release | `v1.0.1`, `050a8a5483a53a1295f2325ffad862f93b3b3053` | Revision `macau678-migrate-9ccn4`; focused client/server verification reported as 26 tests |

Confirm the assessed tag and commit are present on `main`, and include the CI run and release PR references for that exact commit: `[ADD links or IDs]`.

## B2. Selected Issue/PR chains

The assessment requires two substantive, reviewed chains from different sprints. Include issue ID, feature/fix branch, author, reviewer, review comments/resolution, tests, staging integration, merge/release PR, and dates.

| Sprint / chain | Issue and branch | Author / reviewer | Review and verification | Integration / release |
|---|---|---|---|---|
| Sprint `[ADD]` | `[ADD issue ID, title, branch]` | `[ADD]` | `[ADD substantive review, tests and TDD red/green refs]` | `[ADD staging/PR/commit/tag/date]` |
| Sprint `[ADD, different sprint]` | `[ADD issue ID, title, branch]` | `[ADD]` | `[ADD substantive review, tests and TDD red/green refs]` | `[ADD staging/PR/commit/tag/date]` |

## B3. Contributions and AI-use declaration

| Student | Requirements/design | Implementation/tests | Review/integration/release |
|---|---|---|---|
| Punnapob Wirojwongchai (ID `67070503425`) | `[ADD contribution and evidence]` | `[ADD contribution and evidence]` | `[ADD contribution and evidence]` |
| Patcharak Plipat (ID `67070503427`) | `[ADD contribution and evidence]` | `[ADD contribution and evidence]` | `[ADD contribution and evidence]` |

**AI-use declaration:** The team used AI assistants, including Claude/Gemini agents recorded in the Lab 7 report and Codex, as development and documentation aids. For implementation work, a team member provided the relevant Issue, requirements, and expected behavior; an AI assistant helped translate that task into code and, where needed, related tests. The team used AI suggestions as drafts, then reviewed and adjusted the changes against the Issue, project requirements, and test results before integrating them. AI assistants also helped draft and organize engineering documents, change-impact and verification material, test/report formatting, and Git history summaries. AI-assisted work was not treated as independent acceptance: automated results are reported separately, and any UAT execution performed by an AI is identified as AI-assisted rather than represented as a student-run test or human sign-off. The team remains responsible for the submitted code, documentation, and release decisions.

# Part C - Final Requirements and Verification Traceability (20 points)

## C1. Baseline and approved changes

The final baseline consists of the original Group Work Specifications, approved changes including AD-10, and the final SRS, feature inventory, System-Level SDS, feature contracts, AC/STS, and RTM. Every baseline requirement and feature must have a status; do not omit failed, skipped, incomplete, or uncovered items.

| Requirement group | Baseline count | Current summary (reconcile against RTM) |
|---|---:|---|
| FR-01 to FR-08 | 8 | Previously reported mapped/passed; provide row-level final results below |
| BR-01 to BR-10 | 10 | Previously reported mapped/passed; provide row-level final results below |
| NFR-01 to NFR-05 | 5 | Previously reported mapped/verified; compare actual results to defined targets |
| AC-01 to AC-13 | 13 | Previously reported mapped/verified; provide row-level final results below |
| Features FEAT-01 onward | `[count from final inventory]` | `[complete row-level status, including incomplete/failed/skipped]` |

## C2. Final requirement-to-verification matrix

Complete one row for every FR, BR, important NFR, AC, and feature. Actual test names/results must refer to the assessed final release; earlier sprint evidence is history and does not replace final verification.

| Stable ID and requirement/feature | Sprint / responsible feature | AC or measurable target | Planned test | Actual test/file or measurement | Result and version |
|---|---|---|---|---|---|
| NFR-01 Security | FEAT-01, FEAT-02, FEAT-13; Sprints 1/3 | `[quote target from SRS]` | TEST-UNIT-01, TEST-UNIT-07, TEST-INT-11, TEST-E2E-03 | `[identify final execution and live access check]` | Prior record: PASS; final version/result: `[ADD]` |
| NFR-02 Usability | FEAT-05, FEAT-06, FEAT-12, FEAT-14; Sprints 2/3 | `[quote target]` | TEST-COMP, TEST-E2E-04/05 | `[identify exact test files and result]` | Prior record: PASS; final version/result: `[ADD]` |
| NFR-03 Performance | FEAT-13; Sprint 3 | `< 3 seconds under stated test load` (confirm exact SRS target) | TEST-INT-12 | `[record measured value, environment, method, run/version]` | Prior record: PASS; final value/result: `[ADD]` |
| NFR-04 Reliability | FEAT-07, FEAT-09, FEAT-13; Sprints 1/3 | `[quote target]` | TEST-INT-06/07/08 and E2E | `[identify final test files/results]` | Prior record: PASS; final version/result: `[ADD]` |
| NFR-05 Maintainability | FEAT-13/14; Sprint 3 | `[quote target]` | Vitest/Playwright, Docker build | `[identify final CI/build output]` | Prior record: PASS; final version/result: `[ADD]` |
| FR/BR/AC/FEAT rows | `[map each ID]` | `[observable outcome]` | `[planned test ID]` | `[actual final test or access check]` | `PASS / FAIL / SKIPPED / INCOMPLETE`, version/commit |

The final detailed RTM in Appendix `[page]` is authoritative. Record any coverage gap and its consequence explicitly. Do not mark a planned check as passed.

## C3. Required specification appendices

Include the complete contents within this PDF and fill in page references. Links alone do not satisfy the requirement.

| Document | Required final content | PDF pages |
|---|---|---|
| SRS (`document/srs.md`) | Complete final requirements and approved changes | `[ADD]` |
| Feature inventory (`document/feature.md`) | Complete feature list and status | `[ADD]` |
| System-Level SDS (`document/sds.md`) | Final architecture, data/access/deployment design | `[ADD]` |
| Feature contracts and acceptance criteria | All final contracts and ACs | `[ADD source document/pages]` |
| STS (`document/sts.md`) | Planned tests and coverage | `[ADD]` |
| RTM (`document/traceability.md`) | Complete final result mapping and gaps | `[ADD]` |
| Other supporting documents | Sprint plan and release records, if included | `[ADD]` |

# Part D - Final QA and Product Definition of Done (20 points)

## D1. Final build, regression and independent acceptance

Recorded automated results (reconcile these with the CI run on the assessed commit and include readable output with pass/fail/skip counts):

| Check | Recorded result | Final commit evidence |
|---|---|---|
| `npm run build` | Passed (reported) | `[ADD CI job/log, commit, counts]` |
| `npm test` (unit/integration/component) | 127 tests passed (reported) | `[ADD exact pass/fail/skip totals and CI link/log]` |
| `npm run test:e2e` | 7 tests passed (reported) | `[ADD exact totals and CI link/log]` |
| Focused 1.0.1 date-boundary tests | 26 passed (reported) | `[ADD executed output and commit]` |
| Docker production build / Compose config | Build succeeded / config valid (reported) | `[ADD final-version output]` |
| Production image local smoke | `/api/health`, `/api/ready`, `/` passed (reported) | `[ADD final-version output]` |
| Final CI result | `[ADD]` | `[ADD run URL, commit, pass/fail/skip counts]` |

Embed two short real test excerpts with setup, key assertions, and execution result: one domain/cross-feature rule and one backend access restriction. Include TDD red/green evidence and associated commits/versions: `[ADD excerpts and references]`.

For each relevant Lab 6 UAT case, record independent tester, date, expected/actual result, defect/fix, and retest release. A developer self-check does not replace independent acceptance.

| UAT case/finding | Independent tester/date | Expected vs actual | Fix and retest version/result |
|---|---|---|---|
| F-01 | `[ADD]` | `[ADD]` | `[ADD]` |
| F-02 | `[ADD]` | `[ADD]` | `[ADD]` |
| F-03 | `[ADD]` | `[ADD]` | `[ADD]` |
| Other relevant case | `[ADD]` | `[ADD]` | `[ADD]` |

## D2. Deployment and durable-data verification

**Deployment:** GCP upload/deployment is confirmed. The recorded final service is [macau678-purchase-approval](https://macau678-purchase-approval-1084101367777.asia-southeast1.run.app/), version `1.0.1`, revision `macau678-migrate-9ccn4`. Attach evidence tying this service revision to the submitted commit.

Record post-deployment checks against the final service. Mark each only from observed results:

| Check | Expected result | Actual result, date, evidence, version |
|---|---|---|
| `/api/health` | Healthy response | `[ADD]` |
| `/api/ready` | Ready response and database reachable | `[ADD]` |
| Authentication | Valid synthetic account can log in | `[ADD; do not put password here]` |
| Durable data | Create then retrieve request/history; verify after expected restart/redeployment operation | `[ADD method/result]` |
| Same-day viewer-local filter | Boundary request is included as specified | `[ADD]` |
| Backend authorization | Unauthenticated/wrong-role/cross-user request is denied | `[ADD request/response]` |

## D3. Defect, limitation and technical-debt register

| Item | Type/severity | Affected behavior and impact | Status / fix and retest version | Next action |
|---|---|---|---|---|
| npm audit findings recorded for 1.0.0: 3 moderate, 7 high | Security/dependency debt; severity per audit | Applicability to shipped dependency tree not established in this draft | `[ADD current lockfile audit and disposition; do not carry 1.0.0 counts forward without rechecking]` | `[ADD owner/action/date or accepted rationale]` |
| React Router future-flag console warnings | Low-priority technical debt | Console warnings; no user impact recorded | Open per prior record | Add flags during router upgrade; assign owner/date `[ADD]` |
| Single-reviewer workflow | Scope limitation | Only one reviewer supported | Accepted current-scope limitation | Revisit only if stakeholder scope changes |
| Other defects/blockers | `[severity/type]` | `[impact]` | `[status/fix/retest]` | `[owner/next action/date]` |

## D4. Product Definition of Done review

| DoD criterion | Evidence reference | Status |
|---|---|---|
| Required behavior and approved changes implemented | Part A and final feature inventory | `[PASS / INCOMPLETE]` |
| Every requirement and feature has a final status | Part C RTM | `[PASS / INCOMPLETE]` |
| Final tests, review and main integration are complete | D1 and B1/B2 | `[PASS / INCOMPLETE]` |
| Independent acceptance and affected re-tests recorded | D1 | `[PASS / INCOMPLETE]` |
| Assessed release deployed and post-deployment checked | D2 | `[PASS / INCOMPLETE]` |
| Documents, configuration and reproducible handoff are complete | C3 and D5 | `[PASS / INCOMPLETE]` |
| Defects, limitations and blockers disclosed | D3 | `[PASS / INCOMPLETE]` |

**Final readiness:** `[READY / NOT READY]` — `[state unresolved blockers plainly and cite evidence]`.

## D5. Reproduction and handoff

Environment variable names: `DATABASE_URL`, `CORS_ORIGIN`, `SEED_USER_PASSWORD`, and `PORT` (provided by Cloud Run). Keep credentials out of this PDF and Git. Provide synthetic test accounts through the private course handoff or local seed procedure.

Example local setup and verification commands (confirm against the current README/scripts before submission):

```powershell
npm install
Copy-Item server\.env.example server\.env
npm run db:up
npm run db:generate
npm run prisma:migrate --workspace server -- --name init
npm run db:seed
npm run dev
npm run build
npm test
npm run test:e2e
npm run test:all
```

Open `http://localhost:5173`. Container/release procedure and exact migration/deployment steps: `[ADD verified commands from current README and pipeline; include Docker build, migration/seed and deployment procedure]`.

# Part E - Demonstration Video (10 points)

**Maximum duration: 4 minutes.** Both students should present together. Show the actual running final product, identify the deployed version, demonstrate major workflows, a business rule, persistence, and a rejected/failure case. Slides may provide context but do not replace the running product.

| Item | Value |
|---|---|
| Video title | Macau678 Purchase Approval System - Final Project Delivery |
| Video link | [YouTube demonstration](https://youtu.be/hLAiDWVVDaE) |
| Assessed release shown | `v1.0.1`, revision `macau678-migrate-9ccn4` — confirm on video |
| Duration / access | `[ADD duration; confirm no more than 4 minutes and link-view permission]` |

| Timestamp | Segment |
|---|---|
| `[ADD]` | Team, theme and final release introduction; both students participate |
| `[ADD]` | Major workflow, persisted result and important rule |
| `[ADD]` | Rejected/failure case and known limitations |

# Submission checklist

- [ ] One self-contained PDF with all required appendices and page-based navigation.
- [ ] Complete product table and final-version demonstrations include persistence, rule rejection, and backend access restrictions.
- [ ] Every requirement and feature has an explicit final status; gaps and skipped/failed work are disclosed.
- [ ] Two reviewed Issue/PR chains from different sprints, contributions by both students, and AI-use declaration are included.
- [ ] Final build/test/CI outputs, selected test excerpts, TDD evidence, independent UAT/retests, and defect/DoD review are included.
- [ ] Submitted immutable tag/commit is on `main`, matches the assessed deployed version, and is reproducible.
- [ ] GCP deployment and post-deployment/durable-data checks identify the final revision.
- [ ] Video is accessible to viewers with the link, at most four minutes, and includes both students and timestamp index.
- [ ] Names and IDs match the official roster; no credentials or production secrets are included.
