I have created the following plan after thorough exploration and analysis of the codebase. Follow the below plan verbatim. Trust the files and references. Do not re-verify what's written in the plan. Explore only when absolutely necessary. First implement all the proposed file changes and then I'll review all the changes together at the end.

## Observations

The Angular 21 workspace (`angular/`) uses standalone components and Angular Signals. The library scaffold (`fspy-calibrator`) exists but contains only a placeholder component. T2 (verbatim source copy) will place all fSpy types, defaults, and solver files under `angular/projects/fspy-calibrator/src/lib/` in mirrored sub-directories (`solver/`, `types/`, `defaults/`, etc.). T3 builds directly on top of that layout. The `@Injectable()` service must **not** use `providedIn: 'root'` — it will be provided at the `CalibratorComponent` level so each instance gets isolated state.

## Approach

Create a single `CalibrationStateService` file that declares 8 `WritableSignal` fields (initialized via `structuredClone` of the verbatim `defaults/` values), exposes typed mutator methods that produce immutable updates, and registers one `effect()` in the constructor that watches the 5 solver-triggering signals, defers one tick with `setTimeout(..., 0)` (matching fSpy's middleware pattern), calls `Solver.solve2VP(...)`, and writes the result back to `solverResult`. Export the service from `public-api.ts`.

---

## Implementation Steps

### 1 — Create `calibration-state.service.ts`

Create `file:angular/projects/fspy-calibrator/src/lib/calibration-state.service.ts` as a plain `@Injectable()` class (no `providedIn`).

#### 1a — Signal declarations

Declare 8 `WritableSignal` fields. Use `structuredClone()` on every default that contains nested arrays/objects to prevent shared-reference bugs across multiple component instances:

| Field | Type | Initializer |
|---|---|---|
| `globalSettings` | `WritableSignal<GlobalSettings>` | `signal(structuredClone(defaultGlobalSettings))` |
| `calibrationSettingsBase` | `WritableSignal<CalibrationSettingsBase>` | `signal(structuredClone(defaultCalibrationSettingsBase))` |
| `calibrationSettings2VP` | `WritableSignal<CalibrationSettings2VP>` | `signal(structuredClone(defaultCalibrationSettings2VP))` |
| `controlPointsStateBase` | `WritableSignal<ControlPointsStateBase>` | `signal(structuredClone(defaultControlPointsStateBase))` |
| `controlPointsState2VP` | `WritableSignal<ControlPointsState2VP>` | `signal(structuredClone(defaultControlPointsState2VP))` |
| `imageState` | `WritableSignal<ImageState>` | `signal(structuredClone(defaultImageState))` |
| `solverResult` | `WritableSignal<SolverResult>` | `signal(structuredClone(defaultSolverResult))` |
| `resultDisplaySettings` | `WritableSignal<ResultDisplaySettings>` | `signal(structuredClone(defaultResultDisplaySettings))` |

Import `signal` and `effect` from `@angular/core`. Import all types from the verbatim-copied `./types/` and `./defaults/` paths. Import `Solver` from `./solver/solver`.

#### 1b — Solver trigger `effect()`

Register the effect in the constructor. It must read all 5 solver-triggering signals synchronously (so Angular tracks them as dependencies), then defer the actual solve call by one tick:

```
constructor() {
  effect(() => {
    // read all 5 signals — Angular tracks these as reactive dependencies
    const imgState        = this.imageState()
    const settingsBase    = this.calibrationSettingsBase()
    const settings2VP     = this.calibrationSettings2VP()
    const cpBase          = this.controlPointsStateBase()
    const cp2VP           = this.controlPointsState2VP()

    // defer one tick, matching fSpy's setTimeout(..., 0) pattern
    setTimeout(() => {
      const result = Solver.solve2VP(settingsBase, settings2VP, cpBase, cp2VP, imgState)
      this.solverResult.set(result)
    }, 0)
  })
}
```

`globalSettings` and `resultDisplaySettings` are intentionally **not** read inside the effect — changes to them must not trigger a re-solve.

#### 1c — Mutator methods

Each mutator produces an immutable update (spread at every nesting level that changes) and calls `.set()` or `.update()` on the corresponding signal. The full set of methods, grouped by signal:

**`controlPointsStateBase` mutators:**

- `setFirstVanishingPointControlPoint(segmentIndex: number, pointIndex: number, position: Point2D)` — deep-spreads `firstVanishingPoint.lineSegments` to replace the single point at `[segmentIndex][pointIndex]`
- `setOrigin(position: Point2D)` — replaces `origin`
- `setPrincipalPoint(position: Point2D)` — replaces `principalPoint`
- `setReferenceDistanceAnchor(position: Point2D)` — replaces `referenceDistanceAnchor`
- `setReferenceDistanceHandle(handleIndex: number, offset: number)` — replaces `referenceDistanceHandleOffsets[handleIndex]` (spread the tuple)

**`controlPointsState2VP` mutators:**

- `setSecondVanishingPointControlPoint(segmentIndex: number, pointIndex: number, position: Point2D)` — deep-spreads `secondVanishingPoint.lineSegments`
- `setThirdVanishingPointControlPoint(segmentIndex: number, pointIndex: number, position: Point2D)` — deep-spreads `thirdVanishingPoint.lineSegments`

**`calibrationSettings2VP` mutators:**

- `setRectangleModeEnabled(enabled: boolean)` — sets `quadModeEnabled`
- `setPrincipalPointMode(mode: PrincipalPointMode2VP)` — sets `principalPointMode`

**`calibrationSettingsBase` mutators:**

- `setFirstVanishingPointAxis(axis: Axis)` — sets `firstVanishingPointAxis`
- `setSecondVanishingPointAxis(axis: Axis)` — sets `secondVanishingPointAxis`
- `setReferenceDistanceAxis(axis: Axis | null)` — sets `referenceDistanceAxis`
- `setReferenceDistanceValue(value: number)` — sets `referenceDistance`
- `setReferenceDistanceUnit(unit: ReferenceDistanceUnit)` — sets `referenceDistanceUnit`

**`globalSettings` mutators** (display-only, do not trigger re-solve):

- `setImageOpacity(opacity: number)` — sets `imageOpacity`
- `setOverlay3DGuide(guide: Overlay3DGuide)` — sets `overlay3DGuide`

**`imageState` mutator:**

- `setImageState(state: ImageState)` — replaces the entire `imageState` signal value

**`resultDisplaySettings` mutators** (display-only, do not trigger re-solve):

- `setOrientationFormat(format: OrientationFormat)` — sets `orientationFormat`
- `setPrincipalPointFormat(format: PrincipalPointFormat)` — sets `principalPointFormat`
- `setFieldOfViewFormat(format: FieldOfViewFormat)` — sets `fieldOfViewFormat`
- `setDisplayAbsoluteFocalLength(display: boolean)` — sets `displayAbsoluteFocalLength`

> **Immutable update pattern for nested line segments:** For `setFirstVanishingPointControlPoint`, use spread at each level — copy the outer `lineSegments` array, copy the inner pair array at `segmentIndex`, then replace the point at `pointIndex`. This ensures Angular's signal equality check detects the change.

---

### 2 — Update `public-api.ts`

In `file:angular/projects/fspy-calibrator/src/public-api.ts`, add:

```
export * from './lib/calibration-state.service';
```

This makes `CalibrationStateService` available to consumers of the library and to the `CalibratorComponent` (T7) that will declare it in its `providers` array.

---

### Solver trigger flow (for reference)

```mermaid
sequenceDiagram
    participant Mutator as Mutator method
    participant Signal as WritableSignal
    participant Effect as effect() in constructor
    participant Timer as setTimeout(..., 0)
    participant Solver as Solver.solve2VP()
    participant Result as solverResult signal

    Mutator->>Signal: .set(newValue)
    Signal->>Effect: reactive dependency changed
    Effect->>Timer: capture current signal values, defer
    Timer->>Solver: solve2VP(settingsBase, settings2VP, cpBase, cp2VP, imgState)
    Solver-->>Timer: SolverResult
    Timer->>Result: solverResult.set(result)
```