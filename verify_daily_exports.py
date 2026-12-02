"""Verify published daily temperature files against the committed climate summaries."""
import argparse
import json
import math
from datetime import timedelta
from pathlib import Path

import historical_weather as hist
from location_catalogue import load_catalogue
from national_climate import heat_extremes


def check(climate_dir):
    directory = Path(climate_dir)
    places = load_catalogue(hist.CATALOGUE, "australia_historical")
    wanted = {p["id"] for p in places}
    mapped = json.loads((directory / "national_data.json").read_text(encoding="utf-8"))
    summaries = {row["id"]: row for row in mapped["locations"]}
    daily = directory / "daily"
    if not daily.is_dir():
        raise ValueError("No daily exports. Run scripts/publish_daily_release.sh from the checkout with the saved snapshots.")
    actual = {path.stem for path in daily.glob("*.json")}
    if actual != wanted or set(summaries) != wanted or len(mapped["locations"]) != len(wanted):
        raise ValueError(f"Daily files: {len(actual & wanted)}/{len(wanted)}; missing={sorted(wanted-actual)}; unexpected={sorted(actual-wanted)}")
    dates = [(hist.START + timedelta(days=i)).isoformat()
             for i in range((hist.END - hist.START).days + 1)]
    count = 0
    for place in places:
        ident = place["id"]
        payload = json.loads((daily / (ident + ".json")).read_text(encoding="utf-8"))
        if (payload.get("id") != ident or payload.get("name") != place["name"]
                or payload.get("model") != hist.MODEL
                or payload.get("start_date") != dates[0] or payload.get("end_date") != dates[-1]):
            raise ValueError(f"{ident}: incorrect daily metadata")
        days = payload["days"]
        if not isinstance(days, list) or len(days) != len(dates):
            raise ValueError(f"{ident}: expected {len(dates)} daily rows")
        readings = []
        for expected, row in zip(dates, days):
            if not isinstance(row, list) or len(row) != 3 or row[0] != expected:
                raise ValueError(f"{ident}: malformed, missing or duplicate date {expected}")
            high, low = row[1:]
            if any(type(v) not in (int, float) or not math.isfinite(v) for v in (high, low)) or high < low:
                raise ValueError(f"{ident}: incomplete or invalid temperature on {expected}")
            readings.append({"date": expected, "temperature_2m_max": high})
        for key, value in heat_extremes(readings).items():
            if summaries[ident].get(key) != value:
                raise ValueError(f"{ident}: daily export disagrees with published {key}")
        count += len(days)
    print(f"PASS: {len(wanted)}/{len(wanted)} daily files; {count:,} date rows; extrema and monthly highs agree with the map")
    return count


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--climate-dir", type=Path, default=Path("data/pages-climate"))
    args = parser.parse_args()
    try:
        check(args.climate_dir)
    except (OSError, ValueError, KeyError, TypeError) as exc:
        parser.exit(1, f"FAIL: {exc}\n")


if __name__ == "__main__":
    main()
