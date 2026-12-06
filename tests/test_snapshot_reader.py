"""Exercise actual validation and single-read snapshot reuse offline."""
import json
import tempfile
import unittest
from datetime import timedelta
from pathlib import Path
from unittest.mock import patch

import national_ingest as ni


class SnapshotReaderTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name) / "snapshot.json"
        self.place = {"id": "melbourne-cbd", "name": "Melbourne CBD",
                      "state": "VIC", "latitude": -37.8136, "longitude": 144.9631}
        count = (ni.hist.END - ni.hist.START).days + 1
        self.days = [
            {"date": (ni.hist.START + timedelta(days=i)).isoformat(),
             "temperature_2m_mean": 20, "temperature_2m_max": 22.125,
             "temperature_2m_min": 15, "precipitation_sum": 0}
            for i in range(count)
        ]
        self.days[0]["temperature_2m_min"] = None
        self.data = {"id": self.place["id"], "latitude": self.place["latitude"],
                     "longitude": self.place["longitude"], "missing_values": 1,
                     "days": self.days}

    def write_snapshot(self):
        self.path.write_text(json.dumps(ni.snapshot_payload(self.place, self.data)),
                             encoding="utf-8")

    def test_missing_and_malformed_snapshots(self):
        self.assertIsNone(ni.read_valid_days(self.path, self.place))
        self.path.write_text("not json", encoding="utf-8")
        self.assertIsNone(ni.read_valid_days(self.path, self.place))
        self.assertFalse(ni.valid_cached(self.path, self.place))

    def test_valid_cache_is_parsed_once_and_preserves_original_values(self):
        self.write_snapshot()
        original = Path.read_text
        with patch.object(Path, "read_text", autospec=True, side_effect=original) as read:
            self.assertEqual(ni.read_valid_days(self.path, self.place), self.days)
            read.assert_called_once_with(self.path, encoding="utf-8")
        self.assertTrue(ni.valid_cached(self.path, self.place))

    def test_inconsistent_missing_count_is_rejected(self):
        self.data["missing_values"] = 0
        self.write_snapshot()
        self.assertIsNone(ni.read_valid_days(self.path, self.place))
        self.assertFalse(ni.valid_cached(self.path, self.place))
