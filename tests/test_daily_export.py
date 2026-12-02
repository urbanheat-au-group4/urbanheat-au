"""Check that daily chart exports preserve original readings."""
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import daily_export


class DailyExportTests(unittest.TestCase):
    def test_original_values_and_missing_readings_are_preserved(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            source = root / "locations"
            source.mkdir()
            output = root / "daily"
            places = [{"id": "melbourne", "name": "Melbourne"},
                      {"id": "missing", "name": "Missing"}]
            days = [
                {"date": "2015-01-01", "temperature_2m_max": 42.17,
                 "temperature_2m_min": 17.35},
                {"date": "2015-01-02", "temperature_2m_max": None,
                 "temperature_2m_min": 8.25},
            ]
            (source / "melbourne.json").write_text(json.dumps({"data": {"days": days}}))
            output.mkdir()
            (output / "missing.json").write_text("{}")
            with patch.object(daily_export, "load_catalogue", return_value=places):
                with patch.object(daily_export, "read_valid_days", side_effect=[days, None]):
                    self.assertEqual(daily_export.export(root, output), 1)
            result = json.loads((output / "melbourne.json").read_text())
            self.assertEqual(result["days"], [
                ["2015-01-01", 42.17, 17.35],
                ["2015-01-02", None, 8.25],
            ])
            self.assertFalse((output / "missing.json").exists())
