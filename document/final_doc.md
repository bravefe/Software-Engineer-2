# Macau678 Purchase Approval System

## Final Sprint 3 Submission Document

**Course:** CPE 334 - Introduction to Software Engineering in the Age of AI Agents  
**Semester:** 1/2026  
**Theme:** Theme 5 - Workflow and Approval System  
**Submission type:** Final project delivery  
**Submission deadline:** 13 December 2026  
**Deliverable checkpoint PDF deadline:** 29 November 2026

---

## 1. Submission Identity

| Item                                | Value                                                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Team members                        | Patcharak Paipatcharakun (ID `67070503427`) and Punnawich S. (ID `67070503425`)                         |
| Project                             | Macau678 Purchase Approval System                                                                       |
| Repository                          | [https://github.com/bravefe/Software-Engineer-2](https://github.com/bravefe/Software-Engineer-2)        |
| Current assessed release tag         | `v1.0.1`                                                                                                 |
| Sprint 3 integrated release         | `1.0.0` — tag `v1.0.0`, commit `3ffe0003af91bc816bb6e5b296e99110d6f21ae4`                         |
| Sprint 3 bug-fix patch              | `1.0.1` — tag `v1.0.1`, commit `050a8a5483a53a1295f2325ffad862f93b3b3053`                         |
| Assessed immutable tag/commit       | `v1.0.1` / `050a8a5483a53a1295f2325ffad862f93b3b3053` (confirm this is the submitted main commit) |
| Accepted Sprint 1 baseline          | Tag `v0.2.3`, commit `71080afe5302c4152e4895528f0a43665147ee4e`                                         |
| Accepted Sprint 2 baseline          | Tag `v0.3.0`, commit `a9d0a832e6f9a5008b9c76a6c2df28a8ba8d1142`                                         |
| Production service                  | [macau678-purchase-approval](https://macau678-purchase-approval-1084101367777.asia-southeast1.run.app/) |
| Sprint 3 release Cloud Run revision | `macau678-migrate-rcqwd`                                                                                |
| Sprint 3 release identity           | Version `1.0.0`, integrated Sprint 3 release                                                            |
| Sprint 3 bug-fix Cloud Run revision | `macau678-migrate-9ccn4`                                                                                |
| Sprint 3 bug-fix release identity   | Version `1.0.1`, date-filter boundary patch                                                             |

---

## 2. Final Video Demonstration

**YouTube demonstration link:** [PASTE YOUR YOUTUBE LINK HERE]

---

## 3. Document Navigation

| Submission part | Section                                  | Evidence / final PDF pages                                                               |
| --------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------- |
| A               | Sprint 1 continuity and change status    | Sprint 1 baseline tag/commit, UAT defects, Lab 7 maintenance; add final PDF page numbers |
| B               | Sprint 2 contracts and working increment | FEAT-10, FEAT-11, FEAT-12; filtering, reports, validation                                |
| C               | Sprint 3 contracts and working progress  | FEAT-13, FEAT-14; hardening, E2E, Docker, GCP release                                    |
| D               | Updated requirements and traceability    | SRS, feature inventory, SDS, STS, RTM                                                    |
| E               | Integrated release candidate             | Test/build/release/deployment evidence and completion plan                               |

---

# Part A - Sprint 1 Continuity and Change Status

## A1. Sprint 1 release baseline

The original critical slice is based on the accepted Sprint 1 release:

- Tag: `v0.2.3`
- Commit: `71080afe5302c4152e4895528f0a43665147ee4e`
- Original feature coverage: authentication, role-based access, request creation, reviewer assignment, approval/rejection/return, history, persistence, and record ownership

The original Sprint 1 journey remains part of the final regression:

1. Requester logs in.
2. Requester creates and submits a purchase request.
3. Requester assigns an authorized Reviewer.
4. Assigned Reviewer approves or rejects/returns the request.
5. Requester edits and resubmits a returned request.
6. Request and history data remain stored in PostgreSQL.

## A2. Lab 6 and Lab 7 findings

The team closed the three known Lab 6 UAT defects:

| ID   | Finding                                               | Disposition           |
| ---- | ----------------------------------------------------- | --------------------- |
| F-01 | Draft privacy breach or incorrect reviewer visibility | Resolved and retested |
| F-02 | Audit timeline visibility or resubmission note issue  | Resolved and retested |
| F-03 | UAT label/specification mismatch                      | Corrected             |

The controlled Lab 7 maintenance change added these approved revisions:

- A Requester may edit an owned `PENDING_REVIEW` request without resetting the review lifecycle.
- Pending edits are visible to the Requester and assigned Reviewer.
- A Requester may withdraw an owned `PENDING_REVIEW` request.
- `WITHDRAWN` is terminal and cannot be edited, reviewed, or withdrawn again.
- These changes supersede the original edit-only-after-return assumption.

## A3. Approved baseline revisions

The current SRS records AD-10 and revised FR-05, BR-06, BR-07, and AC-13. The revision is traceable through the SRS, SDS, feature inventory, STS, and RTM.

---

# Part B - Sprint 2 Contracts and Working Increment

## B1. Sprint 2 feature completion

| Feature                                  | Requirement coverage         | Implemented capability                                                                | Verification                             |
| ---------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------- |
| FEAT-10 - Multi-Criteria Filtering       | FR-08, AC-12, NFR-02         | Status, viewer-local date range, and keyword filtering                                | TEST-INT-09 and TEST-E2E-04              |
| FEAT-11 - Status and Financial Reporting | FR-08, AC-12                 | Status counts, breakdown, financial totals, and summaries                             | TEST-UNIT-06, TEST-INT-10, TEST-E2E-04   |
| FEAT-12 - Enhanced Validation            | FR-02, FR-04, NFR-02, NFR-04 | Title/description/justification limits, positive currency amounts, field-level errors | TEST-UNIT-05, TEST-COMP-02, TEST-COMP-03 |

The Sprint 2 release baseline is tag `v0.3.0`, commit `a9d0a832e6f9a5008b9c76a6c2df28a8ba8d1142`, merged 29 November 2026.

## B2. Sprint 2 contracts

### FEAT-10 - Filtering

- Applies status and viewer-local date boundaries.
- Date-only filters remain supported.
- ISO timestamps are used for exact filtering boundaries.
- Search operates on request title and request number.
- Results are scoped to the current Requester or assigned Reviewer.
- Unauthorized access remains blocked at the API layer.

### FEAT-11 - Reporting

- Produces status breakdown and monetary totals.
- Uses database aggregation rather than client-only presentation.
- Decimal values are handled without floating-point reporting errors.
- Reporting views are restricted to authorized roles.

### FEAT-12 - Validation

- Title length: 3 to 150 characters.
- Description and justification: 0 to 2000 characters, according to the form contract.
- Amount: positive and bounded to the configured decimal scale.
- Rejection and return reasons are required and cannot contain only whitespace.
- Invalid input receives structured field-level or domain error codes.

## B3. Sprint 2 verification

Sprint 2 is included in the final 127-test Vitest regression and the 7-test Playwright suite. Sprint 2 behavior includes:

- Multi-role filtering and search.
- Local-calendar date boundaries.
- Status and financial reporting.
- Input boundary validation.
- Database persistence and role-scoped retrieval.

---

# Part C - Sprint 3 Contracts and Working Progress

## C1. Sprint 3 feature contracts

| Feature                                      | Contract summary                                                                                               | Status                   |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------ |
| FEAT-13 - Performance and Security Hardening | Security headers, cookie policy, rate limiting, safe errors, database indexes, and sub-3-second API operations | Implemented and tested   |
| FEAT-14 - E2E and Release Packaging          | Desktop/tablet Playwright journeys, Docker packaging, migration/deploy process, release candidate              | Implemented and verified |

## C2. FEAT-13 security and performance

The implementation includes:

- HTTP-only session cookies.
- `SameSite=Lax` cookie policy and secure cookie behavior in production.
- Server-side role guards and ownership/assignment checks.
- Security headers: CSP, HSTS in production, anti-framing, content sniffing protection, referrer policy, permissions policy, and cross-origin policies.
- Request-size limits and rate limits with `429 Too Many Requests` responses.
- Sanitized global errors that do not expose stack traces or database details.
- Composite database indexes on requester, reviewer, status, and created-date query paths.
- Automated API latency verification below the 3-second target under normal test load.

Relevant tests:

- TEST-UNIT-07 - cookie security, error sanitization, and report math.
- TEST-INT-11 - security headers, cookies, rate limiting, error disclosure, and boundaries.
- TEST-INT-12 - database query plans and sub-3-second API benchmark.

## C3. FEAT-14 end-to-end and packaging

The Playwright suite covers:

- TEST-E2E-01 - draft to submit, return, edit, resubmit, and approve.
- TEST-E2E-02 - rejection reason and terminal rejection.
- TEST-E2E-03 - direct routes, ownership, assignment, and self-review restrictions.
- TEST-E2E-04 - filtering and reporting across Requester and Reviewer roles.
- TEST-E2E-05 - desktop and tablet responsive behavior.
- TEST-E2E-06 - pending edit, reviewer visibility, withdrawal, and terminal protection.

The packaging implementation includes:

- Multi-stage Docker production build.
- Docker Compose for local PostgreSQL.
- Prisma migration and seed procedures.
- GCP Cloud Run and CI/CD deployment scripts.
- Production health and readiness smoke checks.

## C4. Remaining work

| Item                                                                      | Remaining action                                                                                                                                                           | Owner                    | Dependency                                          | Target      |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | --------------------------------------------------- | ----------- |
| Final demonstration and program screenshots (AC-12, AC-13; FEAT-10/11/13) | Capture two Sprint 2 workflows, one Sprint 3 rule, persistence retrieval, and forbidden API action; add captions, roles, steps, expected/actual result, and tested version | Patcharak Paipatcharakun | Deployed 1.0.1 available; synthetic accounts seeded | 13 Dec 2026 |
| Live patch verification (FEAT-13/14)                                      | Record health/readiness, login, persisted request, same-day date-filter, and denied-access results on revision `macau678-migrate-9ccn4`                                    | Punnawich S.             | Cloud Run access and safe test account              | 13 Dec 2026 |
| Immutable release identity and deployment reconciliation (FEAT-14)        | Record full commit SHA, immutable tag, main branch, CI result, and matching deployed revision                                                                              | Punnawich S.             | Final 1.0.1 verification complete                   | 13 Dec 2026 |
| Self-contained PDF evidence package                                       | Embed full SRS, feature inventory, system-level SDS, STS, RTM, two test excerpts, TDD red/green, two Issue/PR chains, CI/build output, and page references                 | Patcharak Paipatcharakun | Evidence above and source docs frozen               | 13 Dec 2026 |
| npm audit findings (3 moderate, 7 high per 1.0.0 record)                  | Review applicability and document remediation or accepted disposition before public release                                                                                | Punnawich S.             | Dependency audit and current lockfile               | 13 Dec 2026 |

---

# Part D - Updated Requirements and Test Traceability

## D1. Complete requirement status

| Requirement group                            | Count | Status              |
| -------------------------------------------- | ----: | ------------------- |
| Functional requirements FR-01 to FR-08       |     8 | Mapped and passed   |
| Business rules BR-01 to BR-10                |    10 | Mapped and passed   |
| Non-functional requirements NFR-01 to NFR-05 |     5 | Mapped and verified |
| Acceptance criteria AC-01 to AC-13           |    13 | Mapped and verified |

## D2. Sprint 3 requirement mapping

| Requirement            | Feature                            | Sprint  | Test/evidence                                        | Result |
| ---------------------- | ---------------------------------- | ------- | ---------------------------------------------------- | ------ |
| NFR-01 Security        | FEAT-01, FEAT-02, FEAT-13          | 1 and 3 | TEST-UNIT-01, TEST-UNIT-07, TEST-INT-11, TEST-E2E-03 | PASSED |
| NFR-02 Usability       | FEAT-05, FEAT-06, FEAT-12, FEAT-14 | 2 and 3 | TEST-COMP, TEST-E2E-04, TEST-E2E-05                  | PASSED |
| NFR-03 Performance     | FEAT-13                            | 3       | TEST-INT-12                                          | PASSED |
| NFR-04 Reliability     | FEAT-07, FEAT-09, FEAT-13          | 1 and 3 | TEST-INT-06, TEST-INT-07, TEST-INT-08, TEST-E2E      | PASSED |
| NFR-05 Maintainability | FEAT-13, FEAT-14                   | 3       | Vitest and Playwright full suites; Docker build      | PASSED |

## D3. Source documents

The final baseline is maintained across the source documents below. **For the assessed PDF, include their complete contents as appendices; links alone do not satisfy the assignment.**

- [SRS](srs.md)
- [Feature Inventory](feature.md)
- [System Design Specification](sds.md)
- [Software Test Specification](sts.md)
- [Requirements Traceability Matrix](traceability.md)
- [Sprint plan](plan.md)
- [Release 1.0.0](release-1.0.0.md)
- [Release 1.0.1](release-1.0.1.md)

---

# Part E - Integrated Release Candidate

## E1. Release versions

### Release 1.0.0 - Sprint 3 integrated release

- Release branch: `release/final-e2e-verification`
- Verification date: 9 December 2026
- Root package version: `1.0.0`
- Git tag: `v1.0.0`
- Tagged commit: `3ffe0003af91bc816bb6e5b296e99110d6f21ae4`
- Cloud Run revision: `macau678-migrate-rcqwd`
- Status: verified in the release record

### Release 1.0.1 - Sprint 3 bug-fix patch

- Root package version: `1.0.1`
- Git tag: `v1.0.1`
- Tagged commit: `050a8a5483a53a1295f2325ffad862f93b3b3053`
- Patch: viewer-local calendar date filters and same-day boundaries
- Focused client/server verification: 26 tests passed
- Cloud Run revision: `macau678-migrate-9ccn4`
- Status: patch deployed; live post-patch persistence/smoke evidence must be recorded for the final submission

## E2. Automated regression evidence

| Check                                               | Result                                       |
| --------------------------------------------------- | -------------------------------------------- |
| Unit, integration, and component suite (`npm test`) | Passed: 127 tests                            |
| Playwright regression (`npm run test:e2e`)          | Passed: 7 tests                              |
| Desktop/tablet viewport coverage                    | Passed                                       |
| TEST-E2E-01 through TEST-E2E-06                     | Covered and passed in the release regression |
| Production Docker image                             | Built successfully                           |
| Docker Compose configuration                        | Valid                                        |
| Local production-image smoke test                   | `/api/health`, `/api/ready`, and `/` passed  |
| Deployment smoke-test unit suite                    | Passed: 5 tests                              |
| Offline deploy/release script stub suites           | Passed                                       |

Commands:

```powershell
npm install
npm run build
npm test
npm run test:e2e
npm run test:all
npm run db:deploy
npm run db:seed
docker build -t macau678-purchase-approval:1.0.0 .
docker compose config -q
```

## E3. Deployment evidence

The team provided the GCP Cloud Run service URL and the revision identities:

- Production URL: [https://macau678-purchase-approval-1084101367777.asia-southeast1.run.app/](https://macau678-purchase-approval-1084101367777.asia-southeast1.run.app/)
- Sprint 3 integrated release 1.0.0 revision: `macau678-migrate-rcqwd`
- Sprint 3 bug-fix patch 1.0.1 revision: `macau678-migrate-9ccn4`

Before final submission, verify that the service URL serves the 1.0.1 revision and confirm:

- `/api/health` succeeds.
- `/api/ready` succeeds.
- Login succeeds.
- A request survives persistence and retrieval.
- Viewer-local date filtering returns the same-day boundary correctly.
- Forbidden direct access and cross-role operations remain denied.

## E4. Readiness decision

**Current status: NOT READY FOR PDF SUBMISSION until the evidence and packaging gaps below are closed.**

The source document records implementation and local regression results, but the required assessed evidence is not yet assembled here. Before submission, embed the evidence and complete documents listed below, add page-based navigation, confirm that immutable tag `v1.0.1` and full commit `050a8a5483a53a1295f2325ffad862f93b3b3053` are the submitted `main` commit, add the demonstration link, and verify the live 1.0.1 revision. Release 1.0.0 is the Sprint 3 integrated release; 1.0.1 is a small Sprint 3 date-filter bug-fix patch based on it.

Any unresolved item must be disclosed rather than marked complete. Remaining submission work: (1) capture captioned program evidence for two Sprint 2 features and one Sprint 3 rule, including saved-data retrieval and a forbidden backend/API action; (2) embed two short executed test excerpts, TDD red/green evidence, readable build/test/CI output with pass/fail/skip counts, and two reviewed Issue/PR chains; (3) include the complete SRS, feature inventory, system-level SDS, STS, and RTM with coverage gaps; (4) add exact feature/AC IDs, dependency, next action, named owner, and 13 December completion date for each open item; and (5) produce the single self-contained PDF with final page references.

---

## 6. Execution Evidence Summary

### Domain/cross-feature rule

- TEST-E2E-01 proves the persisted approval lifecycle.
- TEST-INT-09 and TEST-E2E-04 prove filtering and reporting.
- TEST-INT-12 proves performance and database query behavior.
- TEST-E2E-06 proves pending edit and withdrawal state rules.

### Access restriction

- TEST-E2E-03 proves direct-route, ownership, assignment, and self-review restrictions.
- TEST-INT-04 and TEST-INT-05 prove server-side Requester and Reviewer isolation.
- TEST-INT-11 proves unauthorized traffic and security boundaries.

### Persistence

- Prisma/PostgreSQL integration tests prove request and history rows are saved and retrieved.
- The production container smoke test proves the application can reach health and readiness endpoints.

---

## 7. Setup and Reproduction

### Local setup

```powershell
npm install
Copy-Item server\.env.example server\.env
npm run db:up
npm run db:generate
npm run prisma:migrate --workspace server -- --name init
npm run db:seed
npm run dev
```

Open `http://localhost:5173`.

### Test commands

```powershell
npm run build
npm test
npm run test:e2e
npm run test:all
```

### Container commands

```powershell
docker build -t purchase-approval .
docker compose -f database/docker-compose.yml up -d
npm run db:deploy
npm run db:seed
```

Required environment names:

- `DATABASE_URL`
- `CORS_ORIGIN`
- `SEED_USER_PASSWORD`
- `PORT` - supplied by Cloud Run

Do not place real passwords, tokens, database credentials, or production secrets in this document or Git.

---

## 8. Known Defects and Technical Debt

| Item                                                | Impact                                              | Disposition                                                         |
| --------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------- |
| No live 1.0.1 smoke evidence recorded in repository | Patch deployment confidence remains to be confirmed | Record actual Cloud Run smoke test before submission                |
| npm audit advisories from 1.0.0 build               | 10 findings: 3 moderate and 7 high                  | Independently review and remediate before public production release |
| React Router future flags                           | Console warnings                                    | Low priority; add future flags before Router upgrade                |
| Single-reviewer workflow                            | Baseline architectural constraint                   | Retained for current scope                                          |

---

## 9. Final Submission Checklist

- [ ] Replace `PASTE YOUR YOUTUBE LINK HERE` with a working YouTube URL.
- [ ] Confirm the 10-minute maximum duration.
- [ ] Confirm the Sprint 1 journey is visible in the demo.
- [ ] Confirm Sprint 2 filtering/reporting is visible.
- [ ] Confirm Sprint 3 security, E2E, and deployment work is visible.
- [ ] Confirm database persistence and forbidden-access behavior are demonstrated.
- [ ] Confirm test counts and release versions match the submitted commit.
- [ ] Confirm the immutable final tag/commit is present on main.
- [ ] Confirm the GCP URL remains accessible through the grading period.
