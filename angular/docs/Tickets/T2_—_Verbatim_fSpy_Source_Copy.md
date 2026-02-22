# T2 — Verbatim fSpy Source Copy

## Goal

Copy the pure TypeScript solver, types, defaults, style, and strings from the fSpy source into the Angular library — verbatim, with zero modifications. This is the numerical parity guarantee.

## Scope

### Files to copy (source → destination)

| Source (`src/gui/`) | Destination (`projects/fspy-calibrator/src/lib/`) |
|---|---|
| `solver/solver.ts` | `solver/solver.ts` |
| `solver/solver-result.ts` | `solver/solver-result.ts` |
| `solver/math-util.ts` | `solver/math-util.ts` |
| `solver/coordinates-util.ts` | `solver/coordinates-util.ts` |
| `solver/transform.ts` | `solver/transform.ts` |
| `solver/vector-3d.ts` | `solver/vector-3d.ts` |
| `solver/point-2d.ts` | `solver/point-2d.ts` |
| `solver/aabb.ts` | `solver/aabb.ts` |
| `solver/aabb-ops.ts` | `solver/aabb-ops.ts` |
| `solver/camera-presets.ts` | `solver/camera-presets.ts` |
| `types/calibration-settings.ts` | `types/calibration-settings.ts` |
| `types/control-points-state.ts` | `types/control-points-state.ts` |
| `types/global-settings.ts` | `types/global-settings.ts` |
| `types/image-state.ts` | `types/image-state.ts` |
| `types/result-display-settings.ts` | `types/result-display-settings.ts` |
| `types/ui-state.ts` | `types/ui-state.ts` |
| `defaults/calibration-settings.ts` | `defaults/calibration-settings.ts` |
| `defaults/control-points-state.ts` | `defaults/control-points-state.ts` |
| `defaults/global-settings.ts` | `defaults/global-settings.ts` |
| `defaults/image-state.ts` | `defaults/image-state.ts` |
| `defaults/result-display-settings.ts` | `defaults/result-display-settings.ts` |
| `defaults/solver-result.ts` | `defaults/solver-result.ts` |
| `defaults/ui-state.ts` | `defaults/ui-state.ts` |
| `style/palette.ts` | `style/palette.ts` |
| `strings/strings.ts` | `strings/strings.ts` |
| `constants.ts` | `constants.ts` |

### Explicitly out
- No changes to any copied file's logic, naming, or structure
- `types/store-state.ts` is **not** copied (Redux-specific, not needed)
- `io/` directory is **not** copied (Electron file I/O, not needed)
- `actions/`, `reducers/`, `store/`, `containers/` are **not** copied

## Acceptance Criteria
- All listed files exist at their destination paths
- `ng build fspy-calibrator` still compiles cleanly after the copy (no import errors)
- A diff of any copied file against its fSpy source shows zero logic changes (whitespace/path adjustments only if needed for imports)

## References
- `spec:6b3208f0-528c-4713-be56-93d9b3e16bc7/fb705587-016b-4b19-a64e-e8635c7248cd` — Tech Plan: Solver Pipeline, Data Model
- `file:src/gui/solver/solver.ts`
- `file:src/gui/types/`
- `file:src/gui/defaults/`