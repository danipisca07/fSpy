# Tech Plan — Angular fSpy Camera Calibration Component

## Architectural Approach

### Key Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Angular workspace location | `fSpy/angular/` subfolder | Keeps solver source and Angular project in one repo; easy relative path references |
| Angular project type | Two-project workspace: `fspy-calibrator` (library) + `demo` (app) | Library is independently consumable; demo exercises the public API |
| Component style | Angular 17+ standalone components, no NgModule | Modern Angular idiom; no boilerplate module wiring |
| State management | Angular Signals + a single `CalibrationStateService` | Direct translation of fSpy's Redux slices; `effect()` replaces Redux middleware; no extra dependencies |
| Solver pipeline | Verbatim copy of fSpy's `solver/`, `types/`, `defaults/`, `style/`, `strings/` | Guarantees numerical parity ≤ 1e-4; zero risk of math divergence |
| Canvas rendering | Konva.js used directly (no React wrapper) | Same library fSpy uses; familiar API; imperative updates driven by Angular `effect()` |
| Image input | `@Input() imageUrl: string \| null` | Minimal parent API; component loads the image internally via `HTMLImageElement` |
| `ImageState.data` field | Kept as `data: null` always | Preserves exact fSpy type shape for verbatim copy; Electron-only field is never populated |
| Solver trigger | On every drag event (no throttle), deferred one tick | Matches fSpy's `setTimeout(..., 0)` pattern exactly |
| Parity tests | Parse existing `test_data/*.fspy` binary files | Reuses fSpy's own test corpus; `.fspy` format is documented and simple to parse |

### Constraints

- The solver and all math types must be copied verbatim — no refactoring, no renaming.
- The component must not depend on Electron, Node.js `fs`, or any Electron-specific API.
- The `CalibrationMode` is locked to `TwoVanishingPoints`; the 1VP code path is never invoked.

### Solver Trigger Flow

```mermaid
sequenceDiagram
    participant Konva as Konva Drag Event
    participant Service as CalibrationStateService
    participant Effect as Angular effect()
    participant Solver as Solver.solve2VP()
    participant Output as calibrationChange @Output

    Konva->>Service: update signal (control point position)
    Service->>Effect: signal change detected (next tick)
    Effect->>Solver: solve2VP(settingsBase, settings2VP, controlPointsBase, controlPoints2VP, imageState)
    Solver-->>Effect: SolverResult
    Effect->>Service: write solverResult signal
    Effect->>Output: emit CameraParameters | null
```

---

## Data Model

### Signals in CalibrationStateService

The service holds one signal per fSpy Redux slice. All signals are initialised from the verbatim fSpy `defaults/` values.

| Signal | Type | fSpy equivalent |
|---|---|---|
| `globalSettings` | `Signal<GlobalSettings>` | `globalSettings` reducer |
| `calibrationSettingsBase` | `Signal<CalibrationSettingsBase>` | `calibrationSettingsBase` reducer |
| `calibrationSettings2VP` | `Signal<CalibrationSettings2VP>` | `calibrationSettings2VP` reducer |
| `controlPointsStateBase` | `Signal<ControlPointsStateBase>` | `controlPointsStateBase` reducer |
| `controlPointsState2VP` | `Signal<ControlPointsState2VP>` | `controlPointsState2VP` reducer |
| `imageState` | `Signal<ImageState>` | `image` reducer |
| `solverResult` | `Signal<SolverResult>` | `solverResult` reducer |
| `resultDisplaySettings` | `Signal<ResultDisplaySettings>` | `resultDisplaySettings` reducer |

### ImageState (verbatim fSpy type, `data` always null)

```ts
interface ImageState {
  width: number | null
  height: number | null
  url: string | null
  data: Buffer | null   // always null in Angular; kept for type parity
}
```

### Solver trigger set (mirrors fSpy's `actionTypesTriggeringRecalculation`)

The `effect()` in `CalibrationStateService` reads the following signals. Any change to any of them triggers `Solver.solve2VP()`:

- `imageState`, `calibrationSettingsBase`, `calibrationSettings2VP`
- `controlPointsStateBase`, `controlPointsState2VP`

`globalSettings` and `resultDisplaySettings` changes do **not** trigger a re-solve (display-only).

### .fspy file parser (for parity tests)

The `.fspy` binary format (documented in `file:project_file_format.md`) is:

```
[4 bytes: "fspy"] [uint32: version] [uint32: stateSize] [uint32: imageSize]
[stateSize bytes: JSON string (SavedState)] [imageSize bytes: image data]
```

