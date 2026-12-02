# UrbanHeat AU — Presentation guide

CST190 | Individual assessment | 2 December 2026

## Open before presenting

[Live dashboard](https://urbanheat-au-group4.github.io/urbanheat-au/) · [Jira](https://urban-heatmap.atlassian.net/browse/UHA) · [Sprint 4 report](https://urban-heatmap.atlassian.net/wiki/spaces/UHA/pages/13205506) · [GitHub Actions](https://github.com/urbanheat-au-group4/urbanheat-au/actions)

## Five-minute demonstration

| Time | What to show |
| --- | --- |
| 0:00–0:30 | Purpose: accessible historical climate information, 112 locations, 2015–2025. |
| 0:30–1:30 | National map, state zoom, selected place and climate metric. |
| 1:30–2:15 | Historical and Compare tabs; Melbourne versus Darwin. Only demonstrate daily data after verifying it is available. |
| 2:15–3:15 | API → Python → JSON → JavaScript; batches, caching and atomic writes. |
| 3:15–4:15 | Four Agile sprints, Jira, Confluence, GitHub testing and individual contributions. |
| 4:15–5:00 | Results, data limitations, privacy, teamwork and reflection. |

## Discussion cues

- Requirements: persona, functional/non-functional, MoSCoW.
- Abstraction: simplified map, UML use cases.
- Coding: season(day), conditionals and December's season year.
- Technical challenge: HTTP 429; bounded batches, cached snapshots, recovery tests.
- Testing: unit, integration, regression, CI; show actual evidence.
- Ethics: ERA5 estimates, transparency, not a warning service.
- Privacy/security: data minimisation, validation, atomic writes, availability.
- Documentation: Jira tasks → GitHub implementation → Confluence reports.
- Reflection: complementary strengths, structured meetings, earlier integration.

Concept → Application → Evidence. Problem → Cause → Action → Result.

Null is unknown; zero is a measurement. A conditional decides; a loop repeats. Explain your own contribution and acknowledge AI assistance accurately.
