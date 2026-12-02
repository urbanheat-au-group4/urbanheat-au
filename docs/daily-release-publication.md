# Daily data publication

The public build includes the daily chart code, but cannot display daily measurements without its per-location JSON files. Do not manufacture these values from annual or seasonal averages.

From the checkout with the already-downloaded 112 historical snapshots, run:

```bash
git fetch origin fix/final-release-daily-data
git show FETCH_HEAD:scripts/publish_daily_release.sh | bash
```

The script uses a separate Git worktree, verifies the cache and published summaries, builds the daily files, checks their dates and temperature statistics, runs Python tests and pushes the release branch. No historical API requests are made. If snapshots are elsewhere, set URBANHEAT_DATA_DIR to their absolute parent folder containing locations/.

The draft release PR intentionally remains incomplete until the actual data files are supplied and the daily-data check passes. Review CI before marking it ready or merging it. No raw snapshots or synthetic measurements are published.
