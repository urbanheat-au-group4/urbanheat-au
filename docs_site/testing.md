# Testing and release evidence

## Automated checks

```bash
python3 -m unittest discover -s tests -p 'test_*.py' -v
```

Unit tests check individual calculations and validation. Integration and browser tests cover the data flow, national map, historical charts, comparison and keyboard interaction. Regression tests detect changes that break existing functionality.

GitHub Actions runs checks for pull requests and pushes to main.

## Recorded release evidence

| Evidence | Result |
| --- | --- |
| [Post-refactor main test run](https://github.com/urbanheat-au-group4/urbanheat-au/actions/runs/46300888649) | Passed; 140 Python tests |
| [Dashboard integration PR #106](https://github.com/urbanheat-au-group4/urbanheat-au/actions/runs/46777654966) | Passed |
| [Post-merge main test run](https://github.com/urbanheat-au-group4/urbanheat-au/actions/runs/46778176242) | Passed |
| [Post-merge deployment](https://github.com/urbanheat-au-group4/urbanheat-au/actions/runs/46778175985) | Passed |

The 26 November release audit recorded 112/112 validated snapshots. The committed summary exports cover 112 locations. These are different from independently checking the underlying model's accuracy.

## Remaining verification

- Daily chart rendering has automated fixture tests; public daily files require publication from the original cache.
- Independent screen-reader review and final reviewer sign-off remain separate from automated tests.
- Exact refactor parity against the raw cache requires local verification.

[Current CI runs](https://github.com/urbanheat-au-group4/urbanheat-au/actions) · [Acceptance matrix](https://github.com/urbanheat-au-group4/urbanheat-au/blob/main/docs/uha-46-acceptance-matrix.md) · [Accessibility review](https://github.com/urbanheat-au-group4/urbanheat-au/blob/main/docs/uha-47-accessibility-review.md).
