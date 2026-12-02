"""Shared atomic JSON writer for weather snapshots and dashboard exports."""

import json
import os
import tempfile
from pathlib import Path


def save_atomic(output, dataset, *, prefix=".history-"):
    """Write and sync a complete file before replacing the previous dataset."""
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(
            "w", encoding="utf-8", dir=output.parent,
            prefix=prefix, suffix=".tmp", delete=False,
        ) as file:
            temporary = Path(file.name)
            json.dump(dataset, file, indent=2)
            file.write("\n")
            file.flush()
            os.fsync(file.fileno())
        os.replace(temporary, output)
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)
