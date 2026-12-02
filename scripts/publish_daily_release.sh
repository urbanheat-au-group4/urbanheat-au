#!/usr/bin/env bash
# Run from the original checkout containing the ignored historical snapshots.
# Builds and publishes on the release PR branch, not main. No API downloads.
set -Eeuo pipefail
repo="$(git rev-parse --show-toplevel)"
branch="fix/final-release-daily-data"
cache="$(realpath -e "${URBANHEAT_DATA_DIR:-$repo/data/national}")"
[[ -d "$cache/locations" ]] || { echo "Missing historical snapshots: $cache/locations" >&2; exit 1; }
git -C "$repo" fetch origin "refs/heads/$branch"
head="$(git -C "$repo" rev-parse FETCH_HEAD)"
tmp="$(mktemp -d)"
work="$tmp/release"
cleanup() {
  git -C "$repo" worktree remove --force "$work" >/dev/null 2>&1 || true
  rm -rf -- "$tmp"
}
trap cleanup EXIT
git -C "$repo" worktree add --detach "$work" "$head"
cd "$work"
echo "Checking the original cached snapshots (no downloads)..."
python3 verify_national_release.py --data-dir "$cache" --static-dir data/pages-climate
echo "Regenerating summaries in temporary storage to verify their exact agreement..."
python3 pages_climate.py --data-dir "$cache" --output "$tmp/summaries"
python3 - "$tmp/summaries" <<'PY'
import json
import sys
from pathlib import Path
fresh = Path(sys.argv[1])
old = Path("data/pages-climate")
for name in ("national_data.json", "national_history.json", "national_seasons.json"):
    original = json.loads((old / name).read_text())
    regenerated = json.loads((fresh / name).read_text())
    def by_id(data):
        return {row["id"]: row for row in data["locations"]}
    if by_id(original) != by_id(regenerated):
        raise SystemExit(f"STOP: {name} differs from cached data. Investigate before publishing.")
    print(f"Verified {name}: {len(by_id(original))} identical location summaries.")
PY
echo "Generating exact daily temperatures..."
python3 daily_export.py --data-dir "$cache" --output data/pages-climate/daily
python3 verify_daily_exports.py
python3 -m unittest discover -s tests -p 'test_*.py' -q
git add -- data/pages-climate/daily
if git diff --cached --quiet; then
  echo "Daily exports are already identical on the release branch."
else
  git commit -m "Publish verified daily ERA5 temperatures for all 112 locations"
  # No force push: a concurrent change must be reviewed before retrying.
  git push origin "HEAD:refs/heads/$branch"
fi
echo "Daily exports validated and published to the PR branch. Main is unchanged."
echo "Review CI and merge the release PR only after all checks pass."
