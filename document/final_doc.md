# CPE 334 Final Project Delivery

## Macau678 Purchase Approval System

**Complete integrated product release**  
**Course:** CPE 334 - Introduction to Software Engineering in the Age of AI Agents  
**Semester:** 1/2026  
**Theme:** Theme 5 - Workflow and Approval System  
**Submission deadline:** 13 December 2026, 23:59  
**Assessment:** 100 points

> **Evidence status:** This is a source-document draft, not a paginated final PDF. The implementation and earlier test evidence is summarized below. Local build and test results are recorded in D1. Final-release live demonstrations, CI evidence, independent acceptance and PDF page references are not recorded in the project files inspected.

## Submission identity

| Item | Value |
|---|---|
| Team | Punnapob Wirojwongchai (SaintCrois), ID `67070503425`; Patcharak Plipat (bravefe), ID `67070503427` |
| Project | Macau678 Purchase Approval System |
| Repository | [bravefe/Software-Engineer-2](https://github.com/bravefe/Software-Engineer-2) |
| Submitted release | `v1.0.1` / `050a8a5483a53a1295f2325ffad862f93b3b3053` â€” verify this is the immutable release on `main` |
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
| A | Final working product, completion table, selected demonstrations | Source sections A1â€“A3; final PDF page numbers pending assembly |
| B | Engineering process, team contributions, Issue/PR chains, AI use | Source sections B1â€“B3; final PDF page numbers pending assembly |
| C | Final requirements, contracts, traceability, specification appendices | Source sections C1â€“C3; final PDF page numbers pending assembly |
| D | Final QA, UAT/retests, defects, DoD, deployment and handoff | Source sections D1â€“D5; final PDF page numbers pending assembly |
| E | Demonstration video and timestamp index | Source section E; timestamp index not verified |
| Appendices | SRS, feature inventory, System-Level SDS, contracts/AC/STS, RTM | Appendix contents and final PDF page numbers pending assembly |

# Part A - Final Working Product (35 points)

## A1. Product and feature completion

The assessed product is the deployed `v1.0.1` release. The status below summarizes the known implementation and automated coverage. Attach final-version demonstration evidence in A2 and reconcile statuses against the full requirements matrix in Part C.

| Feature / scope | Sprint | Requirement coverage | Delivered behavior | Current status / evidence |
|---|---:|---|---|---|
| Authentication, roles, ownership and reviewer assignment | 1 | FR-01, FR-03, FR-07; BR-01, BR-02, BR-04, BR-09, BR-10; AC-01, AC-03, AC-04, AC-09, AC-10 | Authenticated Requester and Reviewer workflows; server-side access checks | PASS: mapped TEST-INT-01–05 and TEST-E2E-03 passed in the current full local runs. |
| Purchase request lifecycle and audit history | 1 | FR-02–FR-06; BR-03, BR-05–BR-08; AC-02, AC-05–AC-08, AC-11 | Create, submit, approve, reject/return, edit/resubmit, persistent history | PASS: TEST-INT-03, TEST-INT-06–08, TEST-E2E-01/02 passed in the current full local runs. |
| Multi-criteria filtering | 2 | FR-08, AC-12, NFR-02 | Status, viewer-local dates, title/request-number search, role-scoped results | Implemented; TEST-INT-09 and TEST-E2E-04; 1.0.1 patches same-day boundaries. |
| Status and financial reporting | 2 | FR-08, AC-12 | Status counts and monetary summaries using database aggregation | Implemented; TEST-UNIT-06, TEST-INT-10, TEST-E2E-04. |
| Enhanced input validation | 2 | FR-02, FR-04, NFR-02, NFR-04 | Bounded title/text/amount fields and structured validation feedback | Implemented; TEST-UNIT-05, TEST-COMP-02/03. |
| Performance and security hardening | 3 | NFR-01, NFR-03 | Security headers, cookie policy, rate limits, sanitized errors, indexes, latency target | PASS: TEST-UNIT-07 and TEST-INT-11/12 passed in the current suite. |
| End-to-end verification and release packaging | 3 | NFR-01–NFR-05; AC-01–AC-12 | Playwright journeys, Docker packaging, migrations, deployment scripts and smoke checks | PASS: production build, 130 Vitest tests, 7 Playwright tests, Compose validation, and Docker image build. Container runtime smoke was not run. |
| Approved Lab 7 change: edit/withdraw pending request | Maintenance | FR-05, BR-06, BR-07, AC-13; AD-10 | Owner may edit/withdraw pending request; reviewer sees edits; withdrawn request is terminal | PASS: TEST-INT-07 and TEST-E2E-06 passed, including withdrawal terminal protection. |

## A2. Selected demonstrations on the final deployed product

Use actual screenshots/screen dumps and backend/API evidence. For each row provide the feature and AC IDs, role, starting conditions, steps, expected and actual result, and tested version. A UI screenshot alone does not prove persistence or backend authorization.

| Demonstration | Required evidence | Status |
|---|---|---|
| Multi-step purchase workflow | Requester creates/submits; assigned Reviewer returns or approves; Requester updates/resubmits; show related history/state | PASS locally: TEST-E2E-01/02; video artifacts are under `test-results/` and the Playwright report is under `playwright-report/`. |
| Sprint 2 filtering/reporting | Show a date/status/search filter and resulting report with appropriate role | PASS locally: TEST-E2E-04; video artifact is under `test-results/`. |
| Validation or domain rule rejection | Submit invalid amount/text or attempt an invalid/terminal transition; show useful feedback and unchanged protected data | PASS locally: TEST-UNIT-03/04/05, TEST-INT-06 and TEST-E2E-02/03/06. |
| Persistence retrieval | Show saved request/history after navigating away and retrieving it again; state how persistence was verified | PASS locally: database-backed TEST-INT-08 and TEST-E2E-01 verify saved/retrieved request and history state. |
| Forbidden access | Show unauthenticated, wrong-role, cross-user, or unassigned-reviewer API operation rejected by backend | PASS locally: TEST-INT-02/04/05 and TEST-E2E-03; unassigned reviewer API action returns 403 `ACCESS_DENIED`. |

## A3. Approved scope changes

Lab 6 findings were recorded as follows; include the independent tester and affected release details in Part D.

| Finding | Description | Recorded disposition |
|---|---|---|
| F-01 | Draft privacy or reviewer visibility | Resolved and retested â€” attach UAT/retest record in D1 |
| F-02 | Audit timeline visibility or resubmission note | Resolved and retested â€” attach UAT/retest record in D1 |
| F-03 | UAT label/specification mismatch | Corrected â€” attach record in D1 |

Approved Lab 7 changes permit the Requester to edit an owned `PENDING_REVIEW` request without resetting its lifecycle, make those edits visible to the assigned Reviewer, and withdraw an owned pending request. `WITHDRAWN` is terminal. These changes supersede the earlier edit-only-after-return assumption and are recorded as AD-10 with revised FR-05, BR-06, BR-07, and AC-13.

# Part B - Engineering Process and Team Evidence (15 points)

## B1. Release and integration history

| Milestone | Branch/tag and commit | Integration/deployment evidence |
|---|---|---|
| Sprint 1 accepted baseline | `v0.2.3`, `71080afe5302c4152e4895528f0a43665147ee4e` | Cloud Run revision `macau678-migrate-xltvr` |
| Sprint 2 accepted baseline | `v0.3.0`, `a9d0a832e6f9a5008b9c76a6c2df28a8ba8d1142` | Cloud Run revision `macau678-migrate-8l7h8` |
| Sprint 3 integrated release | `v1.0.0`, `3ffe0003af91bc816bb6e5b296e99110d6f21ae4` | Release branch `release/final-e2e-verification`; revision `macau678-migrate-rcqwd`; release record date 9 Dec 2026 |
| Date-filter patch / assessed release | `v1.0.1`, `050a8a5483a53a1295f2325ffad862f93b3b3053` | Revision `macau678-migrate-9ccn4`; focused client/server verification reported as 26 tests |

The local Git history shows tag `v1.0.1` at `050a8a5` on `origin/main` (PR #80). A CI run URL/log and final CI pass/fail/skip totals for that exact commit are not included in the project files.

## B2. Selected Issue/PR chains

The assessment requires two substantive, reviewed chains from different sprints. The available records identify candidate chains, but do not include all reviewer comments, TDD evidence, dates or CI outputs requested by the rubric; see the explicit gaps in the rows below.

| Sprint / chain | Issue and branch | Author / reviewer | Review and verification | Integration / release |
|---|---|---|---|---|
| Sprint 1 â€” Authentication/RBAC | Issue #4; `feature/authentication` | Author: bravefe; reviewer not identified in available record | PR #16 / commit `767bdcb` recorded; substantive review comments, test output and TDD red/green evidence not included here | PR #16; release commit/tag and date not linked in the issue metric record |
| Sprint 3 â€” date-filter release fix | PR #80; `fix/date-filter-fix` | Implementation commits by bravefe; merge commit by SaintCrois; named reviewer not recorded | Release note reports 26 focused client/server tests; review comments and TDD red/green evidence not included | Merged to `main` as `v1.0.1`, commit `050a8a5483a53a1295f2325ffad862f93b3b3053`; PR #80 |

## B3. Contributions and AI-use declaration

| Student | Requirements/design | Implementation/tests | Review/integration/release |
|---|---|---|---|
| Punnapob Wirojwongchai (ID `67070503425`; handle `SaintCrois`) | Lab 7.1 contract review (`a881038`) and change-impact/release-readiness work are attributed to SaintCrois in `document/lab-7/final-report.md`; full-project design contribution not itemized | Lab 7.3 verification/regression tests are attributed to SaintCrois; exact files/commits not mapped per student in this final document | Reviewed/merged PR #70 (`7ddc741`); v1.0.1 merge commit authored by SaintCrois (PR #80) |
| Patcharak Plipat (ID `67070503427`; handle `bravefe`) | Lab 7.1 change request #65 / PR #69 and metrics collection attributed to bravefe; full-project design contribution not itemized | Pending edit/withdraw implementation #68 / PR #70 and fixture fix #71 attributed to bravefe | PR #70 implementation integrated; v1.0.1 fix commits attributed to bravefe |

Roster warning: `document/lab-7/final-report.md` lists different names and student IDs for `bravefe` and `SaintCrois` than this submission identity table. Confirm the official roster and correct the identity/contribution mapping before submission.

**AI-use declaration:** The team used AI assistants, including Claude/Gemini agents recorded in the Lab 7 report and Codex, as development and documentation aids. For implementation work, a team member provided the relevant Issue, requirements, and expected behavior; an AI assistant helped translate that task into code and, where needed, related tests. The team used AI suggestions as drafts, then reviewed and adjusted the changes against the Issue, project requirements, and test results before integrating them. AI assistants also helped draft and organize engineering documents, change-impact and verification material, test/report formatting, and Git history summaries. AI-assisted work was not treated as independent acceptance: automated results are reported separately, and any UAT execution performed by an AI is identified as AI-assisted rather than represented as a student-run test or human sign-off. The team remains responsible for the submitted code, documentation, and release decisions.

# Part C - Final Requirements and Verification Traceability (20 points)

## C1. Baseline and approved changes

The final baseline consists of the original Group Work Specifications, approved changes including AD-10, and the final SRS, feature inventory, System-Level SDS, feature contracts, AC/STS, and RTM. Every baseline requirement and feature must have a status; do not omit failed, skipped, not verified, or uncovered items.

| Requirement group | Baseline count | Current summary (reconcile against RTM) |
|---|---:|---|
| FR-01 to FR-08 | 8 | PASS — mapped in the RTM and covered by the 130-test full Vitest and 7-test Playwright runs |
| BR-01 to BR-10 | 10 | PASS — mapped in the RTM and exercised by the 130-test full Vitest and 7-test Playwright runs |
| NFR-01 to NFR-05 | 5 | PASS — mapped automated checks passed, including the NFR-03 database index and latency test |
| AC-01 to AC-13 | 13 | PASS — mapped in the RTM; AC-13 is covered by TEST-E2E-06 |
| Features FEAT-01 to FEAT-14 | 14 | `PASS: FEAT-01–FEAT-13 per mapped passing tests; FEAT-14 verified by production build, 130/130 Vitest, and 7/7 Playwright. Docker image smoke was not run because the Docker engine was unavailable.` |

## C2. Final requirement-to-verification matrix

Complete one row for every FR, BR, important NFR, AC, and feature. Actual test names/results must refer to the assessed final release; earlier sprint evidence is history and does not replace final verification.

| Stable ID and requirement/feature | Sprint / responsible feature | AC or measurable target | Planned test | Actual test/file or measurement | Result and version |
|---|---|---|---|---|---|
| NFR-01 Security | FEAT-01, FEAT-02, FEAT-13; Sprints 1/3 | Authentication on protected features; server-side RBAC; prevent unauthorized request access | TEST-UNIT-01, TEST-UNIT-07, TEST-INT-11, TEST-E2E-03 | Unit, integration and E2E files listed in `document/sts.md`; all passed | PASS, current v1.0.1 source |
| NFR-02 Usability | FEAT-05, FEAT-06, FEAT-12, FEAT-14; Sprints 2/3 | Clear interface, statuses and understandable errors | TEST-COMP-01/02/05, TEST-E2E-04/05 | `tests/client/components.test.tsx` and E2E filtering/desktop/tablet checks passed | PASS, current v1.0.1 source |
| NFR-03 Performance | FEAT-13; Sprint 3 | Normal operations respond within 3 seconds under expected usage | TEST-INT-12 | `tests/server/integration.test.ts`; index-plan and representative API benchmark assertions passed | PASS, current v1.0.1 source |
| NFR-04 Reliability | FEAT-07, FEAT-09, FEAT-13; Sprints 1/3 | Preserve requests/history in database; prevent invalid status changes | TEST-INT-01/06/07/08, TEST-E2E-01 | Database integration and persisted workflow E2E cases passed | PASS, current v1.0.1 source |
| NFR-05 Maintainability | FEAT-13/14; Sprint 3 | Modular architecture; allow future features without major restructuring | Vitest/Playwright, production build, Docker image and Compose config | Production build, 130 Vitest tests, 7 Playwright tests, Compose validation, and Docker image build all passed | PASS, current v1.0.1 source; image `purchase-approval:local` (`sha256:bfb8fa7964fd3957612bdd09478ff1d0ae4abfd21c46daa6b79b42cec1a5886b`) |
| FR/BR/AC/FEAT rows | See row-level IDs in `document/traceability.md` | See SRS and feature inventory | See `document/sts.md` | Current local run: 130/130 Vitest and 7/7 Playwright passed; production build passed | PASS for automated checks against v1.0.1 source |

The detailed RTM in `document/traceability.md` is the mapping source. All automated requirement checks passed in the current local run. PDF page references await PDF assembly; Docker image packaging is not tested in this session.

## C3. Required specification appendices

Include the complete contents within this PDF and fill in page references. Links alone do not satisfy the requirement.

| Document | Required final content | PDF pages |
|---|---|---|
| SRS (`document/srs.md`) | Complete final requirements and approved changes | Page numbers pending PDF assembly |
| Feature inventory (`document/feature.md`) | Complete feature list and status | Page numbers pending PDF assembly |
| System-Level SDS (`document/sds.md`) | Final architecture, data/access/deployment design | Page numbers pending PDF assembly |
| Feature contracts and acceptance criteria | All final contracts and ACs | Source: SRS, feature inventory, STS and RTM; page numbers pending PDF assembly |
| STS (`document/sts.md`) | Planned tests and coverage | Page numbers pending PDF assembly |
| RTM (`document/traceability.md`) | Complete final result mapping and gaps | Page numbers pending PDF assembly |
| Other supporting documents | Sprint plan and release records, if included | Inclusion and page numbers pending PDF assembly |

# Part D - Final QA and Product Definition of Done (20 points)

## D1. Final build, regression and independent acceptance

Recorded automated results (reconcile these with the CI run on the assessed commit and include readable output with pass/fail/skip counts):

| Check | Recorded result | Final commit evidence |
|---|---|---|
| `npm run db:deploy` | PASS | Applied migration `20261209000000_add_request_composite_indexes` to the local PostgreSQL database before the passing test run. |
| `npm run build` | PASS in this local run | Server Prisma Client generation and TypeScript build passed; client TypeScript and Vite production build passed (v1.0.1 source). |
| `npm test` (unit/integration/component) | PASS: 130/130 | All 8 test files passed: 130 passed, 0 failed, 0 skipped. Includes server unit/integration, health, and client component suites. |
| `npm run test:e2e` | PASS: 7/7 | Seven Playwright tests passed in 31.6 s, including workflow/history, rejection, authorization, filtering/reporting, desktop/tablet layouts, and pending edit/withdraw. Videos are under `test-results/`; report under `playwright-report/`. |
| Focused 1.0.1 date-boundary tests | 26 passed (reported in release record) | `document/release-1.0.1.md`; full current local suite also passes; release tag points to `050a8a5483a53a1295f2325ffad862f93b3b3053`. |
| Docker production build / Compose config | PASS | `docker compose -f docker-compose.yml config --quiet` passed; `docker build -t purchase-approval:local .` completed; image digest `sha256:bfb8fa7964fd3957612bdd09478ff1d0ae4abfd21c46daa6b79b42cec1a5886b`. |
| Production image local smoke | Not run | The image was built successfully; this packaging check did not start the container. Earlier project record reports `/api/health`, `/api/ready`, `/` smoke success. |
| Final CI result | Not recorded in project files | No run URL or pass/fail/skip counts attached for assessed commit |

Test excerpts and their results: (1) `TEST-INT-02`, `tests/server/integration.test.ts` rejects unauthenticated requests to protected endpoints and asserts HTTP 401; (2) `TEST-E2E-03`, `tests/e2e/purchase-approval.spec.ts` submits an approval as an unassigned reviewer and asserts HTTP 403 with `ACCESS_DENIED`, then confirms self-approval is refused and status remains pending. Both passed in the current full runs. Earlier TDD red/green evidence is recorded in `document/lab-7/final-report.md` (TEST-RED-01 at `cb84325`; TEST-GRN-01 at `7ddc741`, PR #70).

For each relevant Lab 6 UAT case, record independent tester, date, expected/actual result, defect/fix, and retest release. A developer self-check does not replace independent acceptance.

| UAT case/finding | Independent tester/date | Expected vs actual | Fix and retest version/result |
|---|---|---|---|
| F-01 | AI-assisted browser retest record; 24 Nov 2026 (not independent human acceptance) | v0.2.2 observations: assigned/unassigned Reviewers could not access draft; owner retained access | Reported PASS on revision `macau678-migrate-bqw67`; no v1.0.1 retest recorded |
| F-02 | AI-assisted browser retest record; 24 Nov 2026 (not independent human acceptance) | v0.2.2 observations: requester history complete; reviewer history filtered; resubmission notes combined | Reported PASS on revision `macau678-migrate-bqw67`; no v1.0.1 retest recorded |
| F-03 | AI-assisted record; 24 Nov 2026; human acceptance not evidenced | The current canonical `document/lab-6/UAT_TEST_CASES.md` uses the live labels (Request Title, Estimated Amount ($), Assign Reviewer), correct SRS mappings and displayed Pending Review state | PASS — corrected guide is present in this repository; this documentation defect requires no product retest. Historical report notes the prior published handoff discrepancy. |
| Other relevant case | No final independent UAT case/date/tester recorded | Not recorded | NOT VERIFIED â€” final-release acceptance/retest evidence absent |

## D2. Deployment and durable-data verification

**Deployment:** GCP upload/deployment is confirmed. The recorded final service is [macau678-purchase-approval](https://macau678-purchase-approval-1084101367777.asia-southeast1.run.app/), version `1.0.1`, revision `macau678-migrate-9ccn4`. Attach evidence tying this service revision to the submitted commit.

The user reports that all checks below passed against the deployed service on 11 December 2026. The test revision and evidence file paths were not supplied; the release record lists revision `macau678-migrate-9ccn4`. Attach redacted screenshots or response logs and confirm the revision before final PDF export.

| Check | Expected result | Actual result, date, evidence, version |
|---|---|---|
| `/api/health` | Healthy response | PASS — user-reported, 11 Dec 2026; response artifact not attached |
| `/api/ready` | Ready response and database reachable | PASS — user-reported, 11 Dec 2026; response artifact not attached |
| Authentication | Valid synthetic account can log in | PASS — user-reported, 11 Dec 2026; account is synthetic and password omitted |
| Durable data | Create request, navigate away/sign out, retrieve request/history again | PASS — user-reported, 11 Dec 2026; restart/redeployment persistence was not part of the reported procedure |
| Same-day viewer-local filter | Boundary request is included as specified | PASS — user-reported, 11 Dec 2026; deployed boundary-case artifact not attached |
| Backend authorization | Unauthenticated/wrong-role/cross-user request is denied | PASS — user-reported, 11 Dec 2026; redacted status/response artifact not attached |

## D3. Defect, limitation and technical-debt register

| Item | Type/severity | Affected behavior and impact | Status / fix and retest version | Next action |
|---|---|---|---|---|
| npm audit findings recorded for 1.0.0: 3 moderate, 7 high | Security/dependency debt; severity per audit | Applicability to shipped dependency tree not established in this draft | Current lockfile audit and disposition not recorded; 1.0.0 counts are not confirmed for 1.0.1 | Owner/action/date not recorded; run current audit and document disposition |
| React Router future-flag console warnings | Low-priority technical debt | Console warnings; no user impact recorded | Open per prior record | Add flags during router upgrade; owner/date not recorded |
| Single-reviewer workflow | Scope limitation | Only one reviewer supported | Accepted current-scope limitation | Revisit only if stakeholder scope changes |
| Other defects/blockers | None additionally evidenced in inspected project records | No additional impact recorded | No additional item recorded; this is not a claim of zero undiscovered defects | Not applicable based on available records |

## D4. Product Definition of Done review

| DoD criterion | Evidence reference | Status |
|---|---|---|
| Required behavior and approved changes implemented | Part A and final feature inventory | PASS — all mapped implementation and acceptance tests pass locally |
| Every requirement and feature has a final status | Part C RTM | PASS — all mapped automated checks passed: 130 Vitest and 7 Playwright |
| Final tests, review and main integration are complete | D1 and B1/B2 | Automated tests PASS; final CI link and complete second reviewed-chain evidence are not recorded |
| Independent acceptance and affected re-tests recorded | D1 | Prior UAT findings are resolved in project records; final v1.0.1 human acceptance is not recorded |
| Assessed release deployed and post-deployment checked | D2 | PASS — user reports deployed checks passed; attach result artifacts and confirm tested revision |
| Documents, configuration and reproducible handoff are complete | C3 and D5 | Source docs and README are present; PDF pagination and final video index remain to be assembled |
| Defects, limitations and blockers disclosed | D3 | PASS for known limitations; current dependency audit and F-03 evidence conflict unresolved |

**Final readiness: NOT READY for submission** — local build, automated tests and user-reported deployed checks pass. Attach the deployed-check artifacts and confirm the tested revision; CI run evidence, independent acceptance details, video duration/access confirmation and assembled PDF pagination remain to be recorded (D1–D4, C2–C3).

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

Open `http://localhost:5173`. The README documents container build as `docker build -t purchase-approval .`, schema deployment as `npm run db:deploy`, optional demo seeding as `npm run db:seed` with `SEED_USER_PASSWORD`, and local startup via `npm run dev`. The exact production deployment trigger and final pipeline commands are not documented in the README excerpt; verify against the workflow before handoff.

# Part E - Demonstration Video (10 points)

**Maximum duration: 4 minutes.** Both students should present together. Show the actual running final product, identify the deployed version, demonstrate major workflows, a business rule, persistence, and a rejected/failure case. Slides may provide context but do not replace the running product.

| Item | Value |
|---|---|
| Video title | Macau678 Purchase Approval System - Final Project Delivery |
| Video link | [YouTube demonstration](https://youtu.be/hLAiDWVVDaE) |
| Assessed release shown | `v1.0.1`, revision `macau678-migrate-9ccn4` â€” confirm on video |
| Duration / access | Duration and link-view permission are not recorded; four-minute limit/accessibility remain unverified |

| Timestamp | Segment |
|---|---|
| Not recorded | Team, theme and final release introduction; both students participate â€” timestamp not supplied |
| Not recorded | Major workflow, persisted result and important rule â€” timestamp not supplied |
| Not recorded | Rejected/failure case and known limitations â€” timestamp not supplied |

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