A small `FspyFileParser` utility reads the JSON `SavedState` (which includes `cameraParameters`) from a `.fspy` file. The parity test then calls `Solver.solve2VP()` with the parsed control points + settings and asserts the result matches `cameraParameters` within ≤ 1e-4.

---

## Component Architecture

```mermaid
graph TD
    ParentApp -->|imageUrl @Input| CalibratorComponent
    CalibratorComponent -->|calibrationChange @Output| ParentApp

    CalibratorComponent --> SettingsPanelComponent
    CalibratorComponent --> ControlPointsCanvasComponent
    CalibratorComponent --> ResultsPanelComponent

    SettingsPanelComponent -->|reads/writes| CalibrationStateService
    ControlPointsCanvasComponent -->|reads/writes| CalibrationStateService
    ResultsPanelComponent -->|reads| CalibrationStateService

    CalibrationStateService -->|effect triggers| Solver
    Solver -->|SolverResult| CalibrationStateService
```

### CalibratorComponent (public entry point)

- **Selector:** `fspy-calibrator`
- **Inputs:** `imageUrl: string | null`
- **Outputs:** `calibrationChange: EventEmitter<CameraParameters | null>`
- Owns the three-panel layout (left / centre / right).
- On `imageUrl` change: loads the image via `HTMLImageElement`, reads `naturalWidth`/`naturalHeight`, writes `imageState` signal in `CalibrationStateService`.
- Subscribes to `solverResult` signal; emits `calibrationChange` whenever it changes.

### CalibrationStateService (injectable, provided in `CalibratorComponent`)

- Holds all signals (see Data Model above).
- Exposes typed mutator methods for every state change (e.g. `setFirstVanishingPointControlPoint(segIdx, ptIdx, pos)`, `setRectangleModeEnabled(bool)`, `setOrigin(pos)`, etc.) — mirrors fSpy's action creators.
- Contains a single `effect()` that watches the solver-triggering signals and calls `Solver.solve2VP()`, then writes `solverResult`.
- The `effect()` defers execution by one tick (matching fSpy's `setTimeout(..., 0)`) to avoid blocking the current change-detection cycle.

### ControlPointsCanvasComponent

- Hosts a Konva `Stage` + `Layer` sized to the container.
- Renders the background image at aspect-ratio-preserving scale.
- Reads `controlPointsStateBase`, `controlPointsState2VP`, `calibrationSettings2VP`, `solverResult`, and `globalSettings` signals via `effect()` and imperatively updates Konva nodes.
- In full 2VP mode: renders 8 draggable `Circle` nodes (4 per VP) + 4 `Line` nodes + dashed extension lines to the computed VP.
- In Rectangle mode: renders 4 draggable `Circle` nodes + 4 `Line` nodes (VP2 lines hidden).
- Renders the origin `Rect` node (always visible when image is loaded).
- Renders the 3D overlay (axes + box/grid) as Konva `Line` nodes, computed from `solverResult` via the verbatim `Overlay3DPanel` projection logic.
- Drag events call `CalibrationStateService` mutators; solver re-runs on next tick.
- Renders the magnifying glass overlay (Shift + drag, same as fSpy) as an HTML element positioned over the canvas.

### SettingsPanelComponent

- Left panel; reads and writes `CalibrationStateService` signals.
- Contains: VP count selector (disabled, locked to 2), VP axis dropdowns (1 and 2), reference distance form, principal point mode dropdown, rectangle mode checkbox, 3D guide dropdown, dim image checkbox.
- All controls are thin wrappers over `CalibrationStateService` mutators — no local state.

### ResultsPanelComponent

- Right panel; reads `solverResult` and `resultDisplaySettings` signals.
- Sections: errors/warnings list, field of view (with format toggle), camera position, camera orientation (with format toggle: axis-angle degrees/radians or quaternion), principal point (with format toggle: absolute/relative), optional focal length display.
- Each numeric value has a **Copy** button that writes to the clipboard.
- Display format toggles write to `resultDisplaySettings` signal (display-only, no solver re-run).

### FspyFileParser (test utility only)

- Reads a `.fspy` binary buffer.
- Extracts the JSON `SavedState` (which includes `cameraParameters`, `controlPointsState2VP`, `calibrationSettingsBase`, etc.).
- Used exclusively in parity tests; not shipped in the library bundle.

### DemoAppComponent (in `projects/demo/`)

- Standalone Angular app component.
- File input → reads file as data URL → sets `imageUrl` on `<fspy-calibrator>`.
- Listens to `calibrationChange` → displays live JSON in a `<pre>` block.
- Download JSON button → triggers a browser file download of the current `CameraParameters` as `calibration.json`.