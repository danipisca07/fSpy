# T7 — CalibratorComponent: Public API + Integration

## Goal

Implement the public-facing `CalibratorComponent` (`<fspy-calibrator>`) — the entry point that wires the three panels together, owns the image loading logic, and exposes the single `@Input()` / `@Output()` API.

## Scope

### Public API
- `@Input() imageUrl: string | null` — when changed, loads the image via `HTMLImageElement`, reads `naturalWidth`/`naturalHeight`, and writes `imageState` to `CalibrationStateService`
- `@Output() calibrationChange: EventEmitter<CameraParameters | null>` — emits on every `solverResult` signal change; emits `null` when the result is invalid or no image is loaded

### Layout
- Three-column flex layout: `SettingsPanelComponent` (left, fixed width) | `ControlPointsCanvasComponent` (centre, flex-grow) | `ResultsPanelComponent` (right, fixed width)
- The component fills 100% of its host element's width and height
- No internal scrollbars on the outer shell (each panel scrolls independently)

### Image loading
- On `imageUrl` input change: create an `HTMLImageElement`, set `src`, listen for `load` event, then call `CalibrationStateService.setImageState({ url, width: img.naturalWidth, height: img.naturalHeight, data: null })`
- On `imageUrl = null`: call `setImageState(defaultImageState)` and emit `calibrationChange(null)`
- Handle image load errors gracefully (emit `null`, show error in results panel)

### `calibrationChange` wiring
- An `effect()` watches `CalibrationStateService.solverResult`
- When `solverResult.cameraParameters` is non-null: emit `calibrationChange(cameraParameters)`
- When null/invalid: emit `calibrationChange(null)`

### Service provision
- `CalibrationStateService` is provided in the `providers` array of `CalibratorComponent` (not root)

### Public exports
- The library's `public-api.ts` exports: `CalibratorComponent`, `CameraParameters` type, `CalibrationStateService` (for advanced use)

## Acceptance Criteria
- Setting `imageUrl` to a valid URL causes the image to appear in the canvas and the solver to run
- Setting `imageUrl` to `null` clears the canvas and emits `calibrationChange(null)`
- `calibrationChange` emits a `CameraParameters` object on every solver update
- Two `<fspy-calibrator>` instances on the same page operate independently
- `ng build fspy-calibrator` produces a distributable library bundle
- The component is importable in the demo app with a single import

## References
- `spec:6b3208f0-528c-4713-be56-93d9b3e16bc7/0297d348-81b7-408a-afe7-35eb132d06a0` — Epic Brief: Goals, Success Criteria
- `spec:6b3208f0-528c-4713-be56-93d9b3e16bc7/fb705587-016b-4b19-a64e-e8635c7248cd` — Tech Plan: CalibratorComponent, Component Architecture diagram
- `spec:6b3208f0-528c-4713-be56-93d9b3e16bc7/d2ae78d3-62e1-4693-86ad-dc7e79860484` — Core Flows 1, 7

```mermaid
sequenceDiagram
    participant Parent as Parent App
    participant Calibrator as CalibratorComponent
    participant Service as CalibrationStateService
    participant Solver as Solver.solve2VP()

    Parent->>Calibrator: imageUrl = "..."
    Calibrator->>Service: setImageState(url, w, h)
    Service->>Solver: effect() triggers solve2VP()
    Solver-->>Service: SolverResult
    Service-->>Calibrator: solverResult signal change
    Calibrator->>Parent: calibrationChange.emit(CameraParameters)
```