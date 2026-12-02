# Technical design

## Data flow

```text
Open-Meteo historical API
        |
        v
Python ingestion and validation
        |
        v
Cached daily JSON snapshots
        |
        v
Python climate statistics and exports
        |
        v
JavaScript + HTML + CSS + SVG dashboard
```

| Component | Responsibility |
| --- | --- |
| national_batch.py | Bounded requests, rate-limit handling and resumable ingestion |
| historical_weather.py / national_ingest.py | Validation, caching and atomic writes |
| climate_statistics.py | Annual and seasonal statistics |
| national_export.py / history_export.py / seasonal_export.py | Summary JSON |
| daily_export.py | Original daily highs and lows |
| static/dashboard_state.js | Shared selection state |
| static/national.js / history.js / compare.js | Dashboard rendering and interaction |

## Design decisions

JSON avoids unnecessary database infrastructure for precomputed, predominantly read-only data. Larger dynamic queries might justify a database later.

Atomic writes replace a completed file only after writing it successfully. Batching reduces the number of API requests. Cached snapshots let later runs resume rather than fetch everything again.

Missing values remain null. Zero is a genuine measurement.

## Foundational coding example

```python
def season(day):
    month = day.month
    if month in (12, 1, 2):
        return ("summer", day.year + (month == 12))
    if month in (3, 4, 5):
        return ("autumn", day.year)
    if month in (6, 7, 8):
        return ("winter", day.year)
    return ("spring", day.year)
```

The function accepts one date and returns its Australian season and season year. December belongs to the following summer year. The separate summarising function loops through dates.

[View source](https://github.com/urbanheat-au-group4/urbanheat-au/blob/main/climate_statistics.py).
