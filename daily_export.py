"""Export daily maximum and minimum temperatures for each location."""
import argparse
import json
from pathlib import Path

import historical_weather as hist
from location_catalogue import load_catalogue
from national_ingest import valid_cached


def export(data_dir, output, catalogue=hist.CATALOGUE):
    output = Path(output)
    output.mkdir(parents=True, exist_ok=True)
    locations = load_catalogue(catalogue, "australia_historical")
    count = 0
    for place in locations:
        path = Path(data_dir) / "locations" / (place["id"] + ".json")
        target = output / (place["id"] + ".json")
        if not valid_cached(path, place):
            target.unlink(missing_ok=True)
            continue
        days = json.loads(path.read_text(encoding="utf-8"))["data"]["days"]
        # Keep original values, including nulls, without averaging or rounding.
        payload = {
            "id": place["id"], "name": place["name"], "model": hist.MODEL,
            "start_date": hist.START.isoformat(), "end_date": hist.END.isoformat(),
            "days": [[day["date"], day.get("temperature_2m_max"),
                      day.get("temperature_2m_min")] for day in days],
        }
        hist.save_atomic(target, payload)
        count += 1
    print(f"Daily temperature exports: {count}/{len(locations)} locations")
    return count


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-dir", type=Path, default=Path("data/national"))
    parser.add_argument("--output", type=Path, default=Path("static/daily"))
    args = parser.parse_args()
    export(args.data_dir, args.output)
