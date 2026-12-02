# Setup and running

## Quickest option

Use the [hosted dashboard](https://urbanheat-au-group4.github.io/urbanheat-au/). No installation or account is required.

## Local setup

Requires Python 3; Node.js is used for JavaScript and browser tests.

```bash
git clone https://github.com/urbanheat-au-group4/urbanheat-au.git
cd urbanheat-au
```

If the raw historical cache is missing, download it separately:

```bash
python3 national_batch.py --out data/national
```

The importer defaults to two locations per request with an eight-second delay. It reuses valid snapshots and stops on HTTP 400 or 429. Resume later if rate-limited.

```bash
python3 run.py --check
python3 run.py
```

Open http://localhost:8000/. The startup command validates saved readings and builds the exports; it does not download historical weather again. Missing map outlines may require internet access.

## Preview the packaged site

```bash
python3 fetch_national_boundaries.py
python3 build_site.py --climate-dir data/pages-climate
python3 -m pip install -r requirements-docs.txt
python3 -m mkdocs build --strict --site-dir _site/docs
python3 -m http.server 8000 --directory _site
```

Open http://localhost:8000/ for the dashboard and http://localhost:8000/docs/ for documentation. Use a different port if needed.

For additional details, see the [technical guide](https://github.com/urbanheat-au-group4/urbanheat-au/blob/main/TECHNICAL_GUIDE.md) and [deployment instructions](https://github.com/urbanheat-au-group4/urbanheat-au/blob/main/DEPLOYMENT.md).
