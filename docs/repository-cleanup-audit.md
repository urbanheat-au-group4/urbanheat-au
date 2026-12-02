# Repository cleanup review

Reviewed main at `5855949a145f806ccddb139506a95febc9484b72`.

## Implemented

- Shared atomic JSON writer: historical and legacy weather importers now use the same implementation. Existing indent, encoding, newline, temporary prefixes, fsync, replacement and failure cleanup semantics remain covered by regression tests.
- Removed assessment-only materials, browser deck, driver and deck-specific tests in the subsequent cleanup. Retained technical documentation and historical release evidence.
- No climate calculations, dataset exports, application routes, chart interfaces or public assets changed.

## Retained intentionally

- `weather.py` and refresh status: optional legacy mode in `server.py` and tested failure handling.
- `static/index.html`: tested redirect for the old homepage.
- `static/app.js`, `static/style.css`, Melbourne geometry and boundary-fetch scripts: absent from the national Pages package, but part of legacy prototype and assessment evidence. Do not remove until an explicit legacy-retirement decision and dependency review.
- `static/dashboard_view_model.js`: not loaded by the national HTML or packaged by Pages; retained as a tested handoff contract pending a decision about its API.
- `national_ingest.py` and `national_batch.py`: distinct download paths, cache semantics, and failure/retry tests; not interchangeable.
- Three national summaries and per-location daily exports: distinct output contracts, not duplicates.
- Jira-linked reports, tests, source attribution and evidence: retained.

## Next steps (not changed in this PR)

- The history, season and map exporters repeat snapshot reading and summary computation. Consolidating the traversal or calculating all outputs in one pass is a worthwhile performance refactor, but the map excludes incomplete locations while history and seasons retain incomplete periods. Require exact parsed-output parity against all 112 raw snapshots before merging such a change.
- The national stylesheet has accumulated base rules and desktop/mobile overrides. Review cascade and visual regression screenshots before removing or combining overlapping rules.
- The raw snapshots are not present on the tracked branch; no full raw-cache parity claim is made. No committed export bytes changed.


## Second cleanup

- Removed seven assessment-specific files and their build, test and documentation links. Kept the UHA-50 factual browser verification summary in the Sprint 4 evidence supplement.
- History, seasons and daily exporters use one validated snapshot reader. Existing cache validation, per-export completeness rules, calculation functions and output schemas remain unchanged. This is source consolidation, not a single-pass performance optimisation.
- No tracked climate export data changed. Full raw-cache comparison is still required for future calculation or pipeline redesigns.

## Third cleanup: lean production repository

- Removed the separately built documentation website and its tooling. Technical Markdown and Jira-linked evidence remain. Pages deploys only the dashboard; the application documentation link points to the repository README.
- Retired the original Melbourne frontend assets/downloader files and the unused dashboard view model. The national dashboard did not load or package them. Removed tests specific to retired code, retaining the active national regression and accessibility suite and syntax checks for every remaining JavaScript asset. Historical source and tests are available at [the pre-retirement revision](https://github.com/urbanheat-au-group4/urbanheat-au/tree/4ccb7ce55e1579608a6e502b38a077e3ad199e15).
- The cache reader now returns the very rows it validates, avoiding a second disk read/JSON parse and the possibility of exporting a different snapshot from the validated one. No changes to validation conditions, climate formulas or published climate files. The optional legacy weather importer and refresh API remain supported.
- Removed one mobile CSS block fully superseded by the later mobile rules. No broad CSS rewrite without visual regression evidence.
- Full single-pass climate aggregation still requires raw-snapshot parity verification.
