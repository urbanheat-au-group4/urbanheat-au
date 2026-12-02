# UrbanHeat AU

CST190 | Group 4 | Software Development Fundamentals

## Overview

UrbanHeat AU is an interactive historical climate dashboard for 112 selected locations in Australia's eight states and territories. It makes temperature and rainfall information easier to explore and compare using 2015–2025 ERA5 modelled data.

**[Open the live dashboard](https://urbanheat-au-group4.github.io/urbanheat-au/)** · **[Project documentation](https://urbanheat-au-group4.github.io/urbanheat-au/docs/)**

## Features

- National SVG map with state and location selection.
- Average temperatures, hottest days, hottest 10%, 25% and 50% of days, and rainfall.
- Monthly, annual and seasonal charts, plus daily highs and lows when daily exports are supplied.
- Comparison of up to three locations.
- Responsive interface without login or automatic device location.

## Technology

Python handles data ingestion, validation, storage and climate calculations. JSON files supply the HTML, CSS, JavaScript and SVG dashboard. GitHub Actions runs automated tests and deployment. Jira and Confluence support planning and documentation.

Data flow: Open-Meteo API → Python validation → cached JSON snapshots → climate statistics → JSON exports → dashboard.

Small batches and delays reduce the risk of API rate limits. Valid snapshots are reused, and atomic writes protect existing files. Null readings are excluded from calculations; zero is a valid measurement.

## Run locally

Requires Python 3. Clone the repository and enter its directory:

```bash
git clone https://github.com/urbanheat-au-group4/urbanheat-au.git
cd urbanheat-au
```

If the historical snapshots are missing, run:

```bash
python3 national_batch.py --out data/national
```

Resume later if rate-limited. Once all required snapshots are saved:

```bash
python3 run.py
```

Open http://localhost:8000/. Startup validates the saved data and rebuilds the exports; it does not download historical readings again.

## Testing

```bash
python3 -m unittest discover -s tests -p 'test_*.py' -v
python3 run.py --check
python3 verify_national_release.py
```

The last two commands require the full raw snapshot cache. JavaScript and browser tests run in [GitHub Actions](https://github.com/urbanheat-au-group4/urbanheat-au/actions). See the [technical guide](TECHNICAL_GUIDE.md) for setup, browser tests and data publishing.

## Data limitations and privacy

- ERA5 estimates are modelled climate data, not direct measurements at each location.
- State colours summarise 14 selected places, not the entire state.
- This is an educational dashboard, not a live forecast or emergency heat warning service.
- No user account or automatic location detection is required. Public hosting may retain technical logs.
- Automated tests do not prove independent geographical accuracy or complete accessibility.

## Project documentation

- [Jira project](https://urban-heatmap.atlassian.net/browse/UHA)
- [Sprint 4 report](https://urban-heatmap.atlassian.net/wiki/spaces/UHA/pages/13205506)
- [Technical guide](TECHNICAL_GUIDE.md)
- [Deployment](DEPLOYMENT.md)
- [Assessment presentation guide](PRESENTATION_README.md)
- [Final testing matrix](docs/uha-46-acceptance-matrix.md)

## Data sources

- [Open-Meteo Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api)
- [geoBoundaries](https://www.geoboundaries.org/) (state and territory boundaries)

- Legacy Melbourne prototype: [Vicmap Admin – LOCALITY_POLYGON](https://discover.data.vic.gov.au/dataset/vicmap-admin-locality-polygon-aligned-to-property), Creative Commons Attribution 4.0. The national dashboard instead uses geoBoundaries.
