# Presentation guide

CST190 | Individual assessment | 2 December 2026

## Open before presenting

[Live dashboard](https://urbanheat-au-group4.github.io/urbanheat-au/) · [Jira](https://urban-heatmap.atlassian.net/browse/UHA) · [Sprint 4 report](https://urban-heatmap.atlassian.net/wiki/spaces/UHA/pages/13205506) · [GitHub Actions](https://github.com/urbanheat-au-group4/urbanheat-au/actions)

## Eight-minute presentation + four-minute Q&A

[Open the interactive slide deck](https://urbanheat-au-group4.github.io/urbanheat-au/presentation.html).

Locally, open http://localhost:8000/static/presentation.html after starting the server.

Use Next/Previous, arrow keys when focus is outside the embedded dashboard, Cues, Fullscreen and Start timer. The four live demonstration scenes select the relevant dashboard views automatically. Keep the manual dashboard available as a backup.

## Running order

| Time | What to show |
| --- | --- |
| 0:00–0:45 | Purpose and national scope |
| 0:45–1:30 | Planning, requirements and abstract modelling |
| 1:30–2:15 | National overview |
| 2:15–3:00 | Extreme temperatures |
| 3:00–3:50 | Melbourne, Darwin and Hobart comparison |
| 3:50–4:30 | Historical patterns |
| 4:30–5:25 | Architecture, batching and caching |
| 5:25–6:10 | Python coding example |
| 6:10–7:00 | Agile process and testing |
| 7:00–8:00 | Ethics, outcomes and reflection |
| 8:00–12:00 | Q&A |

## Optional terminal driver

```bash
npm install
npx playwright install chromium
npm run present
```

For the local server: `URBANHEAT_URL=http://127.0.0.1:8000/ npm run present`. Start the server first. Enter advances, B goes back, R repeats and Q exits. Set `URBANHEAT_PRESENTATION_URL` to override the default presentation address.

Only demonstrate daily readings after verifying the daily export is available.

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
