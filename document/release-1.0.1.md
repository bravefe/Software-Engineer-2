# Release 1.0.1

**Git tag:** `v1.0.1`  
**Tagged commit:** `050a8a5483a53a1295f2325ffad862f93b3b3053`

## Bug fix

Date filters on request lists and reports now use the viewer's local calendar
day boundaries. Previously, interpreting the selected dates as UTC could omit
requests created near local midnight when filtering from and to the same day.
Date-only API filters remain supported; ISO timestamps are used for exact
boundaries.

## Verification

- Focused client and server unit tests: passed (26 tests).
