"""Regression tests for the shared writer's exact JSON format and failure safety."""
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import storage


class StorageTests(unittest.TestCase):
    def test_matches_existing_json_serialisation(self):
        payload = {"location": "Melbourne", "units": "°C", "days": [None, 0, 17.25]}
        with tempfile.TemporaryDirectory() as folder:
            for prefix in (".history-", ".weather-"):
                output = Path(folder) / "snapshot.json"
                storage.save_atomic(output, payload, prefix=prefix)
                self.assertEqual(output.read_bytes(), (json.dumps(payload, indent=2) + "\n").encode("utf-8"))
                self.assertEqual(list(Path(folder).iterdir()), [output])

    def test_failed_serialisation_leaves_previous_file_intact(self):
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder) / "snapshot.json"
            output.write_bytes(b"previous\n")
            with self.assertRaises(TypeError):
                storage.save_atomic(output, {"bad": object()})
            self.assertEqual(output.read_bytes(), b"previous\n")
            self.assertEqual(list(Path(folder).iterdir()), [output])

    def test_failed_disk_operation_preserves_previous_file(self):
        for operation in ("fsync", "replace"):
            with self.subTest(operation=operation), tempfile.TemporaryDirectory() as folder:
                output = Path(folder) / "snapshot.json"
                output.write_bytes(b"previous\n")
                with patch.object(storage.os, operation, side_effect=OSError("disk failure")):
                    with self.assertRaises(OSError):
                        storage.save_atomic(output, {"new": True})
                self.assertEqual(output.read_bytes(), b"previous\n")
                self.assertEqual(list(Path(folder).iterdir()), [output])
