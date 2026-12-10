# Release 1.0.0

**Release branch:** `release/final-e2e-verification`  
**Git tag:** `v1.0.0`  
**Tagged commit:** `3ffe0003af91bc816bb6e5b296e99110d6f21ae4`  
**Verification date:** 2026-12-09

## Verification

| Check | Result |
| --- | --- |
| Unit, integration, and component regression (`npm test`) | Passed: 127 tests |
| Playwright regression (`npm run test:e2e`) | Passed: 7 tests |
| `TEST-E2E-01` through `TEST-E2E-04` | Passed |
| `TEST-E2E-05` desktop 1280x720 and tablet 768x1024 | Passed |
| `TEST-E2E-06` pending edit and withdrawal | Passed |
| Production image (`docker build -t macau678-purchase-approval:1.0.0 .`) | Built successfully |
| Compose configuration (`docker compose config -q`) | Valid |
| Production-image smoke test against local PostgreSQL | Passed `/api/health`, `/api/ready`, and `/` |
| Deployment smoke-test unit suite | Passed: 5 tests |
| Offline deploy/release script stub suites | Passed |

The local container smoke test did not configure optional login credentials. No
live Cloud Run deployment or production-URL smoke test was performed.

## Release notes

- The root package version is `1.0.0`.
- The Playwright suite covers approval, rejection, ownership and assignment
  boundaries, filter/report workflows, desktop/tablet behavior, and pending
  request edits and withdrawal.
- The Docker build reported 10 npm audit advisories (3 moderate and 7 high).
  They have not been independently reviewed or remediated as part of this
  verification; assess them before publishing the image.
