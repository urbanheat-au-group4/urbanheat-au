# Repository cleanup review

Reviewed main at `5855949a145f806ccddb139506a95febc9484b72`.

## Implemented

- Shared atomic JSON writer: historical and legacy weather importers now use the same implementation. Existing indent, encoding, newline, temporary prefixes, fsync, replacement and failure cleanup semantics remain covered by regression tests.
- Consolidated obsolete five-minute presentation instructions into the maintained eight-minute + four-minute Q&A guide. Existing Markdown filenames remain as compatibility links.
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

