# T3 — CalibrationStateService

## Goal

Implement the Angular signals-based state service that replaces fSpy's Redux store. This is the central nervous system of the component — all panels read from it, all interactions write to it, and it owns the solver trigger.

## Scope

### Signals

One `WritableSignal` per fSpy Redux slice, initialised from the verbatim `defaults/` values:

| Signal | Type |
|---|---|
| `globalSettings` | `WritableSignal<GlobalSettings>` |
| `calibrationSettingsBase` | `WritableSignal<CalibrationSettingsBase>` |
| `calibrationSettings2VP` | `WritableSignal<CalibrationSettings2VP>` |
| `controlPointsStateBase` | `WritableSignal<ControlPointsStateBase>` |
| `controlPointsState2VP` | `WritableSignal<ControlPointsState2VP>` |
| `imageState` | `WritableSignal<ImageState>` |
| `solverResult` | `WritableSignal<SolverResult>` |
| `resultDisplaySettings` | `WritableSignal<ResultDisplaySettings>` |

### Mutator methods

Typed methods that mirror fSpy's action creators (one method per distinct state change). Examples:
- `setFirstVanishingPointControlPoint(segmentIndex, pointIndex, position)`
- `setSecondVanishingPointControlPoint(segmentIndex, pointIndex, position)`
- `setRectangleModeEnabled(enabled: boolean)`
- `setOrigin(position: Point2D)`
- `setPrincipalPoint(position: Point2D)`
- `setThirdVanishingPointControlPoint(segmentIndex, pointIndex, position)`
- `setVanishingPointAxis(vpIndex, axis)`
- `setReferenceDistanceAxis(axis)`, `setReferenceDistanceValue(value)`, `setReferenceDistanceUnit(unit)`
- `setPrincipalPointMode(mode)`
- `setOverlay3DGuide(guide)`
- `setImageOpacity(opacity)`
- `setImageState(state: ImageState)`
- `setSolverResult(result: SolverResult)`

### Solver trigger `effect()`

A single `effect()` that:
1. Reads `imageState`, `calibrationSettingsBase`, `calibrationSettings2VP`, `controlPointsStateBase`, `controlPointsState2VP`
2. Defers one tick (matching fSpy's `setTimeout(..., 0)`)
3. Calls `Solver.solve2VP(...)` with the current signal values
4. Writes the result to `solverResult`

`globalSettings` and `resultDisplaySettings` changes do **not** trigger a re-solve.

### Service scope

Provided at the `CalibratorComponent` level (`providers: [CalibrationStateService]` on the component), not at root — so each `<fspy-calibrator>` instance gets its own isolated state.

## Acceptance Criteria
- All signals initialise to the exact same values as fSpy's Redux store initial state (verified by comparing to `defaults/`)
- Calling any mutator method updates the corresponding signal
- The `effect()` fires after any solver-triggering signal changes and writes a new `SolverResult`
- Two simultaneous `<fspy-calibrator>` instances on the same page have fully independent state (no shared singleton)
- `ng build fspy-calibrator` compiles cleanly

## References
- `spec:6b3208f0-528c-4713-be56-93d9b3e16bc7/fb705587-016b-4b19-a64e-e8635c7248cd` — Tech Plan: Data Model, Solver Trigger Flow
- `file:src/gui/store/app-middleware.ts` — fSpy's middleware (solver trigger logic to mirror)
- `file:src/gui/reducers/root.ts` — fSpy's root reducer (initial state shape to mirror)