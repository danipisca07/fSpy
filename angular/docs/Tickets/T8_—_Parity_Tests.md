# T8 — Parity Tests

## Goal

Implement a `FspyFileParser` utility and a suite of parity tests that verify the Angular component's solver output matches fSpy's own saved results within ≤ 1e-4 absolute tolerance.

## Scope

### FspyFileParser (test utility, not shipped in library)

Located at `projects/fspy-calibrator/src/test/fspy-file-parser.ts`.

Parses the `.fspy` binary format (documented in `file:project_file_format.md`):

```
[4 bytes: "fspy"] [uint32 BE: version] [uint32 BE: stateSize] [uint32 BE: imageSize]
[stateSize bytes: UTF-8 JSON string (SavedState)]
[imageSize bytes: image data (ignored in tests)]
```

Extracts the `SavedState` JSON, which contains:
- `calibrationSettingsBase`, `calibrationSettings2VP`
- `controlPointsStateBase`, `controlPointsState2VP`
- `cameraParameters` (the reference output)

### Parity test suite

One test per `.fspy` file in `file:test_data/` that is in 2VP mode:

| Test file | Notes |
|---|---|
| `test_data/defaults.fspy` | Default state baseline |
| `test_data/canoneos60d_24mm.fspy` | Real camera preset |
| `test_data/canon5d_16mm.fspy` | Real camera preset |
| `test_data/iphone6plus.fspy` | Real camera preset |
| `test_data/quad-problem.fspy` | Rectangle mode |
| `test_data/quad-problem-2.fspy` | Rectangle mode variant |
| `test_data/quad-problem-3.fspy` | Rectangle mode variant |
| `test_data/quad-problem-4.fspy` | Rectangle mode variant |
| `test_data/pp problem.fspy` | Manual principal point |
| `test_data/pp problem landscape.fspy` | Manual principal point, landscape |
| `test_data/ref_distance_in_yards.fspy` | Reference distance |

Files with `1 vp` in the name are skipped (1VP is out of scope).

### Test assertion logic

For each test file:
1. Parse the `.fspy` file to extract `SavedState`
2. Call `Solver.solve2VP(settingsBase, settings2VP, cpBase, cp2VP, imageState)` with the parsed inputs
3. Assert that every numeric field in the emitted `CameraParameters` matches the reference `cameraParameters` within `Math.abs(actual - expected) <= 1e-4`

### Test runner
- Uses Angular's default Jasmine + Karma setup (or Jest if configured)
- Tests live in `projects/fspy-calibrator/src/test/parity.spec.ts`

## Acceptance Criteria
- `FspyFileParser` correctly parses all `.fspy` files in `test_data/` that are in 2VP mode
- All parity tests pass with tolerance ≤ 1e-4
- `1 vp control test.fspy` is explicitly skipped with a comment
- `ng test fspy-calibrator` runs all parity tests and reports results

## References
- `spec:6b3208f0-528c-4713-be56-93d9b3e16bc7/0297d348-81b7-408a-afe7-35eb132d06a0` — Epic Brief: Success Criteria (numerical parity ≤ 1e-4)
- `spec:6b3208f0-528c-4713-be56-93d9b3e16bc7/fb705587-016b-4b19-a64e-e8635c7248cd` — Tech Plan: FspyFileParser, Parity Tests
- `file:project_file_format.md` — `.fspy` binary format documentation
- `file:test_data/` — reference test files