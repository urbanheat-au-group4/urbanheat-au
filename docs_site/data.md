# Data, ethics and privacy

## Data provenance

Open-Meteo ERA5 historical data covers 1 January 2015 through 31 December 2025. These are modelled estimates rather than direct weather-station measurements at each selected location.

National boundaries come from geoBoundaries gbOpen. The legacy Melbourne prototype uses Vicmap Admin – LOCALITY_POLYGON, distributed under Creative Commons Attribution 4.0.

- [Open-Meteo](https://open-meteo.com/en/docs/historical-weather-api)
- [geoBoundaries](https://www.geoboundaries.org/)
- [Vicmap source](https://discover.data.vic.gov.au/dataset/vicmap-admin-locality-polygon-aligned-to-property)
- [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## Ethical considerations

The dashboard explains its data limitations so users do not mistake modelled historical summaries for live forecasts or official heat warnings. State colours summarise selected locations only. Nearby locations may share a model grid; small differences may not be meaningful.

The social benefit is accessible historical climate information and greater awareness of regional differences.

## Privacy and security

Data minimisation: the dashboard does not need accounts, personal profiles or automatic device geolocation. Public hosting may retain technical request logs.

Integrity is supported by validation, null handling and atomic file writes. Availability is improved by cached data and static deployment. Automated checks do not establish complete security or accessibility.
