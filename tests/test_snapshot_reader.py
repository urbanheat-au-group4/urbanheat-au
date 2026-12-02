"""Validate shared snapshot loading without contacting the weather API."""
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import national_ingest


class SnapshotReaderTests(unittest.TestCase):
    def test_invalid_cache_is_not_read(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "absent.json"
            with patch.object(national_ingest, "valid_cached", return_value=False) as check:
                self.assertIsNone(national_ingest.read_valid_days(path, {"id": "missing"}))
                check.assert_called_once_with(path, {"id": "missing"})

    def test_valid_cache_preserves_original_values(self):
        days = [{"date": "2015-01-01", "temperature_2m_max": 22.125,
                 "temperature_2m_min": None, "precipitation_sum": 0}]
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "snapshot.json"
            path.write_text(json.dumps({"data": {"days": days}}), encoding="utf-8")
            with patch.object(national_ingest, "valid_cached", return_value=True):
                self.assertEqual(national_ingest.read_valid_days(path, {"id": "test"}), days)
